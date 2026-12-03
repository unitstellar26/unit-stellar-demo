/* Unit Stellar — appointment dialogs (create / edit / details / reschedule / cancel), calendar and appointment list. */
(function (US) {
  'use strict';
  const { esc, store, ui, D, T, engine, api } = US;
  const { $, $$, on, icon, field } = ui;
  const BUSY = 56; // px per hour in the time grid

  // ================= Appointment dialogs =================
  const custLabel = c => `${US.fullName(c)}${c.phone ? ' · ' + c.phone : ''}`;
  function slotChips(serviceId, staffId, date, ignoreId) {
    if (!serviceId || !staffId || !date) return '<span class="small muted">Choose service, staff and date to see free times.</span>';
    const list = engine.slots({ serviceId, staffId, date, ignoreId });
    if (!list.length) { const st = store.get('staff', staffId); const w = st && engine.dayWindow(st, date); return `<span class="small muted">${w ? 'No free times left on this day.' : esc((st ? st.firstName : 'This person') + ' is not working on this day.')}</span>`; }
    return `<div class="slots">${list.map(s => `<button type="button" data-slot="${s.time}">${s.time}</button>`).join('')}</div>`;
  }

  function form(pre) {
    const biz = store.currentBusiness(); const editing = pre.id ? store.get('appointments', pre.id) : null;
    const a = Object.assign({ date: D.today(), startTime: '', serviceId: '', staffId: '', customerId: '', notes: '', status: 'confirmed' }, editing || {}, pre);
    const staffLock = US.app.isStaffOnly() ? US.app.myStaffId() : null;
    if (staffLock) a.staffId = staffLock;
    const services = store.list('services', { businessId: biz.id }).filter(s => !s.deleted && (s.status === 'active' || s.id === a.serviceId));
    const customers = store.list('customers', { businessId: biz.id }).sort(US.by('firstName'));
    if (!a.serviceId && a.staffId) { const st = store.get('staff', a.staffId); a.serviceId = (services.find(s => st.serviceIds.includes(s.id)) || {}).id || ''; }
    const svc = store.get('services', a.serviceId);
    if (!editing) { a.duration = a.duration || (svc ? svc.duration : 30); a.price = a.price != null ? a.price : (svc ? svc.price : ''); }

    const staffOpts = sid => { const pv = sid ? engine.providers(sid) : store.list('staff', { businessId: biz.id }).filter(s => s.status === 'active');
      return pv.filter(s => !staffLock || s.id === staffLock).map(s => [s.id, US.fullName(s)]); };

    const m = ui.modal({ title: editing ? 'Edit appointment' : 'New appointment', size: 'wide',
      body: `<form id="af" class="stack-md" novalidate>
        <div class="grid2">
          ${field({ name: 'customerId', label: 'Customer', type: 'select', required: true, value: a.customerId, placeholder: 'Select a customer…', options: [['__new', '＋ New customer']].concat(customers.map(c => [c.id, custLabel(c)])) })}
          <div class="field"><span class="lbl">&nbsp;</span><span class="hint">Pick an existing customer or create a new one.</span></div>
          <div class="grid2 span2" id="newc" hidden>${field({ name: 'cFirst', label: 'First name', required: true })}${field({ name: 'cLast', label: 'Last name' })}${field({ name: 'cEmail', label: 'Email', type: 'email', required: true })}${field({ name: 'cPhone', label: 'Phone', type: 'tel' })}</div>
          ${field({ name: 'serviceId', label: 'Service', type: 'select', required: true, value: a.serviceId, placeholder: 'Select a service…', options: services.map(s => [s.id, `${s.name} · ${s.duration} min · ${US.money(s.price, s.currency)}`]) })}
          ${field({ name: 'staffId', label: 'Staff member', type: 'select', required: true, value: a.staffId, placeholder: 'Select staff…', options: staffOpts(a.serviceId), attrs: staffLock ? 'disabled' : '' })}
          ${field({ name: 'date', label: 'Date', type: 'date', required: true, value: a.date })}
          <div class="grid2">${field({ name: 'startTime', label: 'Start time', type: 'time', required: true, value: a.startTime, attrs: 'step="300"' })}<div class="field"><span class="lbl">End time</span><div class="input" id="endT" aria-live="polite" style="background:var(--panel)">—</div></div></div>
          <div class="span2"><span class="lbl">Available times</span><div id="chips" style="margin-top:8px"></div></div>
          ${field({ name: 'duration', label: 'Duration (minutes)', type: 'number', required: true, value: a.duration, attrs: 'min="5" step="5"' })}
          ${field({ name: 'price', label: `Price (${biz.currency})`, type: 'number', required: true, value: a.price, attrs: 'min="0" step="0.5"' })}
          ${editing ? field({ name: 'status', label: 'Status', type: 'select', value: a.status, options: Object.entries(US.STATUSES) }) : ''}
          ${field({ name: 'notes', label: 'Appointment notes', type: 'textarea', value: a.notes, cls: 'span2', placeholder: 'Visible to your team only' })}
        </div><div class="notice bad" id="aerr" hidden></div></form>`,
      footer: `<button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${editing ? 'Save changes' : 'Create appointment'}</button>`,
      onMount(el) {
        const f = $('#af', el); const g = n => f.elements[n];
        const refresh = () => {
          const sid = g('serviceId').value, stf = staffLock || g('staffId').value;
          $('#chips', el).innerHTML = slotChips(sid, stf, g('date').value, editing && editing.id);
          $$('#chips [data-slot]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.slot === g('startTime').value));
          $('#endT', el).textContent = g('startTime').value && g('duration').value ? T.add(g('startTime').value, +g('duration').value) : '—';
        };
        g('customerId').addEventListener('change', () => { $('#newc', el).hidden = g('customerId').value !== '__new'; });
        g('serviceId').addEventListener('change', () => {
          const s = store.get('services', g('serviceId').value); if (s) { g('duration').value = s.duration; g('price').value = s.price; }
          if (!staffLock) { const cur = g('staffId').value; const opts = staffOpts(g('serviceId').value);
            g('staffId').innerHTML = '<option value="">Select staff…</option>' + opts.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`).join('');
            if (!opts.some(o => o[0] === cur) && opts.length === 1) g('staffId').value = opts[0][0]; }
          refresh();
        });
        ['staffId', 'date', 'startTime', 'duration'].forEach(n => g(n).addEventListener('input', refresh));
        on(el, 'click', '[data-slot]', (e, t) => { g('startTime').value = t.dataset.slot; refresh(); });
        refresh();
        on(el, 'click', '[data-save]', () => {
          const d = ui.formData(f); if (staffLock) d.staffId = staffLock;
          const errs = ui.requireFields(d, { customerId: 'Customer', serviceId: 'Service', staffId: 'Staff member', date: 'Date', startTime: 'Start time', duration: 'Duration', price: 'Price' });
          if (d.customerId === '__new') { if (!d.cFirst) errs.cFirst = 'First name is required.'; if (!d.cEmail) errs.cEmail = 'Email is required.'; else if (!US.isEmail(d.cEmail)) errs.cEmail = 'Enter a valid email.'; }
          if (d.duration && +d.duration < 5) errs.duration = 'Minimum 5 minutes.';
          if (!ui.showErrors(f, errs)) return;
          const data = { serviceId: d.serviceId, staffId: d.staffId, date: d.date, startTime: d.startTime, duration: +d.duration, price: +d.price, notes: d.notes };
          const err = api.validate(data, editing && editing.id);
          if (err) { const n = $('#aerr', el); n.hidden = false; n.textContent = 'This time is not available: ' + err; n.scrollIntoView({ block: 'nearest' }); return; }
          if (d.customerId === '__new') { const r = api.findOrCreateCustomer(biz.id, { firstName: d.cFirst, lastName: d.cLast, email: d.cEmail, phone: d.cPhone }); d.customerId = r.customer.id; }
          data.customerId = d.customerId;
          let r;
          if (editing) { data.status = d.status; if (d.status !== 'cancelled') data.cancelReason = ''; r = api.updateAppointment(editing.id, data, 'Edited'); }
          else r = api.createAppointment(data, 'manual');
          if (!r.ok) { const n = $('#aerr', el); n.hidden = false; n.textContent = r.error; return; }
          m.close(); ui.toast(editing ? 'Appointment updated' : `Appointment booked for ${D.fmt(data.date)} at ${data.startTime}`);
        });
      } });
  }

  function detail(id) {
    const a = store.get('appointments', id); if (!a) return ui.toast('Appointment not found', 'error');
    const biz = store.get('businesses', a.businessId), c = store.get('customers', a.customerId), s = store.get('services', a.serviceId), sf = store.get('staff', a.staffId);
    const canEdit = US.app.can('edit:appointments');
    const open = ['pending', 'confirmed'].includes(a.status);
    const answers = (biz.bookingSettings.questions || []).filter(q => a.answers && a.answers[q.id]);
    const m = ui.modal({ title: `${s ? s.name : 'Deleted service'}`,
      body: `<div class="row" style="margin-bottom:16px">${ui.statusBadge(a.status)}<span class="small muted">Ref <b>${esc(a.ref)}</b></span></div>
        <dl class="dl">
          <dt>Customer</dt><dd><b>${esc(US.fullName(c))}</b><br><span class="small">${esc(c ? c.email : '')}${c && c.phone ? ' · ' + esc(c.phone) : ''}</span><br>${c ? `<button class="btn sm" style="margin-top:6px" data-cust="${c.id}">Open customer profile</button>` : ''}</dd>
          <dt>Date and time</dt><dd><b>${esc(D.long(a.date))}</b><br>${a.startTime}–${a.endTime} <span class="muted small">(${esc(biz.timezone)})</span></dd>
          <dt>Duration</dt><dd>${T.dur(a.duration)}</dd>
          <dt>Service</dt><dd>${esc(s ? s.name : 'Service no longer offered')}${s && s.deleted ? ' <span class="small muted">(deleted)</span>' : ''}</dd>
          <dt>Staff member</dt><dd><span class="row" style="gap:8px">${ui.avatar(sf)} ${esc(US.fullName(sf))}</span></dd>
          <dt>Price</dt><dd><b>${US.money(a.price, biz.currency)}</b> <span class="small muted">· ${esc(a.paymentStatus === 'paid' ? 'Paid at location' : 'Unpaid')}</span></dd>
          <dt>Booking source</dt><dd>${a.bookingSource === 'public' ? 'Public booking page' : 'Manually created by business'}</dd>
          ${answers.map(q => `<dt>${esc(q.label)}</dt><dd>${esc(a.answers[q.id])}</dd>`).join('')}
          <dt>Notes</dt><dd>${a.notes ? esc(a.notes) : '<span class="muted">None</span>'}</dd>
          ${a.status === 'cancelled' ? `<dt>Cancellation reason</dt><dd>${esc(a.cancelReason || 'Not given')}</dd>` : ''}
          <dt>Created</dt><dd>${esc(D.fromStamp(a.createdAt))}</dd>
          ${(a.history || []).length > 1 ? `<dt>History</dt><dd class="small">${a.history.slice(-4).reverse().map(h => `${esc(h.what)} · <span class="muted">${esc(D.fromStamp(h.at))}</span>`).join('<br>')}</dd>` : ''}
        </dl>`,
      footer: canEdit ? `<div class="left">${a.status === 'pending' ? '<button class="btn primary" data-st="confirmed">Confirm booking</button>' : ''}
          ${open ? '<button class="btn" data-st="completed">Mark completed</button><button class="btn" data-st="noshow">No-show</button>' : ''}
          ${a.status === 'completed' || a.status === 'noshow' ? '<button class="btn" data-st="confirmed">Reopen</button>' : ''}</div>
          ${open || a.status === 'cancelled' ? `<button class="btn" data-act="resched">${a.status === 'cancelled' ? 'Rebook' : 'Reschedule'}</button>` : ''}
          <button class="btn" data-act="edit">${icon('edit', 15)} Edit</button>${open ? '<button class="btn danger" data-act="cancel">Cancel appointment</button>' : ''}` : `<button class="btn" data-close>Close</button>`,
      onMount(el) {
        on(el, 'click', '[data-st]', (e, t) => { const r = api.setStatus(a.id, t.dataset.st); m.close(); r.ok ? ui.toast(`Marked as ${US.STATUSES[t.dataset.st]}`) : ui.toast(r.error, 'error'); });
        on(el, 'click', '[data-act="edit"]', () => { m.close(); form({ id: a.id }); });
        on(el, 'click', '[data-act="resched"]', () => { m.close(); reschedule(a.id); });
        on(el, 'click', '[data-act="cancel"]', () => { m.close(); cancel(a.id); });
        on(el, 'click', '[data-cust]', (e, t) => { m.close(); US.customers.profile(t.dataset.cust); });
      } });
  }

  async function cancel(id) {
    const a = store.get('appointments', id), c = store.get('customers', a.customerId);
    const reason = await ui.confirm({ title: 'Cancel this appointment?', message: `${esc(US.fullName(c))} · ${esc(D.fmt(a.date))} at ${a.startTime}. The time slot becomes free again.`, input: 'Reason (optional)', placeholder: 'e.g. Customer request', confirmText: 'Cancel appointment', cancelText: 'Keep appointment', danger: true });
    if (reason === false) return;
    const r = api.setStatus(id, 'cancelled', reason); r.ok ? ui.toast('Appointment cancelled — customer notified (simulated)') : ui.toast(r.error, 'error');
  }

  function reschedule(id) {
    const a = store.get('appointments', id), s = store.get('services', a.serviceId);
    if (!s || s.deleted) return ui.toast('This service no longer exists, so the appointment cannot be moved. Create a new one instead.', 'error');
    const staffLock = US.app.isStaffOnly() ? US.app.myStaffId() : null;
    const pv = engine.providers(s.id).filter(x => !staffLock || x.id === staffLock);
    let date = a.date >= D.today() ? a.date : D.today(), staffId = a.staffId, time = null;
    const m = ui.modal({ title: 'Reschedule appointment', body: `<p class="muted" style="margin-bottom:14px">${esc(s.name)} · currently ${esc(D.fmt(a.date))} at ${a.startTime}</p>
      <div class="grid2">${field({ name: 'rd', label: 'New date', type: 'date', value: date })}${field({ name: 'rs', label: 'Staff member', type: 'select', value: staffId, options: pv.map(x => [x.id, US.fullName(x)]) })}</div>
      <div style="margin-top:16px"><span class="lbl">Free times</span><div id="rch" style="margin-top:8px"></div></div><div class="notice bad" id="rerr" hidden style="margin-top:12px"></div>`,
      footer: `<button class="btn" data-close>Cancel</button><button class="btn primary" data-save disabled>Move appointment</button>`,
      onMount(el) {
        const paint = () => { $('#rch', el).innerHTML = slotChips(s.id, staffId, date, a.id); $$('[data-slot]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.slot === time)); $('[data-save]', el).disabled = !time; };
        $('#f-rd', el).addEventListener('change', e => { date = e.target.value; time = null; paint(); });
        $('#f-rs', el).addEventListener('change', e => { staffId = e.target.value; time = null; paint(); });
        on(el, 'click', '[data-slot]', (e, t) => { time = t.dataset.slot; paint(); });
        on(el, 'click', '[data-save]', () => { const r = api.reschedule(a.id, date, time, staffId);
          if (!r.ok) { const n = $('#rerr', el); n.hidden = false; n.textContent = r.error; return; }
          m.close(); ui.toast(`Moved to ${D.fmt(date)} at ${time} — customer notified (simulated)`); });
        paint();
      } });
  }
  US.appt = { form, detail, cancel, reschedule };

  // ================= Calendar =================
  const cal = { view: null, date: D.today(), staff: '', service: '', status: '' };
  US.calendarState = cal;
  function visibleAppts(biz) {
    const lock = US.app.isStaffOnly() ? US.app.myStaffId() : null;
    return store.list('appointments', { businessId: biz.id }).filter(a => (!lock || a.staffId === lock) && (!cal.staff || a.staffId === cal.staff) && (!cal.service || a.serviceId === cal.service) && (!cal.status || a.status === cal.status));
  }
  function lanes(list) { // side-by-side layout for overlapping events
    const sorted = list.slice().sort((a, b) => a.startTime < b.startTime ? -1 : 1); const out = []; let cluster = [], end = '';
    const flush = () => { const lanesEnd = []; cluster.forEach(a => { let i = lanesEnd.findIndex(e => e <= a.startTime); if (i < 0) { i = lanesEnd.length; lanesEnd.push(''); } lanesEnd[i] = a.endTime; out.push({ a, lane: i }); });
      const n = lanesEnd.length; out.slice(-cluster.length).forEach(o => (o.n = n)); cluster = []; };
    sorted.forEach(a => { if (cluster.length && a.startTime >= end) flush(); cluster.push(a); end = cluster.length === 1 ? a.endTime : (a.endTime > end ? a.endTime : end); });
    if (cluster.length) flush(); return out;
  }
  function evHtml(o, startH, showStaff) {
    const a = o.a, c = store.get('customers', a.customerId), s = store.get('services', a.serviceId), sf = store.get('staff', a.staffId);
    const top = (T.toMin(a.startTime) - startH * 60) * BUSY / 60, h = Math.max(20, a.duration * BUSY / 60 - 2);
    const w = 100 / (o.n || 1);
    return `<button class="ev st-${a.status}" data-appt="${a.id}" style="--c:${sf ? sf.color : '#555'};top:${top}px;height:${h}px;left:calc(${o.lane * w}% + 2px);width:calc(${w}% - 4px);right:auto"
      aria-label="${esc(`${a.startTime} ${US.fullName(c)}, ${s ? s.name : ''}, ${US.STATUSES[a.status]}`)}"><b>${esc(US.fullName(c))}</b><span>${a.startTime}–${a.endTime}</span><span>${esc(s ? s.name : '')}${showStaff && sf ? ' · ' + esc(sf.firstName) : ''}</span>${a.status !== 'confirmed' ? `<span class="st">${esc(US.STATUSES[a.status])}</span>` : ''}</button>`;
  }
  function hourBounds(biz) {
    let a = 24, b = 0; Object.values(biz.openingHours).forEach(h => { if (h.open) { a = Math.min(a, Math.floor(T.toMin(h.start) / 60)); b = Math.max(b, Math.ceil(T.toMin(h.end) / 60)); } });
    if (a >= b) { a = 8; b = 20; } return [Math.max(0, a - 1), Math.min(24, b + 1)];
  }

  function timeGrid(biz, columns, startH, endH) {
    // columns: [{key, head, date, staff|null, appts}]
    const H = (endH - startH) * BUSY, now = D.nowMin(), canCreate = US.app.can('edit:appointments');
    return `<div class="tg" style="grid-template-columns:56px repeat(${columns.length}, minmax(${columns.length > 4 ? 120 : 160}px, 1fr))">
      <div class="tg-corner"></div>${columns.map(c => `<div class="tg-hcell ${c.date === D.today() && !c.staff ? 'today' : ''}">${c.head}</div>`).join('')}
      <div class="tg-times" style="height:${H}px">${Array.from({ length: endH - startH }, (_, i) => `<div>${i ? US.pad(startH + i) + ':00' : ''}</div>`).join('')}</div>
      ${columns.map(c => {
        let shade = '';
        const w = c.staff ? engine.dayWindow(c.staff, c.date) : (biz.openingHours[D.dow(c.date)].open ? { start: T.toMin(biz.openingHours[D.dow(c.date)].start), end: T.toMin(biz.openingHours[D.dow(c.date)].end), busy: biz.openingHours[D.dow(c.date)].breaks.map(b => ({ a: T.toMin(b.start), b: T.toMin(b.end) })) } : null);
        const px = m => (m - startH * 60) * BUSY / 60;
        if (!w) shade = `<div class="off" style="top:0;height:${H}px"></div>`;
        else { shade = `<div class="off" style="top:0;height:${Math.max(0, px(w.start))}px"></div><div class="off" style="top:${px(w.end)}px;height:${Math.max(0, H - px(w.end))}px"></div>` +
          w.busy.map(b => `<div class="off" style="top:${px(Math.max(b.a, startH * 60))}px;height:${Math.max(0, px(Math.min(b.b, endH * 60)) - px(Math.max(b.a, startH * 60)))}px" title="${esc(b.why || 'Break')}"></div>`).join(''); }
        const slotsBtns = canCreate ? Array.from({ length: (endH - startH) * 2 }, (_, i) => { const t = T.fromMin(startH * 60 + i * 30); return `<button class="slotbtn" style="top:${i * BUSY / 2}px" data-new="${c.date}|${t}|${c.staff ? c.staff.id : ''}" aria-label="New appointment ${esc(D.fmt(c.date))} ${t}${c.staff ? ' with ' + esc(c.staff.firstName) : ''}" tabindex="-1"></button>`; }).join('') : '';
        const nl = c.date === D.today() && now >= startH * 60 && now <= endH * 60 ? `<div class="nowline" style="top:${px(now)}px"></div>` : '';
        return `<div class="tg-col" style="height:${H}px">${shade}${slotsBtns}${lanes(c.appts).map(o => evHtml(o, startH, !c.staff)).join('')}${nl}</div>`;
      }).join('')}</div>`;
  }

  US.pages.calendar = { title: 'Calendar', render(el) {
    const biz = store.currentBusiness();
    if (!cal.view) cal.view = window.innerWidth < 700 ? 'agenda' : 'week';
    const lock = US.app.isStaffOnly() ? US.app.myStaffId() : null;
    const staffAll = store.list('staff', { businessId: biz.id }).filter(s => !lock || s.id === lock);
    const services = store.list('services', { businessId: biz.id }).filter(s => !s.deleted);
    const appts = visibleAppts(biz);
    const [sh, eh] = hourBounds(biz);
    const d = cal.date;
    let title, body;
    if (cal.view === 'day') {
      title = D.long(d);
      const cols = staffAll.filter(s => (!cal.staff || s.id === cal.staff) && (s.status === 'active' || appts.some(a => a.staffId === s.id && a.date === d)))
        .map(s => ({ date: d, staff: s, head: `<span class="row" style="gap:8px">${ui.avatar(s)}<span>${esc(s.firstName)}<small>${engine.dayWindow(s, d) ? (w => T.fromMin(w.start) + '–' + T.fromMin(w.end))(engine.dayWindow(s, d)) : 'Not working'}</small></span></span>`, appts: appts.filter(a => a.date === d && a.staffId === s.id) }));
      body = cols.length ? `<div class="calgrid">${timeGrid(biz, cols, sh, eh)}</div>` : ui.empty('No staff to show', 'Adjust the filters.');
    } else if (cal.view === 'week') {
      const s0 = D.startOfWeek(d); const days = D.range(s0, D.add(s0, 6));
      title = `${D.fmt(s0, { day: 'numeric', month: 'short' })} – ${D.fmt(days[6], { day: 'numeric', month: 'short', year: 'numeric' })}`;
      body = `<div class="calgrid">${timeGrid(biz, days.map(x => ({ date: x, head: `${esc(D.fmt(x, { weekday: 'short' }))} ${D.parse(x).getDate()}<small>${appts.filter(a => a.date === x && a.status !== 'cancelled').length} booked</small>`, appts: appts.filter(a => a.date === x) })), sh, eh)}</div>`;
    } else if (cal.view === 'month') {
      title = D.month(d);
      const s0 = D.startOfWeek(D.startOfMonth(d)); const days = D.range(s0, D.add(s0, 41));
      body = `<div class="month" role="grid">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<div class="dow">${x}</div>`).join('')}${days.map(x => {
        const list = appts.filter(a => a.date === x).sort(US.by('startTime'));
        return `<button class="mcell ${x.slice(0, 7) !== d.slice(0, 7) ? 'out' : ''} ${x === D.today() ? 'today' : ''}" data-day="${x}" aria-label="${esc(D.long(x))}, ${list.length} appointments"><span class="dn">${D.parse(x).getDate()}</span>
          ${list.length ? `<span class="cnt">${list.length}</span>` : ''}${list.slice(0, 3).map(a => { const sf = store.get('staff', a.staffId), c = store.get('customers', a.customerId); return `<span class="mchip st-${a.status}" style="--c:${sf ? sf.color : '#555'}">${a.startTime} ${esc(c ? c.firstName : '')}</span>`; }).join('')}${list.length > 3 ? `<span class="mmore">+${list.length - 3} more</span>` : ''}</button>`; }).join('')}</div>`;
    } else {
      const s0 = D.startOfWeek(d); const days = D.range(s0, D.add(s0, 6));
      title = `${D.fmt(s0, { day: 'numeric', month: 'short' })} – ${D.fmt(days[6], { day: 'numeric', month: 'short' })}`;
      body = `<div class="agenda">${days.map(x => { const list = appts.filter(a => a.date === x).sort(US.by('startTime'));
        return `<h3 class="${x === D.today() ? 'today' : ''}"><span>${esc(D.fmt(x, { weekday: 'long', day: 'numeric', month: 'short' }))}</span><span class="small muted">${list.length || 'No'} appointments</span></h3>${list.length ? `<ul class="sched">${list.map(a => { const c = store.get('customers', a.customerId), s = store.get('services', a.serviceId), sf = store.get('staff', a.staffId);
          return `<li data-appt="${a.id}" tabindex="0" role="button"><span class="t" style="border-left:4px solid ${sf ? sf.color : '#555'};padding-left:8px">${a.startTime}<small>${a.endTime}</small></span><span class="w"><b>${esc(US.fullName(c))}</b><span>${esc(s ? s.name : '')} · ${esc(sf ? sf.firstName : '')}</span></span>${ui.statusBadge(a.status)}</li>`; }).join('')}</ul>` : ''}`; }).join('')}</div>`;
    }

    el.innerHTML = `<div class="pagehead"><div><h1>Calendar</h1><p>${lock ? 'Your appointments' : 'All staff'} · times in ${esc(biz.timezone)}</p></div>${US.app.can('edit:appointments') ? `<button class="btn primary" data-act="new">${icon('plus', 16)} New appointment</button>` : ''}</div>
      <div class="calbar"><div class="row" style="gap:6px"><button class="btn icon" data-nav="-1" aria-label="Previous">${icon('left')}</button><button class="btn" data-nav="0">Today</button><button class="btn icon" data-nav="1" aria-label="Next">${icon('right')}</button></div>
        <span class="range" aria-live="polite">${esc(title)}</span>
        <div class="seg" role="group" aria-label="Calendar view">${[['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['agenda', 'Agenda']].map(([k, l]) => `<button data-view="${k}" aria-pressed="${cal.view === k}">${l}</button>`).join('')}</div></div>
      <div class="filters">${lock ? '' : `<select class="input" data-f="staff" aria-label="Filter by staff"><option value="">All staff</option>${staffAll.map(s => `<option value="${s.id}" ${cal.staff === s.id ? 'selected' : ''}>${esc(US.fullName(s))}</option>`).join('')}</select>`}
        <select class="input" data-f="service" aria-label="Filter by service"><option value="">All services</option>${services.map(s => `<option value="${s.id}" ${cal.service === s.id ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}</select>
        <select class="input" data-f="status" aria-label="Filter by status"><option value="">All statuses</option>${Object.entries(US.STATUSES).map(([k, v]) => `<option value="${k}" ${cal.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        <input type="date" class="input" style="width:auto" data-f="jump" value="${d}" aria-label="Jump to date">
        ${cal.staff || cal.service || cal.status ? '<button class="btn ghost sm" data-act="clear">Clear filters</button>' : ''}</div>
      ${body}
      <div class="legend">${staffAll.map(s => `<span><i style="background:${s.color}"></i>${esc(s.firstName)}</span>`).join('')}<span><i style="background:repeating-linear-gradient(135deg,var(--panel2) 0 3px,transparent 3px 6px);border:1px solid var(--line)"></i>Closed, break or blocked</span><span>Striped event = pending approval</span>${US.app.can('edit:appointments') && (cal.view === 'day' || cal.view === 'week') ? '<span>Click an empty time to book</span>' : ''}</div>`;

    const grid = $('.calgrid', el);
    if (grid) { const top = (Math.max(T.toMin(D.today() === d || cal.view === 'week' ? T.fromMin(Math.max(D.nowMin() - 90, sh * 60)) : '08:00') - sh * 60, 0)) * BUSY / 60; grid.scrollTop = Math.max(0, top - 10); }
    on(el, 'click', '[data-nav]', (e, t) => { const n = +t.dataset.nav; cal.date = n === 0 ? D.today() : cal.view === 'day' ? D.add(cal.date, n) : cal.view === 'month' ? D.addMonths(cal.date, n) : D.add(cal.date, 7 * n); US.app.refresh(); });
    on(el, 'click', '[data-view]', (e, t) => { cal.view = t.dataset.view; US.app.refresh(); });
    on(el, 'click', '[data-day]', (e, t) => { cal.date = t.dataset.day; cal.view = 'day'; US.app.refresh(); });
    on(el, 'click', '[data-appt]', (e, t) => detail(t.dataset.appt));
    on(el, 'keydown', 'li[data-appt]', (e, t) => { if (e.key === 'Enter') detail(t.dataset.appt); });
    on(el, 'click', '[data-new]', (e, t) => { const [date, time, staffId] = t.dataset.new.split('|'); form({ date, startTime: time, staffId: staffId || cal.staff || '' }); });
    on(el, 'click', '[data-act="new"]', () => form({ date: cal.date >= D.today() ? cal.date : D.today(), staffId: cal.staff }));
    on(el, 'click', '[data-act="clear"]', () => { cal.staff = cal.service = cal.status = ''; US.app.refresh(); });
    el.addEventListener('change', e => { const f = e.target.dataset.f; if (!f) return; if (f === 'jump') { if (e.target.value) cal.date = e.target.value; } else cal[f] = e.target.value; US.app.refresh(); });
  } };

  // ================= Appointment list =================
  const al = { q: '', status: '', staff: '', service: '', when: 'upcoming', from: '', to: '', limit: 50 };
  US.pages.appointments = { title: 'Appointments', render(el) {
    const biz = store.currentBusiness(); const lock = US.app.isStaffOnly() ? US.app.myStaffId() : null;
    const staff = store.list('staff', { businessId: biz.id }), services = store.list('services', { businessId: biz.id });
    const nowT = D.nowDT(), q = al.q.toLowerCase();
    let list = store.list('appointments', { businessId: biz.id }).filter(a => {
      if (lock && a.staffId !== lock) return false;
      if (al.status && a.status !== al.status) return false; if (al.staff && a.staffId !== al.staff) return false; if (al.service && a.serviceId !== al.service) return false;
      const dt = D.dt(a.date, a.startTime);
      if (al.when === 'upcoming' && dt < nowT) return false; if (al.when === 'past' && dt >= nowT) return false; if (al.when === 'today' && a.date !== D.today()) return false;
      if (al.when === 'custom' && ((al.from && a.date < al.from) || (al.to && a.date > al.to))) return false;
      if (q) { const c = store.get('customers', a.customerId); const hay = [US.fullName(c), c && c.email, c && c.phone, a.ref].join(' ').toLowerCase(); if (!hay.includes(q)) return false; }
      return true; });
    list.sort((a, b) => { const x = D.dt(a.date, a.startTime), y = D.dt(b.date, b.startTime); return al.when === 'past' || al.when === 'all' ? (x < y ? 1 : -1) : (x < y ? -1 : 1); });
    const total = list.length, revenue = list.filter(a => a.status === 'completed').reduce((t, a) => t + a.price, 0);
    list = list.slice(0, al.limit);
    el.innerHTML = `<div class="pagehead"><div><h1>Appointments</h1><p>${total} matching · ${US.money(revenue, biz.currency)} completed revenue</p></div>${US.app.can('edit:appointments') ? `<button class="btn primary" data-act="new">${icon('plus', 16)} New appointment</button>` : ''}</div>
      <div class="filters"><div class="search"><input class="input" type="search" placeholder="Search customer, email, phone or ref" value="${esc(al.q)}" data-f="q" aria-label="Search appointments"></div>
        <select class="input" data-f="when" aria-label="Time range">${[['upcoming', 'Upcoming'], ['today', 'Today'], ['past', 'Past'], ['all', 'All dates'], ['custom', 'Custom range']].map(([k, l]) => `<option value="${k}" ${al.when === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select class="input" data-f="status" aria-label="Status"><option value="">All statuses</option>${Object.entries(US.STATUSES).map(([k, v]) => `<option value="${k}" ${al.status === k ? 'selected' : ''}>${v}</option>`).join('')}</select>
        ${lock ? '' : `<select class="input" data-f="staff" aria-label="Staff"><option value="">All staff</option>${staff.map(s => `<option value="${s.id}" ${al.staff === s.id ? 'selected' : ''}>${esc(US.fullName(s))}</option>`).join('')}</select>`}
        <select class="input" data-f="service" aria-label="Service"><option value="">All services</option>${services.map(s => `<option value="${s.id}" ${al.service === s.id ? 'selected' : ''}>${esc(s.name)}${s.deleted ? ' (deleted)' : ''}</option>`).join('')}</select>
        ${al.when === 'custom' ? `<input type="date" class="input" style="width:auto" data-f="from" value="${al.from}" aria-label="From"><input type="date" class="input" style="width:auto" data-f="to" value="${al.to}" aria-label="To">` : ''}</div>
      ${list.length ? `<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Date and time</th><th>Customer</th><th>Service</th><th>Staff</th><th class="num">Price</th><th>Status</th><th>Source</th><th><span class="sr">Actions</span></th></tr></thead><tbody>
        ${list.map(a => { const c = store.get('customers', a.customerId), s = store.get('services', a.serviceId), sf = store.get('staff', a.staffId);
          return `<tr class="click" data-appt="${a.id}"><td class="first" data-l="When"><b class="nowrap">${esc(D.fmt(a.date))}</b> <span class="nowrap">${a.startTime}–${a.endTime}</span></td><td data-l="Customer">${esc(US.fullName(c))}</td><td data-l="Service">${esc(s ? s.name : 'Deleted service')}</td>
            <td data-l="Staff">${esc(sf ? sf.firstName + ' ' + sf.lastName : '')}</td><td class="num" data-l="Price">${US.money(a.price, biz.currency)}</td><td data-l="Status">${ui.statusBadge(a.status)}</td><td data-l="Source" class="small">${a.bookingSource === 'public' ? 'Online' : 'Manual'}</td>
            <td class="act"><button class="btn sm" data-appt="${a.id}">View</button></td></tr>`; }).join('')}</tbody></table></div>
        ${total > al.limit ? `<div style="text-align:center;margin-top:16px"><button class="btn" data-act="more">Show more (${total - al.limit} left)</button></div>` : ''}`
        : ui.empty('No appointments match', 'Try another date range or clear the search.')}`;
    on(el, 'click', '[data-appt]', (e, t) => { e.stopPropagation(); detail(t.dataset.appt); });
    on(el, 'click', '[data-act="new"]', () => form({}));
    on(el, 'click', '[data-act="more"]', () => { al.limit += 50; US.app.refresh(); });
    const s = $('[data-f="q"]', el); s.addEventListener('input', US.debounce(() => { al.q = s.value; al.limit = 50; US.app.refresh(); const n = $('[data-f="q"]'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }, 200));
    el.addEventListener('change', e => { const f = e.target.dataset.f; if (!f || f === 'q') return; al[f] = e.target.value; al.limit = 50; US.app.refresh(); });
  } };
})(window.US);
