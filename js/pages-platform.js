/* Unit Stellar — Super Admin console: every business on the platform, account status, plans, usage and support. */
(function (US) {
  'use strict';
  const { esc, store, ui, D, T } = US;
  const { $, on, icon, field } = ui;

  const planOf = id => store.list('plans').find(p => p.id === id) || { id, name: id, price: 0 };
  const owner = b => store.list('users').find(u => u.businessId === b.id && u.role === 'owner');
  const acctBadge = b => b.accountStatus === 'suspended' ? ui.badge('Suspended', 'b-noshow') : b.onboarded === false ? ui.badge('Onboarding', 'b-pending') : ui.badge('Active', 'b-active');
  const bizBadge = b => ui.badge({ active: 'Taking bookings', unavailable: 'Paused', closed: 'Closed' }[b.status] || b.status, 'b-' + b.status);
  const logo = b => ui.avatar({ name: b.name, color: b.page.brandColor, logo: b.logo }, 'sq');

  function metrics(b) {
    const appts = store.list('appointments', { businessId: b.id }); const from = D.add(D.today(), -30), today = D.today();
    const last30 = appts.filter(a => a.date >= from && a.date <= today && a.status !== 'cancelled');
    const stamps = appts.map(a => a.updatedAt || a.createdAt).concat([b.updatedAt || b.createdAt]).filter(x => x && x <= D.stamp()).sort();
    return {
      staff: store.list('staff', { businessId: b.id }).filter(s => s.status === 'active').length,
      services: store.list('services', { businessId: b.id }).filter(s => !s.deleted).length,
      customers: store.list('customers', { businessId: b.id }).length,
      total: appts.length, last30: last30.length, online: last30.filter(a => a.bookingSource === 'public').length,
      revenue30: last30.filter(a => a.status === 'completed').reduce((t, a) => t + a.price, 0),
      lastActive: stamps[stamps.length - 1]
    };
  }
  const ago = stamp => { if (!stamp) return '—'; const d = D.diff(D.today(), D.iso(new Date(stamp))); return d <= 0 ? 'Today' : d === 1 ? 'Yesterday' : d < 30 ? d + ' days ago' : D.fromStamp(stamp).split(',')[0]; };

  function shell(app, active, inner) {
    const admin = store.currentAdmin();
    const open = store.list('supportRequests').filter(r => r.status !== 'resolved').length;
    const nav = [['platform', 'Overview', 'dashboard'], ['platform-businesses', 'Businesses', 'services'], ['platform-plans', 'Subscription plans', 'list'], ['platform-support', 'Support requests', 'bell']];
    app.innerHTML = `<div class="shell admin">
      <aside class="side" aria-label="Admin navigation"><a class="logo" href="#platform"><span class="mark" aria-hidden="true">✦</span>Unit Stellar</a>
        <div class="admin-tag">Platform admin</div>
        <ul class="nav">${nav.map(([h, l, i]) => `<li><a href="#${h}" ${h === active ? 'aria-current="page"' : ''}>${icon(i)}<span>${l}</span>${h === 'platform-support' && open ? `<span class="navcount">${open}</span>` : ''}</a></li>`).join('')}</ul>
        <div class="side-foot">${ui.langSwitch('dark')}<div class="userchip"><span class="avatar" style="background:var(--red)">✦</span><span><b style="display:block">${esc(US.fullName(admin))}</b><small>Super administrator</small></span></div>
          <button class="btn sm" data-act="alogout">${icon('logout', 16)} Log out</button></div></aside>
      <div class="scrim" data-act="anav-close"></div>
      <div class="main"><div class="topbar"><button class="btn ghost icon" data-act="anav-open" aria-label="Open menu">${icon('menu')}</button><span class="title">Platform admin</span>${ui.langSwitch()}</div>
        <div class="demo-bar"><span><b style="color:var(--ink)">Prototype</b> · Unit Stellar internal console · fictional data</span></div>
        <main class="content" id="apage">${inner}</main></div></div>`;
    on(app, 'click', '[data-act="alogout"]', () => { store.clearSession(); ui.toast('Logged out of the admin console'); US.app.go('login'); });
    on(app, 'click', '[data-act="anav-open"]', () => $('.shell', app).classList.add('navopen'));
    on(app, 'click', '[data-act="anav-close"]', () => $('.shell', app).classList.remove('navopen'));
    return $('#apage', app);
  }
  const hbars = rows => { const max = Math.max(1, ...rows.map(r => r.v)); return rows.map(r => `<div class="hbar"><span class="lab" title="${esc(r.l)}">${esc(r.l)}</span><span class="trk"><span class="fill" style="width:${(r.v / max) * 100}%"></span></span><span class="num">${esc(r.f || r.v)}</span></div>`).join(''); };

  // ================= Overview =================
  US.pages.platform = { bare: true, title: 'Platform overview · Unit Stellar admin', render(app) {
    const all = store.list('businesses'); const active = all.filter(b => b.accountStatus !== 'suspended' && b.onboarded !== false);
    const m = Object.fromEntries(all.map(b => [b.id, metrics(b)]));
    const month = D.today().slice(0, 7);
    const mrr = active.reduce((t, b) => t + planOf(b.plan).price, 0);
    const appts30 = all.reduce((t, b) => t + m[b.id].last30, 0), online30 = all.reduce((t, b) => t + m[b.id].online, 0);
    const months = Array.from({ length: 9 }, (_, i) => D.addMonths(D.startOfMonth(D.today()), i - 8).slice(0, 7));
    const signups = months.map(mo => ({ mo, n: all.filter(b => b.createdAt.slice(0, 7) === mo).length }));
    const maxS = Math.max(1, ...signups.map(s => s.n));
    const cats = US.CATEGORIES.map(c => ({ l: c, v: all.filter(b => b.category === c).length })).filter(x => x.v).sort((a, b) => b.v - a.v);
    const top = all.slice().sort((a, b) => m[b.id].last30 - m[a.id].last30).slice(0, 6);
    const attention = [
      ...store.list('supportRequests').filter(r => r.status === 'open').map(r => { const b = store.get('businesses', r.businessId); return { t: `Support: ${r.subject}`, s: b ? b.name : '', act: `data-ticket="${r.id}"`, badge: r.priority === 'high' ? ui.badge('High', 'b-noshow') : ui.badge('Awaiting reply', 'b-pending') }; }),
      ...all.filter(b => b.accountStatus === 'suspended').map(b => ({ t: `${b.name} is suspended`, s: b.suspendedReason || 'No reason recorded', act: `data-biz="${b.id}"`, badge: ui.badge('Suspended', 'b-noshow') })),
      ...all.filter(b => b.onboarded === false).map(b => ({ t: `${b.name} has not finished setup`, s: `Joined ${ago(b.createdAt)}`, act: `data-biz="${b.id}"`, badge: ui.badge('Onboarding', 'b-pending') }))
    ];
    const el = shell(app, 'platform', `<div class="pagehead"><div><h1>Platform overview</h1><p>${esc(D.long(D.today()))} · every business on Unit Stellar</p></div><a class="btn primary" href="#platform-businesses">View all businesses</a></div>
      <div class="kpis">
        <div class="kpi"><div class="k">Businesses joined</div><div class="v">${all.length}</div><div class="d">${all.filter(b => b.createdAt.slice(0, 7) === month).length} this month</div></div>
        <div class="kpi"><div class="k">Active accounts</div><div class="v">${active.length}</div><div class="d">${all.filter(b => b.accountStatus === 'suspended').length} suspended · ${all.filter(b => b.onboarded === false).length} onboarding</div></div>
        <div class="kpi"><div class="k">Paying accounts</div><div class="v">${active.filter(b => planOf(b.plan).price > 0).length}</div><div class="d">${active.filter(b => planOf(b.plan).price === 0).length} on free pilot</div></div>
        <div class="kpi"><div class="k">Monthly plan value</div><div class="v">${US.money(mrr, 'EUR')}</div><div class="d">simulated, no billing yet</div></div>
        <div class="kpi"><div class="k">Appointments, 30 days</div><div class="v">${appts30}</div><div class="d">across all businesses</div></div>
        <div class="kpi"><div class="k">Booked online</div><div class="v">${appts30 ? Math.round(online30 / appts30 * 100) : 0}%</div><div class="d">${online30} via booking pages</div></div>
      </div>
      <div class="cols" style="margin-top:32px">
        <section class="section"><div class="section-h"><h2>Needs attention</h2>${ui.badge(attention.length + ' items', 'plain')}</div>
          ${attention.length ? `<ul class="mini-list">${attention.map(a => `<li><span><b>${esc(a.t)}</b><br><span class="small muted">${esc(a.s)}</span></span><span class="row">${a.badge}<button class="btn sm" ${a.act}>Open</button></span></li>`).join('')}</ul>` : ui.empty('All clear', 'No open requests or blocked accounts.')}</section>
        <section class="section"><div class="section-h"><h2>Most active, last 30 days</h2></div>${hbars(top.map(b => ({ l: b.name, v: m[b.id].last30, f: m[b.id].last30 + ' bookings' })))}</section>
      </div>
      <div class="charts" style="margin-top:36px">
        <section class="section"><h2>New businesses by month</h2>
          <div class="vchart" style="height:160px">${signups.map(s => `<div class="col" tabindex="0"><span class="tip">${esc(D.month(s.mo + '-01'))}: ${s.n}</span><div class="bar ${s.mo === month ? 'red' : ''}" style="height:${s.n / maxS * 100}%"></div></div>`).join('')}</div>
          <div class="vaxis">${signups.map(s => `<span>${esc(D.fmt(s.mo + '-01', { month: 'short' }))}</span>`).join('')}</div></section>
        <section class="section"><h2>Businesses by industry</h2>${hbars(cats)}<p class="small muted" style="margin-top:10px">The same booking engine serves every industry.</p></section>
      </div>`);
    on(el, 'click', '[data-biz]', (e, t) => detail(t.dataset.biz));
    on(el, 'click', '[data-ticket]', (e, t) => ticket(t.dataset.ticket));
  } };

  // ================= Businesses =================
  const bf = { q: '', cat: '', plan: '', acct: '', sort: 'joined' };
  US.pages['platform-businesses'] = { bare: true, title: 'Businesses · Unit Stellar admin', render(app) {
    const all = store.list('businesses'); const q = bf.q.toLowerCase();
    let rows = all.map(b => ({ b, m: metrics(b), o: owner(b) })).filter(({ b, o }) => {
      if (bf.cat && b.category !== bf.cat) return false; if (bf.plan && b.plan !== bf.plan) return false;
      if (bf.acct === 'active' && (b.accountStatus === 'suspended' || b.onboarded === false)) return false;
      if (bf.acct === 'suspended' && b.accountStatus !== 'suspended') return false; if (bf.acct === 'onboarding' && b.onboarded !== false) return false;
      if (q && ![b.name, b.city, b.email, b.slug, o && US.fullName(o), o && o.email].join(' ').toLowerCase().includes(q)) return false; return true; });
    rows.sort(bf.sort === 'name' ? (a, b) => a.b.name.localeCompare(b.b.name) : bf.sort === 'activity' ? (a, b) => b.m.last30 - a.m.last30 : (a, b) => (b.b.createdAt > a.b.createdAt ? 1 : -1));
    const el = shell(app, 'platform-businesses', `<div class="pagehead"><div><h1>Businesses</h1><p>${all.length} businesses have joined · showing ${rows.length}</p></div></div>
      <div class="filters"><div class="search"><input class="input" type="search" data-f="q" value="${esc(bf.q)}" placeholder="Search name, owner, email, city or URL" aria-label="Search businesses"></div>
        <select class="input" data-f="cat" aria-label="Industry"><option value="">All industries</option>${US.CATEGORIES.map(c => `<option ${bf.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <select class="input" data-f="plan" aria-label="Plan"><option value="">All plans</option>${store.list('plans').map(p => `<option value="${p.id}" ${bf.plan === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
        <select class="input" data-f="acct" aria-label="Account status"><option value="">All accounts</option>${[['active', 'Active'], ['onboarding', 'Still onboarding'], ['suspended', 'Suspended']].map(([k, l]) => `<option value="${k}" ${bf.acct === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <select class="input" data-f="sort" aria-label="Sort"><option value="joined" ${bf.sort === 'joined' ? 'selected' : ''}>Newest first</option><option value="activity" ${bf.sort === 'activity' ? 'selected' : ''}>Most active</option><option value="name" ${bf.sort === 'name' ? 'selected' : ''}>Name A–Z</option></select></div>
      ${rows.length ? `<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Business</th><th>Industry</th><th>Owner</th><th>Joined</th><th>Plan</th><th class="num">Bookings 30d</th><th>Last active</th><th>Status</th></tr></thead><tbody>
        ${rows.map(({ b, m, o }) => `<tr class="click" data-biz="${b.id}" tabindex="0"><td class="first bizcol"><div class="who">${logo(b)}<div><b>${esc(b.name)}</b><small>${esc(b.city || '—')}</small></div></div></td>
          <td data-l="Industry">${esc(b.category)}</td><td data-l="Owner">${o ? esc(US.fullName(o)) : '—'}</td>
          <td data-l="Joined" class="nowrap">${esc(D.fmt(b.createdAt.slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' }))}</td><td data-l="Plan">${esc(planOf(b.plan).name)}</td>
          <td class="num" data-l="Bookings 30d">${m.last30}</td><td data-l="Last active" class="nowrap">${esc(ago(m.lastActive))}</td><td data-l="Status"><span class="stackb">${acctBadge(b)}${b.status !== 'active' ? bizBadge(b) : ''}</span></td></tr>`).join('')}</tbody></table></div>`
        : ui.empty('No businesses match', 'Clear the filters to see every account.')}`);
    on(el, 'click', '[data-biz]', (e, t) => detail(t.dataset.biz));
    on(el, 'keydown', '[data-biz]', (e, t) => { if (e.key === 'Enter') detail(t.dataset.biz); });
    el.addEventListener('change', e => { const f = e.target.dataset.f; if (f && f !== 'q') { bf[f] = e.target.value; US.app.refresh(); } });
    const s = $('[data-f="q"]', el); s.addEventListener('input', US.debounce(() => { bf.q = s.value; US.app.refresh(); const n = $('[data-f="q"]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200));
  } };

  function detail(id) {
    const b = store.get('businesses', id); if (!b) return; const m = metrics(b), o = owner(b);
    const tickets = store.list('supportRequests', { businessId: b.id });
    const staff = store.list('staff', { businessId: b.id });
    const md = ui.modal({ title: b.name, size: 'wide', body: `
      <div class="row" style="margin-bottom:16px">${logo(b)}<span class="row" style="gap:6px">${acctBadge(b)}${bizBadge(b)}${ui.badge(planOf(b.plan).name, 'plain')}</span><span class="small muted">booking.unitstellar.com/${esc(b.slug)}</span></div>
      ${b.accountStatus === 'suspended' ? `<div class="notice bad" style="margin-bottom:16px"><span><b>Suspended.</b> ${esc(b.suspendedReason || 'No reason recorded')}. The owner cannot log in and the booking page is offline.</span></div>` : ''}
      <div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:22px"><div class="kpi"><div class="k">Bookings, 30 days</div><div class="v">${m.last30}</div></div><div class="kpi"><div class="k">All-time bookings</div><div class="v">${m.total}</div></div><div class="kpi"><div class="k">Customers</div><div class="v">${m.customers}</div></div><div class="kpi"><div class="k">Revenue, 30 days</div><div class="v">${US.money(m.revenue30, b.currency)}</div></div></div>
      <div class="grid2">
        <dl class="dl"><dt>Owner</dt><dd>${o ? `<b>${esc(US.fullName(o))}</b><br><span class="small">${esc(o.email)}</span>` : '—'}</dd><dt>Industry</dt><dd>${esc(b.category)}</dd><dt>Location</dt><dd>${esc([b.address, b.city, b.country].filter(Boolean).join(', ') || '—')}</dd>
          <dt>Contact</dt><dd>${esc(b.email || '—')}<br>${esc(b.phone || '')}</dd><dt>Joined</dt><dd>${esc(D.fromStamp(b.createdAt))}</dd><dt>Last active</dt><dd>${esc(ago(m.lastActive))}</dd></dl>
        <dl class="dl"><dt>Setup</dt><dd>${b.onboarded === false ? `Onboarding step ${(b.onboardingStep || 0) + 1} of 6` : 'Complete'}</dd><dt>Staff</dt><dd>${m.staff} active · ${esc(staff.map(s => s.firstName).join(', '))}</dd><dt>Services</dt><dd>${m.services}</dd>
          <dt>Online booking</dt><dd>${b.page.onlineBooking ? 'On' : 'Off'} · ${m.last30 ? Math.round(m.online / m.last30 * 100) : 0}% of recent bookings online</dd><dt>Time zone</dt><dd>${esc(b.timezone)} · ${esc(b.currency)}</dd></dl></div>
      <div class="grid2" style="margin-top:20px">${field({ name: 'plan', label: 'Subscription plan', type: 'select', value: b.plan, options: store.list('plans').map(p => [p.id, `${p.name} · ${US.money(p.price, 'EUR')}/month`]) })}<div class="field"><span class="lbl">&nbsp;</span><span class="hint">Plan changes are recorded only; no billing runs in the prototype.</span></div></div>
      <h3 style="margin:22px 0 8px">Support requests</h3>${tickets.length ? `<ul class="mini-list">${tickets.map(r => `<li><span><b>${esc(r.subject)}</b><br><span class="small muted">${esc(ago(r.createdAt))}</span></span><span class="row">${ui.badge(r.status === 'resolved' ? 'Resolved' : r.status === 'pending' ? 'Waiting on business' : 'Awaiting reply', r.status === 'resolved' ? 'b-completed' : 'b-pending')}<button class="btn sm" data-ticket="${r.id}">Open</button></span></li>`).join('')}</ul>` : '<p class="small muted">None</p>'}`,
      footer: `<div class="left"><a class="btn" href="#book-${esc(b.slug)}" data-close>${icon('ext', 15)} Public page</a><button class="btn" data-act="imp">Open dashboard as owner</button></div>
        ${b.accountStatus === 'suspended' ? '<button class="btn primary" data-act="reactivate">Reactivate account</button>' : '<button class="btn danger" data-act="suspend">Suspend account</button>'}`,
      onMount(el) {
        $('#f-plan', el).addEventListener('change', e => { store.update('businesses', b.id, { plan: e.target.value }); ui.toast(`${b.name} moved to ${planOf(e.target.value).name}`); });
        on(el, 'click', '[data-ticket]', (e, t) => { md.close(); ticket(t.dataset.ticket); });
        on(el, 'click', '[data-act="imp"]', () => { if (!o) return ui.toast('This business has no owner account.', 'error');
          store.setSession({ userId: o.id, businessId: b.id, impersonatedBy: store.session.adminId }); md.close(); ui.toast(`Viewing ${b.name} as ${o.firstName}`); US.app.go(b.onboarded === false ? 'onboarding' : 'dashboard'); });
        on(el, 'click', '[data-act="suspend"]', async () => { md.close();
          const reason = await ui.confirm({ title: `Suspend ${esc(b.name)}?`, message: 'The owner and staff will be logged out and cannot sign in. The public booking page goes offline. Existing appointments are kept.', input: 'Reason (shown to the owner)', placeholder: 'e.g. Terms of service review', confirmText: 'Suspend account', danger: true });
          if (reason === false) return detail(b.id); store.update('businesses', b.id, { accountStatus: 'suspended', suspendedReason: reason || 'Suspended by Unit Stellar' }); ui.toast(`${b.name} suspended`); detail(b.id); });
        on(el, 'click', '[data-act="reactivate"]', () => { store.update('businesses', b.id, { accountStatus: 'active', suspendedReason: '' }); md.close(); ui.toast(`${b.name} reactivated`); detail(b.id); });
      } });
  }

  // ================= Plans =================
  US.pages['platform-plans'] = { bare: true, title: 'Plans · Unit Stellar admin', render(app) {
    const plans = store.list('plans'), all = store.list('businesses');
    const el = shell(app, 'platform-plans', `<div class="pagehead"><div><h1>Subscription plans</h1><p>Define what businesses can subscribe to. Billing is not connected in the prototype.</p></div><button class="btn primary" data-act="newplan">${icon('plus', 16)} New plan</button></div>
      <div class="staff-grid">${plans.map(p => { const subs = all.filter(b => b.plan === p.id); const live = subs.filter(b => b.accountStatus !== 'suspended');
        return `<article class="staff-card" style="${p.active ? '' : 'opacity:.6'}"><div class="row between"><h3 style="font-size:20px">${esc(p.name)}</h3>${p.active ? ui.badge('Available', 'b-active') : ui.badge('Retired', 'b-inactive')}</div>
          <div class="kpi" style="padding:0"><div class="v">${US.money(p.price, 'EUR')}<span class="small muted" style="font-weight:500"> / month</span></div></div>
          <p class="small">${esc(p.features)}</p><p class="small muted">Up to ${p.staffLimit} staff</p>
          <p class="small"><b>${subs.length}</b> businesses · <b>${US.money(live.length * p.price, 'EUR')}</b> monthly value</p>
          <div class="tags">${subs.slice(0, 6).map(b => `<span class="tag">${esc(b.name)}</span>`).join('')}${subs.length > 6 ? `<span class="tag">+${subs.length - 6}</span>` : ''}</div>
          <div class="row" style="margin-top:auto"><button class="btn sm" data-plan="${p.id}">Edit plan</button></div></article>`; }).join('')}</div>`);
    on(el, 'click', '[data-plan]', (e, t) => planForm(t.dataset.plan));
    on(el, 'click', '[data-act="newplan"]', () => planForm(null));
  } };
  function planForm(id) {
    const p = id ? store.list('plans').find(x => x.id === id) : { name: '', price: 0, staffLimit: 5, features: '', active: true };
    const m = ui.modal({ title: id ? `Edit ${p.name}` : 'New plan', body: `<form id="plf" class="stack-md" novalidate><div class="grid2">${field({ name: 'name', label: 'Plan name', value: p.name, required: true })}${field({ name: 'price', label: 'Price per month (EUR)', type: 'number', value: p.price, required: true, attrs: 'min="0" step="1"' })}
      ${field({ name: 'staffLimit', label: 'Staff limit', type: 'number', value: p.staffLimit, attrs: 'min="1"' })}<span></span>${field({ name: 'features', label: 'What’s included', type: 'textarea', value: p.features, cls: 'span2' })}</div>${ui.toggle('active', 'Available for new businesses', p.active)}</form>`,
      footer: `<button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Save plan</button>`,
      onMount(el) { on(el, 'click', '[data-save]', () => { const f = $('#plf', el), d = ui.formData(f);
        if (!ui.showErrors(f, ui.requireFields(d, { name: 'Plan name', price: 'Price' }))) return;
        const rec = { name: d.name, price: +d.price, staffLimit: +d.staffLimit || 1, features: d.features, active: d.active };
        if (id) store.update('plans', id, rec); else store.create('plans', Object.assign({ id: US.slugify(d.name) + '-' + Date.now().toString(36).slice(-3) }, rec));
        m.close(); ui.toast('Plan saved'); }); } });
  }

  // ================= Support =================
  const sf = { status: 'unresolved' };
  US.pages['platform-support'] = { bare: true, title: 'Support · Unit Stellar admin', render(app) {
    const list = store.list('supportRequests').filter(r => sf.status === 'all' || (sf.status === 'unresolved' ? r.status !== 'resolved' : r.status === sf.status)).sort((a, b) => b.createdAt > a.createdAt ? 1 : -1);
    const el = shell(app, 'platform-support', `<div class="pagehead"><div><h1>Support requests</h1><p>Messages businesses send from Business settings → Account.</p></div></div>
      <div class="filters"><div class="seg" role="group" aria-label="Status">${[['unresolved', 'Unresolved'], ['open', 'Awaiting reply'], ['pending', 'Waiting on business'], ['resolved', 'Resolved'], ['all', 'All']].map(([k, l]) => `<button data-s="${k}" aria-pressed="${sf.status === k}">${l}</button>`).join('')}</div></div>
      ${list.length ? `<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Request</th><th>Business</th><th>Priority</th><th>Received</th><th>Status</th></tr></thead><tbody>${list.map(r => { const b = store.get('businesses', r.businessId);
        return `<tr class="click" data-ticket="${r.id}" tabindex="0"><td class="first"><b>${esc(r.subject)}</b><br><span class="small muted">${esc(r.message.slice(0, 80))}${r.message.length > 80 ? '…' : ''}</span></td><td data-l="Business">${esc(b ? b.name : 'Deleted business')}</td>
          <td data-l="Priority">${r.priority === 'high' ? ui.badge('High', 'b-noshow') : esc(r.priority[0].toUpperCase() + r.priority.slice(1))}</td><td data-l="Received" class="nowrap">${esc(ago(r.createdAt))}</td>
          <td data-l="Status">${ui.badge(r.status === 'resolved' ? 'Resolved' : r.status === 'pending' ? 'Waiting on business' : 'Awaiting reply', r.status === 'resolved' ? 'b-completed' : r.status === 'pending' ? 'b-confirmed' : 'b-pending')}</td></tr>`; }).join('')}</tbody></table></div>`
        : ui.empty('Nothing here', 'No requests with this status.')}`);
    on(el, 'click', '[data-s]', (e, t) => { sf.status = t.dataset.s; US.app.refresh(); });
    on(el, 'click', '[data-ticket]', (e, t) => ticket(t.dataset.ticket));
    on(el, 'keydown', '[data-ticket]', (e, t) => { if (e.key === 'Enter') ticket(t.dataset.ticket); });
  } };
  function ticket(id) {
    const r = store.get('supportRequests', id); if (!r) return; const b = store.get('businesses', r.businessId), o = b && owner(b);
    const m = ui.modal({ title: r.subject, body: `<p class="small muted" style="margin-bottom:12px">${esc(b ? b.name : '')}${o ? ' · ' + esc(US.fullName(o)) + ' · ' + esc(o.email) : ''} · ${esc(D.fromStamp(r.createdAt))}</p>
      <div class="card flat"><p style="white-space:pre-wrap">${esc(r.message)}</p></div>
      ${(r.replies || []).map(x => `<div class="card" style="margin-top:10px;${x.from === 'admin' ? 'border-left:4px solid var(--red)' : ''}"><p class="small muted">${x.from === 'admin' ? 'Unit Stellar support' : esc(b ? b.name : 'Business')} · ${esc(D.fromStamp(x.at))}</p><p style="margin-top:6px;white-space:pre-wrap">${esc(x.text)}</p></div>`).join('')}
      <div class="field" style="margin-top:16px"><label for="rep">Reply</label><textarea class="input" id="rep" placeholder="Write a reply to the business (shown in their settings; no email is sent)"></textarea></div>
      <div class="grid2" style="margin-top:12px">${field({ name: 'st', label: 'Status', type: 'select', value: r.status, options: [['open', 'Awaiting reply'], ['pending', 'Waiting on business'], ['resolved', 'Resolved']] })}${field({ name: 'pr', label: 'Priority', type: 'select', value: r.priority, options: [['low', 'Low'], ['normal', 'Normal'], ['high', 'High']] })}</div>`,
      footer: `<div class="left">${b ? `<button class="btn" data-biz="${b.id}">View business</button>` : ''}</div><button class="btn" data-close>Close</button><button class="btn primary" data-save>Save</button>`,
      onMount(el) {
        on(el, 'click', '[data-biz]', (e, t) => { m.close(); detail(t.dataset.biz); });
        on(el, 'click', '[data-save]', () => { const text = $('#rep', el).value.trim(); let status = $('#f-st', el).value;
          if (text && status === 'open') status = 'pending';
          store.update('supportRequests', r.id, { status, priority: $('#f-pr', el).value, replies: (r.replies || []).concat(text ? [{ from: 'admin', text, at: D.stamp() }] : []) });
          m.close(); ui.toast(text ? 'Reply saved — the business sees it in their settings' : 'Request updated'); });
      } });
  }

  US.platform = { detail, metrics };
})(window.US);
