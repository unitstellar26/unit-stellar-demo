/* Unit Stellar — customer-facing booking experience (booking.unitstellar.com/{slug}, simulated via #book-{slug}). */
(function (US) {
  'use strict';
  const { esc, store, ui, D, T, engine, api } = US;
  const { $, $$, on, icon, field } = ui;
  let pb = null; // booking flow state

  const coverCss = b => { const c = b.page.cover || 'solid'; return c.startsWith('img:') ? `center/cover no-repeat url('${c.slice(4)}')` : (US.COVERS[c] || US.COVERS.solid)(b.page.brandColor); };
  const bookable = b => store.list('services', { businessId: b.id }).filter(s => !s.deleted && s.status === 'active' && s.onlineBookingEnabled && !(b.page.hiddenServiceIds || []).includes(s.id) && engine.providers(s.id).length);
  const logoHtml = b => `<div class="pub-logo" style="background:${esc(b.page.brandColor)}">${b.logo ? `<img src="${esc(b.logo)}" alt="${esc(b.name)} logo">` : esc(US.initials(b.name, b.name.split(' ')[1]))}</div>`;
  const hoursTable = b => `<table class="pub-hours"><tbody>${US.DOW_ORDER.map(d => { const h = b.openingHours[d]; return `<tr class="${D.dow(D.today()) === d ? 'today' : ''}"><td>${US.dayName(d)}</td><td>${h.open ? `${h.start}–${h.end}` : 'Closed'}</td></tr>`; }).join('')}</tbody></table>`;
  const ext = (url, label) => url ? `<a href="${esc(/^https?:/.test(url) ? url : 'https://' + url)}" target="_blank" rel="noopener">${esc(label)}</a>` : '';

  // Compact preview used inside the dashboard's booking-page settings
  function preview(b) {
    const svcs = bookable(b).slice(0, 4);
    return `<div class="pub" style="--b:${esc(b.page.brandColor)};min-height:0"><div class="pub-cover" style="height:110px;background:${coverCss(b)}"></div>
      <div style="padding:0 16px 16px"><div style="margin-top:-36px;transform:scale(.75);transform-origin:left bottom">${logoHtml(b)}</div><h2 style="font-size:22px;margin-top:4px">${esc(b.name)}</h2><p class="small muted">${esc(b.category)} · ${esc(b.city || '')}</p>
      <p class="small" style="margin-top:8px">${esc((b.description || '').slice(0, 140))}</p>
      <ul class="svc-list" style="margin-top:14px">${svcs.map(s => `<li class="svc">${ui.catIcon(s.category, null, 36)}<div><h3 style="font-size:15px">${esc(s.name)}</h3><p class="meta" style="margin-top:4px"><span class="pill">${T.dur(s.duration)}</span><span class="pill price">${US.money(s.price, s.currency)}</span></p></div><span class="btn sm brand">Book</span></li>`).join('') || '<li class="small muted" style="padding:10px 0">No services bookable online.</li>'}</ul></div></div>`;
  }

  function frame(app, b, inner) {
    const s = store.session, mine = s && s.businessId === b.id;
    app.innerHTML = `<div class="pub" style="--b:${esc(b.page.brandColor)}"><div class="pub-bar">${icon('globe', 15)} <code>booking.unitstellar.com/${esc(b.slug)}</code><span>· customer view (simulated URL)</span>
      <span style="margin-left:auto" class="row">${ui.langSwitch()}${mine ? `<a class="btn sm" href="#booking-page">Edit page</a><a class="btn sm" href="#dashboard">Back to dashboard</a>` : s ? '<a class="btn sm" href="#dashboard">Dashboard</a>' : '<a class="btn sm" href="#login">Business log in</a>'}</span></div>${inner}
      <footer class="pub-foot">Bookings powered by <b>✦ Unit Stellar</b> · fictional demo business</footer></div>`;
  }

  US.pages.public = { bare: true, title: 'Book online', render(app, params) {
    const b = store.businessBySlug(params.slug);
    if (!b) { app.innerHTML = `<div class="boot"><div style="text-align:center">${ui.mascot('sleepy', 110)}<h1 style="margin-top:12px">Booking page not found</h1><p class="muted" style="margin:10px 0 18px">booking.unitstellar.com/${esc(params.slug)} does not exist.</p><a class="btn" href="#login">Go to Unit Stellar</a></div></div>`; return; }
    if (!pb || pb.slug !== b.slug) { pb = { slug: b.slug, view: 'home' }; US.i18n.suggest(b.language === 'Greek' ? 'el' : 'en'); }
    document.title = b.name + ' · Book online';
    ({ home: home, book: book, done: done, manage: manage })[pb.view](app, b);
  } };
  const go = (patch) => { Object.assign(pb, patch); US.app.refresh(); window.scrollTo(0, 0); };

  // ---------- Business page ----------
  function home(app, b) {
    const block = engine.publicBlockReason(b);
    const svcs = bookable(b), cats = Array.from(new Set(b.serviceCategories.concat(svcs.map(s => s.category)))).filter(c => svcs.some(s => s.category === c));
    const staff = store.list('staff', { businessId: b.id }).filter(s => s.status === 'active');
    frame(app, b, `<div class="pub-cover" style="background:${coverCss(b)}" role="img" aria-label="Cover"></div>
      <div class="pub-head"><div class="pub-id">${logoHtml(b)}<h1>${esc(b.name)}</h1><p class="cat">${esc(b.category)}${b.city ? ' · ' + esc(b.city) : ''}${b.remote ? ' · Online sessions available' : ''}</p>${b.description ? `<p class="desc">${esc(b.description)}</p>` : ''}
        ${block ? '' : `<div class="row" style="margin-top:20px"><button class="btn brand" data-act="start" style="min-height:48px;padding:0 24px;font-size:16px">Book appointment</button><button class="btn" data-act="manage">Manage a booking</button></div>`}</div><div></div></div>
      ${block ? `<div class="pub-msg"><div class="notice ${b.status === 'closed' ? 'bad' : 'warn'}"><span><b>${b.status === 'closed' ? 'Closed' : 'Not taking online bookings right now.'}</b> ${esc(block)}${b.phone ? ` Call ${esc(b.phone)}.` : ''}</span></div></div>` : ''}
      <div class="pub-main"><div>
        <h2 style="margin-bottom:12px">Services</h2>
        ${svcs.length ? cats.map(c => `<h3 class="muted" style="margin:22px 0 6px;font-size:14px">${esc(c)}</h3><ul class="svc-list">${svcs.filter(s => s.category === c).map(s => `<li class="svc">${s.image ? `<img class="svc-img" src="${esc(s.image)}" alt="">` : ui.catIcon(s.category)}<div><h3>${esc(s.name)}</h3>${s.description ? `<p>${esc(s.description)}</p>` : ''}<p class="meta"><span class="pill">${T.dur(s.duration)}</span><span class="pill price">${US.money(s.price, s.currency)}</span></p></div>
          ${block ? '' : `<button class="btn brand" data-svc="${s.id}" aria-label="Book ${esc(s.name)}">Book</button>`}</li>`).join('')}</ul>`).join('') : '<p class="muted">No services are available to book online at the moment.</p>'}
        ${b.page.showStaff && staff.length > 1 ? `<h2 style="margin:36px 0 12px">Our team</h2><div class="row" style="gap:18px">${staff.map(s => `<div class="row" style="gap:10px">${ui.avatar(s, 'lg')}<span><b>${esc(US.fullName(s))}</b><br><span class="small muted">${esc(s.jobTitle || '')}</span></span></div>`).join('')}</div>` : ''}
      </div>
      <aside class="pub-side"><div class="card stack-md"><div><h3>Opening hours</h3><div style="margin-top:8px">${hoursTable(b)}</div></div>
        ${b.address ? `<div><h3>Location</h3><p class="small" style="margin-top:6px">${esc(b.address)}<br>${esc([b.postalCode, b.city].filter(Boolean).join(' '))}${b.country ? ', ' + esc(b.country) : ''}</p>${b.locationDesc ? `<p class="small muted" style="margin-top:6px">${esc(b.locationDesc)}</p>` : ''}</div>` : ''}
        <div><h3>Contact</h3><p class="small" style="margin-top:6px">${b.phone ? `${esc(b.phone)}<br>` : ''}${b.email ? `${esc(b.email)}<br>` : ''}</p><p class="small row" style="margin-top:6px;gap:12px">${ext(b.website, 'Website')}${ext(b.social.instagram, 'Instagram')}${ext(b.social.facebook, 'Facebook')}</p></div></div></aside></div>`);
    on(app, 'click', '[data-act="start"]', () => go({ view: 'book', step: 0, serviceId: null, staffId: 'any', date: null, time: null, details: {}, answers: {}, notes: '' }));
    on(app, 'click', '[data-svc]', (e, t) => { pb.view = 'book'; pb.details = {}; pb.answers = {}; pb.notes = ''; pickService(b, t.dataset.svc); });
    on(app, 'click', '[data-act="manage"]', () => go({ view: 'manage', found: null }));
  }

  const needsStaffStep = (b, sid) => b.bookingSettings.staffSelection && engine.providers(sid).length > 1;
  function firstDate(sid, staffId) { for (let i = 0; i <= 120; i++) { const d = D.add(D.today(), i); if (engine.slots({ serviceId: sid, staffId, date: d, customer: true }).length) return d; } return D.today(); }
  function pickService(b, sid) {
    const steps = needsStaffStep(b, sid);
    const staffId = steps ? null : 'any';
    const pv = engine.providers(sid); const only = pv.length === 1 ? pv[0].id : 'any';
    go({ serviceId: sid, staffId: steps ? null : only, step: steps ? 1 : 2, date: steps ? null : firstDate(sid, only), time: null });
  }

  // ---------- Booking steps ----------
  function book(app, b) {
    const block = engine.publicBlockReason(b); if (block) return go({ view: 'home' });
    const s = pb.serviceId && store.get('services', pb.serviceId);
    const staffStep = s && needsStaffStep(b, s.id);
    const labels = ['Service', 'Staff', 'Date and time', 'Your details', 'Review'];
    const steps = [0, 1, 2, 3, 4].filter(i => i !== 1 || staffStep !== false);
    const backTo = { 1: 0, 2: staffStep ? 1 : 0, 3: 2, 4: 3 }[pb.step];
    let body = '';
    const head = `<div class="bk-head"><button class="btn ghost icon" data-back aria-label="Back">${icon('left')}</button><div style="flex:1;min-width:0"><b>${esc(b.name)}</b><br><span class="small muted">Step ${steps.indexOf(pb.step) + 1} of ${steps.length} · ${labels[pb.step]}</span></div><button class="btn sm ghost" data-act="exit">Cancel</button></div>
      <ol class="bk-steps" aria-hidden="true">${steps.map((i, k) => `<li class="${i < pb.step ? 'done' : i === pb.step ? 'cur' : ''}"><span class="dot">${i < pb.step ? '✓' : k + 1}</span><span class="lb">${labels[i]}</span></li>`).join('')}</ol>`;

    if (pb.step === 0) {
      const svcs = bookable(b), cats = Array.from(new Set(svcs.map(x => x.category)));
      body = `<h1 style="font-size:28px;margin-bottom:16px">Choose a service</h1>${cats.map(c => `<h3 class="muted" style="margin:18px 0 8px;font-size:14px">${esc(c)}</h3>${svcs.filter(x => x.category === c).map(x => `<button class="choice" data-svc="${x.id}" aria-pressed="${x.id === pb.serviceId}">${ui.catIcon(x.category, null, 40)}<span class="grow"><b>${esc(x.name)}</b><small>${esc(x.description || '')}</small><small>${T.dur(x.duration)}</small></span><span class="price">${US.money(x.price, x.currency)}</span></button>`).join('')}`).join('')}`;
    } else if (pb.step === 1) {
      const pv = engine.providers(s.id);
      body = `<h1 style="font-size:28px;margin-bottom:6px">Who would you like?</h1><p class="muted" style="margin-bottom:16px">${esc(s.name)} · ${T.dur(s.duration)}</p>
        <button class="choice" data-staff="any" aria-pressed="${pb.staffId === 'any'}"><span class="avatar" style="background:var(--b)">✦</span><span class="grow"><b>Any available staff member</b><small>Most available times</small></span></button>
        ${pv.map(x => `<button class="choice" data-staff="${x.id}" aria-pressed="${pb.staffId === x.id}">${b.page.showStaff ? ui.avatar(x) : ui.avatar({ firstName: x.firstName, color: '#777' })}<span class="grow"><b>${esc(US.fullName(x))}</b><small>${esc(x.jobTitle || '')}</small></span></button>`).join('')}`;
    } else if (pb.step === 2) {
      if (!pb.date) pb.date = firstDate(s.id, pb.staffId);
      if (!pb.month) pb.month = D.startOfMonth(pb.date);
      const r = engine.rulesFor(s), last = D.add(D.today(), r.maxAdvance);
      const m0 = pb.month, days = D.range(D.startOfWeek(m0), D.add(D.startOfWeek(m0), 41));
      const slots = engine.slots({ serviceId: s.id, staffId: pb.staffId, date: pb.date, customer: true });
      const sf = pb.staffId !== 'any' ? store.get('staff', pb.staffId) : null;
      body = `<h1 style="font-size:28px;margin-bottom:6px">Pick a date and time</h1><p class="muted" style="margin-bottom:16px">${esc(s.name)} · ${T.dur(s.duration)}${sf ? ' with ' + esc(sf.firstName) : ''} · times in ${esc(b.timezone)}</p>
        <div class="dt-wrap"><div class="dp"><div class="dp-h"><button class="btn icon sm" data-mon="-1" aria-label="Previous month" ${m0 <= D.startOfMonth(D.today()) ? 'disabled' : ''}>${icon('left', 16)}</button><b>${esc(D.month(m0))}</b><button class="btn icon sm" data-mon="1" aria-label="Next month" ${D.addMonths(m0, 1) > last ? 'disabled' : ''}>${icon('right', 16)}</button></div>
          <div class="dp-g">${[0, 1, 2, 3, 4, 5, 6].map(i => `<span class="dw" aria-hidden="true">${US.dowShort(i, 'narrow')}</span>`).join('')}${days.map(d => {
            if (d.slice(0, 7) !== m0.slice(0, 7)) return '<span></span>';
            const ok = d >= D.today() && d <= last && engine.slots({ serviceId: s.id, staffId: pb.staffId, date: d, customer: true }).length > 0;
            return `<button ${ok ? '' : 'disabled'} class="${ok ? 'av' : ''} ${d === pb.date ? 'sel' : ''} ${d === D.today() ? 'tod' : ''}" data-date="${d}" aria-label="${esc(D.long(d))}${ok ? '' : ', unavailable'}" aria-pressed="${d === pb.date}">${D.parse(d).getDate()}</button>`; }).join('')}</div>
          <p class="small muted" style="margin-top:10px">Bookable up to ${r.maxAdvance} days ahead, at least ${r.minNotice} h in advance.</p></div>
          <div><h3 style="margin-bottom:10px">${esc(D.fmt(pb.date, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3>
            ${slots.length ? `<div class="slots">${slots.map(x => `<button data-time="${x.time}" aria-pressed="${x.time === pb.time}">${x.time}</button>`).join('')}</div>` : '<p class="muted">No free times on this day. Pick another date.</p>'}</div></div>
        <div class="row" style="justify-content:flex-end;margin-top:22px"><button class="btn brand" data-next ${pb.time ? '' : 'disabled'}>Continue</button></div>`;
    } else if (pb.step === 3) {
      const d = pb.details || {}, qs = b.bookingSettings.questions || [];
      body = `<h1 style="font-size:28px;margin-bottom:16px">Your details</h1><form id="cdf" class="stack-md" novalidate>
        <div class="grid2">${field({ name: 'firstName', label: 'First name', value: d.firstName, required: true, attrs: 'autocomplete="given-name"' })}${field({ name: 'lastName', label: 'Last name', value: d.lastName, required: true, attrs: 'autocomplete="family-name"' })}
          ${field({ name: 'email', label: 'Email', type: 'email', value: d.email, required: true })}${field({ name: 'phone', label: 'Phone number', type: 'tel', value: d.phone, required: true, attrs: 'autocomplete="tel"' })}</div>
        ${qs.map(q => field({ name: 'q_' + q.id, label: q.label, type: q.type === 'select' ? 'select' : 'text', options: q.options, placeholder: q.type === 'select' ? 'Choose…' : '', value: pb.answers[q.id], required: q.required })).join('')}
        ${b.bookingSettings.allowNotes ? field({ name: 'notes', label: 'Notes for the business (optional)', type: 'textarea', value: pb.notes, hint: 'Please don’t share medical or other sensitive information here.' }) : ''}
        <p class="small muted">Your details are shared only with ${esc(b.name)} to manage this booking. (Prototype: nothing leaves this browser.)</p>
        <div class="row" style="justify-content:flex-end"><button class="btn brand">Review booking</button></div></form>`;
    } else if (pb.step === 4) {
      const c = pb.details, sf = pb.staffId !== 'any' ? store.get('staff', pb.staffId) : null, bs = b.bookingSettings, qs = (bs.questions || []).filter(q => pb.answers[q.id]);
      const sumRow = (k, v) => `<div class="r"><span>${k}</span><span>${v}</span></div>`;
      body = `<h1 style="font-size:28px;margin-bottom:16px">Review and confirm</h1>
        <div class="summary">${sumRow('Business', esc(b.name))}${sumRow('Service', esc(s.name))}${sumRow('Staff member', sf ? esc(US.fullName(sf)) : 'Any available')}${sumRow('Date', esc(D.long(pb.date)))}${sumRow('Time', `${pb.time}–${T.add(pb.time, s.duration)}`)}${sumRow('Duration', T.dur(s.duration))}${sumRow('Price', `<b>${US.money(s.price, s.currency)}</b>`)}
          ${sumRow('Name', esc(c.firstName + ' ' + c.lastName))}${sumRow('Email', esc(c.email))}${sumRow('Phone', esc(c.phone))}${qs.map(q => sumRow(esc(q.label), esc(pb.answers[q.id]))).join('')}${pb.notes ? sumRow('Notes', esc(pb.notes)) : ''}</div>
        <div class="row" style="margin-top:12px;gap:8px"><button class="btn sm" data-goto="0">Change service</button>${staffStep ? '<button class="btn sm" data-goto="1">Change staff</button>' : ''}<button class="btn sm" data-goto="2">Change time</button><button class="btn sm" data-goto="3">Edit details</button></div>
        ${b.page.instructions ? `<div class="notice" style="margin-top:18px"><span>${esc(b.page.instructions)}</span></div>` : ''}
        <p class="small muted" style="margin-top:14px">${bs.requireApproval ? `${esc(b.name)} reviews each request and will confirm it. ` : ''}Payment at the business. ${bs.allowCancel ? `Free cancellation up to ${bs.cancelDeadlineHours} h before.` : 'Contact the business to cancel.'}</p>
        <div class="notice bad" id="berr" hidden style="margin-top:12px"></div>
        <div class="row" style="justify-content:flex-end;margin-top:20px"><button class="btn brand" data-act="confirm" style="min-height:48px;padding:0 26px">${bs.requireApproval ? 'Request booking' : 'Confirm booking'}</button></div>`;
    }
    frame(app, b, `<div class="bk">${head}${body}</div>`);

    on(app, 'click', '[data-back]', () => pb.step === 0 ? go({ view: 'home' }) : go({ step: backTo }));
    on(app, 'click', '[data-act="exit"]', () => go({ view: 'home' }));
    on(app, 'click', '[data-svc]', (e, t) => pickService(b, t.dataset.svc));
    on(app, 'click', '[data-staff]', (e, t) => { const id = t.dataset.staff; go({ staffId: id, step: 2, date: firstDate(pb.serviceId, id), month: null, time: null }); });
    on(app, 'click', '[data-mon]', (e, t) => go({ month: D.addMonths(pb.month, +t.dataset.mon) }));
    on(app, 'click', '[data-date]', (e, t) => go({ date: t.dataset.date, time: null }));
    on(app, 'click', '[data-time]', (e, t) => { pb.time = t.dataset.time; $$('[data-time]', app).forEach(x => x.setAttribute('aria-pressed', x === t)); $('[data-next]', app).disabled = false; });
    on(app, 'click', '[data-next]', () => go({ step: 3 }));
    on(app, 'click', '[data-goto]', (e, t) => go({ step: +t.dataset.goto }));
    const cdf = $('#cdf', app);
    if (cdf) cdf.addEventListener('submit', e => { e.preventDefault(); const d = ui.formData(cdf);
      const errs = ui.requireFields(d, { firstName: 'First name', lastName: 'Last name', email: 'Email', phone: 'Phone number' });
      if (d.email && !US.isEmail(d.email)) errs.email = 'Enter a valid email, e.g. name@example.com.';
      if (d.phone && d.phone.replace(/\D/g, '').length < 6) errs.phone = 'Enter a valid phone number.';
      (b.bookingSettings.questions || []).forEach(q => { if (q.required && !d['q_' + q.id]) errs['q_' + q.id] = 'Please answer this question.'; });
      if (!ui.showErrors(cdf, errs)) return;
      pb.details = { firstName: d.firstName, lastName: d.lastName, email: d.email, phone: d.phone };
      pb.answers = Object.fromEntries((b.bookingSettings.questions || []).map(q => [q.id, d['q_' + q.id] || '']).filter(x => x[1]));
      pb.notes = d.notes || ''; go({ step: 4 }); });
    on(app, 'click', '[data-act="confirm"]', () => {
      const free = engine.slots({ serviceId: s.id, staffId: pb.staffId, date: pb.date, customer: true }).find(x => x.time === pb.time);
      const err = $('#berr', app);
      if (!free) { err.hidden = false; err.innerHTML = 'Sorry — that time was just taken or is no longer available. <button class="btn sm" data-goto="2">Pick another time</button>'; return; }
      const staffId = pb.staffId === 'any' ? engine.pickStaff(free.staffIds, pb.date) : pb.staffId;
      const { customer } = api.findOrCreateCustomer(b.id, pb.details);
      const r = api.createAppointment({ customerId: customer.id, serviceId: s.id, staffId, date: pb.date, startTime: pb.time, notes: pb.notes, answers: pb.answers }, 'public');
      if (!r.ok) { err.hidden = false; err.textContent = r.error; return; }
      go({ view: 'done', apptId: r.appt.id });
    });
  }

  function apptSummary(b, a) {
    const s = store.get('services', a.serviceId), sf = store.get('staff', a.staffId);
    const row = (k, v) => `<div class="r"><span>${k}</span><span>${v}</span></div>`;
    return `<div class="summary">${row('Service', esc(s ? s.name : ''))}${row('Date', esc(D.long(a.date)))}${row('Time', `${a.startTime}–${a.endTime}`)}${row('Duration', T.dur(a.duration))}${row('With', esc(b.page.showStaff && sf ? US.fullName(sf) : sf ? sf.firstName : ''))}${row('Price', `<b>${US.money(a.price, b.currency)}</b> · pay at the business`)}${row('Address', esc([b.address, b.city].filter(Boolean).join(', ') || '—'))}${row('Status', ui.statusBadge(a.status))}</div>`;
  }

  function done(app, b) {
    const a = store.get('appointments', pb.apptId); if (!a) return go({ view: 'home' });
    const c = store.get('customers', a.customerId);
    frame(app, b, `<div class="bk"><div class="done-wrap"><div class="done-mascot">${ui.mascot('cheer', 120, b.page.brandColor)}</div><span class="badge ${a.status === 'pending' ? 'b-pending' : 'b-completed'}">${a.status === 'pending' ? 'Request sent' : 'Booking confirmed'}</span>
      <h1 style="font-size:clamp(30px,5vw,44px);margin-top:14px">${a.status === 'pending' ? `Thanks, ${esc(c.firstName)}. ${esc(b.name)} will confirm shortly.` : `You’re booked, ${esc(c.firstName)}.`}</h1>
      <p class="muted" style="margin-top:10px">A confirmation would be sent to <b>${esc(c.email)}</b>. (Prototype — no email is sent.)</p>
      <div class="ticket"><div class="ticket-top"><span class="small">Booking reference</span><span class="ref">${esc(a.ref)}</span></div><div class="ticket-body">${apptSummary(b, a)}</div></div>
      <div class="row" style="margin-top:24px"><button class="btn brand" data-act="home">Back to ${esc(b.name)}</button><button class="btn" data-act="manage">Manage this booking</button></div></div></div>`);
    on(app, 'click', '[data-act="home"]', () => go({ view: 'home' }));
    on(app, 'click', '[data-act="manage"]', () => go({ view: 'manage', found: a.id, mStep: null }));
    if (pb.celebrate !== a.id) { pb.celebrate = a.id; setTimeout(() => ui.confetti([b.page.brandColor].concat(ui.FUN)), 120); }
  }

  // ---------- Manage booking (customer self-service) ----------
  function manage(app, b) {
    const a = pb.found && store.get('appointments', pb.found);
    let body;
    if (!a) {
      body = `<h1 style="font-size:28px;margin-bottom:6px">Manage your booking</h1><p class="muted" style="margin-bottom:18px">Enter your booking reference and the email you booked with.</p>
        <form id="mf" class="stack-md" novalidate>${field({ name: 'ref', label: 'Booking reference', placeholder: 'US-XXXXXX', required: true })}${field({ name: 'email', label: 'Email', type: 'email', required: true })}
        <div class="notice bad" id="merr" hidden></div><div class="row" style="justify-content:flex-end"><button class="btn brand">Find booking</button></div></form>`;
    } else if (pb.mStep === 'resched') {
      const s = store.get('services', a.serviceId);
      if (!pb.rdate) pb.rdate = firstDate(s.id, a.staffId);
      if (!pb.rmonth) pb.rmonth = D.startOfMonth(pb.rdate);
      const r = engine.rulesFor(s), last = D.add(D.today(), r.maxAdvance), m0 = pb.rmonth, days = D.range(D.startOfWeek(m0), D.add(D.startOfWeek(m0), 41));
      const opt = d => engine.slots({ serviceId: s.id, staffId: a.staffId, date: d, customer: true, ignoreId: a.id });
      const slots = opt(pb.rdate);
      body = `<h1 style="font-size:28px;margin-bottom:6px">Choose a new time</h1><p class="muted" style="margin-bottom:16px">${esc(s.name)} · currently ${esc(D.fmt(a.date))} at ${a.startTime}</p>
        <div class="dt-wrap"><div class="dp"><div class="dp-h"><button class="btn icon sm" data-rmon="-1" aria-label="Previous month" ${m0 <= D.startOfMonth(D.today()) ? 'disabled' : ''}>${icon('left', 16)}</button><b>${esc(D.month(m0))}</b><button class="btn icon sm" data-rmon="1" aria-label="Next month" ${D.addMonths(m0, 1) > last ? 'disabled' : ''}>${icon('right', 16)}</button></div>
        <div class="dp-g">${[0, 1, 2, 3, 4, 5, 6].map(i => `<span class="dw">${US.dowShort(i, 'narrow')}</span>`).join('')}${days.map(d => { if (d.slice(0, 7) !== m0.slice(0, 7)) return '<span></span>'; const ok = d >= D.today() && d <= last && opt(d).length > 0;
          return `<button ${ok ? '' : 'disabled'} class="${ok ? 'av' : ''} ${d === pb.rdate ? 'sel' : ''}" data-rdate="${d}" aria-label="${esc(D.long(d))}">${D.parse(d).getDate()}</button>`; }).join('')}</div></div>
        <div><h3 style="margin-bottom:10px">${esc(D.fmt(pb.rdate, { weekday: 'long', day: 'numeric', month: 'long' }))}</h3>${slots.length ? `<div class="slots">${slots.map(x => `<button data-rtime="${x.time}">${x.time}</button>`).join('')}</div>` : '<p class="muted">No free times.</p>'}</div></div>
        <div class="row" style="margin-top:20px"><button class="btn" data-act="mback">Back</button></div>`;
    } else {
      const cancelErr = api.customerChangeAllowed(a, 'cancel'), reschErr = api.customerChangeAllowed(a, 'reschedule');
      body = `<h1 style="font-size:28px;margin-bottom:6px">Your booking</h1><p class="muted" style="margin-bottom:16px">Reference <b>${esc(a.ref)}</b></p>${apptSummary(b, a)}
        <div class="row" style="margin-top:20px">${!reschErr ? '<button class="btn brand" data-act="resched">Reschedule</button>' : ''}${!cancelErr ? '<button class="btn danger" data-act="cancel">Cancel booking</button>' : ''}<button class="btn" data-act="home">Back to ${esc(b.name)}</button></div>
        ${cancelErr && reschErr && ['pending', 'confirmed'].includes(a.status) ? `<div class="notice warn" style="margin-top:16px"><span>${esc(cancelErr)}${b.phone ? ' Phone: ' + esc(b.phone) : ''}</span></div>` : ''}`;
    }
    frame(app, b, `<div class="bk"><div class="bk-head"><button class="btn ghost icon" data-act="home" aria-label="Back">${icon('left')}</button><b>${esc(b.name)}</b></div>${body}</div>`);
    on(app, 'click', '[data-act="home"]', () => go({ view: 'home', found: null }));
    const mf = $('#mf', app);
    if (mf) mf.addEventListener('submit', e => { e.preventDefault(); const d = ui.formData(mf);
      if (!ui.showErrors(mf, ui.requireFields(d, { ref: 'Reference', email: 'Email' }))) return;
      const hit = store.list('appointments', { businessId: b.id }).find(x => x.ref.toUpperCase() === d.ref.toUpperCase().trim() && (store.get('customers', x.customerId) || {}).email.toLowerCase() === d.email.toLowerCase());
      if (!hit) { const er = $('#merr', app); er.hidden = false; er.textContent = 'We couldn’t find a booking with that reference and email.'; return; }
      go({ found: hit.id, mStep: null }); });
    on(app, 'click', '[data-act="cancel"]', async () => {
      const reason = await ui.confirm({ title: 'Cancel your booking?', message: `${esc(D.long(a.date))} at ${a.startTime}. This frees the time for someone else.`, input: 'Reason (optional)', confirmText: 'Cancel booking', cancelText: 'Keep booking', danger: true });
      if (reason === false) return; const r = api.setStatus(a.id, 'cancelled', reason || 'Cancelled online by customer'); r.ok ? ui.toast('Your booking has been cancelled') : ui.toast(r.error, 'error'); });
    on(app, 'click', '[data-act="resched"]', () => go({ mStep: 'resched', rdate: null, rmonth: null }));
    on(app, 'click', '[data-act="mback"]', () => go({ mStep: null }));
    on(app, 'click', '[data-rmon]', (e, t) => go({ rmonth: D.addMonths(pb.rmonth, +t.dataset.rmon) }));
    on(app, 'click', '[data-rdate]', (e, t) => go({ rdate: t.dataset.rdate }));
    on(app, 'click', '[data-rtime]', async (e, t) => {
      if (!await ui.confirm({ title: 'Move your booking?', message: `New time: ${esc(D.long(pb.rdate))} at ${t.dataset.rtime}.`, confirmText: 'Move booking', cancelText: 'Go back' })) return;
      const r = api.reschedule(a.id, pb.rdate, t.dataset.rtime); if (!r.ok) return ui.toast(r.error, 'error');
      ui.toast('Your booking has been moved'); go({ mStep: null }); });
  }

  US.pub = { preview };
})(window.US);
