/* Admin Dashboard Client Controller — Bookings, Preview Pictures, Gallery, Messages */
document.addEventListener('DOMContentLoaded', () => {
  const initialEl = document.getElementById('admin-initial-data');
  if (!initialEl?.textContent) return;

  const state = JSON.parse(initialEl.textContent);
  let activeStatusFilter = 'all';
  let searchQuery = '';
  let toastTimer = null;

  const escapeHtml = (value) =>
    String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const formatDate = (iso) => {
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const toastEl = document.getElementById('admin-toast');
  const showToast = (message, isError = false) => {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.className = `admin-toast is-visible${isError ? ' is-error' : ''}`;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.className = 'admin-toast';
    }, 3200);
  };

  const apiFetch = async (url, options = {}) => {
    const res = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) {
      window.location.href = '/admin/login';
      throw new Error('Session expired.');
    }
    if (!res.ok) {
      throw new Error(data.error || 'Request failed.');
    }
    return data;
  };

  const fileToDataUrl = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Could not read image file.'));
      reader.readAsDataURL(file);
    });

  const uploadImageFile = async (file) => {
    const dataUrl = await fileToDataUrl(file);
    const result = await apiFetch('/api/admin/upload', {
      method: 'POST',
      body: JSON.stringify({ dataUrl, filename: file.name }),
    });
    return result.url;
  };

  /* -------------------- KPIs -------------------- */
  const renderKpis = () => {
    const totalEl = document.getElementById('kpi-total-bookings');
    const pendingEl = document.getElementById('kpi-pending-bookings');
    const confirmedEl = document.getElementById('kpi-confirmed-bookings');
    const msgEl = document.getElementById('kpi-messages');
    const galleryEl = document.getElementById('kpi-gallery');
    if (totalEl) totalEl.textContent = String(state.bookings.length);
    if (pendingEl) pendingEl.textContent = String(state.bookings.filter((b) => b.status === 'pending').length);
    if (confirmedEl) confirmedEl.textContent = String(state.bookings.filter((b) => b.status === 'confirmed').length);
    if (msgEl) msgEl.textContent = String(state.contacts.length);
    if (galleryEl) galleryEl.textContent = String(state.media.galleryImages.length);
  };

  /* -------------------- Tabs -------------------- */
  const switchTab = (tabName) => {
    document.querySelectorAll('.admin-tab').forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.admin-panel').forEach((panel) => {
      panel.classList.toggle('is-active', panel.id === `panel-${tabName}`);
    });
  };

  document.querySelectorAll('.admin-tab').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  /* -------------------- Bookings -------------------- */
  const renderBookings = () => {
    const listEl = document.getElementById('bookings-list');
    if (!listEl) return;

    const q = searchQuery.trim().toLowerCase();
    const filtered = state.bookings.filter((b) => {
      const statusOk = activeStatusFilter === 'all' || b.status === activeStatusFilter;
      if (!statusOk) return false;
      if (!q) return true;
      return [b.id, b.customerName, b.phone, b.email, b.itemName, b.occasion || '', b.timeSlot || '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="admin-empty">No bookings match this filter yet.</div>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (b) => `
      <article class="card booking-card" data-booking-id="${escapeHtml(b.id)}">
        <div class="booking-card-top">
          <div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.65rem;">
            <span class="booking-ref">${escapeHtml(b.id)}</span>
            <strong>${escapeHtml(b.customerName)}</strong>
            <span class="status-chip status-${escapeHtml(b.status)}">${escapeHtml(b.status)}</span>
            <span class="badge-subtle">${escapeHtml(b.itemName)} — ₹${Number(b.estimatedTotalInr || 0).toLocaleString('en-IN')}</span>
          </div>
          <div class="booking-actions">
            <select class="status-select" data-action="status" data-id="${escapeHtml(b.id)}" aria-label="Booking status">
              ${['pending', 'confirmed', 'completed', 'cancelled']
                .map((s) => `<option value="${s}" ${b.status === s ? 'selected' : ''}>${s[0].toUpperCase() + s.slice(1)}</option>`)
                .join('')}
            </select>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete-booking" data-id="${escapeHtml(b.id)}">Delete</button>
          </div>
        </div>
        <div class="booking-meta-grid">
          <div><small>Date</small><span>${escapeHtml(b.preferredDate)}</span></div>
          <div><small>Time Slot</small><span>${escapeHtml(b.timeSlot || b.slotType || '—')}</span></div>
          <div><small>Phone</small><span>${escapeHtml(b.phone)}</span></div>
          <div><small>Email</small><span>${escapeHtml(b.email)}</span></div>
          <div><small>Occasion</small><span>${escapeHtml(b.occasion || '—')}</span></div>
          <div><small>Submitted</small><span>${escapeHtml(formatDate(b.createdAt))}</span></div>
        </div>
        ${
          b.addons?.length
            ? `<p class="muted"><strong>Add-ons:</strong> ${b.addons.map(escapeHtml).join(', ')}</p>`
            : ''
        }
        ${b.notes ? `<p class="muted"><strong>Notes:</strong> ${escapeHtml(b.notes)}</p>` : ''}
      </article>`
      )
      .join('');

    listEl.querySelectorAll('[data-action="status"]').forEach((select) => {
      select.addEventListener('change', async () => {
        const id = select.dataset.id;
        const status = select.value;
        try {
          const data = await apiFetch(`/api/admin/bookings/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            body: JSON.stringify({ status }),
          });
          const idx = state.bookings.findIndex((item) => item.id === id);
          if (idx !== -1) state.bookings[idx] = data.booking;
          renderKpis();
          renderBookings();
          showToast(`Booking ${id} marked as ${status}.`);
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });

    listEl.querySelectorAll('[data-action="delete-booking"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        if (!window.confirm(`Delete booking ${id}?`)) return;
        try {
          await apiFetch(`/api/admin/bookings/${encodeURIComponent(id)}`, { method: 'DELETE' });
          state.bookings = state.bookings.filter((item) => item.id !== id);
          renderKpis();
          renderBookings();
          showToast(`Booking ${id} deleted.`);
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  };

  document.getElementById('booking-search')?.addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    renderBookings();
  });

  document.querySelectorAll('#booking-status-filters .filter-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#booking-status-filters .filter-pill').forEach((p) => p.classList.remove('is-active'));
      pill.classList.add('is-active');
      activeStatusFilter = pill.dataset.status || 'all';
      renderBookings();
    });
  });

  /* -------------------- Preview Pictures -------------------- */
  const renderSinglePreviewCard = (title, target, imageUrl) => `
    <article class="card admin-media-card" data-preview-target="${escapeHtml(target)}">
      <h3 style="font-size:1.05rem;">${escapeHtml(title)}</h3>
      <img src="${escapeHtml(imageUrl || '')}" alt="${escapeHtml(title)}" class="admin-preview-img">
      <div class="admin-add-url-row">
        <input type="url" class="preview-url-input" value="${escapeHtml(imageUrl || '')}" placeholder="https://... or /uploads/...">
        <button type="button" class="btn btn-sm" data-action="save-preview">Save</button>
      </div>
      <label class="btn btn-outline btn-sm admin-upload-label" style="width:fit-content;">
        <span>Upload New Image</span>
        <input type="file" class="preview-file-input" accept="image/jpeg,image/png,image/webp,image/gif" hidden>
      </label>
    </article>`;

  const bindPreviewCardEvents = (container) => {
    container.querySelectorAll('[data-preview-target]').forEach((card) => {
      const target = card.dataset.previewTarget;
      const urlInput = card.querySelector('.preview-url-input');
      const saveBtn = card.querySelector('[data-action="save-preview"]');
      const fileInput = card.querySelector('.preview-file-input');

      const savePreviewUrl = async (imageUrl) => {
        const data = await apiFetch('/api/admin/media/preview', {
          method: 'PUT',
          body: JSON.stringify({ target, imageUrl }),
        });
        state.media = data.media;
        renderPreviews();
        showToast('Preview image updated live.');
      };

      saveBtn?.addEventListener('click', async () => {
        try {
          await savePreviewUrl(urlInput.value.trim());
        } catch (err) {
          showToast(err.message, true);
        }
      });

      fileInput?.addEventListener('change', async () => {
        const file = fileInput.files?.[0];
        if (!file) return;
        try {
          showToast('Uploading image...');
          const uploadedUrl = await uploadImageFile(file);
          await savePreviewUrl(uploadedUrl);
        } catch (err) {
          showToast(err.message, true);
        } finally {
          fileInput.value = '';
        }
      });
    });
  };

  const renderPreviews = () => {
    const coreGrid = document.getElementById('core-previews-grid');
    if (coreGrid) {
      coreGrid.innerHTML =
        renderSinglePreviewCard('Home Hero Preview', 'hero', state.media.heroImageUrl) +
        renderSinglePreviewCard('About Page Preview', 'about', state.media.aboutImageUrl);
      bindPreviewCardEvents(coreGrid);
    }

    const pkgGrid = document.getElementById('package-previews-grid');
    if (pkgGrid) {
      pkgGrid.innerHTML = state.packages
        .map((pkg) =>
          renderSinglePreviewCard(
            pkg.name,
            `package:${pkg.slug}`,
            state.media.photoshootPackageImages[pkg.slug] ?? pkg.image ?? ''
          )
        )
        .join('');
      bindPreviewCardEvents(pkgGrid);
    }

    const theaterList = document.getElementById('theater-previews-list');
    if (theaterList) {
      theaterList.innerHTML = state.theaters
        .map((t) => {
          const images = state.media.theaterImages[t.slug] || [];
          return `
            <article class="card admin-media-card" data-theater-slug="${escapeHtml(t.slug)}">
              <div class="section-head-row" style="margin-bottom:0.25rem;">
                <div>
                  <h3>${escapeHtml(t.name)}</h3>
                  <p class="muted">The first image is used as the preview picture on the Home and Theaters pages.</p>
                </div>
                <label class="btn btn-outline btn-sm admin-upload-label">
                  <span>Upload Image</span>
                  <input type="file" class="theater-file-input" accept="image/jpeg,image/png,image/webp,image/gif" hidden>
                </label>
              </div>
              <div class="admin-add-url-row">
                <input type="url" class="theater-url-input" placeholder="Paste image URL to add to ${escapeHtml(t.name)}">
                <button type="button" class="btn btn-sm" data-action="add-theater-url">Add Image</button>
              </div>
              <div class="admin-theater-imgs">
                ${
                  images.length === 0
                    ? `<p class="muted">No images yet. Add one above.</p>`
                    : images
                        .map(
                          (url, idx) => `
                  <div class="admin-img-tile ${idx === 0 ? 'is-primary' : ''}">
                    ${idx === 0 ? '<span class="admin-img-badge">Preview</span>' : ''}
                    <img src="${escapeHtml(url)}" alt="${escapeHtml(t.name)} photo ${idx + 1}" loading="lazy">
                    <div class="admin-img-actions">
                      ${
                        idx !== 0
                          ? `<button type="button" class="btn btn-outline btn-sm" data-action="set-theater-primary" data-url="${escapeHtml(url)}">Set Preview</button>`
                          : ''
                      }
                      <button type="button" class="btn btn-danger btn-sm" data-action="delete-theater-img" data-url="${escapeHtml(url)}">Delete</button>
                    </div>
                  </div>`
                        )
                        .join('')
                }
              </div>
            </article>`;
        })
        .join('');

      theaterList.querySelectorAll('[data-theater-slug]').forEach((card) => {
        const slug = card.dataset.theaterSlug;
        const urlInput = card.querySelector('.theater-url-input');
        const addBtn = card.querySelector('[data-action="add-theater-url"]');
        const fileInput = card.querySelector('.theater-file-input');

        const addTheaterImg = async (imageUrl) => {
          const data = await apiFetch(`/api/admin/media/theater/${encodeURIComponent(slug)}`, {
            method: 'POST',
            body: JSON.stringify({ imageUrl }),
          });
          state.media = data.media;
          renderPreviews();
          showToast('Theater image added.');
        };

        addBtn?.addEventListener('click', async () => {
          try {
            await addTheaterImg(urlInput.value.trim());
          } catch (err) {
            showToast(err.message, true);
          }
        });

        fileInput?.addEventListener('change', async () => {
          const file = fileInput.files?.[0];
          if (!file) return;
          try {
            showToast('Uploading image...');
            const uploadedUrl = await uploadImageFile(file);
            await addTheaterImg(uploadedUrl);
          } catch (err) {
            showToast(err.message, true);
          } finally {
            fileInput.value = '';
          }
        });

        card.querySelectorAll('[data-action="set-theater-primary"]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            try {
              const data = await apiFetch(`/api/admin/media/theater/${encodeURIComponent(slug)}/primary`, {
                method: 'PUT',
                body: JSON.stringify({ imageUrl: btn.dataset.url }),
              });
              state.media = data.media;
              renderPreviews();
              showToast('Primary preview image updated.');
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });

        card.querySelectorAll('[data-action="delete-theater-img"]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            if (!window.confirm('Remove this image from the theater?')) return;
            try {
              const data = await apiFetch(`/api/admin/media/theater/${encodeURIComponent(slug)}`, {
                method: 'DELETE',
                body: JSON.stringify({ imageUrl: btn.dataset.url }),
              });
              state.media = data.media;
              renderPreviews();
              showToast('Theater image deleted.');
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });
      });
    }
  };

  /* -------------------- Gallery -------------------- */
  const renderGallery = () => {
    const grid = document.getElementById('admin-gallery-grid');
    if (!grid) return;

    const images = state.media.galleryImages || [];
    if (images.length === 0) {
      grid.innerHTML = `<div class="admin-empty" style="grid-column:1/-1;">No gallery images yet. Upload a photo or paste a URL above.</div>`;
      return;
    }

    grid.innerHTML = images
      .map(
        (url, idx) => `
      <div class="admin-img-tile">
        <span class="admin-img-badge">#${idx + 1}</span>
        <img src="${escapeHtml(url)}" alt="Gallery image ${idx + 1}" loading="lazy">
        <div class="admin-img-actions">
          <button type="button" class="btn btn-outline btn-sm" data-action="move-gallery" data-dir="up" data-url="${escapeHtml(url)}" ${idx === 0 ? 'disabled' : ''}>&larr;</button>
          <button type="button" class="btn btn-outline btn-sm" data-action="move-gallery" data-dir="down" data-url="${escapeHtml(url)}" ${idx === images.length - 1 ? 'disabled' : ''}>&rarr;</button>
          <button type="button" class="btn btn-danger btn-sm" data-action="delete-gallery" data-url="${escapeHtml(url)}">Delete</button>
        </div>
      </div>`
      )
      .join('');

    grid.querySelectorAll('[data-action="move-gallery"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          const data = await apiFetch('/api/admin/media/gallery/move', {
            method: 'PUT',
            body: JSON.stringify({ imageUrl: btn.dataset.url, direction: btn.dataset.dir }),
          });
          state.media = data.media;
          renderGallery();
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });

    grid.querySelectorAll('[data-action="delete-gallery"]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        if (!window.confirm('Delete this photo from the gallery?')) return;
        try {
          const data = await apiFetch('/api/admin/media/gallery', {
            method: 'DELETE',
            body: JSON.stringify({ imageUrl: btn.dataset.url }),
          });
          state.media = data.media;
          renderKpis();
          renderGallery();
          showToast('Gallery photo deleted.');
        } catch (err) {
          showToast(err.message, true);
        }
      });
    });
  };

  document.getElementById('gallery-add-url-btn')?.addEventListener('click', async () => {
    const input = document.getElementById('gallery-url-input');
    const url = input?.value?.trim();
    if (!url) return;
    try {
      const data = await apiFetch('/api/admin/media/gallery', {
        method: 'POST',
        body: JSON.stringify({ imageUrl: url }),
      });
      state.media = data.media;
      input.value = '';
      renderKpis();
      renderGallery();
      showToast('Gallery image added.');
    } catch (err) {
      showToast(err.message, true);
    }
  });

  document.getElementById('gallery-file-input')?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    try {
      showToast(`Uploading ${files.length} image(s)...`);
      for (const file of files) {
        const uploadedUrl = await uploadImageFile(file);
        const data = await apiFetch('/api/admin/media/gallery', {
          method: 'POST',
          body: JSON.stringify({ imageUrl: uploadedUrl }),
        });
        state.media = data.media;
      }
      renderKpis();
      renderGallery();
      showToast(`Added ${files.length} image(s) to gallery.`);
    } catch (err) {
      showToast(err.message, true);
    } finally {
      e.target.value = '';
    }
  });

  /* -------------------- Messages & Newsletter -------------------- */
  const renderMessages = () => {
    const contactsEl = document.getElementById('contacts-list');
    if (contactsEl) {
      if (state.contacts.length === 0) {
        contactsEl.innerHTML = `<div class="admin-empty">No contact messages yet.</div>`;
      } else {
        contactsEl.innerHTML = state.contacts
          .map(
            (c) => `
          <article class="card card-body">
            <div class="booking-card-top">
              <div>
                <strong>${escapeHtml(c.name)}</strong>
                <span class="muted" style="margin-left:0.5rem;">${escapeHtml(formatDate(c.createdAt))}</span>
              </div>
              <button type="button" class="btn btn-danger btn-sm" data-action="delete-contact" data-id="${escapeHtml(c.id)}">Delete</button>
            </div>
            <p class="muted" style="margin-top:0.35rem;">${escapeHtml(c.phone)} &bull; ${escapeHtml(c.email)}</p>
            <p style="margin-top:0.65rem; color:var(--text-secondary);">${escapeHtml(c.message)}</p>
          </article>`
          )
          .join('');

        contactsEl.querySelectorAll('[data-action="delete-contact"]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.dataset.id;
            if (!window.confirm('Delete this message?')) return;
            try {
              await apiFetch(`/api/admin/contacts/${encodeURIComponent(id)}`, { method: 'DELETE' });
              state.contacts = state.contacts.filter((item) => item.id !== id);
              renderKpis();
              renderMessages();
              showToast('Message deleted.');
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });
      }
    }

    const newsEl = document.getElementById('newsletter-list');
    if (newsEl) {
      if (state.newsletter.length === 0) {
        newsEl.innerHTML = `<p class="muted">No newsletter subscribers yet.</p>`;
      } else {
        newsEl.innerHTML = state.newsletter
          .map(
            (n) => `
          <div class="admin-sub-row">
            <div>
              <strong style="color:var(--text-primary);">${escapeHtml(n.email)}</strong>
              <div class="muted" style="font-size:0.78rem;">${escapeHtml(formatDate(n.createdAt))}</div>
            </div>
            <button type="button" class="btn btn-danger btn-sm" data-action="delete-sub" data-id="${escapeHtml(n.id)}">Remove</button>
          </div>`
          )
          .join('');

        newsEl.querySelectorAll('[data-action="delete-sub"]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const id = btn.dataset.id;
            try {
              await apiFetch(`/api/admin/newsletter/${encodeURIComponent(id)}`, { method: 'DELETE' });
              state.newsletter = state.newsletter.filter((item) => item.id !== id);
              renderMessages();
              showToast('Subscriber removed.');
            } catch (err) {
              showToast(err.message, true);
            }
          });
        });
      }
    }
  };

  /* Initial Render */
  renderKpis();
  renderBookings();
  renderPreviews();
  renderGallery();
  renderMessages();
});
