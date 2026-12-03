/* Unit Stellar — public booking page settings, business settings and account settings. */
(function (US) {
  'use strict';
  const { esc, store, ui, D, T } = US;
  const { $, $$, on, icon, field } = ui;
  const publicUrl = b => 'booking.unitstellar.com/' + b.slug;
  const saveBiz = (patch, msg) => { const b = store.currentBusiness(); store.update('businesses', b.id, patch); ui.toast(msg || 'Settings saved'); };
  const mergeBS = patch => Object.assign({}, store.currentBusiness().bookingSettings, patch);

  function shareDialog(biz) {
    const url = 'https://' + publicUrl(biz);
    const msgs = [['WhatsApp', `Book your next appointment with ${biz.name} online: ${url}`], ['Instagram bio', `📅 Book online → ${publicUrl(biz)}`], ['Facebook post', `You can now book ${biz.name} online, 24/7. Pick a service and a time that suits you: ${url}`],
      ['Email', `Hi,\n\nYou can now book with ${biz.name} online at any time:\n${url}\n\nSee you soon!`], ['Website button', `<a href="${url}" style="background:${biz.page.brandColor};color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Book an appointment</a>`]];
    ui.modal({ title: 'Share your booking page', body: `<p class="muted small" style="margin-bottom:14px">Ready-made text for each channel. Copy it and paste it into the app. (Posting is not automated in this prototype.)</p>
      <div class="stack-md">${msgs.map(([ch, t], i) => `<div class="field"><div class="row between"><span class="lbl">${ch}</span><button class="btn sm" data-copy="${i}">${icon('copy', 14)} Copy</button></div><textarea class="input" readonly rows="${ch === 'Email' ? 5 : 2}" aria-label="${ch} message">${esc(t)}</textarea></div>`).join('')}</div>`,
      onMount(el) { on(el, 'click', '[data-copy]', (e, t) => ui.copyText(msgs[+t.dataset.copy][1])); } });
  }

  // ================= Public booking page settings =================
  US.pages['booking-page'] = { title: 'Public booking page', render(el) {
    const biz = store.currentBusiness(), p = biz.page, bs = biz.bookingSettings;
    const services = store.list('services', { businessId: biz.id }).filter(s => !s.deleted);
    let qs = US.clone(bs.questions || []), color = p.brandColor, cover = p.cover, logo = biz.logo;
    el.innerHTML = `<div class="pagehead"><div><h1>Public booking page</h1><p>What customers see when they open your link from Instagram, WhatsApp or your website.</p></div>
        <a class="btn primary" href="#book-${esc(biz.slug)}">${icon('ext', 16)} Open booking page</a></div>
      <div class="urlbox">${icon('globe')}<code>${esc(publicUrl(biz))}</code><button class="btn sm" data-act="copy">${icon('copy', 14)} Copy URL</button><a class="btn sm" href="#book-${esc(biz.slug)}">Preview</a><button class="btn sm" data-act="share">${icon('share', 14)} Share</button></div>
      <div class="notice ${p.onlineBooking ? 'ok' : 'warn'}" style="margin-top:14px;justify-content:space-between;flex-wrap:wrap"><span><b>Online booking is ${p.onlineBooking ? 'on' : 'off'}.</b> ${p.onlineBooking ? 'Customers can book any active, online-enabled service.' : 'Your page still shows your details, but new bookings are paused. Your account stays active.'}</span>
        <label class="switch"><input type="checkbox" data-act="online" ${p.onlineBooking ? 'checked' : ''} aria-label="Online booking"><span>${p.onlineBooking ? 'On' : 'Off'}</span></label></div>
      <div class="cols" style="margin-top:28px"><form id="bpf" class="stack-lg" novalidate>
        <section class="section"><h2>Branding</h2>
          <div class="stack-md"><div class="row" style="gap:14px"><span id="lp">${ui.avatar({ name: biz.name, color, logo }, 'lg sq')}</span><label class="btn sm">Upload logo<input type="file" accept="image/*" id="lgIn" class="sr"></label>${logo ? '<button type="button" class="btn sm ghost" data-act="rmlogo">Remove logo</button>' : ''}</div>
          <div><span class="lbl">Brand colour</span><div class="swatches" style="margin-top:8px" role="group" aria-label="Brand colour">${US.BRAND_COLORS.map(c => `<button type="button" class="swatch" style="background:${c}" data-col="${c}" aria-pressed="${c === color}" aria-label="${c}"></button>`).join('')}<label class="row small" style="gap:6px">Custom <input type="color" id="cc" value="${esc(color)}" style="width:40px;height:36px;border:0;background:none;padding:0"></label></div></div>
          <div><span class="lbl">Cover image</span><div class="covers" style="margin-top:8px">${Object.keys(US.COVERS).map(k => `<button type="button" class="cover-opt" data-cov="${k}" aria-pressed="${k === cover}" aria-label="Cover style ${k}" style="background:${US.COVERS[k](color)}"></button>`).join('')}<label class="cover-opt" style="display:grid;place-items:center;border:1px dashed var(--line);font-size:12px;cursor:pointer" title="Upload a photo">Upload<input type="file" accept="image/*" id="cvIn" class="sr"></label></div></div></div></section>
        <section class="section"><h2>Content</h2><div class="stack-md">
          ${field({ name: 'description', label: 'Business description', type: 'textarea', value: biz.description })}
          ${field({ name: 'instructions', label: 'Booking instructions', type: 'textarea', value: p.instructions, hint: 'Shown before customers confirm, e.g. arrival or parking info.' })}
          <div class="grid2">${field({ name: 'email', label: 'Contact email', type: 'email', value: biz.email })}${field({ name: 'phone', label: 'Contact phone', value: biz.phone })}
            ${field({ name: 'instagram', label: 'Instagram link', value: biz.social.instagram })}${field({ name: 'facebook', label: 'Facebook link', value: biz.social.facebook })}${field({ name: 'website', label: 'Website', value: biz.website, cls: 'span2' })}</div></div></section>
        <section class="section"><h2>Booking options</h2><div class="stack-md">
          ${ui.toggle('showStaff', 'Show staff members on the page', p.showStaff)}
          ${ui.toggle('staffSelection', 'Let customers choose a staff member (otherwise “any available” is used)', bs.staffSelection)}
          ${ui.toggle('allowNotes', 'Let customers add booking notes', bs.allowNotes)}
          <div><span class="lbl">Displayed services</span><div class="checks" style="margin-top:8px">${services.map(s => ui.check('shown', `${esc(s.name)}${s.status !== 'active' || !s.onlineBookingEnabled ? ' <span class="muted small">(not bookable online)</span>' : ''}`, !(p.hiddenServiceIds || []).includes(s.id), s.id)).join('')}</div></div>
        </div></section>
        <section class="section"><div class="section-h"><h2>Custom booking questions</h2><button type="button" class="btn sm" data-act="addq">${icon('plus', 14)} Add question</button></div>
          <p class="hint" style="margin:-6px 0 12px">Ask what you need, e.g. vehicle registration, preferred consultation type or hair length. Never ask for medical details.</p><div id="qs"></div></section>
        <div class="row"><button class="btn primary">Save booking page</button><a class="btn" href="#book-${esc(biz.slug)}">Preview</a></div>
      </form>
      <aside><div style="position:sticky;top:16px"><span class="lbl">Preview</span><div class="preview-frame" style="margin-top:8px" id="pv"></div></div></aside></div>`;
    const paintQ = () => { $('#qs', el).innerHTML = qs.length ? qs.map((q, i) => `<div class="card" style="margin-bottom:10px;padding:12px" data-q="${i}"><div class="grid2">
        <div class="field"><label for="ql${i}">Question</label><input class="input" id="ql${i}" data-k="label" value="${esc(q.label)}"></div>
        <div class="field"><label for="qt${i}">Answer type</label><select class="input" id="qt${i}" data-k="type"><option value="text" ${q.type === 'text' ? 'selected' : ''}>Short text</option><option value="select" ${q.type === 'select' ? 'selected' : ''}>Choice list</option></select></div>
        ${q.type === 'select' ? `<div class="field span2"><label for="qo${i}">Choices (comma separated)</label><input class="input" id="qo${i}" data-k="options" value="${esc((q.options || []).join(', '))}"></div>` : ''}</div>
        <div class="row between" style="margin-top:10px"><label class="check"><input type="checkbox" data-k="required" ${q.required ? 'checked' : ''}><span>Required</span></label><button type="button" class="btn sm ghost" data-delq="${i}">Remove</button></div></div>`).join('') : '<p class="small muted">No custom questions.</p>'; };
    const paintPv = () => { $('#pv', el).innerHTML = US.pub.preview(Object.assign({}, store.currentBusiness(), { logo, page: Object.assign({}, store.currentBusiness().page, { brandColor: color, cover }) })); };
    paintQ(); paintPv();
    $('#qs', el).addEventListener('input', e => { const box = e.target.closest('[data-q]'); if (!box) return; const q = qs[+box.dataset.q], k = e.target.dataset.k;
      if (k === 'required') q.required = e.target.checked; else if (k === 'options') q.options = e.target.value.split(',').map(x => x.trim()).filter(Boolean); else if (k) { q[k] = e.target.value; if (k === 'type') { if (q.type === 'select' && !q.options) q.options = ['Option 1', 'Option 2']; paintQ(); } } });
    on(el, 'click', '[data-act="addq"]', () => { qs.push({ id: US.uid('q'), label: 'New question', type: 'text', required: false }); paintQ(); });
    on(el, 'click', '[data-delq]', (e, t) => { qs.splice(+t.dataset.delq, 1); paintQ(); });
    on(el, 'click', '[data-col]', (e, t) => { color = t.dataset.col; $$('[data-col]', el).forEach(b => b.setAttribute('aria-pressed', b === t)); $$('[data-cov]', el).forEach(b => (b.style.background = US.COVERS[b.dataset.cov](color))); $('#lp', el).innerHTML = ui.avatar({ name: biz.name, color, logo }, 'lg sq'); paintPv(); });
    $('#cc', el).addEventListener('input', e => { color = e.target.value; $$('[data-col]', el).forEach(b => b.setAttribute('aria-pressed', 'false')); paintPv(); });
    on(el, 'click', '[data-cov]', (e, t) => { cover = t.dataset.cov; $$('[data-cov]', el).forEach(b => b.setAttribute('aria-pressed', b === t)); paintPv(); });
    $('#cvIn', el).addEventListener('change', async e => { try { cover = 'img:' + await ui.readImage(e.target.files[0], 1200); $$('[data-cov]', el).forEach(b => b.setAttribute('aria-pressed', 'false')); paintPv(); ui.toast('Cover photo ready — save to apply'); } catch (err) { ui.toast(err.message, 'error'); } });
    $('#lgIn', el).addEventListener('change', async e => { try { logo = await ui.readImage(e.target.files[0], 256); $('#lp', el).innerHTML = ui.avatar({ name: biz.name, logo }, 'lg sq'); paintPv(); } catch (err) { ui.toast(err.message, 'error'); } });
    on(el, 'click', '[data-act="rmlogo"]', () => { logo = null; $('#lp', el).innerHTML = ui.avatar({ name: biz.name, color }, 'lg sq'); paintPv(); });
    on(el, 'click', '[data-act="copy"]', () => ui.copyText('https://' + publicUrl(biz)));
    on(el, 'click', '[data-act="share"]', () => shareDialog(biz));
    el.addEventListener('change', e => { if (e.target.dataset.act === 'online') saveBiz({ page: Object.assign({}, biz.page, { onlineBooking: e.target.checked }) }, `Online booking ${e.target.checked ? 'enabled' : 'paused'}`); });
    $('#bpf', el).addEventListener('submit', e => { e.preventDefault(); const f = e.target, d = ui.formData(f);
      const errs = {}; if (d.email && !US.isEmail(d.email)) errs.email = 'Enter a valid email.'; if (!ui.showErrors(f, errs)) return;
      if (qs.some(q => !q.label.trim())) return ui.toast('Every booking question needs a label.', 'error');
      const shown = d.shown || [];
      saveBiz({ logo, description: d.description, email: d.email, phone: d.phone, website: d.website, social: { instagram: d.instagram, facebook: d.facebook },
        page: Object.assign({}, biz.page, { brandColor: color, cover, instructions: d.instructions, showStaff: d.showStaff, hiddenServiceIds: services.filter(s => !shown.includes(s.id)).map(s => s.id) }),
        bookingSettings: mergeBS({ staffSelection: d.staffSelection, staffSelectionTouched: true, allowNotes: d.allowNotes, questions: qs }) }, 'Booking page saved — changes are live');
    });
  } };

  // ================= Business settings =================
  const bst = { tab: 'general', tpl: 'confirmation' };
  US.pages['business-settings'] = { title: 'Business settings', render(el) {
    const biz = store.currentBusiness(), bs = biz.bookingSettings, n = biz.notifications;
    const tabs = [['general', 'General'], ['booking', 'Booking rules'], ['hours', 'Working hours'], ['staff', 'Staff'], ['notifications', 'Notifications'], ['payments', 'Payments'], ['account', 'Account']];
    el.innerHTML = `<div class="pagehead"><div><h1>Business settings</h1><p>${esc(biz.name)} · ${esc(biz.category)}</p></div>${ui.badge({ active: 'Active', unavailable: 'Temporarily unavailable', closed: 'Closed' }[biz.status], 'b-' + biz.status)}</div>
      <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${bst.tab === k}" data-tab="${k}">${l}</button>`).join('')}</div><div id="sb" style="max-width:860px"></div>`;
    const b = $('#sb', el);
    on(el, 'click', '[data-tab]', (e, t) => { bst.tab = t.dataset.tab; US.app.refresh(); });

    if (bst.tab === 'general') {
      let logo = biz.logo;
      b.innerHTML = `<form id="gf" class="stack-lg" novalidate>
        <section class="section"><h2>Business details</h2><div class="stack-md"><div class="row" style="gap:14px"><span id="lp">${ui.avatar({ name: biz.name, color: biz.page.brandColor, logo }, 'lg sq')}</span><label class="btn sm">Change logo<input type="file" accept="image/*" id="lgIn" class="sr"></label></div>
          <div class="grid2">${field({ name: 'name', label: 'Business name', value: biz.name, required: true })}${field({ name: 'category', label: 'Industry', type: 'select', options: US.CATEGORIES, value: biz.category })}
          ${field({ name: 'description', label: 'Description', type: 'textarea', value: biz.description, cls: 'span2' })}</div></div></section>
        <section class="section"><h2>Contact information</h2><div class="grid2">${field({ name: 'email', label: 'Business email', type: 'email', value: biz.email, required: true })}${field({ name: 'phone', label: 'Phone', value: biz.phone })}
          ${field({ name: 'website', label: 'Website', value: biz.website })}${field({ name: 'instagram', label: 'Instagram', value: biz.social.instagram })}${field({ name: 'facebook', label: 'Facebook', value: biz.social.facebook })}</div></section>
        <section class="section"><h2>Location</h2><div class="grid2">${field({ name: 'address', label: 'Address', value: biz.address, cls: 'span2' })}${field({ name: 'city', label: 'City', value: biz.city })}${field({ name: 'postalCode', label: 'Postal code', value: biz.postalCode })}
          ${field({ name: 'country', label: 'Country', type: 'select', options: US.COUNTRIES, value: biz.country })}<span></span>${field({ name: 'locationDesc', label: 'Location description', type: 'textarea', value: biz.locationDesc, cls: 'span2' })}
          <div class="span2 stack-sm">${ui.check('atLocation', 'Appointments at the business location', biz.atLocation)}${ui.check('remote', 'Remote or at the customer’s location', biz.remote)}</div></div></section>
        <section class="section"><h2>Regional</h2><div class="grid3">${field({ name: 'timezone', label: 'Time zone', type: 'select', options: US.TIMEZONES, value: biz.timezone })}${field({ name: 'language', label: 'Language', type: 'select', options: US.LANGUAGES, value: biz.language })}${field({ name: 'currency', label: 'Currency', type: 'select', options: US.CURRENCIES, value: biz.currency })}</div>
          <p class="hint" style="margin-top:8px">All appointment times are shown in the business time zone.</p></section>
        <section class="section"><h2>Business status</h2><div class="stack-sm">${[['active', 'Active', 'Customers can see your page and book.'], ['unavailable', 'Temporarily unavailable', 'Your page shows a notice and new bookings are paused.'], ['closed', 'Closed', 'Your page says you are closed and booking is disabled.']]
          .map(([k, l, h]) => `<label class="check"><input type="radio" name="status" value="${k}" ${biz.status === k ? 'checked' : ''}><span><b>${l}</b><br><span class="small muted">${h}</span></span></label>`).join('')}</div></section>
        <div><button class="btn primary">Save changes</button></div></form>`;
      $('#lgIn', b).addEventListener('change', async e => { try { logo = await ui.readImage(e.target.files[0], 256); $('#lp', b).innerHTML = ui.avatar({ name: biz.name, logo }, 'lg sq'); } catch (err) { ui.toast(err.message, 'error'); } });
      $('#gf', b).addEventListener('submit', e => { e.preventDefault(); const f = e.target, d = ui.formData(f);
        const errs = ui.requireFields(d, { name: 'Business name', email: 'Business email' }); if (d.email && !US.isEmail(d.email)) errs.email = 'Enter a valid email.'; if (!ui.showErrors(f, errs)) return;
        const rec = Object.assign({}, d, { logo, social: { instagram: d.instagram, facebook: d.facebook } }); delete rec.instagram; delete rec.facebook;
        saveBiz(rec, 'Business details saved — your booking page is updated'); });
    }
    if (bst.tab === 'booking') {
      b.innerHTML = `<form id="bf" class="stack-lg" novalidate>
        <section class="section"><h2>Booking window</h2><div class="grid3">${field({ name: 'minNoticeHours', label: 'Minimum notice (hours)', type: 'number', value: bs.minNoticeHours, attrs: 'min="0"' })}${field({ name: 'maxAdvanceDays', label: 'Book up to (days ahead)', type: 'number', value: bs.maxAdvanceDays, attrs: 'min="1" max="365"' })}
          ${field({ name: 'slotInterval', label: 'Start times every', type: 'select', value: bs.slotInterval, options: [[10, '10 minutes'], [15, '15 minutes'], [20, '20 minutes'], [30, '30 minutes'], [60, '60 minutes']] })}</div></section>
        <section class="section"><h2>Cancellation and rescheduling</h2><div class="stack-md">${ui.toggle('allowCancel', 'Customers can cancel online', bs.allowCancel)}${ui.toggle('allowReschedule', 'Customers can reschedule online', bs.allowReschedule)}
          <div class="grid2">${field({ name: 'cancelDeadlineHours', label: 'Cancellation deadline (hours before)', type: 'number', value: bs.cancelDeadlineHours, attrs: 'min="0"' })}${field({ name: 'rescheduleDeadlineHours', label: 'Rescheduling deadline (hours before)', type: 'number', value: bs.rescheduleDeadlineHours, attrs: 'min="0"' })}</div></div></section>
        <section class="section"><h2>Approval</h2>${ui.toggle('requireApproval', 'Require my approval before online bookings are confirmed', bs.requireApproval)}<p class="hint" style="margin-top:8px">New online bookings arrive as “Pending” and appear on your dashboard for approval.</p></section>
        <section class="section"><h2>Online booking</h2><div class="stack-md">${ui.toggle('online', 'Accept online bookings', biz.page.onlineBooking)}${ui.toggle('staffSelection', 'Customers choose a staff member', bs.staffSelection)}${ui.toggle('allowNotes', 'Customers can add notes', bs.allowNotes)}</div></section>
        <div><button class="btn primary">Save booking rules</button></div></form>`;
      $('#bf', b).addEventListener('submit', e => { e.preventDefault(); const d = ui.formData(e.target);
        if (+d.maxAdvanceDays < 1) return ui.showErrors(e.target, { maxAdvanceDays: 'Must be at least 1 day.' });
        saveBiz({ bookingSettings: mergeBS({ minNoticeHours: +d.minNoticeHours || 0, maxAdvanceDays: +d.maxAdvanceDays, slotInterval: +d.slotInterval, allowCancel: d.allowCancel, allowReschedule: d.allowReschedule, cancelDeadlineHours: +d.cancelDeadlineHours || 0, rescheduleDeadlineHours: +d.rescheduleDeadlineHours || 0, requireApproval: d.requireApproval, staffSelection: d.staffSelection, staffSelectionTouched: true, allowNotes: d.allowNotes }),
          page: Object.assign({}, biz.page, { onlineBooking: d.online }) }, 'Booking rules saved'); });
    }
    if (bst.tab === 'hours') {
      const blocks = store.list('blocked', { businessId: biz.id }).filter(x => x.end >= D.nowDT());
      b.innerHTML = `<section class="section"><h2>Operating hours</h2><table class="tbl" style="max-width:480px"><tbody>${US.DOW_ORDER.map(d => { const h = biz.openingHours[d]; return `<tr><td>${US.dayName(d)}</td><td class="num">${h.open ? `${h.start}–${h.end}${h.breaks.length ? ` <span class="small muted">· ${h.breaks.length} break</span>` : ''}` : '<span class="muted">Closed</span>'}</td></tr>`; }).join('')}</tbody></table>
        <div class="row" style="margin-top:16px"><a class="btn primary" href="#availability" data-av="business">Edit hours and breaks</a><a class="btn" href="#availability" data-av="blocked">Holidays and closures (${blocks.length} upcoming)</a></div></section>`;
      on(b, 'click', '[data-av]', (e, t) => { if (US.availabilityState) US.availabilityState.tab = t.dataset.av; });
    }
    if (bst.tab === 'staff') {
      const staff = store.list('staff', { businessId: biz.id });
      b.innerHTML = `<form id="stf" class="stack-lg"><section class="section"><h2>Staff permissions</h2><div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Staff member</th><th>Access level</th><th>Status</th></tr></thead><tbody>
          ${staff.map(s => `<tr><td class="first"><div class="who">${ui.avatar(s)}<div><b>${esc(US.fullName(s))}</b><small>${esc(s.jobTitle || '')}</small></div></div></td><td data-l="Access"><select class="input" style="width:auto" name="role_${s.id}" ${s.role === 'owner' ? 'disabled' : ''} aria-label="Access level for ${esc(s.firstName)}">${[['owner', 'Business owner'], ['admin', 'Administrator'], ['staff', 'Staff member']].map(([k, l]) => `<option value="${k}" ${s.role === k ? 'selected' : ''}>${l}</option>`).join('')}</select></td><td data-l="Status">${ui.badge(s.status === 'active' ? 'Active' : 'Inactive', 'b-' + s.status)}</td></tr>`).join('')}</tbody></table></div></section>
        <section class="section"><h2>Staff visibility and availability</h2><div class="stack-md">${ui.toggle('showStaff', 'Show staff names and photos on the booking page', biz.page.showStaff)}${ui.toggle('staffSelection', 'Customers can pick a specific staff member', bs.staffSelection)}
          <p class="small muted">Individual working hours are set in <a href="#availability">Availability</a>; team members in <a href="#staff">Staff</a>.</p></div></section>
        <div><button class="btn primary">Save</button></div></form>`;
      $('#stf', b).addEventListener('submit', e => { e.preventDefault(); const d = ui.formData(e.target);
        staff.forEach(s => { const r = d['role_' + s.id]; if (r && r !== s.role) { store.update('staff', s.id, { role: r }); store.list('users').filter(u => u.staffId === s.id).forEach(u => store.update('users', u.id, { role: r })); } });
        saveBiz({ page: Object.assign({}, biz.page, { showStaff: d.showStaff }), bookingSettings: mergeBS({ staffSelection: d.staffSelection, staffSelectionTouched: true }) }, 'Staff settings saved'); });
    }
    if (bst.tab === 'notifications') {
      const EV = [['confirmation', 'Booking confirmation'], ['pending', 'Booking pending approval'], ['rescheduled', 'Appointment rescheduled'], ['cancellation', 'Booking cancellation'], ['reminder', 'Appointment reminder'], ['completed', 'Appointment completed']];
      const sample = store.list('appointments', { businessId: biz.id }).find(a => a.status === 'confirmed') || store.list('appointments', { businessId: biz.id })[0];
      const fill = t => { if (!sample) return t; const c = store.get('customers', sample.customerId), s = store.get('services', sample.serviceId);
        return t.replace(/\{customer\}/g, c ? c.firstName : 'Anna').replace(/\{service\}/g, s ? s.name : 'Haircut').replace(/\{business\}/g, biz.name).replace(/\{date\}/g, D.fmt(sample.date, { weekday: 'long', day: 'numeric', month: 'long' })).replace(/\{time\}/g, sample.startTime).replace(/\{ref\}/g, sample.ref); };
      b.innerHTML = `<div class="notice info" style="margin-bottom:22px"><span>Messages are previewed only. Email, SMS and WhatsApp delivery will be connected in a later phase.</span></div>
        <form id="nf" class="stack-lg"><section class="section"><h2>Channels</h2><div class="stack-md">${ui.toggle('email', 'Email', n.channels.email)}${ui.toggle('sms', 'SMS (future)', n.channels.sms)}${ui.toggle('whatsapp', 'WhatsApp (future)', n.channels.whatsapp)}</div></section>
        <section class="section"><h2>Events</h2><div class="checks">${EV.map(([k, l]) => ui.check('ev_' + k, l, n.events[k])).join('')}</div></section>
        <section class="section"><h2>Reminder timing</h2><div class="row" style="gap:18px">${[48, 24, 12, 2, 1].map(h => ui.check('rem', `${h} hours before`, n.reminders.includes(h), h)).join('')}</div></section>
        <section class="section"><h2>Message templates</h2><div class="grid2"><div class="stack-md">${field({ name: 'tplEvent', label: 'Template', type: 'select', options: EV, value: bst.tpl })}
            <div class="field"><label for="tplText">Message</label><textarea class="input" id="tplText" rows="5">${esc(n.templates[bst.tpl])}</textarea><span class="hint">Placeholders: {customer} {service} {business} {date} {time} {ref}</span></div></div>
          <div><span class="lbl">Preview</span><div class="card flat" style="margin-top:8px"><p class="small muted">To: ${esc(sample ? (store.get('customers', sample.customerId) || {}).email || '' : '')}</p><p id="tplPv" style="margin-top:8px;white-space:pre-wrap">${esc(fill(n.templates[bst.tpl]))}</p></div>
            <button type="button" class="btn sm" style="margin-top:10px" data-act="test">Send test to myself (simulated)</button></div></div></section>
        <div><button class="btn primary">Save notification settings</button></div></form>`;
      const tpls = US.clone(n.templates);
      $('#f-tplEvent', b).addEventListener('change', e => { bst.tpl = e.target.value; $('#tplText', b).value = tpls[bst.tpl]; $('#tplPv', b).textContent = fill(tpls[bst.tpl]); });
      $('#tplText', b).addEventListener('input', e => { tpls[bst.tpl] = e.target.value; $('#tplPv', b).textContent = fill(e.target.value); });
      on(b, 'click', '[data-act="test"]', () => ui.toast(`Test message prepared for ${store.currentUser().email} (not sent — prototype)`));
      $('#nf', b).addEventListener('submit', e => { e.preventDefault(); const d = ui.formData(e.target);
        saveBiz({ notifications: { channels: { email: d.email, sms: d.sms, whatsapp: d.whatsapp }, events: Object.fromEntries(EV.map(([k]) => [k, d['ev_' + k]])), reminders: (d.rem || []).map(Number), templates: tpls } }, 'Notification settings saved'); });
    }
    if (bst.tab === 'payments') {
      b.innerHTML = `<div class="notice warn" style="margin-bottom:22px"><span><b>Coming later.</b> Your choices are saved as preferences. No payments are taken and no payment provider is connected.</span></div>
        <form id="pf" class="stack-lg"><section class="section"><h2>How customers pay</h2><div class="stack-sm">${[['location', 'Pay at the business location'], ['full', 'Full prepayment online (future)'], ['deposit', 'Deposit online, rest at location (future)']]
          .map(([k, l]) => `<label class="check"><input type="radio" name="paymentMode" value="${k}" ${bs.paymentMode === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></section>
        <section class="section"><h2>Deposits and fees</h2><div class="grid2">${field({ name: 'depositPercent', label: 'Deposit (% of price)', type: 'number', value: bs.depositPercent, attrs: 'min="0" max="100"' })}${field({ name: 'cancellationFee', label: `Late cancellation fee (${biz.currency})`, type: 'number', value: bs.cancellationFee, attrs: 'min="0"' })}</div></section>
        <section class="section"><h2>Payment statuses tracked</h2><div class="row">${['Unpaid', 'Deposit paid', 'Paid', 'Refunded'].map(s => ui.badge(s, 'b-future')).join('')}</div></section>
        <div><button class="btn primary">Save preferences</button></div></form>`;
      $('#pf', b).addEventListener('submit', e => { e.preventDefault(); const d = ui.formData(e.target); saveBiz({ bookingSettings: mergeBS({ paymentMode: d.paymentMode, depositPercent: +d.depositPercent || 0, cancellationFee: +d.cancellationFee || 0 }) }, 'Payment preferences saved'); });
    }
    if (bst.tab === 'account') {
      const tickets = store.list('supportRequests', { businessId: biz.id }).sort((x, y) => y.createdAt > x.createdAt ? 1 : -1);
      b.innerHTML = `<section class="section"><h2>Your account</h2><p class="muted">Plan: <b>${esc((store.list('plans').find(p => p.id === biz.plan) || { name: 'Free pilot' }).name)}</b>. Profile, password and preferences live in Account settings.</p><a class="btn primary" style="margin-top:14px" href="#account">Open account settings</a></section>
        <section class="section" style="margin-top:28px"><h2>Contact Unit Stellar support</h2>
          <form id="supf" class="stack-md" novalidate>${field({ name: 'subject', label: 'Subject', required: true })}${field({ name: 'message', label: 'How can we help?', type: 'textarea', required: true })}<div><button class="btn">Send request</button></div></form>
          ${tickets.length ? `<h3 style="margin:22px 0 8px">Your requests</h3><ul class="mini-list">${tickets.map(r => `<li style="display:block"><div class="row between"><b>${esc(r.subject)}</b>${ui.badge(r.status === 'resolved' ? 'Resolved' : r.status === 'pending' ? 'Answered' : 'Awaiting reply', r.status === 'resolved' ? 'b-completed' : r.status === 'pending' ? 'b-confirmed' : 'b-pending')}</div>
            ${(r.replies || []).filter(x => x.from === 'admin').map(x => `<p class="small" style="margin-top:6px;padding-left:10px;border-left:3px solid var(--red)"><b>Unit Stellar:</b> ${esc(x.text)}</p>`).join('')}</li>`).join('')}</ul>` : ''}</section>
        <section class="section" style="margin-top:28px"><h2>Demo data</h2><p class="muted">Restore the three example businesses and all their appointments.</p><button class="btn danger" style="margin-top:14px" data-act="reset">Reset demo data</button></section>`;
      on(b, 'click', '[data-act="reset"]', () => document.querySelector('.demo-bar [data-act="reset"]').click());
      $('#supf', b).addEventListener('submit', e => { e.preventDefault(); const f = e.target, d = ui.formData(f);
        if (!ui.showErrors(f, ui.requireFields(d, { subject: 'Subject', message: 'Message' }))) return;
        store.create('supportRequests', { businessId: biz.id, subject: d.subject, message: d.message, priority: 'normal', status: 'open', replies: [] });
        ui.toast('Request sent to Unit Stellar support'); });
    }
  } };

  // ================= Account settings =================
  US.pages.account = { title: 'Account settings', render(el) {
    const u = store.currentUser();
    el.innerHTML = `<div class="pagehead"><div><h1>Account settings</h1><p>${esc(u.email)} · ${esc(US.app.roleLabel(u.role))}</p></div></div>
      <div style="max-width:760px" class="stack-lg">
      <form id="pf" class="section" novalidate><h2>Profile</h2><div class="grid2">${field({ name: 'firstName', label: 'First name', value: u.firstName, required: true })}${field({ name: 'lastName', label: 'Last name', value: u.lastName, required: true })}
        ${field({ name: 'email', label: 'Email', type: 'email', value: u.email, required: true })}${field({ name: 'phone', label: 'Phone number', type: 'tel', value: u.phone })}</div><button class="btn primary" style="margin-top:16px">Save profile</button></form>
      <form id="pw" class="section" novalidate><h2>Password</h2><p class="hint" style="margin:-6px 0 12px">Simulated — passwords in this prototype are not secure.</p><div class="grid3">${field({ name: 'current', label: 'Current password', type: 'password', required: true })}${field({ name: 'next', label: 'New password', type: 'password', required: true })}${field({ name: 'confirm', label: 'Confirm new password', type: 'password', required: true })}</div><button class="btn" style="margin-top:16px">Change password</button></form>
      <form id="pr" class="section"><h2>Preferences</h2><div class="stack-md">${ui.toggle('dailySummary', 'Email me a daily schedule summary (simulated)', !!(u.prefs && u.prefs.dailySummary))}${ui.toggle('newBookingAlert', 'Alert me about new online bookings', !(u.prefs && u.prefs.newBookingAlert === false))}</div><button class="btn" style="margin-top:16px">Save preferences</button></form>
      </div>`;
    $('#pf', el).addEventListener('submit', e => { e.preventDefault(); const f = e.target, d = ui.formData(f);
      const errs = ui.requireFields(d, { firstName: 'First name', lastName: 'Last name', email: 'Email' }); if (d.email && !US.isEmail(d.email)) errs.email = 'Enter a valid email.';
      else if (store.list('users').some(x => x.id !== u.id && x.email.toLowerCase() === d.email.toLowerCase())) errs.email = 'This email is used by another account.';
      if (!ui.showErrors(f, errs)) return; store.update('users', u.id, d); ui.toast('Profile saved'); });
    $('#pw', el).addEventListener('submit', e => { e.preventDefault(); const f = e.target, d = ui.formData(f);
      const errs = ui.requireFields(d, { current: 'Current password', next: 'New password', confirm: 'Confirmation' });
      if (d.current && d.current !== u.password) errs.current = 'Current password is incorrect.'; if (d.next && d.next.length < 8) errs.next = 'Use at least 8 characters.'; if (d.confirm && d.next !== d.confirm) errs.confirm = 'Passwords do not match.';
      if (!ui.showErrors(f, errs)) return; store.update('users', u.id, { password: d.next }); f.reset(); ui.toast('Password changed (simulated)'); });
    $('#pr', el).addEventListener('submit', e => { e.preventDefault(); store.update('users', u.id, { prefs: ui.formData(e.target) }); ui.toast('Preferences saved'); });
  } };
})(window.US);
