/* ==========================================================================
   Christmas Eve invitation — behaviour
   Vanilla JS, no dependencies. Everything configurable lives in CONFIG.
   ========================================================================== */

/* --------------------------------------------------------------------------
   CONFIG — edit these values to personalise the invitation.
   (See README.md → "Customising the invitation".)

   venue                  Street address shown under "Venue" and used as the calendar location.
   landmark               Nearby landmark shown under the address.
   mapsUrl                Google Maps link for the "View on Google Maps" button.
   eventTitle             Title of the downloadable calendar event.
   eventStart             Start date & time as an ISO 8601 string WITH a UTC offset.
                          Drives the countdown, the displayed date and the .ics file.
   timeZone               IANA time zone used to display the date/time text.
   timeLabel              Friendly time text shown on the page.
   calendarDurationHours  Length of the calendar entry (the invitation says
                          "onwards", but calendar events need an end time).
   -------------------------------------------------------------------------- */
const CONFIG = {
  venue: 'House number 3067, Sector 57, Gurgaon',
  landmark: 'MKM MARKET',
  mapsUrl: 'https://maps.app.goo.gl/P21AtjnLuJP2MUo57',
  eventTitle: 'Christmas Eve',
  eventStart: '2026-12-24T20:00:00+05:30',
  timeZone: 'Asia/Kolkata',
  timeLabel: '8 PM onwards',
  calendarDurationHours: 4,
};

(function () {
  'use strict';

  const doc = document;
  const root = doc.documentElement;
  const $ = (sel, ctx = doc) => ctx.querySelector(sel);
  const $$ = (sel, ctx = doc) => Array.from(ctx.querySelectorAll(sel));
  const rand = (min, max) => min + Math.random() * (max - min);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compact = window.matchMedia('(max-width: 699px)');
  const STORAGE_KEY = 'christmas-invite-opened';

  const isPlaceholder = (text) => !text || /^\s*\[.*\]\s*$/.test(text);

  /* ------------------------------------------------------------------ *
   * 1. Bind CONFIG to the page
   * ------------------------------------------------------------------ */
  function bindConfig() {
    const start = new Date(CONFIG.eventStart);
    const values = { venue: CONFIG.venue, landmark: CONFIG.landmark, time: CONFIG.timeLabel };
    if (!Number.isNaN(start.getTime())) {
      const part = (opts) => new Intl.DateTimeFormat('en-GB', { timeZone: CONFIG.timeZone, ...opts }).format(start);
      values.weekday = part({ weekday: 'long' });
      values.day = part({ day: 'numeric' });
      values.monthYear = part({ month: 'long', year: 'numeric' });
      values.dateShort = `${values.day} ${values.monthYear}`;
    }
    $$('[data-bind]').forEach((el) => {
      const value = values[el.dataset.bind];
      if (value) el.textContent = value;
    });
    const cardDate = $('.card-date');
    if (cardDate && values.dateShort) cardDate.textContent = values.dateShort;
    const mapLink = $('#map-link');
    if (mapLink && CONFIG.mapsUrl) mapLink.href = CONFIG.mapsUrl;
  }

  /* ------------------------------------------------------------------ *
   * 2. Atmosphere: snow, stars, bokeh, golden dust
   * ------------------------------------------------------------------ */
  const scaled = (n) => Math.round(n * (compact.matches ? 0.65 : 1));

  function fill(host, count, make) {
    const frag = doc.createDocumentFragment();
    for (let i = 0; i < count; i++) frag.append(make(i));
    host.append(frag);
  }
  const el = (tag, cls, css) => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    node.style.cssText = css;
    return node;
  };

  function buildSnow() {
    $$('.snow[data-snow]').forEach((host) => {
      fill(host, scaled(+host.dataset.snow || 30), () => {
        const depth = Math.random();
        const size = 2.5 + depth * depth * 9;
        const fall = 15 - depth * 8;
        return el('i', 'flake',
          `--x:${rand(0, 100).toFixed(1)}%;--s:${size.toFixed(1)}px;--o:${(0.35 + depth * 0.55).toFixed(2)};` +
          `--t:${fall.toFixed(1)}s;--dl:-${rand(0, fall).toFixed(1)}s;--sw:${rand(3, 6.5).toFixed(1)}s;--dx:${rand(10, 32).toFixed(0)}px`);
      });
    });
  }

  function buildStars() {
    $$('[data-stars]').forEach((host) => {
      fill(host, scaled(+host.dataset.stars || 40), () => {
        const sparkle = Math.random() < 0.14;
        const size = sparkle ? rand(8, 15) : rand(1, 2.6);
        const node = el('i', sparkle ? 'sparkle' : '',
          `--x:${rand(0, 100).toFixed(1)}%;--y:${rand(0, 100).toFixed(1)}%;--s:${size.toFixed(1)}px;` +
          `--o:${rand(0.45, 1).toFixed(2)};--t:${rand(2.6, 7).toFixed(1)}s;--dl:-${rand(0, 7).toFixed(1)}s`);
        return node;
      });
    });
  }

  function buildBokeh() {
    $$('[data-bokeh]').forEach((host) => {
      fill(host, scaled(+host.dataset.bokeh || 14), () =>
        el('i', '', `--x:${rand(-4, 100).toFixed(1)}%;--y:${rand(0, 100).toFixed(1)}%;--s:${rand(36, 130).toFixed(0)}px;` +
          `--t:${rand(7, 14).toFixed(1)}s;--dl:-${rand(0, 10).toFixed(1)}s`));
    });
  }

  function buildDust() {
    $$('[data-dust]').forEach((host) => {
      fill(host, scaled(+host.dataset.dust || 20), () => {
        const t = rand(10, 22);
        return el('i', '',
          `--x:${rand(0, 100).toFixed(1)}%;--y:${rand(4, 46).toFixed(1)}%;--s:${rand(2, 4.2).toFixed(1)}px;` +
          `--t:${t.toFixed(1)}s;--dl:-${rand(0, t).toFixed(1)}s;--dx:${rand(-36, 36).toFixed(0)}px`);
      });
    });
  }

  /* ------------------------------------------------------------------ *
   * 3. Fairy lights (SVG, rebuilt when the width changes)
   * ------------------------------------------------------------------ */
  const BULB_COLORS = ['#FFC978', '#FFE9C2', '#FF9E7A', '#FFD98E'];
  let lightsId = 0;

  function drawLights(host) {
    const w = Math.round(host.clientWidth);
    const h = Math.round(host.clientHeight);
    if (!w || !h) return;
    if (host._lightsWidth && Math.abs(host._lightsWidth - w) < 24) return;
    host._lightsWidth = w;

    const id = `lg${lightsId++}`;
    const swags = Math.max(2, Math.round(w / 190));
    const sw = w / swags;
    const sag = Math.min(h * 0.5, sw * 0.18);
    const y0 = 6;
    let wire = `M0 ${y0}`;
    let bulbs = '';
    for (let i = 0; i < swags; i++) {
      const x0 = i * sw, x1 = x0 + sw, cx = x0 + sw / 2;
      wire += `Q${cx.toFixed(1)} ${(y0 + sag * 2).toFixed(1)} ${x1.toFixed(1)} ${y0}`;
      const n = Math.max(3, Math.round(sw / 40));
      for (let j = 0; j < n; j++) {
        const t = (j + 0.5) / n;
        const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
        const y = y0 + 4 * sag * t * (1 - t);
        const k = (i * 3 + j) % BULB_COLORS.length;
        bulbs +=
          `<g class="bulb" style="--t:${rand(1.6, 3.8).toFixed(1)}s;--dl:-${rand(0, 3.5).toFixed(1)}s" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})">` +
          `<circle cy="11" r="12" fill="url(#${id}-${k})"/><rect x="-2" y="-1" width="4" height="6" rx="1" fill="#14221b"/>` +
          `<ellipse cy="10" rx="3.6" ry="5.4" fill="${BULB_COLORS[k]}"/><ellipse cx="-1" cy="8.4" rx="1" ry="1.8" fill="#fff" opacity=".75"/></g>`;
      }
    }
    const grads = BULB_COLORS.map((c, k) =>
      `<radialGradient id="${id}-${k}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('');
    host.innerHTML =
      `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><defs>${grads}</defs>` +
      `<path d="${wire}" fill="none" stroke="#0a1812" stroke-width="1.8" stroke-linecap="round"/>${bulbs}</svg>`;
  }

  function initLights() {
    const hosts = $$('[data-lights]');
    hosts.forEach(drawLights);
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver((entries) => entries.forEach((e) => drawLights(e.target)));
      hosts.forEach((h) => ro.observe(h));
    } else {
      window.addEventListener('resize', () => hosts.forEach(drawLights));
    }
  }

  // x%, y%, colour index — positions of the bulbs on the garlands of scene.svg
  const TREE_LIGHTS = [[44.3,22.5,1],[47.2,23.9,2],[50,24.3,0],[52.8,23.9,1],[55.7,22.5,2],[40.6,35.8,1],[44.4,37.1,2],[48.1,37.8,0],[51.9,37.8,1],[55.6,37.1,2],[59.4,35.8,0],[36.7,50.6,1],[41.1,51.9,2],[45.6,52.7,0],[50,53,1],[54.4,52.7,2],[58.9,51.9,0],[63.3,50.6,1],[32.6,66.4,1],[37.5,67.6,2],[42.5,68.5,0],[47.5,68.9,1],[52.5,68.9,2],[57.5,68.5,0],[62.5,67.6,1],[67.4,66.4,2]];
  const TREE_COLORS = ['#FFC978', '#FFF1CF', '#FF8F78'];

  function buildTreeLights() {
    const host = $('[data-tree-lights]');
    if (!host) return;
    fill(host, TREE_LIGHTS.length, (i) => {
      const [x, y, c] = TREE_LIGHTS[i];
      return el('i', '', `left:${x}%;top:${y}%;--c:${TREE_COLORS[c]};--t:${rand(1.4, 3.4).toFixed(1)}s;--dl:-${rand(0, 3).toFixed(1)}s`);
    });
  }

  /* ------------------------------------------------------------------ *
   * 4. Scroll reveal, offscreen pausing, gentle parallax
   * ------------------------------------------------------------------ */
  let revealStarted = false;
  function startReveals() {
    if (revealStarted) return;
    revealStarted = true;
    const items = $$('[data-reveal]');
    if (!('IntersectionObserver' in window) || reducedMotion.matches) {
      items.forEach((n) => n.classList.add('in'));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    items.forEach((n) => io.observe(n));
  }

  function initOffscreenPause() {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => e.target.classList.toggle('is-offscreen', !e.isIntersecting));
    }, { rootMargin: '120px 0px' });
    $$('[data-pause-offscreen]').forEach((n) => io.observe(n));
  }

  function initParallax() {
    const hero = $('.hero');
    const layers = $$('.hero [data-depth]').map((node) => ({ node, depth: parseFloat(node.dataset.depth) || 0 }));
    if (!hero || !layers.length) return;
    const fine = window.matchMedia('(min-width: 900px) and (hover: hover) and (pointer: fine)');
    let enabled = false, visible = true, queued = false;

    const apply = () => {
      queued = false;
      const y = Math.min(window.scrollY, hero.offsetHeight * 1.05);
      layers.forEach(({ node, depth }) => { node.style.transform = `translate3d(0, ${(y * depth).toFixed(1)}px, 0)`; });
    };
    const onScroll = () => {
      if (!enabled || !visible || queued) return;
      queued = true;
      requestAnimationFrame(apply);
    };
    const sync = () => {
      const next = fine.matches && !reducedMotion.matches;
      if (next === enabled) return;
      enabled = next;
      if (enabled) apply(); else layers.forEach(({ node }) => { node.style.transform = ''; });
    };

    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }).observe(hero);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    fine.addEventListener?.('change', sync);
    reducedMotion.addEventListener?.('change', sync);
    sync();
  }

  /* ------------------------------------------------------------------ *
   * 5. Countdown
   * ------------------------------------------------------------------ */
  function initCountdown() {
    const target = Date.parse(CONFIG.eventStart);
    const clock = $('#clock');
    const finale = $('#finale');
    if (!clock) return;
    if (Number.isNaN(target)) { clock.hidden = true; return; }

    const nodes = {
      days: $('#cd-days'), hours: $('#cd-hours'), minutes: $('#cd-minutes'), seconds: $('#cd-seconds'),
    };
    const last = {};
    const set = (key, value) => {
      const text = String(value).padStart(2, '0');
      if (last[key] === text) return;
      const first = last[key] === undefined;
      last[key] = text;
      nodes[key].textContent = text;
      if (!first && !reducedMotion.matches && nodes[key].animate) {
        nodes[key].animate(
          [{ opacity: 0, transform: 'translateY(35%)' }, { opacity: 1, transform: 'none' }],
          { duration: 420, easing: 'cubic-bezier(.22,.7,.2,1)' });
      }
    };

    const tick = () => {
      const total = Math.max(0, Math.floor((target - Date.now()) / 1000));
      if (total === 0) {
        clock.hidden = true;
        finale.hidden = false;
        return;
      }
      set('days', Math.floor(total / 86400));
      set('hours', Math.floor(total / 3600) % 24);
      set('minutes', Math.floor(total / 60) % 60);
      set('seconds', total % 60);
      setTimeout(tick, 1000 - (Date.now() % 1000) + 8);
    };
    tick();
  }

  /* ------------------------------------------------------------------ *
   * 6. Add to Calendar (.ics)
   * ------------------------------------------------------------------ */
  const icsEscape = (s) => String(s).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const icsFold = (line) => {
    const parts = [];
    let rest = line;
    while (rest.length > 74) { parts.push(rest.slice(0, 74)); rest = ' ' + rest.slice(74); }
    parts.push(rest);
    return parts.join('\r\n');
  };
  const icsStamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

  function buildICS() {
    const start = new Date(CONFIG.eventStart);
    const end = new Date(start.getTime() + CONFIG.calendarDurationHours * 3600 * 1000);
    const details = [CONFIG.timeLabel];
    if (CONFIG.landmark) details.push(`Landmark: ${CONFIG.landmark}`);
    if (CONFIG.mapsUrl) details.push(`Google Maps: ${CONFIG.mapsUrl}`);

    // Times are written in UTC (the instant is exact: 8 PM IST = 14:30 UTC),
    // so every calendar app converts them to the guest's own time zone.
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Christmas Eve Invitation//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
      `X-WR-TIMEZONE:${CONFIG.timeZone}`,
      'BEGIN:VEVENT',
      `UID:${icsStamp(start)}-christmas-eve@christmas-invite`,
      `DTSTAMP:${icsStamp(new Date())}`,
      `DTSTART:${icsStamp(start)}`,
      `DTEND:${icsStamp(end)}`,
      `SUMMARY:${icsEscape(CONFIG.eventTitle)}`,
      `DESCRIPTION:${icsEscape(details.join('\n'))}`,
    ];
    if (!isPlaceholder(CONFIG.venue)) lines.push(`LOCATION:${icsEscape(CONFIG.venue)}`);
    lines.push('END:VEVENT', 'END:VCALENDAR');
    return lines.map(icsFold).join('\r\n') + '\r\n';
  }

  function initCalendar() {
    const button = $('#add-to-calendar');
    const note = $('#cal-note');
    if (!button) return;
    button.addEventListener('click', () => {
      if (Number.isNaN(Date.parse(CONFIG.eventStart))) return;
      const blob = new Blob([buildICS()], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = doc.createElement('a');
      link.href = url;
      link.download = 'christmas-eve-invitation.ics';
      doc.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      if (note) note.textContent = 'Calendar file ready — open it to add the evening.';
    });
  }

  /* ------------------------------------------------------------------ *
   * 7. Envelope opening
   * ------------------------------------------------------------------ */
  let siteRevealed = false;
  function revealSite() {
    if (siteRevealed) return;
    siteRevealed = true;
    root.classList.add('revealed');
    startReveals();
  }

  function initStage() {
    const stage = $('#stage');
    const main = $('#main');
    if (!stage) { revealSite(); return; }

    if (root.classList.contains('intro-seen')) {
      stage.classList.add('is-gone');
      revealSite();
      return;
    }

    const openBtn = $('#open-invite');
    const skipBtn = $('#skip-intro');
    let state = 'idle';

    root.classList.add('is-locked');
    main.setAttribute('inert', '');
    stage.tabIndex = -1;
    stage.focus({ preventScroll: true });

    const remember = () => { try { sessionStorage.setItem(STORAGE_KEY, '1'); } catch (e) { /* private mode */ } };
    const done = () => {
      stage.classList.add('is-gone');
      root.classList.remove('is-locked');
      main.removeAttribute('inert');
      main.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    };
    const open = () => {
      if (state !== 'idle') return;
      state = 'opening';
      remember();
      if (reducedMotion.matches) {
        stage.classList.add('is-leaving');
        revealSite();
        setTimeout(done, 320);
        return;
      }
      stage.classList.add('is-opening');
      setTimeout(() => { stage.classList.add('is-leaving'); revealSite(); }, 1100);
      setTimeout(done, 1900);
    };
    const skip = () => {
      if (state === 'skipping') return;
      const wasIdle = state === 'idle';
      state = 'skipping';
      remember();
      stage.classList.add('is-skipping', 'is-leaving');
      revealSite();
      setTimeout(done, wasIdle ? 380 : 100);
    };

    openBtn.addEventListener('click', open);
    skipBtn.addEventListener('click', skip);
    $('#envelope').addEventListener('click', open);
    stage.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') { skip(); return; }
      if (event.key !== 'Tab') return;
      const focusables = [openBtn, skipBtn];
      const first = focusables[0], lastEl = focusables[focusables.length - 1];
      if (event.shiftKey && doc.activeElement === first) { event.preventDefault(); lastEl.focus(); }
      else if (!event.shiftKey && doc.activeElement === lastEl) { event.preventDefault(); first.focus(); }
    });
  }

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */
  bindConfig();
  buildSnow();
  buildStars();
  buildBokeh();
  buildDust();
  buildTreeLights();
  initLights();
  initCountdown();
  initCalendar();
  initOffscreenPause();
  initParallax();
  initStage();
})();
