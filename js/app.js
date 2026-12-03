/* Unit Stellar — app shell: hash router, permissions, sidebar navigation, demo controls. */
(function (US) {
  'use strict';
  const { esc, store, ui } = US;
  const { icon, $, on } = ui;
  US.pages = US.pages || {};

  const NAV = [
    ['dashboard', 'Overview', 'dashboard'], ['calendar', 'Calendar', 'calendar'], ['appointments', 'Appointments', 'list'],
    ['services', 'Services', 'services'], ['staff', 'Staff', 'staff'], ['customers', 'Customers', 'customers'],
    ['availability', 'Availability', 'clock'], ['booking-page', 'Public booking page', 'globe'], ['business-settings', 'Business settings', 'settings'],
    ['account', 'Account settings', 'user']
  ];

  // Role-based permissions (demonstration of the future RBAC model)
  const PERMS = {
    owner: ['*'],
    admin: ['*'],
    staff: ['view:dashboard', 'view:calendar', 'view:appointments', 'view:services', 'view:customers', 'view:availability', 'view:account', 'edit:appointments', 'edit:customers', 'edit:ownAvailability']
  };
  function role() { const u = store.currentUser(); return u ? u.role : null; }
  function can(p) { const r = PERMS[role()] || []; return r.includes('*') || r.includes(p); }
  function isStaffOnly() { return role() === 'staff'; }
  function myStaffId() { const u = store.currentUser(); return u && u.staffId; }

  const PUBLIC = ['login', 'register', 'forgot'];
  const PLATFORM = ['platform', 'platform-businesses', 'platform-plans', 'platform-support'];
  let current = null, navOpen = false;

  function route() {
    const raw = (location.hash || '').replace(/^#/, '');
    const s = store.session, user = store.currentUser(), biz = store.currentBusiness();
    if (raw.startsWith('book-')) return render('public', { slug: raw.slice(5) });
    if (PUBLIC.includes(raw)) return render(raw);
    if (raw.startsWith('platform')) {
      if (!s || !s.adminId) { if (s && s.impersonatedBy) { store.setSession({ adminId: s.impersonatedBy }); return render(PLATFORM.includes(raw) ? raw : 'platform'); } return go('login'); }
      return render(PLATFORM.includes(raw) ? raw : 'platform');
    }
    if (s && s.adminId) return go('platform');
    if (!s || !user || !biz) return go(raw === 'register' ? 'register' : 'login');
    if (biz.accountStatus === 'suspended' && !s.impersonatedBy) { store.clearSession(); ui.toast('This account is suspended. Contact Unit Stellar support.', 'error'); return go('login'); }
    if (biz.onboarded === false && raw !== 'onboarding') return go('onboarding');
    if (raw === 'onboarding') return render('onboarding');
    const name = NAV.some(n => n[0] === raw) ? raw : 'dashboard';
    if (!can('view:' + name)) { if (raw) ui.toast('Your role does not have access to that page.', 'error'); return go('dashboard'); }
    render(name);
  }
  function go(name) { if (location.hash !== '#' + name) { suppress = true; location.hash = name; } route(); window.scrollTo(0, 0); }
  let suppress = false;

  function render(name, params) {
    current = { name, params };
    const app = $('#app');
    const page = US.pages[name];
    if (!page) { app.innerHTML = `<div class="boot">Page not found. <a href="#dashboard">Go to dashboard</a></div>`; return; }
    if (page.bare) { app.innerHTML = '<div class="bare"></div>'; document.title = (page.title || 'Unit Stellar'); page.render(app.firstChild, params || {}); document.title = US.t(document.title); return; }
    const biz = store.currentBusiness(), user = store.currentUser();
    const navItem = NAV.find(n => n[0] === name);
    document.title = (navItem ? navItem[1] : page.title) + ' · ' + biz.name;
    const demoUsers = store.list('users').filter(u => u.businessId === biz.id);
    app.innerHTML = `<div class="shell ${navOpen ? 'navopen' : ''}">
      <aside class="side" aria-label="Main navigation">
        <a class="logo" href="#dashboard"><span class="mark" aria-hidden="true">✦</span>Unit Stellar</a>
        <button class="bizpick" data-act="switch-biz" aria-label="Switch demo business">${ui.avatar({ name: biz.name, color: biz.page.brandColor, logo: biz.logo }, 'sq')}
          <span style="flex:1;min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(biz.name)}</b><small>${esc(biz.category)} · switch</small></span></button>
        <ul class="nav">${NAV.map((n, i) => (i === 7 || i === 9 ? '<li class="nav-sep" role="separator"></li>' : '') + (can('view:' + n[0]) ? `<li><a href="#${n[0]}" ${n[0] === name ? 'aria-current="page"' : ''}>${icon(n[2])}<span>${n[1]}</span></a></li>` : '')).join('')}</ul>
        <div class="side-foot">${ui.langSwitch('dark')}
          <div class="userchip">${ui.avatar(Object.assign({}, user, { color: '#444' }))}<span style="min-width:0"><b style="display:block">${esc(US.fullName(user))}</b><small>${esc(roleLabel(user.role))}</small></span></div>
          <button class="btn sm" data-act="logout">${icon('logout', 16)} Log out</button>
        </div>
      </aside>
      <div class="scrim" data-act="nav-close"></div>
      <div class="main">
        <div class="topbar"><button class="btn ghost icon" data-act="nav-open" aria-label="Open menu">${icon('menu')}</button><span class="title">${esc(navItem ? navItem[1] : '')}</span>
          ${ui.langSwitch()}<a class="btn sm" href="#book-${esc(biz.slug)}">Booking page</a></div>
        ${store.session.impersonatedBy ? `<div class="imp-bar"><span>Platform admin view of <b>${esc(biz.name)}</b>${biz.accountStatus === 'suspended' ? ' · account suspended' : ''}</span><button class="btn sm" data-act="back-admin">← Back to admin console</button></div>` : ''}
        <div class="demo-bar"><span><b style="color:var(--ink)">Prototype</b> · fictional data saved in this browser${store.memoryOnly ? ' (storage blocked: changes last until reload)' : ''}</span>
          <label class="row" style="gap:6px;margin-left:auto">View as <select data-act="view-as" aria-label="View as user">${demoUsers.map(u => `<option value="${u.id}" ${u.id === user.id ? 'selected' : ''}>${esc(US.fullName(u))} (${roleLabel(u.role)})</option>`).join('')}</select></label>
          <button class="btn sm ghost" data-act="reset">Reset demo data</button></div>
        <main class="content" id="page" tabindex="-1"></main>
      </div></div>`;
    const el = $('#page');
    try { page.render(el, params || {}); } catch (e) { console.error(e); el.innerHTML = ui.empty('Something went wrong', e.message); }
    document.title = US.t(document.title);
  }
  const roleLabel = r => ({ owner: 'Business owner', admin: 'Administrator', staff: 'Staff member' }[r] || r);

  function bindShell() {
    const app = $('#app');
    on(app, 'click', '[data-act="nav-open"]', () => { navOpen = true; $('.shell').classList.add('navopen'); });
    on(app, 'click', '[data-act="nav-close"]', () => { navOpen = false; $('.shell').classList.remove('navopen'); });
    on(app, 'click', '.nav a', () => { navOpen = false; });
    on(app, 'click', '[data-act="logout"]', () => { store.clearSession(); ui.toast('You have been logged out'); go('login'); });
    on(app, 'click', '[data-act="reset"]', async () => {
      if (await ui.confirm({ title: 'Reset demo data?', message: 'All changes made in this browser will be replaced with the original demo businesses, appointments and customers. Your session will end.', confirmText: 'Reset data', danger: true })) {
        store.reset(); store.clearSession(); ui.toast('Demo data restored'); go('login');
      }
    });
    app.addEventListener('change', e => {
      if (e.target.matches('[data-act="view-as"]')) {
        const u = store.get('users', e.target.value); store.setSession({ userId: u.id, businessId: u.businessId });
        ui.toast(`Now viewing as ${US.fullName(u)} — ${roleLabel(u.role)}`); go('dashboard'); route();
      }
    });
    on(app, 'click', '[data-act="switch-biz"]', () => switchBusiness());
    on(app, 'click', '[data-act="back-admin"]', () => { store.setSession({ adminId: store.session.impersonatedBy }); go('platform-businesses'); });
  }

  function switchBusiness() {
    const owners = store.list('users').filter(u => { const b = store.get('businesses', u.businessId); return u.role === 'owner' && b && b.accountStatus !== 'suspended' && b.onboarded !== false; });
    const m = ui.modal({ title: 'Switch demo business', size: 'narrow',
      body: `<p class="muted small" style="margin-bottom:12px">The same platform runs every industry. Pick a business to sign in as its owner.</p><div class="demo-accts">${owners.map(u => { const b = store.get('businesses', u.businessId); return b ? `<button class="demo-acct" data-u="${u.id}">${ui.avatar({ name: b.name, color: b.page.brandColor, logo: b.logo }, 'sq')}<span><b>${esc(b.name)}</b><small>${esc(b.category)} · ${esc(b.city || '')}</small></span></button>` : ''; }).join('')}</div>`,
      onMount(el) { on(el, 'click', '[data-u]', (e, t) => { const u = store.get('users', t.dataset.u); store.setSession({ userId: u.id, businessId: u.businessId }); m.close(); ui.toast('Switched to ' + store.currentBusiness().name); go('dashboard'); route(); }); } });
  }

  // Re-render the active page after any data change (keeps every screen in sync)
  const rerender = US.debounce(() => { if (current && !document.querySelector('.modal-bg [data-keep]')) { const y = window.scrollY; render(current.name, current.params); window.scrollTo(0, y); } }, 30);

  US.app = {
    start() {
      store.init(); bindShell(); US.i18n.watch();
      document.addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) US.i18n.set(b.dataset.lang); });
      store.subscribe(ch => { if (ch.col !== 'session') rerender(); });
      window.addEventListener('hashchange', () => { navOpen = false; if (suppress) { suppress = false; return; } route(); window.scrollTo(0, 0); });
      route();
    },
    go, can, role, isStaffOnly, myStaffId, roleLabel, refresh: () => current && render(current.name, current.params), get current() { return current; }
  };
})(window.US);
