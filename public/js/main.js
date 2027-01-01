// Shared client handlers: floating pill nav, scroll polish, booking sync, and API forms.
// Uses relative URLs so forms work on localhost, LAN IPs, staging, and production domains.
document.addEventListener('DOMContentLoaded', () => {
  // 1. Mobile navigation toggle
  const navToggle = document.getElementById('nav-toggle');
  const primaryNav = document.getElementById('primary-nav');
  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const isOpen = primaryNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });

    document.addEventListener('click', (event) => {
      if (
        primaryNav.classList.contains('is-open') &&
        !primaryNav.contains(event.target) &&
        !navToggle.contains(event.target)
      ) {
        primaryNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // 2. Subtle floating navbar intensification + scroll-responsive background logo
  const navbar = document.getElementById('site-navbar');
  const bgLogoLayer = document.getElementById('bg-logo-layer');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let scrollTicking = false;

  const applyScrollEffects = () => {
    const scrollY = window.scrollY || window.pageYOffset || 0;
    if (navbar) {
      navbar.classList.toggle('is-scrolled', scrollY > 24);
    }

    if (bgLogoLayer && !prefersReducedMotion) {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(1, Math.max(0, scrollY / docHeight)) : 0;
      const isMobile = window.innerWidth <= 640;

      const driftRange = isMobile ? 28 : 56;
      const yOffset = (progress - 0.5) * driftRange * -1;
      const scale = 0.94 + progress * (isMobile ? 0.14 : 0.22);
      const rotate = (progress - 0.5) * (isMobile ? 5 : 9);
      const wave = Math.sin(progress * Math.PI); // peaks smoothly mid-page
      const opacity = 0.075 + wave * 0.06;
      const blurPx = progress * 1.4;

      bgLogoLayer.style.setProperty('--logo-y', `${yOffset.toFixed(2)}px`);
      bgLogoLayer.style.setProperty('--logo-scale', scale.toFixed(4));
      bgLogoLayer.style.setProperty('--logo-rotate', `${rotate.toFixed(2)}deg`);
      bgLogoLayer.style.setProperty('--logo-opacity', opacity.toFixed(3));
      bgLogoLayer.style.setProperty('--logo-blur', `${blurPx.toFixed(2)}px`);
    }

    scrollTicking = false;
  };

  const requestScrollUpdate = () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(applyScrollEffects);
    }
  };

  applyScrollEffects();
  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate, { passive: true });

  // 3. Booking form: sync bookingType, itemSlug, automated duration-based slots & live availability
  const bookingTypeSelect = document.getElementById('bookingType');
  const itemSelect = document.getElementById('itemSlug');
  const slotTypeSelect = document.getElementById('slotType');
  const slotTypeWrapper = document.getElementById('slot-type-wrap');
  const dateInput = document.getElementById('preferredDate');
  const timeSlotSelect = document.getElementById('timeSlot');
  const customStartInput = document.getElementById('customStartTime');
  const presetWrap = document.getElementById('preset-slots-wrap');
  const presetGrid = document.getElementById('preset-slots-grid');
  const durationPill = document.getElementById('slot-duration-pill');
  const autoSlotLabel = document.getElementById('auto-slot-label');
  const slotSummary = document.getElementById('slot-summary');
  const slotSummaryText = document.getElementById('slot-summary-text');
  const slotDataEl = document.getElementById('booking-slot-data');
  const bookingFormEl = document.getElementById('booking-form');
  const bookingSubmitBtn = bookingFormEl?.querySelector('button[type="submit"]');

  let bookedRanges = [];
  let availabilityReqId = 0;

  let slotData = { theaters: [], packages: [] };
  if (slotDataEl?.textContent) {
    try {
      slotData = JSON.parse(slotDataEl.textContent);
    } catch {
      slotData = { theaters: [], packages: [] };
    }
  }

  const formatMinutesTo12h = (totalMinutes) => {
    const normalized = ((totalMinutes % 1440) + 1440) % 1440;
    const hours24 = Math.floor(normalized / 60);
    const mins = normalized % 60;
    const period = hours24 >= 12 ? 'PM' : 'AM';
    const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
    return `${String(hours12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
  };

  const parseHHMM = (value) => {
    if (typeof value !== 'string' || !/^\d{2}:\d{2}$/.test(value)) return null;
    const [h, m] = value.split(':').map(Number);
    if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  };

  const buildRangeLabel = (startMinutes, durationMinutes) => {
    const startLabel = formatMinutesTo12h(startMinutes);
    const endLabel = formatMinutesTo12h(startMinutes + durationMinutes);
    return `${startLabel} – ${endLabel}`;
  };

  const rangesOverlap = (aStart, aEnd, bStart, bEnd) =>
    (aStart < bEnd && bStart < aEnd) ||
    (aStart + 1440 < bEnd && bStart < aEnd + 1440) ||
    (aStart < bEnd + 1440 && bStart + 1440 < aEnd);

  const isRangeBooked = (startMinutes, durationMinutes) => {
    const endMinutes = startMinutes + durationMinutes;
    return bookedRanges.some((booked) =>
      rangesOverlap(startMinutes, endMinutes, Number(booked.start), Number(booked.end))
    );
  };

  const formatDurationText = (minutes) => {
    if (minutes % 60 === 0) {
      const hrs = minutes / 60;
      return `${minutes} Mins (${hrs} ${hrs === 1 ? 'Hour' : 'Hours'})`;
    }
    return `${minutes} Mins`;
  };

  const getActiveDurationMinutes = () => {
    if (!(bookingTypeSelect instanceof HTMLSelectElement)) return 90;
    if (bookingTypeSelect.value === 'photoshoot') {
      const pkg = slotData.packages.find((p) => p.slug === itemSelect?.value);
      return (pkg?.durationHours || 3) * 60;
    }
    const slotType = slotTypeSelect instanceof HTMLSelectElement ? slotTypeSelect.value : 'combo';
    if (slotType === '90mins') return 90;
    return 180;
  };

  const updateSlotSummary = (rangeValue, durationMinutes, conflictMessage = '') => {
    if (!slotSummaryText) return;
    if (slotSummary) slotSummary.classList.toggle('is-conflict', Boolean(conflictMessage));
    if (bookingSubmitBtn) bookingSubmitBtn.disabled = Boolean(conflictMessage);

    if (conflictMessage) {
      slotSummaryText.textContent = conflictMessage;
      return;
    }
    if (!rangeValue) {
      slotSummaryText.textContent = 'Select a start time to calculate the end time automatically.';
      return;
    }
    slotSummaryText.textContent = `Selected: ${rangeValue} • Duration: ${formatDurationText(durationMinutes)}`;
  };

  const highlightActivePreset = (selectedRange) => {
    if (!presetGrid) return;
    presetGrid.querySelectorAll('.preset-slot-btn').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.range === selectedRange);
    });
  };

  const fetchAvailability = async () => {
    const slug = itemSelect instanceof HTMLSelectElement ? itemSelect.value : '';
    const date = dateInput instanceof HTMLInputElement ? dateInput.value : '';
    if (!slug || !date) {
      bookedRanges = [];
      populateAutomatedSlots(null);
      return;
    }
    const myReq = ++availabilityReqId;
    try {
      const res = await fetch(
        `/api/availability?itemSlug=${encodeURIComponent(slug)}&date=${encodeURIComponent(date)}`,
        { cache: 'no-store' }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (myReq !== availabilityReqId) return;
      bookedRanges = Array.isArray(data.bookedRanges) ? data.bookedRanges : [];
    } catch {
      if (myReq !== availabilityReqId) return;
      bookedRanges = [];
    }
    // Pass null so if the previously selected slot is now booked/overlapping,
    // the dropdown auto-selects the next free slot instead of showing a false conflict error.
    populateAutomatedSlots(null);
  };

  const populateAutomatedSlots = (preserveStartMinutes = null) => {
    if (!(timeSlotSelect instanceof HTMLSelectElement)) return;
    const duration = getActiveDurationMinutes();
    const isTheater = bookingTypeSelect instanceof HTMLSelectElement && bookingTypeSelect.value === 'theater';
    const slotType = slotTypeSelect instanceof HTMLSelectElement ? slotTypeSelect.value : 'combo';

    if (durationPill) {
      durationPill.textContent =
        isTheater && slotType === 'combo'
          ? '90 / 180 Mins (Default 180)'
          : formatDurationText(duration);
    }

    if (autoSlotLabel) {
      autoSlotLabel.textContent = `Automated Time Slots (${duration} Mins Duration)`;
    }

    const startMin = 10 * 60; // 10:00 AM
    const maxEndMin = 25 * 60; // 01:00 AM next day
    const lastStartMin = Math.min(23 * 60 + 30, maxEndMin - duration);

    const prevValue = timeSlotSelect.value;
    timeSlotSelect.innerHTML = '';

    const optionsList = [];
    let hiddenCount = 0;

    for (let m = startMin; m <= lastStartMin; m += 30) {
      if (isRangeBooked(m, duration)) {
        hiddenCount++;
        continue;
      }
      const range = buildRangeLabel(m, duration);
      const opt = document.createElement('option');
      opt.value = range;
      opt.dataset.startMinutes = String(m);
      opt.dataset.durationMinutes = String(duration);
      opt.textContent = range;
      timeSlotSelect.appendChild(opt);
      optionsList.push({ startMinutes: m, range, opt });
    }

    let conflictMsg = '';

    if (preserveStartMinutes !== null) {
      if (isRangeBooked(preserveStartMinutes, duration)) {
        conflictMsg = `${buildRangeLabel(preserveStartMinutes, duration)} is already booked. Please pick an available slot.`;
        // Keep a free slot selected in dropdown if available
        if (optionsList.length > 0) {
          optionsList[0].opt.selected = true;
        }
      } else {
        const existing = optionsList.find((o) => o.startMinutes === preserveStartMinutes);
        if (existing) {
          existing.opt.selected = true;
        } else {
          const customRange = buildRangeLabel(preserveStartMinutes, duration);
          const customOpt = document.createElement('option');
          customOpt.value = customRange;
          customOpt.dataset.startMinutes = String(preserveStartMinutes);
          customOpt.dataset.durationMinutes = String(duration);
          customOpt.textContent = `${customRange} (Custom)`;
          customOpt.selected = true;
          timeSlotSelect.prepend(customOpt);
        }
      }
    } else if (prevValue) {
      const matched = optionsList.find((o) => o.range === prevValue);
      if (matched) {
        matched.opt.selected = true;
      } else {
        const defaultSixPm = optionsList.find((o) => o.startMinutes === 18 * 60);
        if (defaultSixPm) defaultSixPm.opt.selected = true;
      }
    } else {
      const defaultSixPm = optionsList.find((o) => o.startMinutes === 18 * 60);
      if (defaultSixPm) defaultSixPm.opt.selected = true;
    }

    if (timeSlotSelect.options.length === 0) {
      const emptyOpt = document.createElement('option');
      emptyOpt.value = '';
      emptyOpt.textContent = 'No slots available on this date';
      emptyOpt.disabled = true;
      emptyOpt.selected = true;
      timeSlotSelect.appendChild(emptyOpt);
      conflictMsg = 'All slots are already booked for this theatre and date. Please choose another date or theatre.';
    }

    // Sync custom start time input to match selected option (unless user typed a conflicting custom time)
    if (!conflictMsg) {
      const activeOpt = timeSlotSelect.selectedOptions[0];
      const activeStart = activeOpt ? Number(activeOpt.dataset.startMinutes) : NaN;
      if (customStartInput instanceof HTMLInputElement && Number.isFinite(activeStart)) {
        const hh = String(Math.floor((activeStart % 1440) / 60)).padStart(2, '0');
        const mm = String(activeStart % 60).padStart(2, '0');
        customStartInput.value = `${hh}:${mm}`;
      }
    }

    // Render ONLY unbooked preset theater slot pills
    if (presetWrap && presetGrid) {
      presetGrid.innerHTML = '';
      if (!isTheater) {
        presetWrap.style.display = 'none';
      } else {
        const theater = slotData.theaters.find((t) => t.slug === itemSelect?.value);
        let presets = [];
        if (theater) {
          if (slotType === '90mins') {
            presets = theater.slots90Mins || [];
          } else if (slotType === '180mins') {
            presets = theater.slots180Mins || [];
          } else {
            presets = [...(theater.slots90Mins || []), ...(theater.slots180Mins || [])];
          }
        }

        const availablePresets = presets.filter((slot) => {
          const startMins = parseHHMM(slot.start);
          if (startMins === null) return true;
          return !isRangeBooked(startMins, Number(slot.durationMinutes));
        });

        if (availablePresets.length > 0) {
          presetWrap.style.display = '';
          availablePresets.forEach((slot) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'preset-slot-btn';
            btn.dataset.range = slot.label;
            btn.dataset.start = slot.start;
            btn.dataset.duration = String(slot.durationMinutes);
            btn.innerHTML = `<span>${slot.label}</span><small>${slot.durationMinutes}m</small>`;
            btn.addEventListener('click', () => {
              const startMins = parseHHMM(slot.start);
              const presetDuration = Number(slot.durationMinutes);
              if (slotTypeSelect instanceof HTMLSelectElement && slotTypeSelect.value === 'combo') {
                slotTypeSelect.value = presetDuration === 90 ? '90mins' : '180mins';
              }
              populateAutomatedSlots(startMins);
              if (timeSlotSelect instanceof HTMLSelectElement) {
                const match = Array.from(timeSlotSelect.options).find((o) => o.value === slot.label);
                if (match) match.selected = true;
              }
              highlightActivePreset(slot.label);
              updateSlotSummary(slot.label, presetDuration);
            });
            presetGrid.appendChild(btn);
          });
        } else {
          presetWrap.style.display = 'none';
        }
      }
    }

    // Add/update subtle note showing hidden booked slots count
    let noteEl = document.getElementById('slot-availability-note');
    if (hiddenCount > 0 && slotSummary?.parentElement) {
      if (!noteEl) {
        noteEl = document.createElement('p');
        noteEl.id = 'slot-availability-note';
        noteEl.className = 'slot-availability-note';
        slotSummary.parentElement.appendChild(noteEl);
      }
      noteEl.textContent = `${hiddenCount} already-booked slot${hiddenCount === 1 ? '' : 's'} hidden for this date.`;
    } else if (noteEl) {
      noteEl.remove();
    }

    highlightActivePreset(timeSlotSelect.value);
    updateSlotSummary(timeSlotSelect.value, duration, conflictMsg);
  };

  if (bookingTypeSelect instanceof HTMLSelectElement && itemSelect instanceof HTMLSelectElement) {
    // Default date to today so availability loads immediately
    if (dateInput instanceof HTMLInputElement && !dateInput.value) {
      const today = new Date();
      const yyyy = today.getFullYear();
      const mm = String(today.getMonth() + 1).padStart(2, '0');
      const dd = String(today.getDate()).padStart(2, '0');
      dateInput.value = `${yyyy}-${mm}-${dd}`;
    }

    const syncBookingFields = () => {
      const selectedType = bookingTypeSelect.value;
      if (slotTypeWrapper) {
        slotTypeWrapper.style.display = selectedType === 'photoshoot' ? 'none' : '';
      }
      const options = Array.from(itemSelect.options);
      let currentValid = false;
      let firstMatching = null;

      options.forEach((opt) => {
        const matches = opt.dataset.type === selectedType;
        opt.hidden = !matches;
        opt.disabled = !matches;
        if (matches && !firstMatching) firstMatching = opt;
        if (matches && opt.selected) currentValid = true;
      });

      if (!currentValid && firstMatching) {
        firstMatching.selected = true;
      }
      fetchAvailability();
    };

    bookingTypeSelect.addEventListener('change', syncBookingFields);
    itemSelect.addEventListener('change', fetchAvailability);
    if (dateInput instanceof HTMLInputElement) {
      dateInput.addEventListener('change', fetchAvailability);
    }
    if (slotTypeSelect instanceof HTMLSelectElement) {
      slotTypeSelect.addEventListener('change', () => {
        const currentStart = customStartInput instanceof HTMLInputElement ? parseHHMM(customStartInput.value) : null;
        populateAutomatedSlots(currentStart);
      });
    }
    if (timeSlotSelect instanceof HTMLSelectElement) {
      timeSlotSelect.addEventListener('change', () => {
        const selectedOpt = timeSlotSelect.selectedOptions[0];
        const startMins = selectedOpt ? Number(selectedOpt.dataset.startMinutes) : NaN;
        const duration = getActiveDurationMinutes();
        if (customStartInput instanceof HTMLInputElement && Number.isFinite(startMins)) {
          const hh = String(Math.floor((startMins % 1440) / 60)).padStart(2, '0');
          const mm = String(startMins % 60).padStart(2, '0');
          customStartInput.value = `${hh}:${mm}`;
        }
        highlightActivePreset(timeSlotSelect.value);
        updateSlotSummary(timeSlotSelect.value, duration);
      });
    }
    if (customStartInput instanceof HTMLInputElement) {
      customStartInput.addEventListener('input', () => {
        const mins = parseHHMM(customStartInput.value);
        if (mins === null) return;
        populateAutomatedSlots(mins);
      });
    }

    // Refresh availability after a successful booking on this page
    if (bookingFormEl) {
      bookingFormEl.addEventListener('booking:created', fetchAvailability);
    }

    syncBookingFields();
  }

  // 3b. Preset occasion pills on /book
  const occasionInput = document.getElementById('occasionInput');
  const occasionBtns = document.querySelectorAll('.occasion-preset-btn');
  if (occasionInput instanceof HTMLInputElement && occasionBtns.length > 0) {
    const syncOccasionPills = () => {
      const val = occasionInput.value.trim().toLowerCase();
      occasionBtns.forEach((btn) => {
        const preset = (btn.dataset.occasion || '').toLowerCase();
        btn.classList.toggle('is-active', Boolean(val) && preset === val);
      });
    };

    occasionBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        occasionInput.value = btn.dataset.occasion || '';
        syncOccasionPills();
        occasionInput.focus();
      });
    });

    occasionInput.addEventListener('input', syncOccasionPills);
    if (bookingFormEl) {
      bookingFormEl.addEventListener('reset', () => {
        setTimeout(syncOccasionPills, 0);
      });
    }
    syncOccasionPills();
  }

  // 4. Relative API form handler (/api/contact, /api/newsletter, /api/bookings)
  const forms = document.querySelectorAll('form[data-api-form]');
  forms.forEach((form) => {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const endpoint = form.getAttribute('data-api-form');
      if (!endpoint) return;

      const statusEl = form.parentElement?.querySelector('.form-status');
      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn ? submitBtn.textContent : '';
      const formData = new FormData(form);
      const payload = {};

      for (const [key, value] of formData.entries()) {
        if (key === 'addons') {
          if (!Array.isArray(payload.addons)) payload.addons = [];
          payload.addons.push(String(value));
        } else {
          payload[key] = String(value);
        }
      }

      if (statusEl) {
        statusEl.textContent = 'Submitting...';
        statusEl.className = 'form-status';
      }
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Please wait...';
      }

      try {
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json();

        if (res.status === 401 && data.loginUrl) {
          window.location.href = data.loginUrl;
          return;
        }

        if (!res.ok) {
          throw new Error(data.error || 'Submission failed.');
        }

        if (statusEl) {
          const ref = data.booking?.id || data.contact?.id;
          statusEl.textContent = ref ? `${data.message} (Ref: ${ref})` : data.message || 'Done!';
          statusEl.className = 'form-status is-success';
        }
        const savedDate = dateInput instanceof HTMLInputElement ? dateInput.value : '';
        const savedItem = itemSelect instanceof HTMLSelectElement ? itemSelect.value : '';
        const savedType = bookingTypeSelect instanceof HTMLSelectElement ? bookingTypeSelect.value : '';
        form.reset();
        if (endpoint === '/api/bookings') {
          if (bookingTypeSelect instanceof HTMLSelectElement && savedType) bookingTypeSelect.value = savedType;
          if (itemSelect instanceof HTMLSelectElement && savedItem) itemSelect.value = savedItem;
          if (dateInput instanceof HTMLInputElement && savedDate) dateInput.value = savedDate;
          form.dispatchEvent(new Event('booking:created'));
        } else if (bookingTypeSelect instanceof HTMLSelectElement) {
          bookingTypeSelect.dispatchEvent(new Event('change'));
        }
      } catch (err) {
        if (statusEl) {
          statusEl.textContent = err instanceof Error ? err.message : 'Something went wrong.';
          statusEl.className = 'form-status is-error';
        }
      } finally {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = originalBtnText;
        }
      }
    });
  });
});
