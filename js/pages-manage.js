/* Unit Stellar — services, staff, customers and availability management. */
(function (US) {
  'use strict';
  const { esc, store, ui, D, T, engine, api } = US;
  const { $, $$, on, icon, field } = ui;

  // ================= Services =================
  const sv = { q: '', status: '', cat: '' };
  function serviceForm(id) {
    const biz = store.currentBusiness(), s = id ? store.get('services', id) : null;
    const staff = store.list('staff', { businessId: biz.id });
    const v = Object.assign({ name: '', description: '', category: biz.serviceCategories[0] || 'Other', duration: 30, price: '', currency: biz.currency, status: 'active', onlineBookingEnabled: true, bufferBefore: 0, bufferAfter: 0, minNoticeHours: '', maxAdvanceDays: '', image: null }, s || {});
    let image = v.image;
    const assigned = s ? staff.filter(x => x.serviceIds.includes(s.id)).map(x => x.id) : staff.length === 1 ? [staff[0].id] : [];
    const m = ui.modal({ title: s ? 'Edit service' : 'New service', size: 'wide',
      body: `<form id="svf" class="stack-md" novalidate>
        <div class="grid2">${field({ name: 'name', label: 'Service name', value: v.name, required: true })}
          ${field({ name: 'category', label: 'Category', type: 'select', value: v.category, options: Array.from(new Set(biz.serviceCategories.concat(v.category))), required: true })}
          ${field({ name: 'description', label: 'Description', type: 'textarea', value: v.description, cls: 'span2' })}</div>
        <div class="row" style="gap:14px"><span id="imgPrev">${image ? `<img src="${esc(image)}" alt="" style="width:72px;height:48px;object-fit:cover;border-radius:6px">` : '<span class="small muted">No image</span>'}</span><label class="btn sm">Service image (optional)<input type="file" accept="image/*" id="imgIn" class="sr"></label>${image ? '<button type="button" class="btn sm ghost" data-act="rmimg">Remove</button>' : ''}</div>
        <div class="grid3">${field({ name: 'duration', label: 'Duration (minutes)', type: 'number', value: v.duration, required: true, attrs: 'min="5" step="5"' })}
          ${field({ name: 'price', label: 'Price', type: 'number', value: v.price, required: true, attrs: 'min="0" step="0.5"' })}
          ${field({ name: 'currency', label: 'Currency', type: 'select', value: v.currency, options: US.CURRENCIES })}
          ${field({ name: 'bufferBefore', label: 'Buffer before (min)', type: 'number', value: v.bufferBefore, attrs: 'min="0" step="5"', hint: 'Preparation time' })}
          ${field({ name: 'bufferAfter', label: 'Buffer after (min)', type: 'number', value: v.bufferAfter, attrs: 'min="0" step="5"', hint: 'Clean-up time' })}
          <span></span>
          ${field({ name: 'minNoticeHours', label: 'Minimum notice (hours)', type: 'number', value: v.minNoticeHours == null ? '' : v.minNoticeHours, attrs: 'min="0"', hint: `Blank = business default (${biz.bookingSettings.minNoticeHours} h)` })}
          ${field({ name: 'maxAdvanceDays', label: 'Max advance booking (days)', type: 'number', value: v.maxAdvanceDays == null ? '' : v.maxAdvanceDays, attrs: 'min="1"', hint: `Blank = business default (${biz.bookingSettings.maxAdvanceDays} days)` })}</div>
        <div><span class="lbl">Who provides this service?</span><div class="checks" style="margin-top:8px">${staff.map(x => ui.check('staffIds', `${esc(US.fullName(x))}${x.status !== 'active' ? ' <span class="muted small">(inactive)</span>' : ''}`, assigned.includes(x.id), x.id)).join('')}</div></div>
        <div class="row" style="gap:24px">${ui.toggle('active', 'Active', v.status === 'active')}${ui.toggle('online', 'Customers can book online', v.onlineBookingEnabled)}</div>
      </form>`,
      footer: `<button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${s ? 'Save service' : 'Create service'}</button>`,
      onMount(el) {
        $('#imgIn', el).addEventListener('change', async e => { try { image = await ui.readImage(e.target.files[0], 480); $('#imgPrev', el).innerHTML = `<img src="${image}" alt="" style="width:72px;height:48px;object-fit:cover;border-radius:6px">`; } catch (err) { ui.toast(err.message, 'error'); } });
        on(el, 'click', '[data-act="rmimg"]', () => { image = null; $('#imgPrev', el).innerHTML = '<span class="small muted">No image</span>'; });
        on(el, 'click', '[data-save]', () => {
          const f = $('#svf', el), d = ui.formData(f);
          const errs = ui.requireFields(d, { name: 'Service name', category: 'Category', duration: 'Duration', price: 'Price' });
          if (d.duration && +d.duration < 5) errs.duration = 'Minimum 5 minutes.'; if (d.price !== '' && +d.price < 0) errs.price = 'Price cannot be negative.';
          if (!ui.showErrors(f, errs)) return;
          const rec = { name: d.name, category: d.category, description: d.description, duration: +d.duration, price: +d.price, currency: d.currency, bufferBefore: +d.bufferBefore || 0, bufferAfter: +d.bufferAfter || 0,
            minNoticeHours: d.minNoticeHours === '' ? null : +d.minNoticeHours, maxAdvanceDays: d.maxAdvanceDays === '' ? null : +d.maxAdvanceDays, status: d.active ? 'active' : 'inactive', onlineBookingEnabled: d.online, image };
          const saved = s ? store.update('services', s.id, rec) : store.create('services', Object.assign({ businessId: biz.id, deleted: false }, rec));
          const ids = d.staffIds || [];
          staff.forEach(x => { const has = x.serviceIds.includes(saved.id), want = ids.includes(x.id); if (has !== want) store.update('staff', x.id, { serviceIds: want ? x.serviceIds.concat(saved.id) : x.serviceIds.filter(y => y !== saved.id) }); });
          m.close(); ui.toast(s ? 'Service saved' : `${rec.name} created`);
          if (!ids.length) setTimeout(() => ui.toast('Nobody is assigned to this service, so it cannot be booked yet.', 'error'), 300);
        });
      } });
  }
  async function deleteService(id) {
    const s = store.get('services', id); const n = store.list('appointments', { serviceId: id }).length;
    const ok = await ui.confirm({ title: `Delete ${esc(s.name)}?`, message: n ? `This service has ${n} appointments. They stay in your history and reports; the service disappears from booking and lists.` : 'This cannot be undone.', confirmText: 'Delete service', danger: true });
    if (!ok) return;
    store.list('staff').filter(x => x.serviceIds.includes(id)).forEach(x => store.update('staff', x.id, { serviceIds: x.serviceIds.filter(y => y !== id) }));
    if (n) store.update('services', id, { deleted: true, status: 'inactive', onlineBookingEnabled: false }); else store.remove('services', id);
    ui.toast('Service deleted');
  }
  function categoriesDialog() {
    const biz = store.currentBusiness();
    const paint = (el) => { const cats = store.currentBusiness().serviceCategories; const used = c => store.list('services', { businessId: biz.id }).filter(s => !s.deleted && s.category === c).length;
      $('#catl', el).innerHTML = cats.map((c, i) => `<li><span><b>${esc(c)}</b> <span class="small muted">· ${used(c)} services</span></span><span class="row"><button class="btn sm" data-ren="${i}">Rename</button><button class="btn sm ghost icon" data-del="${i}" aria-label="Delete ${esc(c)}" ${cats.length < 2 ? 'disabled' : ''}>${icon('trash', 15)}</button></span></li>`).join(''); };
    ui.modal({ title: 'Service categories', size: 'narrow', body: `<p class="small muted" style="margin-bottom:12px">Categories group services on your booking page. They are yours to define.</p><ul class="mini-list" id="catl"></ul>
      <form id="catf" class="row" style="margin-top:14px"><input class="input" style="flex:1" name="c" placeholder="New category" aria-label="New category"><button class="btn">${icon('plus', 15)} Add</button></form>`,
      onMount(el) { paint(el);
        $('#catf', el).addEventListener('submit', e => { e.preventDefault(); const v = e.target.c.value.trim(); const cats = store.currentBusiness().serviceCategories; if (!v) return; if (cats.some(c => c.toLowerCase() === v.toLowerCase())) return ui.toast('That category already exists.', 'error');
          store.update('businesses', biz.id, { serviceCategories: cats.concat(v) }); e.target.c.value = ''; paint(el); });
        on(el, 'click', '[data-ren]', async (e, t) => { const cats = store.currentBusiness().serviceCategories.slice(), old = cats[+t.dataset.ren];
          const nv = await ui.confirm({ title: 'Rename category', message: `Rename “${esc(old)}”`, input: 'New name', confirmText: 'Rename' }); if (!nv) return;
          cats[+t.dataset.ren] = nv; store.update('businesses', biz.id, { serviceCategories: cats }); store.list('services', { businessId: biz.id, category: old }).forEach(s => store.update('services', s.id, { category: nv })); categoriesDialog(); });
        on(el, 'click', '[data-del]', (e, t) => { const cats = store.currentBusiness().serviceCategories.slice(); const [c] = cats.splice(+t.dataset.del, 1);
          store.list('services', { businessId: biz.id, category: c }).forEach(s => store.update('services', s.id, { category: cats[0] })); store.update('businesses', biz.id, { serviceCategories: cats }); ui.toast(`“${c}” removed; its services moved to “${cats[0]}”`); paint(el); });
      } });
  }
  US.pages.services = { title: 'Services', render(el) {
    const biz = store.currentBusiness(), canEdit = US.app.can('edit:services');
    const all = store.list('services', { businessId: biz.id }).filter(s => !s.deleted);
    const staff = store.list('staff', { businessId: biz.id });
    const q = sv.q.toLowerCase();
    const list = all.filter(s => (!q || (s.name + ' ' + s.description).toLowerCase().includes(q)) && (!sv.status || s.status === sv.status) && (!sv.cat || s.category === sv.cat));
    const cats = Array.from(new Set(biz.serviceCategories.concat(all.map(s => s.category))));
    el.innerHTML = `<div class="pagehead"><div><h1>Services</h1><p>${all.length} services · ${all.filter(s => s.status === 'active').length} active · ${all.filter(s => s.onlineBookingEnabled && s.status === 'active').length} bookable online</p></div>
      ${canEdit ? `<div class="row"><button class="btn" data-act="cats">Manage categories</button><button class="btn primary" data-act="new">${icon('plus', 16)} New service</button></div>` : '<span class="badge plain">View only</span>'}</div>
      <div class="filters"><div class="search"><input class="input" type="search" placeholder="Search services" value="${esc(sv.q)}" data-f="q" aria-label="Search services"></div>
        <select class="input" data-f="cat" aria-label="Category"><option value="">All categories</option>${cats.map(c => `<option ${sv.cat === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
        <select class="input" data-f="status" aria-label="Status"><option value="">Active and inactive</option><option value="active" ${sv.status === 'active' ? 'selected' : ''}>Active</option><option value="inactive" ${sv.status === 'inactive' ? 'selected' : ''}>Inactive</option></select></div>
      ${list.length ? cats.filter(c => list.some(s => s.category === c)).map(c => `<div class="cat-h">${ui.catIcon(c, null, 34)}<h3>${esc(c)}</h3><span class="small muted">${list.filter(s => s.category === c).length}</span></div>
        <div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Service</th><th class="num">Duration</th><th class="num">Price</th><th>Staff</th><th>Online</th><th>Status</th>${canEdit ? '<th><span class="sr">Actions</span></th>' : ''}</tr></thead><tbody>
        ${list.filter(s => s.category === c).map(s => { const who = staff.filter(x => x.serviceIds.includes(s.id));
          return `<tr><td class="first" data-l="Service"><b>${esc(s.name)}</b><br><span class="small muted">${esc(s.description || '')}${s.bufferAfter || s.bufferBefore ? ` · ${s.bufferBefore + s.bufferAfter} min buffer` : ''}</span></td>
            <td class="num" data-l="Duration">${T.dur(s.duration)}</td><td class="num" data-l="Price"><b>${US.money(s.price, s.currency)}</b></td>
            <td data-l="Staff"><span class="row" style="gap:4px">${who.length ? who.map(x => `<span title="${esc(US.fullName(x))}">${ui.avatar(x)}</span>`).join('') : '<span class="small" style="color:var(--bad)">Nobody assigned</span>'}</span></td>
            <td data-l="Online">${canEdit ? `<label class="switch"><input type="checkbox" data-online="${s.id}" ${s.onlineBookingEnabled ? 'checked' : ''} aria-label="Online booking for ${esc(s.name)}"></label>` : (s.onlineBookingEnabled ? 'Yes' : 'No')}</td>
            <td data-l="Status">${canEdit ? `<button class="btn sm ghost" data-tog="${s.id}" aria-label="${s.status === 'active' ? 'Deactivate' : 'Activate'} ${esc(s.name)}">${ui.badge(s.status === 'active' ? 'Active' : 'Inactive', 'b-' + s.status)}</button>` : ui.badge(s.status === 'active' ? 'Active' : 'Inactive', 'b-' + s.status)}</td>
            ${canEdit ? `<td class="act"><button class="btn sm" data-edit="${s.id}">Edit</button> <button class="btn sm ghost icon" data-del="${s.id}" aria-label="Delete ${esc(s.name)}">${icon('trash', 15)}</button></td>` : ''}</tr>`; }).join('')}</tbody></table></div>`).join('')
        : ui.empty(all.length ? 'No services match' : 'No services yet', all.length ? 'Clear the filters to see everything.' : 'Create your first service to start taking bookings.', canEdit && !all.length ? `<button class="btn primary" data-act="new">New service</button>` : '')}`;
    on(el, 'click', '[data-act="new"]', () => serviceForm());
    on(el, 'click', '[data-act="cats"]', categoriesDialog);
    on(el, 'click', '[data-edit]', (e, t) => serviceForm(t.dataset.edit));
    on(el, 'click', '[data-del]', (e, t) => deleteService(t.dataset.del));
    on(el, 'click', '[data-tog]', (e, t) => { const s = store.get('services', t.dataset.tog); store.update('services', s.id, { status: s.status === 'active' ? 'inactive' : 'active' }); ui.toast(`${s.name} ${s.status === 'active' ? 'activated' : 'deactivated'}`); });
    el.addEventListener('change', e => { if (e.target.dataset.online) { const s = store.get('services', e.target.dataset.online); store.update('services', s.id, { onlineBookingEnabled: e.target.checked }); ui.toast(`Online booking ${e.target.checked ? 'enabled' : 'disabled'} for ${s.name}`); }
      else if (e.target.dataset.f && e.target.dataset.f !== 'q') { sv[e.target.dataset.f] = e.target.value; US.app.refresh(); } });
    const s = $('[data-f="q"]', el); s.addEventListener('input', US.debounce(() => { sv.q = s.value; US.app.refresh(); const n = $('[data-f="q"]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200));
  } };

  // ================= Staff =================
  function staffForm(id) {
    const biz = store.currentBusiness(), s = id ? store.get('staff', id) : null, me = store.currentUser();
    const all = store.list('staff', { businessId: biz.id });
    const services = store.list('services', { businessId: biz.id }).filter(x => !x.deleted);
    const v = Object.assign({ firstName: '', lastName: '', email: '', phone: '', jobTitle: '', role: 'staff', serviceIds: [], workingHours: US.clone(biz.openingHours), status: 'active', profileImage: null, color: US.STAFF_COLORS[all.length % US.STAFF_COLORS.length] }, s || {});
    let photo = v.profileImage, color = v.color;
    const m = ui.modal({ title: s ? `Edit ${s.firstName}` : 'Add staff member', size: 'wide',
      body: `<form id="sff" class="stack-md" novalidate>
        <div class="row" style="gap:14px"><span id="phPrev">${ui.avatar({ firstName: v.firstName || '+', lastName: v.lastName, color, profileImage: photo }, 'lg')}</span><label class="btn sm">Upload photo<input type="file" accept="image/*" id="phIn" class="sr"></label>
          <div class="swatches" role="group" aria-label="Calendar colour">${US.STAFF_COLORS.map(c => `<button type="button" class="swatch" style="background:${c}" data-col="${c}" aria-pressed="${c === color}" aria-label="Colour ${c}"></button>`).join('')}</div></div>
        <div class="grid2">${field({ name: 'firstName', label: 'First name', value: v.firstName, required: true })}${field({ name: 'lastName', label: 'Last name', value: v.lastName })}
          ${field({ name: 'email', label: 'Email', type: 'email', value: v.email })}${field({ name: 'phone', label: 'Phone', type: 'tel', value: v.phone })}
          ${field({ name: 'jobTitle', label: 'Job title / role', value: v.jobTitle })}
          ${field({ name: 'role', label: 'Access level', type: 'select', value: v.role, options: [['owner', 'Business owner'], ['admin', 'Administrator'], ['staff', 'Staff member']], attrs: s && s.role === 'owner' ? 'disabled' : '', hint: 'Staff members only see their own schedule.' })}</div>
        <div><span class="lbl">Services</span><div class="checks" style="margin-top:8px">${services.map(x => ui.check('serviceIds', esc(x.name), v.serviceIds.includes(x.id), x.id)).join('') || '<span class="muted small">No services yet.</span>'}</div></div>
        <div><span class="lbl">Working hours</span><p class="hint">Bookable time is the overlap with business hours (${esc(Object.values(biz.openingHours).filter(h => h.open).length)} open days).</p><div id="hed"></div></div>
        ${ui.toggle('active', 'Active — can receive bookings', v.status === 'active', s && s.id === me.staffId ? 'disabled' : '')}
      </form>`,
      footer: `<button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${s ? 'Save' : 'Add staff member'}</button>`,
      onMount(el) {
        const ed = ui.hoursEditor($('#hed', el), v.workingHours, { copy: true });
        const repaint = () => { const f = $('#sff', el); $('#phPrev', el).innerHTML = ui.avatar({ firstName: f.firstName.value || '+', lastName: f.lastName.value, color, profileImage: photo }, 'lg'); };
        $('#phIn', el).addEventListener('change', async e => { try { photo = await ui.readImage(e.target.files[0], 200); repaint(); } catch (err) { ui.toast(err.message, 'error'); } });
        on(el, 'click', '[data-col]', (e, t) => { color = t.dataset.col; $$('[data-col]', el).forEach(b => b.setAttribute('aria-pressed', b === t)); repaint(); });
        on(el, 'click', '[data-save]', () => {
          const f = $('#sff', el), d = ui.formData(f);
          const errs = ui.requireFields(d, { firstName: 'First name' }); if (d.email && !US.isEmail(d.email)) errs.email = 'Enter a valid email.';
          if (!ui.showErrors(f, errs)) return; const herr = ed.validate(); if (herr) return ui.toast(herr, 'error');
          const rec = { firstName: d.firstName, lastName: d.lastName, email: d.email, phone: d.phone, jobTitle: d.jobTitle, serviceIds: d.serviceIds || [], workingHours: ed.get(), profileImage: photo, color,
            status: s && s.id === me.staffId ? 'active' : (d.active ? 'active' : 'inactive') };
          if (!(s && s.role === 'owner')) rec.role = d.role;
          if (s) store.update('staff', s.id, rec); else store.create('staff', Object.assign({ businessId: biz.id }, rec));
          if (store.list('staff', { businessId: biz.id }).length > 1 && !biz.bookingSettings.staffSelectionTouched && !s) store.update('businesses', biz.id, { bookingSettings: Object.assign({}, biz.bookingSettings, { staffSelection: true }) });
          m.close(); ui.toast(s ? 'Staff member saved' : `${d.firstName} added to the team`);
        });
      } });
  }
  US.pages.staff = { title: 'Staff', render(el) {
    const biz = store.currentBusiness(), staff = store.list('staff', { businessId: biz.id }), me = store.currentUser();
    const days = s => US.DOW_ORDER.filter(d => s.workingHours[d].open).map(d => US.dayName(d).slice(0, 3)).join(', ') || 'No working days';
    el.innerHTML = `<div class="pagehead"><div><h1>Staff</h1><p>${staff.filter(s => s.status === 'active').length} active of ${staff.length}. A staff member can offer many services; a service can be offered by many staff.</p></div><button class="btn primary" data-act="new">${icon('plus', 16)} Add staff member</button></div>
      <div class="staff-grid">${staff.map(s => { const svcs = store.list('services', { businessId: biz.id }).filter(x => !x.deleted && s.serviceIds.includes(x.id)); const todayN = store.list('appointments', { staffId: s.id, date: D.today() }).filter(a => a.status !== 'cancelled').length;
        return `<article class="staff-card" style="${s.status !== 'active' ? 'opacity:.7' : ''}"><div class="top">${ui.avatar(s, 'lg')}<div style="flex:1;min-width:0"><h3>${esc(US.fullName(s))}</h3><p class="small muted">${esc(s.jobTitle || '—')}</p></div></div>
          <div class="row" style="gap:6px">${ui.badge(US.app.roleLabel(s.role), 'plain')}${ui.badge(s.status === 'active' ? 'Active' : 'Inactive', 'b-' + s.status)}${s.id === me.staffId ? ui.badge('You', 'plain') : ''}</div>
          <p class="small"><b>${todayN}</b> appointments today · <span class="muted">${esc(days(s))}</span></p>
          <div class="tags">${svcs.map(x => `<span class="tag">${esc(x.name)}</span>`).join('') || '<span class="small" style="color:var(--bad)">No services assigned</span>'}</div>
          <div class="row" style="margin-top:auto"><button class="btn sm" data-edit="${s.id}">Edit</button><button class="btn sm" data-sched="${s.id}">Schedule</button>
            ${s.id !== me.staffId && s.role !== 'owner' ? `<button class="btn sm ghost" data-tog="${s.id}">${s.status === 'active' ? 'Deactivate' : 'Activate'}</button><button class="btn sm ghost icon" data-del="${s.id}" aria-label="Delete ${esc(s.firstName)}">${icon('trash', 15)}</button>` : ''}</div></article>`; }).join('')}</div>
      <section class="section" style="margin-top:36px"><h2>Roles and permissions</h2><p class="muted small" style="margin:-6px 0 14px">How access works today. Finer-grained permissions are planned.</p>
        <div class="tbl-wrap"><table class="tbl matrix"><thead><tr><th>Capability</th><th>Owner</th><th>Admin</th><th>Staff</th></tr></thead><tbody>
        ${[['See and manage own appointments', 1, 1, 1], ['See all staff calendars', 1, 1, 0], ['Create and edit customers', 1, 1, 1], ['Edit own working hours and time off', 1, 1, 1], ['Manage services and prices', 1, 1, 0], ['Manage staff', 1, 1, 0], ['Business settings and booking page', 1, 1, 0]]
          .map(r => `<tr><td>${r[0]}</td>${r.slice(1).map(x => `<td>${x ? '<span class="yes" aria-label="Yes">✓</span>' : '<span class="no" aria-label="No">—</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
        <p class="small muted" style="margin-top:10px">Try it: use “View as” in the bar above to switch to Maria, a staff member.</p></section>`;
    on(el, 'click', '[data-act="new"]', () => staffForm());
    on(el, 'click', '[data-edit]', (e, t) => staffForm(t.dataset.edit));
    on(el, 'click', '[data-sched]', (e, t) => { US.calendarState && Object.assign(US.calendarState, { staff: t.dataset.sched, view: 'week' }); US.app.go('calendar'); });
    on(el, 'click', '[data-tog]', async (e, t) => { const s = store.get('staff', t.dataset.tog);
      if (s.status === 'active') { const up = store.list('appointments', { staffId: s.id }).filter(a => ['confirmed', 'pending'].includes(a.status) && a.date >= D.today()).length;
        if (!await ui.confirm({ title: `Deactivate ${esc(s.firstName)}?`, message: `${esc(s.firstName)} will stop receiving new bookings.${up ? ` ${up} upcoming appointments stay in place — reassign them from the calendar.` : ''}`, confirmText: 'Deactivate' })) return; }
      store.update('staff', s.id, { status: s.status === 'active' ? 'inactive' : 'active' }); ui.toast(`${s.firstName} ${s.status === 'active' ? 'activated' : 'deactivated'}`); });
    on(el, 'click', '[data-del]', async (e, t) => { const s = store.get('staff', t.dataset.del); const n = store.list('appointments', { staffId: s.id }).length;
      if (n) return ui.confirm({ title: 'Cannot delete', message: `${esc(s.firstName)} has ${n} appointments in the history. Deactivate instead to keep records intact.`, confirmText: 'OK' });
      if (await ui.confirm({ title: `Delete ${esc(US.fullName(s))}?`, message: 'This removes the staff member permanently.', confirmText: 'Delete', danger: true })) { store.remove('staff', s.id); ui.toast('Staff member deleted'); } });
  } };

  // ================= Customers =================
  const cu = { q: '', status: '' };
  function customerForm(id, after) {
    const biz = store.currentBusiness(), c = id ? store.get('customers', id) : null;
    const v = c || { firstName: '', lastName: '', email: '', phone: '', notes: '' };
    const m = ui.modal({ title: c ? 'Edit customer' : 'New customer', body: `<form id="cf" class="stack-md" novalidate><div class="grid2">
        ${field({ name: 'firstName', label: 'First name', value: v.firstName, required: true })}${field({ name: 'lastName', label: 'Last name', value: v.lastName, required: true })}
        ${field({ name: 'email', label: 'Email', type: 'email', value: v.email, required: true })}${field({ name: 'phone', label: 'Phone', type: 'tel', value: v.phone })}
        ${field({ name: 'notes', label: 'Internal notes', type: 'textarea', value: v.notes, cls: 'span2', hint: 'Only your team sees this. Do not record medical information.' })}</div></form>`,
      footer: `<button class="btn" data-close>Cancel</button><button class="btn primary" data-save>${c ? 'Save' : 'Create customer'}</button>`,
      onMount(el) { on(el, 'click', '[data-save]', () => { const f = $('#cf', el), d = ui.formData(f);
        const errs = ui.requireFields(d, { firstName: 'First name', lastName: 'Last name', email: 'Email' }); if (d.email && !US.isEmail(d.email)) errs.email = 'Enter a valid email address.';
        if (d.email && store.list('customers', { businessId: biz.id }).some(x => x.id !== (c && c.id) && x.email.toLowerCase() === d.email.toLowerCase())) errs.email = 'Another customer already uses this email.';
        if (!ui.showErrors(f, errs)) return;
        const saved = c ? store.update('customers', c.id, d) : store.create('customers', Object.assign({ businessId: biz.id }, d));
        m.close(); ui.toast(c ? 'Customer updated' : 'Customer created'); if (after) after(saved); }); } });
  }
  function profile(id) {
    const c = store.get('customers', id); if (!c) return; const biz = store.get('businesses', c.businessId); const info = engine.customerInfo(c);
    const canEdit = US.app.can('edit:customers');
    const rows = list => list.length ? `<ul class="mini-list">${list.map(a => { const s = store.get('services', a.serviceId), sf = store.get('staff', a.staffId);
      return `<li><span><b>${esc(D.fmt(a.date, { day: 'numeric', month: 'short', year: 'numeric' }))} · ${a.startTime}</b><br><span class="small muted">${esc(s ? s.name : 'Deleted service')} · ${esc(sf ? sf.firstName : '')} · ${US.money(a.price, biz.currency)}</span></span><span class="row">${ui.statusBadge(a.status)}<button class="btn sm" data-appt="${a.id}">Open</button></span></li>`; }).join('')}</ul>` : '<p class="small muted">None</p>';
    const m = ui.modal({ title: US.fullName(c), size: 'wide', body: `
      <div class="row between" style="margin-bottom:16px"><div class="row">${ui.avatar(Object.assign({ color: '#444' }, c), 'lg')}<div><span class="badge ${info.status === 'Active' ? 'b-active' : info.status === 'New' ? 'b-confirmed' : 'b-inactive'}">${info.status}</span><p class="small muted" style="margin-top:6px">Customer since ${esc(D.fmt(c.createdAt.slice(0, 10), { month: 'long', year: 'numeric' }))}</p></div></div></div>
      <div class="kpis" style="grid-template-columns:repeat(4,minmax(0,1fr));margin-bottom:22px"><div class="kpi"><div class="k">Total</div><div class="v">${info.list.length}</div></div><div class="kpi"><div class="k">Upcoming</div><div class="v">${info.upcoming.length}</div></div><div class="kpi"><div class="k">Cancelled</div><div class="v">${info.cancelled.length}</div></div><div class="kpi"><div class="k">Spent</div><div class="v">${US.money(info.spent, biz.currency)}</div></div></div>
      <dl class="dl"><dt>Email</dt><dd>${esc(c.email)}</dd><dt>Phone</dt><dd>${esc(c.phone || '—')}</dd><dt>Last appointment</dt><dd>${info.last ? esc(D.fmt(info.last.date, { day: 'numeric', month: 'long', year: 'numeric' })) : '—'}</dd></dl>
      <div class="field" style="margin-top:18px"><label for="cnotes">Internal notes</label><textarea class="input" id="cnotes" ${canEdit ? '' : 'disabled'}>${esc(c.notes || '')}</textarea>${canEdit ? '<div><button class="btn sm" data-act="savenotes">Save notes</button></div>' : ''}</div>
      <h3 style="margin:22px 0 8px">Upcoming</h3>${rows(info.upcoming)}
      <h3 style="margin:22px 0 8px">History</h3>${rows(info.list.filter(a => !info.upcoming.includes(a) && a.status !== 'cancelled'))}
      <h3 style="margin:22px 0 8px">Cancelled</h3>${rows(info.cancelled)}`,
      footer: canEdit ? `<div class="left">${!info.list.length ? `<button class="btn danger" data-act="del">${icon('trash', 15)} Delete</button>` : ''}</div><button class="btn" data-act="edit">Edit details</button><button class="btn primary" data-act="book">Book appointment</button>` : '<button class="btn" data-close>Close</button>',
      onMount(el) {
        on(el, 'click', '[data-appt]', (e, t) => { m.close(); US.appt.detail(t.dataset.appt); });
        on(el, 'click', '[data-act="savenotes"]', () => { store.update('customers', c.id, { notes: $('#cnotes', el).value.trim() }); ui.toast('Notes saved'); });
        on(el, 'click', '[data-act="edit"]', () => { m.close(); customerForm(c.id, () => profile(c.id)); });
        on(el, 'click', '[data-act="book"]', () => { m.close(); US.appt.form({ customerId: c.id }); });
        on(el, 'click', '[data-act="del"]', async () => { if (await ui.confirm({ title: 'Delete customer?', message: 'This permanently removes the customer record.', confirmText: 'Delete', danger: true })) { store.remove('customers', c.id); m.close(); ui.toast('Customer deleted'); } });
      } });
  }
  US.customers = { profile, form: customerForm };
  US.pages.customers = { title: 'Customers', render(el) {
    const biz = store.currentBusiness(), q = cu.q.toLowerCase().replace(/\s/g, '');
    const rows = store.list('customers', { businessId: biz.id }).map(c => ({ c, i: engine.customerInfo(c) }))
      .filter(({ c, i }) => (!q || [US.fullName(c), c.email, c.phone].join(' ').toLowerCase().replace(/\s/g, '').includes(q)) && (!cu.status || i.status === cu.status))
      .sort((a, b) => (b.i.last ? b.i.last.date : '') > (a.i.last ? a.i.last.date : '') ? 1 : -1);
    el.innerHTML = `<div class="pagehead"><div><h1>Customers</h1><p>${store.list('customers', { businessId: biz.id }).length} customers. New online bookings add customers automatically.</p></div>${US.app.can('edit:customers') ? `<button class="btn primary" data-act="new">${icon('plus', 16)} New customer</button>` : ''}</div>
      <div class="filters"><div class="search"><input class="input" type="search" placeholder="Search by name, email or phone" value="${esc(cu.q)}" data-f="q" aria-label="Search customers"></div>
        <select class="input" data-f="status" aria-label="Customer status"><option value="">All customers</option>${['Active', 'New', 'Inactive'].map(s => `<option ${cu.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
      ${rows.length ? `<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>Customer</th><th>Email</th><th>Phone</th><th class="num">Appointments</th><th>Last appointment</th><th>Status</th></tr></thead><tbody>
        ${rows.map(({ c, i }) => `<tr class="click" data-cust="${c.id}" tabindex="0"><td class="first"><div class="who">${ui.avatar(Object.assign({ color: '#444' }, c))}<div><b>${esc(US.fullName(c))}</b>${c.notes ? `<small>${esc(c.notes.slice(0, 40))}</small>` : ''}</div></div></td>
          <td data-l="Email">${esc(c.email)}</td><td data-l="Phone" class="nowrap">${esc(c.phone || '—')}</td><td class="num" data-l="Appointments">${i.list.length}</td><td data-l="Last" class="nowrap">${i.last ? esc(D.fmt(i.last.date, { day: 'numeric', month: 'short', year: 'numeric' })) : '—'}</td>
          <td data-l="Status"><span class="badge ${i.status === 'Active' ? 'b-active' : i.status === 'New' ? 'b-confirmed' : 'b-inactive'}">${i.status}</span></td></tr>`).join('')}</tbody></table></div>`
        : ui.empty('No customers found', cu.q ? `Nothing matches “${cu.q}”.` : 'Customers appear here when they book.')}`;
    on(el, 'click', '[data-cust]', (e, t) => profile(t.dataset.cust));
    on(el, 'keydown', '[data-cust]', (e, t) => { if (e.key === 'Enter') profile(t.dataset.cust); });
    on(el, 'click', '[data-act="new"]', () => customerForm(null, c => profile(c.id)));
    el.addEventListener('change', e => { if (e.target.dataset.f === 'status') { cu.status = e.target.value; US.app.refresh(); } });
    const s = $('[data-f="q"]', el); s.addEventListener('input', US.debounce(() => { cu.q = s.value; US.app.refresh(); const n = $('[data-f="q"]'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 200));
  } };

  // ================= Availability =================
  const av = { tab: 'business', staffId: '', svc: '', svcStaff: 'any', date: D.today() };
  US.availabilityState = av;
  const BLOCK_TYPES = [['holiday', 'Public holiday'], ['leave', 'Annual leave'], ['closure', 'Business closure'], ['maintenance', 'Maintenance'], ['event', 'Private event'], ['emergency', 'Emergency closure'], ['other', 'Other (meeting, absence…)']];
  function blockForm() {
    const biz = store.currentBusiness(), lock = US.app.isStaffOnly() ? US.app.myStaffId() : null;
    const staff = store.list('staff', { businessId: biz.id }).filter(s => !lock || s.id === lock);
    const m = ui.modal({ title: 'Block time', body: `<form id="bf" class="stack-md" novalidate><div class="grid2">
      ${field({ name: 'who', label: 'Applies to', type: 'select', options: (lock ? [] : [['', 'Whole business']]).concat(staff.map(s => [s.id, US.fullName(s)])) })}
      ${field({ name: 'type', label: 'Type', type: 'select', options: BLOCK_TYPES, value: lock ? 'leave' : 'closure' })}
      ${field({ name: 'from', label: 'From date', type: 'date', value: D.add(D.today(), 1), required: true })}${field({ name: 'to', label: 'To date', type: 'date', value: D.add(D.today(), 1), required: true })}
      <div class="span2">${ui.toggle('allDay', 'All day', true, 'id="allDay"')}</div>
      <div class="grid2 span2" id="tms" hidden>${field({ name: 'st', label: 'Start time', type: 'time', value: '12:00' })}${field({ name: 'et', label: 'End time', type: 'time', value: '14:00' })}</div>
      ${field({ name: 'reason', label: 'Description', placeholder: 'e.g. Christmas holidays', cls: 'span2' })}</div><div id="bwarn"></div></form>`,
      footer: `<button class="btn" data-close>Cancel</button><button class="btn primary" data-save>Block time</button>`,
      onMount(el) {
        const f = $('#bf', el); $('#allDay', el).addEventListener('change', e => { $('#tms', el).hidden = e.target.checked; check(); });
        const build = () => { const d = ui.formData(f); return { d, start: d.from + 'T' + (d.allDay ? '00:00' : d.st), end: d.to + 'T' + (d.allDay ? '23:59' : d.et) }; };
        const affected = () => { const { d, start, end } = build(); return store.list('appointments', { businessId: biz.id }).filter(a => ['confirmed', 'pending'].includes(a.status) && (!d.who || a.staffId === d.who) && D.dt(a.date, a.startTime) < end && D.dt(a.date, a.endTime) > start); };
        const check = () => { const n = affected().length; $('#bwarn', el).innerHTML = n ? `<div class="notice warn">${n} existing appointment${n > 1 ? 's' : ''} fall inside this period. They will stay booked — reschedule or cancel them from the calendar.</div>` : ''; };
        f.addEventListener('change', check); check();
        on(el, 'click', '[data-save]', () => { const { d, start, end } = build();
          const errs = ui.requireFields(d, { from: 'From date', to: 'To date' }); if (d.from && d.to && end <= start) errs.to = 'End must be after start.';
          if (!ui.showErrors(f, errs)) return;
          store.create('blocked', { businessId: biz.id, staffId: d.who || null, start, end, type: d.type, reason: d.reason || BLOCK_TYPES.find(b => b[0] === d.type)[1] });
          m.close(); ui.toast('Time blocked. Online booking will skip this period.'); });
      } });
  }
  US.pages.availability = { title: 'Availability', render(el) {
    const biz = store.currentBusiness(), lock = US.app.isStaffOnly() ? US.app.myStaffId() : null;
    const staff = store.list('staff', { businessId: biz.id }).filter(s => !lock || s.id === lock);
    if (lock) { av.staffId = lock; if (av.tab === 'business') av.tab = 'staff'; }
    if (!av.staffId || !staff.some(s => s.id === av.staffId)) av.staffId = staff[0] ? staff[0].id : '';
    const tabs = (lock ? [] : [['business', 'Business hours']]).concat([['staff', lock ? 'My working hours' : 'Staff hours'], ['blocked', 'Time off and closures'], ['preview', 'Slot preview']]);
    el.innerHTML = `<div class="pagehead"><div><h1>Availability</h1><p>Bookable time = business hours ∩ staff hours − breaks − time off − existing appointments and buffers.</p></div>${av.tab === 'blocked' ? `<button class="btn primary" data-act="block">${icon('plus', 16)} Block time</button>` : ''}</div>
      <div class="tabs" role="tablist">${tabs.map(([k, l]) => `<button role="tab" aria-selected="${av.tab === k}" data-tab="${k}">${l}</button>`).join('')}</div><div id="avb"></div>`;
    const b = $('#avb', el);
    if (av.tab === 'business') {
      b.innerHTML = `<p class="muted" style="margin-bottom:10px">Standard opening hours shown on your booking page. Time zone: <b>${esc(biz.timezone)}</b> (change in Business settings).</p><div id="hed"></div><div class="row" style="margin-top:18px"><button class="btn primary" data-act="save">Save business hours</button></div>`;
      const ed = ui.hoursEditor($('#hed', b), biz.openingHours);
      on(b, 'click', '[data-act="save"]', () => { const err = ed.validate(); if (err) return ui.toast(err, 'error'); store.update('businesses', biz.id, { openingHours: ed.get() }); ui.toast('Business hours saved — booking page updated'); });
    } else if (av.tab === 'staff') {
      const s = store.get('staff', av.staffId);
      b.innerHTML = s ? `${lock ? '' : `<div class="row" style="margin-bottom:16px"><label class="lbl" for="avs">Staff member</label><select class="input" id="avs" style="width:auto">${staff.map(x => `<option value="${x.id}" ${x.id === s.id ? 'selected' : ''}>${esc(US.fullName(x))}</option>`).join('')}</select></div>`}
        <p class="muted" style="margin-bottom:10px">${esc(s.firstName)}’s hours, lunch and personal breaks. Hours outside the business’s opening hours are not bookable.</p><div id="hed"></div>
        <div class="row" style="margin-top:18px"><button class="btn primary" data-act="save">Save ${esc(s.firstName)}’s hours</button><button class="btn" data-act="reset">Reset to business hours</button></div>` : ui.empty('No staff', 'Add a staff member first.');
      if (!s) return;
      const ed = ui.hoursEditor($('#hed', b), s.workingHours);
      const sel = $('#avs', b); if (sel) sel.addEventListener('change', e => { av.staffId = e.target.value; US.app.refresh(); });
      on(b, 'click', '[data-act="save"]', () => { const err = ed.validate(); if (err) return ui.toast(err, 'error'); store.update('staff', s.id, { workingHours: ed.get() }); ui.toast(`${s.firstName}’s hours saved`); });
      on(b, 'click', '[data-act="reset"]', () => { store.update('staff', s.id, { workingHours: US.clone(biz.openingHours) }); ui.toast('Reset to business hours'); });
    } else if (av.tab === 'blocked') {
      const list = store.list('blocked', { businessId: biz.id }).filter(x => !lock || x.staffId === lock).sort(US.by('start'));
      const up = list.filter(x => x.end >= D.nowDT()), past = list.filter(x => x.end < D.nowDT());
      const fmt = x => { const sd = x.start.slice(0, 10), ed = x.end.slice(0, 10), all = x.start.slice(11) === '00:00' && x.end.slice(11) === '23:59';
        return `${esc(D.fmt(sd, { day: 'numeric', month: 'short', year: 'numeric' }))}${sd !== ed ? ' – ' + esc(D.fmt(ed, { day: 'numeric', month: 'short', year: 'numeric' })) : ''}${all ? ' · all day' : ` · ${x.start.slice(11)}–${x.end.slice(11)}`}`; };
      const tbl = rows => `<div class="tbl-wrap"><table class="tbl stack"><thead><tr><th>When</th><th>Applies to</th><th>Type</th><th>Description</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${rows.map(x => { const s = x.staffId && store.get('staff', x.staffId);
        return `<tr><td class="first">${fmt(x)}</td><td data-l="Applies to">${s ? esc(US.fullName(s)) : '<b>Whole business</b>'}</td><td data-l="Type">${esc((BLOCK_TYPES.find(b => b[0] === x.type) || [0, 'Other'])[1])}</td><td data-l="Description">${esc(x.reason)}</td><td class="act">${!lock || x.staffId === lock ? `<button class="btn sm ghost" data-delb="${x.id}">Remove</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
      b.innerHTML = `${up.length ? tbl(up) : ui.empty('No upcoming time off', 'Block holidays, leave, closures or maintenance so nobody can book them.', '<button class="btn primary" data-act="block">Block time</button>')}
        ${past.length ? `<h3 style="margin:28px 0 10px">Past</h3>${tbl(past)}` : ''}`;
      on(b, 'click', '[data-delb]', async (e, t) => { if (await ui.confirm({ title: 'Remove this block?', message: 'The time becomes bookable again.', confirmText: 'Remove' })) { store.remove('blocked', t.dataset.delb); ui.toast('Block removed'); } });
    } else {
      const services = store.list('services', { businessId: biz.id }).filter(s => !s.deleted && s.status === 'active');
      if (!av.svc || !services.some(s => s.id === av.svc)) av.svc = services[0] ? services[0].id : '';
      const pv = av.svc ? engine.providers(av.svc) : [];
      const list = av.svc ? engine.slots({ serviceId: av.svc, staffId: av.svcStaff, date: av.date, customer: true }) : [];
      const s = store.get('services', av.svc), r = s && engine.rulesFor(s);
      b.innerHTML = `<p class="muted" style="margin-bottom:14px">Exactly what customers see on the booking page for a given service, staff member and date.</p>
        <div class="filters"><select class="input" data-p="svc" aria-label="Service">${services.map(x => `<option value="${x.id}" ${x.id === av.svc ? 'selected' : ''}>${esc(x.name)} (${x.duration} min)</option>`).join('')}</select>
          <select class="input" data-p="svcStaff" aria-label="Staff"><option value="any">Any available staff</option>${pv.map(x => `<option value="${x.id}" ${x.id === av.svcStaff ? 'selected' : ''}>${esc(US.fullName(x))}</option>`).join('')}</select>
          <input type="date" class="input" style="width:auto" data-p="date" value="${av.date}" aria-label="Date"></div>
        ${s ? `<div class="notice" style="margin-bottom:16px"><span>Rules applied: ${s.duration} min duration${s.bufferBefore || s.bufferAfter ? `, ${s.bufferBefore}/${s.bufferAfter} min buffers` : ''}, ${r.minNotice} h minimum notice, up to ${r.maxAdvance} days ahead, ${r.interval}-minute slot steps${!s.onlineBookingEnabled ? '. <b>Online booking is off for this service.</b>' : ''}${engine.publicBlockReason(biz) ? '. <b>' + esc(engine.publicBlockReason(biz)) + '</b>' : ''}</span></div>` : ''}
        <h3 style="margin-bottom:10px">${esc(D.long(av.date))} · ${list.length} free slots</h3>
        ${list.length ? `<div class="slots-preview">${list.map(x => `<span title="${esc(x.staffIds.map(id => store.get('staff', id).firstName).join(', '))}">${x.time}</span>`).join('')}</div>` : '<p class="muted">No bookable slots on this date.</p>'}`;
      b.addEventListener('change', e => { const k = e.target.dataset.p; if (!k) return; av[k] = e.target.value; if (k === 'svc') av.svcStaff = 'any'; US.app.refresh(); });
    }
    on(el, 'click', '[data-tab]', (e, t) => { av.tab = t.dataset.tab; US.app.refresh(); });
    on(el, 'click', '[data-act="block"]', blockForm);
  } };
})(window.US);
