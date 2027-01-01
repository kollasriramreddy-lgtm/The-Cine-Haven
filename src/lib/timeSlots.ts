export interface MinuteRange {
  start: number;
  end: number;
  label: string;
}

function parseSingleTimeToMinutes(raw: string): number | null {
  const cleaned = raw.trim().toUpperCase();
  const match12 = cleaned.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (match12) {
    let hours = Number(match12[1]);
    const mins = Number(match12[2]);
    const period = match12[3];
    if (hours < 1 || hours > 12 || mins < 0 || mins > 59) return null;
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return hours * 60 + mins;
  }

  const match24 = cleaned.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hours = Number(match24[1]);
    const mins = Number(match24[2]);
    if (hours < 0 || hours > 23 || mins < 0 || mins > 59) return null;
    return hours * 60 + mins;
  }

  return null;
}

export function parseTimeRangeToMinutes(range: string | undefined | null): MinuteRange | null {
  if (!range || typeof range !== 'string') return null;
  const parts = range.split(/\s*[–—-]\s*/);
  if (parts.length !== 2) return null;

  const start = parseSingleTimeToMinutes(parts[0]);
  const endRaw = parseSingleTimeToMinutes(parts[1]);
  if (start === null || endRaw === null) return null;

  const end = endRaw <= start ? endRaw + 1440 : endRaw;
  return { start, end, label: range.trim() };
}

export function rangesOverlap(a: { start: number; end: number }, b: { start: number; end: number }): boolean {
  // Handle overnight comparisons across midnight safely
  return (
    (a.start < b.end && b.start < a.end) ||
    (a.start + 1440 < b.end && b.start < a.end + 1440) ||
    (a.start < b.end + 1440 && b.start + 1440 < a.end)
  );
}
