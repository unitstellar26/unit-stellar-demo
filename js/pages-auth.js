/* Unit Stellar — registration, login, password recovery and guided onboarding (all simulated). */
(function (US) {
  'use strict';
  const { esc, store, ui, D, T } = US;
  const { $, on, field, icon } = ui;

  const CAT_DEFAULTS = {
    'Beauty': { cats: ['Hair', 'Nails', 'Skin'], svcs: [['Manicure', 'Nails', 60, 25], ['Facial', 'Skin', 60, 45], ['Haircut', 'Hair', 45, 30]] },
    'Hair & Barber': { cats: ['Hair', 'Barber', 'Colour'], svcs: [["Men's haircut", 'Barber', 30, 18], ['Beard trim', 'Barber', 20, 12], ['Hair colouring', 'Colour', 120, 80]] },
    'Automotive': { cats: ['Maintenance', 'Tyres', 'Detailing'], svcs: [['Oil change', 'Maintenance', 45, 50], ['General vehicle inspection', 'Maintenance', 60, 40], ['Full detailing', 'Detailing', 240, 150]] },
    'Healthcare': { cats: ['Consultation', 'Treatment', 'Follow-up'], svcs: [['Initial consultation', 'Consultation', 45, 60], ['Follow-up appointment', 'Follow-up', 30, 40]] },
    'Fitness': { cats: ['Training', 'Classes', 'Assessment'], svcs: [['Personal training session', 'Training', 60, 40], ['Fitness assessment', 'Assessment', 45, 35]] },
    'Wellness': { cats: ['Massage', 'Therapy', 'Classes'], svcs: [['Relaxing massage', 'Massage', 60, 55], ['Reflexology', 'Therapy', 45, 40]] },
    'Education': { cats: ['Lessons', 'Tutoring', 'Exam prep'], svcs: [['Private lesson', 'Lessons', 60, 30], ['Exam preparation', 'Exam prep', 90, 45]] },
    'Professional Services': { cats: ['Consultation', 'Meeting', 'Review'], svcs: [['Initial consultation', 'Consultation', 30, 0], ['Document review', 'Review', 60, 80]] },
    'Other': { cats: ['General', 'Other'], svcs: [['Standard appointment', 'General', 30, 25]] }
  };

  // ---------- Login ----------
  function boardRows() {
    const b = store.list('businesses')[0]; if (!b) return '';
    const list = store.list('appointments', { businessId: b.id, date: D.today() }).filter(a => a.status !== 'cancelled').sort(US.by('startTime')).slice(0, 5);
    if (!list.length) return '';
    return `<div class="board" aria-hidden="true"><div class="small" style="color:#8d8d88;padding:10px 0 4px">Today at ${esc(b.name)}</div>${list.map(a => { const s = store.get('services', a.serviceId), st = store.get('staff', a.staffId);
      return `<div class="r"><span class="t">${a.startTime}</span><span class="w">${esc(s ? s.name : '')}<span>with ${esc(st ? st.firstName : '')} · ${T.dur(a.duration)}</span></span><span class="s ${a.status === 'pending' ? 'p' : ''}">${esc(US.STATUSES[a.status])}</span></div>`; }).join('')}</div>`;
  }
  function authFrame(app, inner) {
    app.innerHTML = `<div class="auth"><section class="auth-art"><a class="logo" href="#login" style="padding:0"><span class="mark" aria-hidden="true">✦</span>Unit Stellar</a>
      <div class="art-mascot">${ui.mascot('happy', 120)}</div><h1>One platform. Every service. Every appointment.</h1><p>Services, staff, availability, appointments and customers for salons, garages, clinics, studios and tutors — in one place, with a booking page your customers will actually use.</p>${boardRows()}</section>
      <section class="auth-form"><div class="box"><div class="row" style="justify-content:flex-end;margin-bottom:18px">${ui.langSwitch()}</div>${inner}</div></section></div>`;
  }

  US.pages.login = { bare: true, title: 'Log in · Unit Stellar', render(app) {
    const owners = store.list('users').filter(u => ['usr_elena', 'usr_maria', 'usr_nikos', 'usr_sophia'].includes(u.id));
    authFrame(app, `<h1 style="margin-bottom:6px">Log in</h1><p class="muted" style="margin-bottom:22px">Welcome back. New here? <a href="#register">Create a business account</a></p>
      <form id="lf" class="stack-md" novalidate>
        ${field({ name: 'email', label: 'Email', type: 'email', required: true })}
        ${field({ name: 'password', label: 'Password', type: 'password', required: true })}
        <div class="row between">${ui.check('remember', 'Remember me', true)}<a href="#forgot" class="small">Forgot password?</a></div>
        <div class="notice bad" id="lerr" hidden></div>
        <button class="btn primary" style="width:100%">Log in</button>
      </form>
      <div class="divider" style="margin:24px 0 14px">or try a demo account</div>
      <div class="demo-accts">${owners.map(u => { const b = store.get('businesses', u.businessId); if (!b) return ''; return `<button type="button" class="demo-acct" data-u="${u.id}">${ui.avatar({ name: b.name, color: b.page.brandColor, logo: b.logo }, 'sq')}<span style="flex:1"><b>${esc(b.name)}</b><small>${esc(US.fullName(u))} · ${US.app.roleLabel(u.role)}</small></span></button>`; }).join('')}</div>
      <p class="small muted" style="margin-top:14px">Demo password for every account: <b>demo1234</b></p>
      <div class="divider" style="margin:24px 0 14px">Unit Stellar team</div>
      <button type="button" class="demo-acct" data-admin="adm_1"><span class="avatar sq" style="background:var(--red)">✦</span><span style="flex:1"><b>Platform admin console</b><small>See and manage every business on the platform · admin@unitstellar.example / admin1234</small></span></button>`);
    const f = $('#lf', app);
    f.addEventListener('submit', e => {
      e.preventDefault(); const d = ui.formData(f);
      const errs = ui.requireFields(d, { email: 'Email', password: 'Password' });
      if (d.email && !US.isEmail(d.email)) errs.email = 'Enter a valid email address.';
      if (!ui.showErrors(f, errs)) return;
      const er = $('#lerr', app);
      const adm = store.list('admins').find(x => x.email.toLowerCase() === d.email.toLowerCase());
      if (adm) { if (adm.password !== d.password) { er.hidden = false; er.textContent = 'That email and password do not match.'; return; } return adminLogin(adm, d.remember); }
      const u = store.list('users').find(x => x.email.toLowerCase() === d.email.toLowerCase());
      const ub = u && store.get('businesses', u.businessId);
      if (ub && ub.accountStatus === 'suspended' && u.password === d.password) { er.hidden = false; er.textContent = 'This business account is suspended. Please contact support@unitstellar.example.'; return; }
      if (!u || u.password !== d.password) { er.hidden = false; er.textContent = 'That email and password do not match an account. Try a demo account below.'; return; }
      login(u, d.remember);
    });
    on(app, 'click', '[data-u]', (e, t) => login(store.get('users', t.dataset.u), true));
    on(app, 'click', '[data-admin]', (e, t) => adminLogin(store.get('admins', t.dataset.admin), true));
  } };
  function adminLogin(a, remember) { store.setSession({ adminId: a.id }, remember); ui.toast('Welcome, ' + a.firstName + ' — platform admin'); US.app.go('platform'); }
  function login(u, remember) {
    store.setSession({ userId: u.id, businessId: u.businessId }, remember);
    ui.toast('Welcome, ' + u.firstName);
    const b = store.currentBusiness(); US.app.go(b.onboarded === false ? 'onboarding' : 'dashboard');
  }

  // ---------- Registration ----------
  US.pages.register = { bare: true, title: 'Create account · Unit Stellar', render(app) {
    authFrame(app, `<h1 style="margin-bottom:6px">Create your business account</h1><p class="muted" style="margin-bottom:22px">Free during the pilot. Already registered? <a href="#login">Log in</a></p>
      <form id="rf" class="stack-md" novalidate>
        <div class="grid2">${field({ name: 'firstName', label: 'First name', required: true })}${field({ name: 'lastName', label: 'Last name', required: true })}</div>
        ${field({ name: 'businessName', label: 'Business name', required: true })}
        ${field({ name: 'email', label: 'Business email', type: 'email', required: true })}
        <div class="grid2">${field({ name: 'country', label: 'Country', type: 'select', options: US.COUNTRIES, value: 'Cyprus', required: true })}${field({ name: 'phone', label: 'Phone number', type: 'tel', hint: 'Optional' })}</div>
        <div class="grid2">${field({ name: 'password', label: 'Password', type: 'password', required: true, hint: 'At least 8 characters' })}${field({ name: 'confirm', label: 'Confirm password', type: 'password', required: true })}</div>
        <button class="btn primary" style="width:100%">Create account</button>
        <p class="small muted">This is a prototype: no real account, email or security is created.</p>
      </form>`);
    const f = $('#rf', app);
    f.addEventListener('submit', e => {
      e.preventDefault(); const d = ui.formData(f);
      const errs = ui.requireFields(d, { firstName: 'First name', lastName: 'Last name', businessName: 'Business name', email: 'Business email', country: 'Country', password: 'Password', confirm: 'Password confirmation' });
      if (d.email && !US.isEmail(d.email)) errs.email = 'Enter a valid email address, e.g. name@business.com.';
      else if (d.email && store.list('users').some(u => u.email.toLowerCase() === d.email.toLowerCase())) errs.email = 'An account with this email already exists. Log in instead.';
      if (d.password && d.password.length < 8) errs.password = 'Use at least 8 characters.';
      if (d.confirm && d.password !== d.confirm) errs.confirm = 'Passwords do not match.';
      if (!ui.showErrors(f, errs)) return;
      let slug = US.slugify(d.businessName), n = 2; while (store.businessBySlug(slug)) slug = US.slugify(d.businessName) + '-' + n++;
      const hours = US.seed.hours({ 1: ['09:00', '17:00'], 2: ['09:00', '17:00'], 3: ['09:00', '17:00'], 4: ['09:00', '17:00'], 5: ['09:00', '17:00'] });
      const biz = store.create('businesses', { slug, name: d.businessName, description: '', category: 'Other', logo: null, email: d.email, phone: d.phone, website: '', social: { instagram: '', facebook: '' },
        address: '', city: '', country: d.country, postalCode: '', locationDesc: '', atLocation: true, remote: false, timezone: 'Asia/Nicosia', currency: 'EUR', language: 'English', status: 'active',
        openingHours: hours, serviceCategories: ['General'], bookingSettings: US.seed.defaultBooking({ staffSelection: false }),
        page: { brandColor: '#e4002b', cover: 'playful', onlineBooking: true, showStaff: true, instructions: '', hiddenServiceIds: [] }, notifications: US.seed.defaultNotifications(), onboarded: false, onboardingStep: 0, plan: 'pilot', accountStatus: 'active' });
      const staff = store.create('staff', { businessId: biz.id, firstName: d.firstName, lastName: d.lastName, email: d.email, phone: d.phone, profileImage: null, color: '#e4002b', jobTitle: 'Owner', serviceIds: [], workingHours: US.clone(hours), status: 'active', role: 'owner' });
      const user = store.create('users', { firstName: d.firstName, lastName: d.lastName, email: d.email, password: d.password, phone: d.phone, role: 'owner', businessId: biz.id, staffId: staff.id, status: 'active' });
      store.setSession({ userId: user.id, businessId: biz.id });
      ui.toast('Account created. Let’s set up ' + d.businessName + '.');
      US.app.go('onboarding');
    });
  } };

  // ---------- Password recovery ----------
  US.pages.forgot = { bare: true, title: 'Reset password · Unit Stellar', render(app) {
    authFrame(app, `<h1 style="margin-bottom:6px">Reset your password</h1><p class="muted" style="margin-bottom:22px">Enter the email you registered with and we’ll send a reset link.</p>
      <div id="fwrap"><form id="ff" class="stack-md" novalidate>${field({ name: 'email', label: 'Email', type: 'email', required: true })}<button class="btn primary" style="width:100%">Send reset link</button></form></div>
      <p style="margin-top:18px"><a href="#login">← Back to log in</a></p>`);
    const f = $('#ff', app);
    f.addEventListener('submit', e => {
      e.preventDefault(); const d = ui.formData(f);
      if (!ui.showErrors(f, !d.email ? { email: 'Email is required.' } : !US.isEmail(d.email) ? { email: 'Enter a valid email address.' } : {})) return;
      $('#fwrap', app).innerHTML = `<div class="notice ok"><span>✓</span><span>If an account exists for <b>${esc(d.email)}</b>, a reset link is on its way. (Simulated — no email is sent in this prototype.)</span></div>`;
    });
  } };

  // ---------- Onboarding ----------
  const STEPS = ['Business', 'Location', 'Hours', 'Services', 'Staff', 'Done'];
  US.pages.onboarding = { bare: true, title: 'Set up your business · Unit Stellar', render(app) {
    const biz = store.currentBusiness(); if (!biz) return US.app.go('login');
    const step = Math.min(biz.onboardingStep || 0, 5);
    app.innerHTML = `<div class="onb"><div class="row between"><a class="logo" href="#onboarding" style="color:var(--ink);padding:0"><span class="mark" aria-hidden="true">✦</span>Unit Stellar</a>
      <span class="row">${ui.langSwitch()}<button class="btn sm ghost" data-act="exit">Save and log out</button></span></div>
      <ol class="steps" aria-label="Onboarding progress">${STEPS.map((s, i) => `<li class="${i < step ? 'done' : i === step ? 'cur' : ''}" ${i === step ? 'aria-current="step"' : ''}>Step ${i + 1}<span>${s}</span></li>`).join('')}</ol>
      <div id="ob"></div></div>`;
    on(app, 'click', '[data-act="exit"]', () => { store.clearSession(); US.app.go('login'); });
    const el = $('#ob', app);
    [stepBusiness, stepLocation, stepHours, stepServices, stepStaff, stepDone][step](el, biz);
  } };
  const setStep = (biz, n) => { store.update('businesses', biz.id, { onboardingStep: n }); window.scrollTo(0, 0); };
  const foot = (step, nextLabel = 'Continue', extra = '') => `<div class="onb-foot">${step > 0 ? '<button type="button" class="btn" data-act="back">Back</button>' : '<span></span>'}<div class="row">${extra}<button class="btn primary">${nextLabel}</button></div></div>`;
  const bindBack = (el, biz, step) => on(el, 'click', '[data-act="back"]', () => setStep(biz, step - 1));

  function stepBusiness(el, biz) {
    el.innerHTML = `<h1>Tell us about your business</h1><p class="muted" style="margin-top:6px">This appears on your public booking page. You can change all of it later.</p>
      <form id="of" class="stack-md" style="margin-top:22px" novalidate>
        <div class="row" style="gap:16px"><span id="logoPrev">${ui.avatar({ name: biz.name, color: biz.page.brandColor, logo: biz.logo }, 'lg sq')}</span>
          <label class="btn">Upload logo<input type="file" accept="image/*" id="logoIn" class="sr"></label>${biz.logo ? '<button type="button" class="btn ghost" data-act="rmlogo">Remove</button>' : ''}</div>
        <div class="grid2">${field({ name: 'name', label: 'Business name', value: biz.name, required: true })}
          ${field({ name: 'category', label: 'Business category', type: 'select', options: US.CATEGORIES, value: biz.category, required: true, hint: 'Used to suggest services. It never limits what you can do.' })}</div>
        ${field({ name: 'description', label: 'Description', type: 'textarea', value: biz.description, placeholder: 'What you offer and what customers can expect' })}
        <div class="grid2">${field({ name: 'email', label: 'Business email', type: 'email', value: biz.email, required: true })}${field({ name: 'phone', label: 'Business phone', type: 'tel', value: biz.phone })}
          ${field({ name: 'website', label: 'Website', type: 'url', value: biz.website, placeholder: 'https://' })}${field({ name: 'instagram', label: 'Instagram', value: biz.social.instagram, placeholder: 'https://instagram.com/…' })}
          ${field({ name: 'facebook', label: 'Facebook', value: biz.social.facebook, placeholder: 'https://facebook.com/…' })}${field({ name: 'country', label: 'Country', type: 'select', options: US.COUNTRIES, value: biz.country })}
          ${field({ name: 'city', label: 'City', value: biz.city })}${field({ name: 'postalCode', label: 'Postal code', value: biz.postalCode })}
          ${field({ name: 'address', label: 'Address', value: biz.address, cls: 'span2' })}</div>
        ${foot(0)}</form>`;
    let logo = biz.logo;
    $('#logoIn', el).addEventListener('change', async e => { try { logo = await ui.readImage(e.target.files[0], 256); $('#logoPrev', el).innerHTML = ui.avatar({ name: biz.name, logo }, 'lg sq'); } catch (err) { ui.toast(err.message, 'error'); } });
    on(el, 'click', '[data-act="rmlogo"]', () => { logo = null; $('#logoPrev', el).innerHTML = ui.avatar({ name: biz.name, color: biz.page.brandColor }, 'lg sq'); });
    $('#of', el).addEventListener('submit', e => {
      e.preventDefault(); const f = e.target, d = ui.formData(f);
      const errs = ui.requireFields(d, { name: 'Business name', category: 'Category', email: 'Business email' });
      if (d.email && !US.isEmail(d.email)) errs.email = 'Enter a valid email address.';
      if (!ui.showErrors(f, errs)) return;
      const catChanged = d.category !== biz.category;
      store.update('businesses', biz.id, { name: d.name, category: d.category, description: d.description, email: d.email, phone: d.phone, website: d.website, social: { instagram: d.instagram, facebook: d.facebook },
        country: d.country, city: d.city, postalCode: d.postalCode, address: d.address, logo, serviceCategories: catChanged ? CAT_DEFAULTS[d.category].cats.slice() : biz.serviceCategories, onboardingStep: 1 });
      window.scrollTo(0, 0);
    });
  }

  function stepLocation(el, biz) {
    el.innerHTML = `<h1>Where do appointments happen?</h1><p class="muted" style="margin-top:6px">Customers see this when they book. Map integration comes later.</p>
      <form id="of" class="stack-md" style="margin-top:22px" novalidate>
        <div class="grid2">${field({ name: 'address', label: 'Business address', value: biz.address, cls: 'span2' })}${field({ name: 'city', label: 'City', value: biz.city })}${field({ name: 'postalCode', label: 'Postal code', value: biz.postalCode })}
          ${field({ name: 'country', label: 'Country', type: 'select', options: US.COUNTRIES, value: biz.country })}</div>
        ${field({ name: 'locationDesc', label: 'Location description', type: 'textarea', value: biz.locationDesc, placeholder: 'Parking, entrance, floor…' })}
        <div class="stack-sm">${ui.check('atLocation', 'Appointments take place at the business location', biz.atLocation)}${ui.check('remote', 'Services are also offered remotely or at the customer’s location', biz.remote)}</div>
        ${foot(1)}</form>`;
    bindBack(el, biz, 1);
    $('#of', el).addEventListener('submit', e => { e.preventDefault(); const d = ui.formData(e.target);
      if (!d.atLocation && !d.remote) return ui.toast('Choose at least one place where appointments happen.', 'error');
      store.update('businesses', biz.id, Object.assign(d, { onboardingStep: 2 })); });
  }

  function stepHours(el, biz) {
    el.innerHTML = `<h1>When are you open?</h1><p class="muted" style="margin-top:6px">Set your standard week. Staff can have their own hours inside these.</p>
      <form id="of" style="margin-top:18px"><div id="hed"></div>${foot(2)}</form>`;
    bindBack(el, biz, 2);
    const ed = ui.hoursEditor($('#hed', el), biz.openingHours);
    $('#of', el).addEventListener('submit', e => { e.preventDefault(); const err = ed.validate(); if (err) return ui.toast(err, 'error');
      const h = ed.get(); store.list('staff', { businessId: biz.id }).forEach(s => store.update('staff', s.id, { workingHours: US.clone(h) }));
      store.update('businesses', biz.id, { openingHours: h, onboardingStep: 3 }); });
  }

  function stepServices(el, biz) {
    const list = store.list('services', { businessId: biz.id }).filter(s => !s.deleted);
    const sugg = (CAT_DEFAULTS[biz.category] || CAT_DEFAULTS.Other).svcs.filter(s => !list.some(x => x.name === s[0]));
    el.innerHTML = `<h1>Add your services</h1><p class="muted" style="margin-top:6px">Add at least one. Every service can have its own duration and price.</p>
      ${list.length ? `<ul class="mini-list" style="margin-top:20px">${list.map(s => `<li><span><b>${esc(s.name)}</b> <span class="muted small">· ${esc(s.category)} · ${T.dur(s.duration)}</span></span><span class="row"><b class="num">${US.money(s.price, s.currency)}</b><button class="btn sm ghost icon" data-del="${s.id}" aria-label="Remove ${esc(s.name)}">${icon('trash', 15)}</button></span></li>`).join('')}</ul>` : ''}
      ${sugg.length ? `<div style="margin-top:20px"><span class="lbl">Suggested for ${esc(biz.category)}</span><div class="row" style="margin-top:8px">${sugg.map((s, i) => `<button type="button" class="btn sm" data-sug="${i}">${icon('plus', 14)} ${esc(s[0])} · ${s[2]} min · ${US.money(s[3], biz.currency)}</button>`).join('')}</div></div>` : ''}
      <form id="sf" class="card flat stack-md" style="margin-top:20px" novalidate><h3>New service</h3>
        <div class="grid2">${field({ name: 'name', label: 'Service name', required: true })}${field({ name: 'category', label: 'Category', type: 'select', options: biz.serviceCategories, required: true })}</div>
        ${field({ name: 'description', label: 'Description', type: 'textarea' })}
        <div class="grid3">${field({ name: 'duration', label: 'Duration (minutes)', type: 'number', value: 30, required: true, attrs: 'min="5" step="5"' })}${field({ name: 'price', label: 'Price', type: 'number', value: '', required: true, attrs: 'min="0" step="0.5"' })}${field({ name: 'currency', label: 'Currency', type: 'select', options: US.CURRENCIES, value: biz.currency })}</div>
        <div class="row" style="gap:22px">${ui.toggle('active', 'Active', true)}${ui.toggle('online', 'Bookable online', true)}</div>
        <div><button class="btn">${icon('plus', 16)} Add service</button></div></form>
      <form id="of">${foot(3, 'Continue')}</form>`;
    bindBack(el, biz, 3);
    const owner = store.list('staff', { businessId: biz.id }).find(s => s.role === 'owner');
    const add = (o) => { const s = store.create('services', Object.assign({ businessId: biz.id, image: null, bufferBefore: 0, bufferAfter: 0, minNoticeHours: null, maxAdvanceDays: null, deleted: false }, o));
      if (owner) store.update('staff', owner.id, { serviceIds: owner.serviceIds.concat(s.id) }); ui.toast(o.name + ' added'); };
    on(el, 'click', '[data-sug]', (e, t) => { const s = sugg[+t.dataset.sug]; add({ name: s[0], category: biz.serviceCategories.includes(s[1]) ? s[1] : biz.serviceCategories[0], duration: s[2], price: s[3], currency: biz.currency, description: '', status: 'active', onlineBookingEnabled: true }); });
    on(el, 'click', '[data-del]', (e, t) => { store.remove('services', t.dataset.del); if (owner) store.update('staff', owner.id, { serviceIds: owner.serviceIds.filter(x => x !== t.dataset.del) }); });
    $('#sf', el).addEventListener('submit', e => { e.preventDefault(); const f = e.target, d = ui.formData(f);
      const errs = ui.requireFields(d, { name: 'Service name', category: 'Category', duration: 'Duration', price: 'Price' });
      if (d.duration && +d.duration < 5) errs.duration = 'Minimum 5 minutes.'; if (d.price !== '' && +d.price < 0) errs.price = 'Price cannot be negative.';
      if (!ui.showErrors(f, errs)) return;
      add({ name: d.name, category: d.category, description: d.description, duration: +d.duration, price: +d.price, currency: d.currency, status: d.active ? 'active' : 'inactive', onlineBookingEnabled: d.online }); });
    $('#of', el).addEventListener('submit', e => { e.preventDefault();
      if (!store.list('services', { businessId: biz.id }).length) return ui.toast('Add at least one service to continue.', 'error');
      store.update('businesses', biz.id, { currency: list[0] ? list[0].currency : biz.currency, onboardingStep: 4 }); });
  }

  function stepStaff(el, biz) {
    const staff = store.list('staff', { businessId: biz.id }), services = store.list('services', { businessId: biz.id });
    el.innerHTML = `<h1>Who takes appointments?</h1><p class="muted" style="margin-top:6px">Add employees and choose what each one offers. Working alone? Skip this step.</p>
      <ul class="mini-list" style="margin-top:20px">${staff.map(s => `<li><span class="row">${ui.avatar(s)}<span><b>${esc(US.fullName(s))}</b><br><span class="muted small">${esc(s.jobTitle || '')} · ${s.serviceIds.length} services</span></span></span>${s.role === 'owner' ? ui.badge('You', 'plain') : `<button class="btn sm ghost icon" data-del="${s.id}" aria-label="Remove ${esc(s.firstName)}">${icon('trash', 15)}</button>`}</li>`).join('')}</ul>
      <form id="stf" class="card flat stack-md" style="margin-top:20px" novalidate><h3>Add an employee</h3>
        <div class="row" style="gap:14px"><span id="phPrev">${ui.avatar({ firstName: '+', color: '#888' }, 'lg')}</span><label class="btn sm">Add photo<input type="file" accept="image/*" id="phIn" class="sr"></label></div>
        <div class="grid3">${field({ name: 'firstName', label: 'First name', required: true })}${field({ name: 'lastName', label: 'Last name' })}${field({ name: 'jobTitle', label: 'Job title' })}</div>
        <div><span class="lbl">Services</span><div class="checks" style="margin-top:8px">${services.map(s => ui.check('serviceIds', esc(s.name), true, s.id)).join('')}</div></div>
        ${ui.toggle('sameHours', 'Same working hours as the business', true, 'id="sameH"')}<div id="hed" hidden></div>
        <div><button class="btn">${icon('plus', 16)} Add employee</button></div></form>
      <form id="of">${foot(4, 'Finish setup', '<button type="button" class="btn ghost" data-act="skip">Skip — I work alone</button>')}</form>`;
    bindBack(el, biz, 4);
    let photo = null; const ed = ui.hoursEditor($('#hed', el), biz.openingHours, { copy: false });
    $('#sameH', el).addEventListener('change', e => { $('#hed', el).hidden = e.target.checked; });
    $('#phIn', el).addEventListener('change', async e => { try { photo = await ui.readImage(e.target.files[0], 200); $('#phPrev', el).innerHTML = ui.avatar({ profileImage: photo }, 'lg'); } catch (err) { ui.toast(err.message, 'error'); } });
    on(el, 'click', '[data-del]', (e, t) => store.remove('staff', t.dataset.del));
    $('#stf', el).addEventListener('submit', e => { e.preventDefault(); const f = e.target, d = ui.formData(f);
      if (!ui.showErrors(f, ui.requireFields(d, { firstName: 'First name' }))) return;
      if (!d.sameHours) { const err = ed.validate(); if (err) return ui.toast(err, 'error'); }
      store.create('staff', { businessId: biz.id, firstName: d.firstName, lastName: d.lastName, email: '', phone: '', profileImage: photo, color: US.STAFF_COLORS[staff.length % US.STAFF_COLORS.length], jobTitle: d.jobTitle,
        serviceIds: d.serviceIds || [], workingHours: d.sameHours ? US.clone(biz.openingHours) : ed.get(), status: 'active', role: 'staff' });
      ui.toast(d.firstName + ' added to your team'); });
    const finish = () => { const multi = store.list('staff', { businessId: biz.id }).length > 1;
      store.update('businesses', biz.id, { onboardingStep: 5, bookingSettings: Object.assign({}, biz.bookingSettings, { staffSelection: multi }) }); };
    on(el, 'click', '[data-act="skip"]', finish);
    $('#of', el).addEventListener('submit', e => { e.preventDefault(); finish(); });
  }

  function stepDone(el, biz) {
    const done = () => store.update('businesses', biz.id, { onboarded: true });
    el.innerHTML = `<div class="done-hero">${ui.mascot('cheer', 110)}<br><span class="badge b-completed">Setup complete</span><h1 style="margin-top:14px;font-size:clamp(32px,5vw,52px)">${esc(biz.name)} is ready to take bookings.</h1>
      <p class="muted" style="margin-top:10px;font-size:17px">Your booking page lives at <b style="color:var(--ink)">booking.unitstellar.com/${esc(biz.slug)}</b>. Share it on Instagram, WhatsApp or your website.</p>
      <div class="shortcuts">${[['dashboard', 'Open dashboard', 'See today, upcoming bookings and revenue.'], ['services', 'Configure more services', 'Buffers, notice periods and categories.'], ['availability', 'Configure availability', 'Breaks, holidays and blocked time.'], ['book-' + biz.slug, 'Preview booking page', 'See exactly what your customers see.']]
        .map(([h, t, s]) => `<button class="shortcut" data-go="${esc(h)}"><b>${t} →</b><span>${s}</span></button>`).join('')}</div>
      <button class="btn ghost" data-act="back" style="margin-top:20px">← Back to staff</button></div>`;
    bindBack(el, biz, 5); ui.confetti();
    on(el, 'click', '[data-go]', (e, t) => { done(); US.app.go(t.dataset.go); });
  }

  US.authHelpers = { CAT_DEFAULTS };
})(window.US);
