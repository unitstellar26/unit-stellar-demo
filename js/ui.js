/* Unit Stellar — reusable UI kit: fields, badges, avatars, modals, confirm dialogs, toasts, hours editor, empty states. */
(function (US) {
  'use strict';
  const { esc } = US;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const on = (root, ev, sel, fn) => root.addEventListener(ev, e => { const t = e.target.closest(sel); if (t && root.contains(t)) fn(e, t); });

  const ICONS = {
    dashboard: 'M3 13h8V3H3zM13 21h8V11h-8zM3 21h8v-6H3zM13 3v6h8V3z',
    calendar: 'M7 2v3M17 2v3M3 9h18M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
    list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
    services: 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8zM7.5 7.5h.01',
    staff: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8',
    customers: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    clock: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 6v6l4 2',
    globe: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
    settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
    menu: 'M3 6h18M3 12h18M3 18h18', x: 'M18 6 6 18M6 6l12 12', plus: 'M12 5v14M5 12h14',
    left: 'M15 18l-6-6 6-6', right: 'M9 18l6-6-6-6', logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
    copy: 'M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2zM5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1',
    ext: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3', share: 'M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8M16 6l-4-4-4 4M12 2v13',
    edit: 'M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z', trash: 'M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6',
    check: 'M20 6 9 17l-5-5', xcircle: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM15 9l-6 6M9 9l6 6', coin: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM15 9.2a3.5 3.5 0 1 0 0 5.6M7.5 11h6M7.5 13h6', arrowup: 'M12 19V5M5 12l7-7 7 7',
    bell: 'M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0', shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'
  };
  const icon = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n] || ''}"/></svg>`;

  const statusBadge = s => `<span class="badge b-${esc(s)}">${esc(US.STATUSES[s] || s)}</span>`;
  const badge = (text, cls = '') => `<span class="badge ${cls}">${esc(text)}</span>`;
  const avatar = (p, cls = '') => {
    if (!p) return `<span class="avatar ${cls}">?</span>`;
    const img = p.profileImage || p.logo;
    return `<span class="avatar ${cls}" style="background:${esc(p.color || '#555')}" aria-hidden="true">${img ? `<img src="${esc(img)}" alt="">` : esc(US.initials(p.firstName || p.name, p.lastName || (p.name || '').split(' ')[1]))}</span>`;
  };

  // ---- Form fields
  function field(o) {
    const id = o.id || o.name, val = o.value == null ? '' : o.value;
    const req = o.required ? ' <span class="req" aria-hidden="true">*</span>' : '';
    const common = `id="f-${esc(id)}" name="${esc(o.name)}" ${o.required ? 'required aria-required="true"' : ''} ${o.attrs || ''}`;
    let ctl;
    if (o.type === 'select') {
      ctl = `<select class="input" ${common}>${o.placeholder ? `<option value="">${esc(o.placeholder)}</option>` : ''}${(o.options || []).map(op => {
        const [v, l] = Array.isArray(op) ? op : [op, op];
        return `<option value="${esc(v)}" ${String(v) === String(val) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>`;
    } else if (o.type === 'textarea') {
      ctl = `<textarea class="input" ${common} placeholder="${esc(o.placeholder || '')}">${esc(val)}</textarea>`;
    } else {
      ctl = `<input class="input" type="${o.type || 'text'}" ${common} value="${esc(val)}" placeholder="${esc(o.placeholder || '')}" ${o.type === 'email' ? 'autocomplete="email"' : ''}>`;
    }
    return `<div class="field ${o.cls || ''}" data-field="${esc(o.name)}"><label for="f-${esc(id)}">${esc(o.label)}${req}</label>${ctl}${o.hint ? `<span class="hint">${esc(o.hint)}</span>` : ''}<span class="ferr" role="alert"></span></div>`;
  }
  const toggle = (name, label, checked, attrs = '') => `<label class="switch"><input type="checkbox" name="${esc(name)}" ${checked ? 'checked' : ''} ${attrs}><span>${esc(label)}</span></label>`;
  const check = (name, label, checked, value, attrs = '') => `<label class="check"><input type="checkbox" name="${esc(name)}" ${value != null ? `value="${esc(value)}"` : ''} ${checked ? 'checked' : ''} ${attrs}><span>${label}</span></label>`;

  function formData(form) {
    const o = {};
    for (const el of form.elements) {
      if (!el.name || el.disabled) continue;
      if (el.type === 'checkbox') {
        if (el.value && el.value !== 'on') { (o[el.name] = o[el.name] || []); if (el.checked) o[el.name].push(el.value); }
        else o[el.name] = el.checked;
      } else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
      else o[el.name] = el.value.trim ? el.value.trim() : el.value;
    }
    return o;
  }
  function showErrors(form, errs) {
    $$('.field', form).forEach(f => { f.classList.remove('err'); const e = $('.ferr', f); if (e) e.textContent = ''; const i = $('.input', f); if (i) i.removeAttribute('aria-invalid'); });
    const keys = Object.keys(errs);
    keys.forEach(k => { const f = $(`[data-field="${k}"]`, form); if (!f) return; f.classList.add('err'); $('.ferr', f).textContent = errs[k]; const i = $('.input', f); if (i) i.setAttribute('aria-invalid', 'true'); });
    if (keys.length) { const first = $(`[data-field="${keys[0]}"] .input`, form); if (first) first.focus(); }
    return keys.length === 0;
  }
  function requireFields(data, map) { const e = {}; Object.entries(map).forEach(([k, label]) => { if (!data[k] && data[k] !== 0) e[k] = `${label} is required.`; }); return e; }

  // ---- Modal
  let modalStack = [];
  function modal(o) {
    const root = $('#modal-root'); const prev = document.activeElement;
    const bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = `<div class="modal ${o.size || ''}" role="dialog" aria-modal="true" aria-labelledby="mt-${modalStack.length}">
      <div class="modal-h"><h2 id="mt-${modalStack.length}">${esc(o.title)}</h2><button class="btn ghost icon" data-close aria-label="Close">${icon('x')}</button></div>
      <div class="modal-b">${o.body || ''}</div>${o.footer ? `<div class="modal-f">${o.footer}</div>` : ''}</div>`;
    root.appendChild(bg);
    const m = { el: bg, close() { bg.remove(); modalStack = modalStack.filter(x => x !== m); document.removeEventListener('keydown', key); if (o.onClose) o.onClose(); if (prev && prev.focus) prev.focus(); },
      setBody(h) { $('.modal-b', bg).innerHTML = h; }, setFooter(h) { $('.modal-f', bg).innerHTML = h; } };
    const key = e => {
      if (modalStack[modalStack.length - 1] !== m) return;
      if (e.key === 'Escape') m.close();
      if (e.key === 'Tab') { const f = $$('button:not([disabled]),input:not([disabled]),select,textarea,a[href],[tabindex="0"]', bg).filter(x => x.offsetParent); if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); } }
    };
    document.addEventListener('keydown', key);
    bg.addEventListener('mousedown', e => { if (e.target === bg) m.close(); });
    on(bg, 'click', '[data-close]', () => m.close());
    modalStack.push(m);
    if (o.onMount) o.onMount(bg, m);
    const first = $('.modal-b .input, .modal-b button, .modal-f .btn.primary', bg) || $('[data-close]', bg);
    setTimeout(() => first && first.focus(), 20);
    return m;
  }
  function confirmDialog(o) {
    return new Promise(res => {
      let done = false;
      const m = modal({ title: o.title || 'Are you sure?', size: 'narrow',
        body: `<p>${o.message || ''}</p>${o.input ? `<div class="field" style="margin-top:14px"><label for="cf-in">${esc(o.input)}</label><input class="input" id="cf-in" placeholder="${esc(o.placeholder || '')}"></div>` : ''}`,
        footer: `<button class="btn" data-close>${esc(o.cancelText || 'Keep it')}</button><button class="btn ${o.danger ? 'danger solid' : 'primary'}" data-ok>${esc(o.confirmText || 'Confirm')}</button>`,
        onMount(el) { on(el, 'click', '[data-ok]', () => { done = true; const v = o.input ? $('#cf-in', el).value.trim() : true; m.close(); res(v === '' && o.input ? '' : v); }); },
        onClose() { if (!done) res(false); } });
    });
  }

  // ---- Toasts
  function toast(msg, type = 'ok') {
    const t = document.createElement('div'); t.className = 'toast ' + (type === 'error' ? 'error' : '');
    t.innerHTML = `<b aria-hidden="true">${type === 'error' ? '!' : '✓'}</b><span>${esc(msg)}</span>`;
    $('#toast-root').appendChild(t); setTimeout(() => t.remove(), type === 'error' ? 5200 : 3200);
  }

  const empty = (title, text, action = '') => `<div class="empty">${mascot('sleepy', 72)}<strong>${esc(title)}</strong>${esc(text || '')}${action ? `<div style="margin-top:14px">${action}</div>` : ''}</div>`;

  // ---- Weekly hours editor (business, staff, onboarding)
  function hoursEditor(container, initial, opts = {}) {
    const state = US.clone(initial);
    const render = () => {
      container.innerHTML = `<div class="hours">${US.DOW_ORDER.map(d => { const h = state[d]; return `<div class="hrow" data-day="${d}">
        <div>${toggle('open', US.dayName(d), h.open, `data-h="open" aria-label="${US.dayName(d)} open"`)}</div>
        <div class="times">${h.open ? `<div class="trange"><input type="time" class="input" data-h="start" value="${h.start}" aria-label="${US.dayName(d)} opening time"><span>to</span><input type="time" class="input" data-h="end" value="${h.end}" aria-label="${US.dayName(d)} closing time">
          <button type="button" class="btn sm ghost" data-h="addbreak">${icon('plus', 14)} Break</button>${opts.copy !== false && d === 1 ? `<button type="button" class="btn sm ghost" data-h="copy">Copy to all open days</button>` : ''}</div>
          ${h.breaks.map((b, i) => `<div class="trange" data-b="${i}"><span class="lbl2">Break</span><input type="time" class="input" data-h="bstart" value="${b.start}" aria-label="Break start"><span>to</span><input type="time" class="input" data-h="bend" value="${b.end}" aria-label="Break end">
            <input class="input" style="width:140px;min-height:38px" data-h="blabel" value="${esc(b.label)}" aria-label="Break label"><button type="button" class="btn sm ghost icon" data-h="delbreak" aria-label="Remove break">${icon('x', 14)}</button></div>`).join('')}`
          : '<span class="closed-lbl">Closed</span>'}</div></div>`; }).join('')}</div>`;
    };
    render();
    const fire = () => opts.onChange && opts.onChange(state);
    container.addEventListener('change', e => {
      const t = e.target, row = t.closest('[data-day]'); if (!row) return; const d = row.dataset.day, h = state[d], k = t.dataset.h;
      if (k === 'open') { h.open = t.checked; render(); }
      else if (k === 'start' || k === 'end') h[k] = t.value;
      else if (k && k.startsWith('b')) { const i = t.closest('[data-b]').dataset.b; const key = { bstart: 'start', bend: 'end', blabel: 'label' }[k]; h.breaks[i][key] = t.value; }
      fire();
    });
    container.addEventListener('click', e => {
      const t = e.target.closest('[data-h]'); if (!t || t.tagName !== 'BUTTON') return;
      const row = t.closest('[data-day]'); const d = row.dataset.day, h = state[d];
      if (t.dataset.h === 'addbreak') h.breaks.push({ start: '13:00', end: '13:30', label: 'Lunch' });
      if (t.dataset.h === 'delbreak') h.breaks.splice(+t.closest('[data-b]').dataset.b, 1);
      if (t.dataset.h === 'copy') { for (let x = 0; x < 7; x++) if (x !== 1 && state[x].open) Object.assign(state[x], { start: h.start, end: h.end, breaks: US.clone(h.breaks) }); toast('Monday hours copied to all open days'); }
      render(); fire();
    });
    return {
      get: () => US.clone(state),
      validate() {
        for (const d of Object.keys(state)) { const h = state[d]; if (!h.open) continue;
          if (h.start >= h.end) return `${US.dayName(d)}: closing time must be after opening time.`;
          for (const b of h.breaks) if (b.start >= b.end || b.start < h.start || b.end > h.end) return `${US.dayName(d)}: breaks must sit inside working hours.`; }
        return null;
      }
    };
  }

  // Read an image file, scale it down and return a data URI (stored locally, never uploaded)
  function readImage(file, max = 320) {
    return new Promise((res, rej) => {
      if (!file || !/^image\//.test(file.type)) return rej(new Error('Please choose an image file.'));
      const fr = new FileReader();
      fr.onload = () => { const img = new Image(); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/jpeg', .85)); };
        img.onerror = () => rej(new Error('Could not read that image.')); img.src = fr.result; };
      fr.onerror = () => rej(new Error('Could not read that file.')); fr.readAsDataURL(file);
    });
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text); toast('Copied to clipboard'); }
    catch (e) { modal({ title: 'Copy link', size: 'narrow', body: `<p class="muted small">Copying is blocked here. Select and copy the link below.</p><input class="input" style="margin-top:10px" value="${esc(text)}" onfocus="this.select()" readonly>` }); }
  }

  // ---- Playful layer: category icons, the "Stella" star mascot, confetti
  const CAT_ICONS = {
    scissors: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4 8.1 15.9M14.5 14.5 20 20M8.1 8.1 12 12',
    polish: 'M10 2h4v5h-4zM8 7h8l-1 14H9z', sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',
    wrench: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z',
    car: 'M3 17v-5l2-5h14l2 5v5zM3 12h18M7 17v2M17 17v2', heart: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8zM7 12h3l1.5-3 2 5 1.5-2h2',
    leaf: 'M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10zM2 21c0-3 1.9-5.4 5.1-6',
    dumbbell: 'M6 6v12M18 6v12M3 9v6M21 9v6M6 12h12', book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM20 17v4H6.5A2.5 2.5 0 0 1 4 19.5',
    briefcase: 'M3 7h18v13H3zM16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M3 13h18', tyre: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z'
  };
  const FUN = ['#ff4d6d', '#ffb020', '#1fbf9f', '#4f86ff', '#9a6bff', '#ff7a45'];
  function catKind(cat) {
    const c = String(cat || '').toLowerCase();
    if (/hair|barber|colour|color|cut/.test(c)) return 'scissors'; if (/nail/.test(c)) return 'polish'; if (/skin|beauty|facial/.test(c)) return 'sparkle';
    if (/tyre|tire/.test(c)) return 'tyre'; if (/maint|repair|auto/.test(c)) return 'wrench'; if (/detail|wash|valet/.test(c)) return 'car';
    if (/consult|treat|follow|health|dental|care/.test(c)) return 'heart'; if (/massage|therapy|well|spa/.test(c)) return 'leaf';
    if (/train|class|fitness|assess|yoga/.test(c)) return 'dumbbell'; if (/lesson|tutor|exam|educ/.test(c)) return 'book';
    if (/meet|review|legal|profession/.test(c)) return 'briefcase'; return 'sparkle';
  }
  const hashColor = s => { let h = 0; for (const ch of String(s)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return FUN[h % FUN.length]; };
  const catIcon = (cat, color, size = 44) => { const c = color || hashColor(cat); return `<span class="cico" style="--ci:${esc(c)};width:${size}px;height:${size}px" aria-hidden="true"><svg width="${Math.round(size * .5)}" height="${Math.round(size * .5)}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${CAT_ICONS[catKind(cat)]}"/></svg></span>`; };

  function starPath(cx, cy, R, r) { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r : R; d += (i ? 'L' : 'M') + (cx + rad * Math.cos(a)).toFixed(1) + ' ' + (cy + rad * Math.sin(a)).toFixed(1); } return d + 'Z'; }
  const STAR = starPath(50, 54, 42, 22);
  function mascot(mood = 'happy', size = 96, color = '#ff4d6d') {
    const eyes = mood === 'sleepy' ? '<path d="M38 52q4 4 8 0M54 52q4 4 8 0" stroke="#1d1638" stroke-width="3" fill="none" stroke-linecap="round"/>'
      : '<ellipse cx="42" cy="51" rx="3.6" ry="4.6" fill="#1d1638"/><ellipse cx="58" cy="51" rx="3.6" ry="4.6" fill="#1d1638"/><circle cx="43.3" cy="49.4" r="1.2" fill="#fff"/><circle cx="59.3" cy="49.4" r="1.2" fill="#fff"/>';
    const mouth = mood === 'sleepy' ? '<path d="M46 63q4 2 8 0" stroke="#1d1638" stroke-width="3" fill="none" stroke-linecap="round"/>' : mood === 'cheer' ? '<path d="M42 60q8 11 16 0z" fill="#1d1638"/><path d="M45 63q5 4 10 0" fill="#ff8fa3"/>' : '<path d="M43 61q7 7 14 0" stroke="#1d1638" stroke-width="3.2" fill="none" stroke-linecap="round"/>';
    return `<svg class="mascot m-${mood}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><path d="${STAR}" transform="translate(3 4)" fill="rgba(0,0,0,.12)"/><path d="${STAR}" fill="${color}" stroke="${color}" stroke-width="9" stroke-linejoin="round"/><path d="M30 36 L36 30" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>${eyes}<ellipse cx="34" cy="60" rx="5" ry="3" fill="#fff" opacity=".35"/><ellipse cx="66" cy="60" rx="5" ry="3" fill="#fff" opacity=".35"/>${mouth}${mood === 'sleepy' ? '<text x="70" y="26" font-size="14" font-weight="900" fill="#9a6bff" font-family="Nunito,sans-serif">z</text><text x="80" y="16" font-size="10" font-weight="900" fill="#9a6bff" font-family="Nunito,sans-serif">z</text>' : ''}</svg>`;
  }
  function confetti(colors) {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div'); box.className = 'confetti'; box.setAttribute('aria-hidden', 'true');
    const cs = colors || FUN;
    box.innerHTML = Array.from({ length: 80 }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${cs[i % cs.length]};width:${6 + Math.random() * 7}px;height:${8 + Math.random() * 10}px;border-radius:${Math.random() < .3 ? '50%' : '2px'};animation-delay:${Math.random() * .5}s;animation-duration:${1.8 + Math.random() * 1.6}s;--dx:${(Math.random() - .5) * 220}px;--rot:${360 + Math.random() * 720}deg"></i>`).join('');
    document.body.appendChild(box); setTimeout(() => box.remove(), 4200);
  }

  const langSwitch = (cls = '') => { const l = US.i18n ? US.i18n.lang : 'en'; return `<div class="langsw ${cls}" role="group" aria-label="Language / Γλώσσα" data-notr><button type="button" data-lang="en" aria-pressed="${l === 'en'}" title="English">EN</button><button type="button" data-lang="el" aria-pressed="${l === 'el'}" title="Ελληνικά">ΕΛ</button></div>`; };
  US.ui = { $, $$, on, icon, langSwitch, catIcon, catKind, hashColor, mascot, confetti, FUN, statusBadge, badge, avatar, field, toggle, check, formData, showErrors, requireFields, modal, confirm: confirmDialog, toast, empty, hoursEditor, readImage, copyText };
})(window.US);
