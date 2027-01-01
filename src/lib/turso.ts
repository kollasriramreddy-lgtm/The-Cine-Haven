// Zero-dependency Turso (libSQL) HTTP v2 Pipeline client.
// Works seamlessly on local Node.js 20+ and Vercel Serverless Functions.

export type SqlArg = string | number | boolean | null | undefined;

interface TursoArg {
  type: 'null' | 'integer' | 'float' | 'text';
  value?: string | number;
}

interface TursoCell {
  type: 'null' | 'integer' | 'float' | 'text' | 'blob';
  value?: string | number | null;
  base64?: string;
}

interface TursoResponse {
  results?: Array<{
    type: 'ok' | 'error';
    response?: {
      type: string;
      result?: {
        cols?: Array<{ name: string }>;
        rows?: TursoCell[][];
        affected_row_count?: number;
      };
    };
    error?: { message?: string };
  }>;
}

export interface TursoQueryResult {
  rows: Array<Record<string, string | number | null>>;
  rowsAffected: number;
}

function getHttpBaseUrl(): string {
  const raw = (process.env.TURSO_DATABASE_URL || '').trim();
  if (!raw) return '';
  return raw.replace(/^libsql:\/\//i, 'https://').replace(/\/+$/, '');
}

function getAuthToken(): string {
  return (process.env.TURSO_AUTH_TOKEN || '').trim();
}

export function isTursoConfigured(): boolean {
  return Boolean(getHttpBaseUrl() && getAuthToken());
}

function encodeArg(value: SqlArg): TursoArg {
  if (value === null || value === undefined) return { type: 'null' };
  if (typeof value === 'boolean') return { type: 'integer', value: value ? '1' : '0' };
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return { type: 'null' };
    return Number.isInteger(value)
      ? { type: 'integer', value: String(value) }
      : { type: 'float', value };
  }
  return { type: 'text', value: String(value) };
}

function decodeCell(cell: TursoCell): string | number | null {
  if (!cell || cell.type === 'null') return null;
  if (cell.type === 'integer') return cell.value !== undefined && cell.value !== null ? Number(cell.value) : null;
  if (cell.type === 'float') return typeof cell.value === 'number' ? cell.value : Number(cell.value);
  if (cell.type === 'blob') return cell.base64 ?? null;
  return cell.value !== undefined && cell.value !== null ? String(cell.value) : null;
}

export async function executePipeline(
  statements: Array<{ sql: string; args?: SqlArg[] }>
): Promise<TursoQueryResult[]> {
  const baseUrl = getHttpBaseUrl();
  const token = getAuthToken();
  if (!baseUrl || !token) {
    throw new Error('Turso database is not configured (missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN).');
  }

  const requests: Array<Record<string, unknown>> = statements.map((s) => ({
    type: 'execute',
    stmt: {
      sql: s.sql,
      args: (s.args || []).map(encodeArg),
    },
  }));
  requests.push({ type: 'close' });

  const res = await fetch(`${baseUrl}/v2/pipeline`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ requests }),
    signal: AbortSignal.timeout(10_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Turso HTTP ${res.status}: ${text.slice(0, 200)}`);
  }

  const data = (await res.json()) as TursoResponse;
  const results = data.results || [];
  const output: TursoQueryResult[] = [];

  for (let i = 0; i < statements.length; i++) {
    const item = results[i];
    if (!item || item.type === 'error') {
      throw new Error(`Turso SQL error: ${item?.error?.message || 'Unknown error'}`);
    }
    const result = item.response?.result;
    const cols = result?.cols || [];
    const rawRows = result?.rows || [];
    const rows = rawRows.map((rawRow) => {
      const obj: Record<string, string | number | null> = {};
      cols.forEach((col, idx) => {
        obj[col.name] = decodeCell(rawRow[idx]);
      });
      return obj;
    });
    output.push({
      rows,
      rowsAffected: result?.affected_row_count ?? 0,
    });
  }

  return output;
}

export async function queryTurso(sql: string, args: SqlArg[] = []): Promise<TursoQueryResult> {
  const [result] = await executePipeline([{ sql, args }]);
  return result;
}

let schemaPromise: Promise<void> | null = null;

export function ensureTursoSchema(): Promise<void> {
  if (!isTursoConfigured()) return Promise.resolve();
  if (!schemaPromise) {
    schemaPromise = executePipeline([
      {
        sql: `CREATE TABLE IF NOT EXISTS bookings (
          id TEXT PRIMARY KEY,
          created_at TEXT NOT NULL,
          booking_type TEXT NOT NULL,
          item_slug TEXT NOT NULL,
          item_name TEXT NOT NULL,
          slot_type TEXT,
          time_slot TEXT,
          preferred_date TEXT NOT NULL,
          guests INTEGER,
          addons_json TEXT NOT NULL DEFAULT '[]',
          customer_name TEXT NOT NULL,
          phone TEXT NOT NULL,
          email TEXT NOT NULL,
          occasion TEXT,
          notes TEXT,
          estimated_total_inr INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL DEFAULT 'pending'
        )`,
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS contacts (
          id TEXT PRIMARY KEY,
          created_at TEXT NOT NULL,
          name TEXT NOT NULL,
          phone TEXT NOT NULL,
          email TEXT NOT NULL,
          message TEXT NOT NULL
        )`,
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS newsletter (
          id TEXT PRIMARY KEY,
          created_at TEXT NOT NULL,
          email TEXT NOT NULL UNIQUE
        )`,
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS site_media (
          id TEXT PRIMARY KEY,
          config_json TEXT NOT NULL,
          updated_at TEXT NOT NULL
        )`,
      },
      {
        sql: `CREATE TABLE IF NOT EXISTS media_uploads (
          filename TEXT PRIMARY KEY,
          mime_type TEXT NOT NULL,
          data_base64 TEXT NOT NULL,
          created_at TEXT NOT NULL
        )`,
      },
    ])
      .then(() => undefined)
      .catch((err) => {
        schemaPromise = null;
        throw err;
      });
  }
  return schemaPromise;
}
