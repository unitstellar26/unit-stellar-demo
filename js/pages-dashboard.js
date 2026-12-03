/* Unit Stellar — Overview dashboard. Every figure is computed from the shared appointment data. */
(function (US) {
  'use strict';
  const { esc, store, ui, D, T, engine } = US;
  const { $, on, icon } = ui;
  const st = { range: 'week', from: null, to: null };

  function rangeDates() {
    const t = D.today();
    if (st.range === 'today') return [t, t];
    if (st.range === 'week') { const s = D.startOfWeek(t); return [s, D.add(s, 6)]; }
    if (st.range === 'month') return [D.startOfMonth(t), D.endOfMonth(t)];
    return [st.from || D.add(t, -13), st.to || t];
  }

  function vchart(rows, key, fmt, red) {
    const max = Math.max(1, ...rows.map(r => r[key]));
    const step = Math.ceil(rows.length / 10);
    return `<div class="vchart" role="img" aria-label="Chart">${rows.map(r => `<div class="col" tabindex="0"><span class="tip">${esc(D.fmt(r.date, { day: 'numeric', month: 'short' }))}: ${esc(fmt(r[key]))}</span><div class="bar ${red ? 'red' : ''}" style="height:${(r[key] / max) * 100}%"></div></div>`).join('')}</div>
      <div class="vaxis">${rows.map((r, i) => `<span>${i % step === 0 ? esc(D.fmt(r.date, rows.length > 8 ? { day: 'numeric' } : { weekday: 'short' })) : ''}</span>`).join('')}</div>`;
  }
  const hbars = (rows) => { const max = Math.max(1, ...rows.map(r => r.v)); return rows.map(r => `<div class="hbar"><span class="lab" title="${esc(r.l)}">${esc(r.l)}</span><span class="trk"><span class="fill" style="width:${(r.v / max) * 100}%;${r.c ? 'background:' + r.c : ''}"></span></span><span class="num">${esc(r.f || r.v)}</span></div>`).join(''); };

  US.pages.dashboard = { title: 'Overview', render(el) {
    const biz = store.currentBusiness(), user = store.currentUser();
    const staffId = US.app.isStaffOnly() ? US.app.myStaffId() : null;
    const [from, to] = rangeDates();
    const s = engine.stats(biz.id, from, to, staffId);
    const chartFrom = D.diff(to, from) < 6 ? D.add(to, -6) : from;
    const cs = chartFrom === from ? s : engine.stats(biz.id, chartFrom, to, staffId);
    const money = v => US.money(v, biz.currency);
    const all = store.list('appointments', { businessId: biz.id }).filter(a => !staffId || a.staffId === staffId);
    const today = all.filter(a => a.date === D.today()).sort(US.by('startTime'));
    const nowT = D.nowDT();
    const upcoming = all.filter(a => D.dt(a.date, a.startTime) > nowT && a.date !== D.today() && ['confirmed', 'pending'].includes(a.status)).sort((a, b) => D.dt(a.date, a.startTime) < D.dt(b.date, b.startTime) ? -1 : 1).slice(0, 6);
    const pending = all.filter(a => a.status === 'pending' && D.dt(a.date, a.startTime) > nowT).sort(US.by('date'));
    const hr = new Date().getHours();
    const rangeLabel = st.range === 'today' ? 'today' : st.range === 'week' ? 'this week' : st.range === 'month' ? 'this month' : `${D.fmt(from)} – ${D.fmt(to)}`;
    const row = a => { const c = store.get('customers', a.customerId), sv = store.get('services', a.serviceId), sf = store.get('staff', a.staffId);
      return `<li data-appt="${a.id}" tabindex="0" role="button" aria-label="Open appointment"><span class="t">${a.startTime}<small>${a.date === D.today() ? T.dur(a.duration) : esc(D.fmt(a.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</small></span>
        <span class="w"><b>${esc(US.fullName(c))}</b><span>${esc(sv ? sv.name : 'Deleted service')} · ${esc(sf ? sf.firstName : '')}</span></span>${ui.statusBadge(a.status)}</li>`; };

    el.innerHTML = `<div class="pagehead"><div class="hello">${ui.mascot('happy', 64)}<div><h1>Good ${hr < 12 ? 'morning' : hr < 18 ? 'afternoon' : 'evening'}, ${esc(user.firstName)}</h1><p>${esc(D.long(D.today()))}${staffId ? ' · showing your own appointments' : ''}</p></div></div>
      <div class="row"><div class="seg" role="group" aria-label="Date range">${[['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['custom', 'Custom']].map(([k, l]) => `<button data-range="${k}" aria-pressed="${st.range === k}">${l}</button>`).join('')}</div>
      ${US.app.can('edit:appointments') ? `<button class="btn primary" data-act="new">${icon('plus', 16)} New appointment</button>` : ''}</div></div>
      ${st.range === 'custom' ? `<div class="row" style="margin:-8px 0 18px"><label class="row small">From <input type="date" class="input" style="width:auto" data-c="from" value="${from}"></label><label class="row small">To <input type="date" class="input" style="width:auto" data-c="to" value="${to}"></label></div>` : ''}
      <div class="kpis">
        <div class="kpi"><span class="kico">${icon('calendar', 18)}</span><div class="k">Today’s appointments</div><div class="v">${s.today}</div><div class="d">${today.filter(a => a.status === 'completed').length} completed so far</div></div>
        <div class="kpi"><span class="kico">${icon('clock', 18)}</span><div class="k">Upcoming</div><div class="v">${s.upcoming}</div><div class="d">${pending.length} awaiting approval</div></div>
        <div class="kpi"><span class="kico">${icon('check', 18)}</span><div class="k">Completed ${esc(rangeLabel)}</div><div class="v">${s.completed}</div><div class="d">${s.noshow} no-shows</div></div>
        <div class="kpi"><span class="kico">${icon('xcircle', 18)}</span><div class="k">Cancelled ${esc(rangeLabel)}</div><div class="v">${s.cancelled}</div><div class="d">${s.list.length ? Math.round(s.cancelled / s.list.length * 100) : 0}% of bookings</div></div>
        <div class="kpi"><span class="kico">${icon('customers', 18)}</span><div class="k">Total customers</div><div class="v">${s.customers}</div><div class="d">in your directory</div></div>
        <div class="kpi"><span class="kico">${icon('coin', 18)}</span><div class="k">Estimated revenue</div><div class="v">${money(s.revenue)}</div><div class="d">+ ${money(s.expected)} booked</div></div>
      </div>
      <div class="cols" style="margin-top:32px">
        <section class="section"><div class="section-h"><h2>Today’s schedule</h2><a href="#calendar" class="btn sm">Open calendar</a></div>
          ${today.length ? `<ul class="sched">${today.map(row).join('')}</ul>` : ui.empty('Nothing booked today', 'Share your booking page to fill the gaps.')}</section>
        <div class="stack-lg">
          ${pending.length ? `<section class="section"><div class="section-h"><h2>Awaiting approval</h2>${ui.badge(pending.length + ' pending', 'b-pending')}</div>
            <ul class="mini-list">${pending.slice(0, 4).map(a => { const c = store.get('customers', a.customerId), sv = store.get('services', a.serviceId);
              return `<li><span><b>${esc(US.fullName(c))}</b><br><span class="small muted">${esc(sv ? sv.name : '')} · ${esc(D.fmt(a.date))} ${a.startTime}</span></span><span class="row"><button class="btn sm" data-appt="${a.id}">View</button><button class="btn sm primary" data-approve="${a.id}">Confirm</button></span></li>`; }).join('')}</ul></section>` : ''}
          <section class="section"><div class="section-h"><h2>Coming up</h2><a href="#appointments" class="btn sm">All appointments</a></div>
            ${upcoming.length ? `<ul class="sched">${upcoming.map(row).join('')}</ul>` : ui.empty('No upcoming bookings', '')}</section>
        </div>
      </div>
      <section class="section" style="margin-top:36px"><div class="section-h"><h2>Activity ${chartFrom === from ? esc(rangeLabel) : 'over the last 7 days'}</h2><span class="small muted">${esc(D.fmt(chartFrom))} – ${esc(D.fmt(to))}</span></div>
        <div class="charts">
          <div><h3>Appointments over time</h3><p class="small muted">Bookings per day, excluding cancellations</p>${vchart(cs.byDay, 'count', v => v + ' appointments')}</div>
          <div><h3>Revenue over time</h3><p class="small muted">Completed appointments only</p>${vchart(cs.byDay, 'revenue', money, true)}</div>
          <div><h3>Status distribution</h3><p class="small muted">${s.list.length} appointments ${esc(rangeLabel)}</p><div style="margin-top:12px">${hbars(Object.keys(US.STATUSES).map(k => ({ l: US.STATUSES[k], v: s[k] || 0, c: `var(--${{ pending: 'warn', confirmed: 'info', completed: 'ok', cancelled: 'mute', noshow: 'bad' }[k]})` })))}</div></div>
          <div><h3>Most popular services</h3><p class="small muted">By number of bookings ${esc(rangeLabel)}</p><div style="margin-top:12px">${s.popular.length ? hbars(s.popular.slice(0, 6).map(p => ({ l: p.service.name, v: p.n }))) : '<p class="muted small">No bookings in this range.</p>'}</div></div>
        </div>
        <p class="small muted" style="margin-top:18px">Revenue is an operational estimate from completed appointments, not accounting figures.</p></section>`;

    on(el, 'click', '[data-range]', (e, t) => { st.range = t.dataset.range; US.app.refresh(); });
    el.addEventListener('change', e => { if (e.target.dataset.c) { st[e.target.dataset.c] = e.target.value; if (st.from && st.to && st.from > st.to) { ui.toast('Start date must be before end date.', 'error'); return; } US.app.refresh(); } });
    on(el, 'click', '[data-act="new"]', () => US.appt.form({}));
    on(el, 'click', '[data-approve]', (e, t) => { e.stopPropagation(); const r = US.api.setStatus(t.dataset.approve, 'confirmed'); r.ok ? ui.toast('Booking confirmed — customer notified (simulated)') : ui.toast(r.error, 'error'); });
    on(el, 'click', '[data-appt]', (e, t) => US.appt.detail(t.dataset.appt));
    on(el, 'keydown', '[data-appt]', (e, t) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); US.appt.detail(t.dataset.appt); } });
  } };
})(window.US);
