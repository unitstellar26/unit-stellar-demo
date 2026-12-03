/* Unit Stellar — scheduling engine + domain API.
   Slot generation considers: business hours, staff hours, breaks, blocked periods, service duration,
   buffers, existing appointments, minimum notice and the advance-booking window. */
(function (US) {
  'use strict';
  const { D, T, store } = US;

  const svcOf = id => store.get('services', id);
  const bizOf = id => store.get('businesses', id);

  function providers(serviceId, onlyActive = true) {
    const s = svcOf(serviceId); if (!s) return [];
    return store.list('staff', { businessId: s.businessId }).filter(st => st.serviceIds.includes(serviceId) && (!onlyActive || st.status === 'active'));
  }

  // Working window for one staff member on one date, in minutes, with busy blocks (breaks + blocked periods)
  function dayWindow(staff, date) {
    const biz = bizOf(staff.businessId); const dow = D.dow(date);
    const bh = biz.openingHours[dow], wh = staff.workingHours[dow];
    if (!bh || !bh.open || !wh || !wh.open) return null;
    const start = Math.max(T.toMin(bh.start), T.toMin(wh.start)), end = Math.min(T.toMin(bh.end), T.toMin(wh.end));
    if (end <= start) return null;
    const busy = [...bh.breaks, ...wh.breaks].map(b => ({ a: T.toMin(b.start), b: T.toMin(b.end), why: b.label || 'Break' }));
    for (const bp of store.list('blocked', { businessId: staff.businessId })) {
      if (bp.staffId && bp.staffId !== staff.id) continue;
      const ds = date + 'T00:00', de = date + 'T23:59';
      if (bp.end <= ds || bp.start > de) continue;
      const a = bp.start.slice(0, 10) < date ? 0 : T.toMin(bp.start.slice(11));
      const b = bp.end.slice(0, 10) > date ? 24 * 60 : T.toMin(bp.end.slice(11));
      busy.push({ a, b, why: bp.reason || 'Unavailable' });
    }
    return { start, end, busy };
  }

  function occupied(staffId, date, ignoreId) {
    return store.list('appointments', { staffId, date })
      .filter(a => a.status !== 'cancelled' && a.id !== ignoreId)
      .map(a => { const s = svcOf(a.serviceId) || { bufferBefore: 0, bufferAfter: 0 }; return { a: T.toMin(a.startTime) - (s.bufferBefore || 0), b: T.toMin(a.endTime) + (s.bufferAfter || 0), appt: a }; });
  }

  // Returns null when ok, otherwise a human-readable reason
  function conflictFor(staff, service, date, startMin, duration, ignoreId) {
    const w = dayWindow(staff, date);
    if (!w) return `${staff.firstName} is not working on ${D.fmt(date)}.`;
    const end = startMin + duration;
    if (startMin < w.start || end > w.end) return `Outside ${staff.firstName}'s working hours (${T.fromMin(w.start)}–${T.fromMin(w.end)}).`;
    const br = w.busy.find(x => startMin < x.b && end > x.a);
    if (br) return `Overlaps "${br.why}" (${T.fromMin(br.a)}–${T.fromMin(Math.min(br.b, 1439))}).`;
    const occA = startMin - (service.bufferBefore || 0), occB = end + (service.bufferAfter || 0);
    const hit = occupied(staff.id, date, ignoreId).find(x => occA < x.b && occB > x.a);
    if (hit) { const c = store.get('customers', hit.appt.customerId); return `${staff.firstName} already has ${US.fullName(c)} ${hit.appt.startTime}–${hit.appt.endTime} (incl. buffer time).`; }
    return null;
  }

  function rulesFor(service) {
    const biz = bizOf(service.businessId), bs = biz.bookingSettings;
    return {
      minNotice: service.minNoticeHours != null && service.minNoticeHours !== '' ? +service.minNoticeHours : +bs.minNoticeHours,
      maxAdvance: service.maxAdvanceDays != null && service.maxAdvanceDays !== '' ? +service.maxAdvanceDays : +bs.maxAdvanceDays,
      interval: +bs.slotInterval || 15
    };
  }

  function publicBlockReason(biz) {
    if (biz.accountStatus === 'suspended') return 'This booking page is currently unavailable. Please contact the business directly.';
    if (biz.status === 'closed') return 'This business is closed and is not taking bookings.';
    if (biz.status === 'unavailable') return 'This business is temporarily unavailable. Online booking will reopen soon.';
    if (!biz.page.onlineBooking) return 'Online booking is currently turned off. Please contact the business directly.';
    return null;
  }

  /* slots({serviceId, staffId:'any'|id, date, ignoreId, customer}) -> [{time, staffIds}] */
  function slots(o) {
    const service = svcOf(o.serviceId); if (!service) return [];
    const biz = bizOf(service.businessId); const r = rulesFor(service);
    let pool = providers(service.id);
    if (o.staffId && o.staffId !== 'any') pool = pool.filter(s => s.id === o.staffId);
    if (o.customer) {
      if (publicBlockReason(biz) || service.status !== 'active' || !service.onlineBookingEnabled) return [];
      if (D.diff(o.date, D.today()) > r.maxAdvance || o.date < D.today()) return [];
    }
    const earliest = o.customer ? D.addHoursDT(r.minNotice) : null;
    const map = new Map();
    for (const st of pool) {
      const w = dayWindow(st, o.date); if (!w) continue;
      for (let m = w.start; m + service.duration <= w.end; m += r.interval) {
        const t = T.fromMin(m);
        if (earliest && D.dt(o.date, t) < earliest) continue;
        if (conflictFor(st, service, o.date, m, service.duration, o.ignoreId)) continue;
        if (!map.has(t)) map.set(t, []);
        map.get(t).push(st.id);
      }
    }
    return [...map.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([time, staffIds]) => ({ time, staffIds }));
  }

  // Choose a staff member for "any available": the one with the fewest bookings that day
  function pickStaff(staffIds, date) {
    return staffIds.slice().sort((a, b) => store.list('appointments', { staffId: a, date }).length - store.list('appointments', { staffId: b, date }).length)[0];
  }

  function makeRef() { const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 6; i++) s += c[Math.floor(Math.random() * c.length)]; return 'US-' + s; }

  // ---------------- Domain API (would become backend endpoints) ----------------
  const api = {
    validate(data, ignoreId) {
      const service = svcOf(data.serviceId); if (!service) return 'Choose a service.';
      const staff = store.get('staff', data.staffId); if (!staff) return 'Choose a staff member.';
      if (!data.date) return 'Choose a date.';
      if (!/^\d\d:\d\d$/.test(data.startTime || '')) return 'Choose a start time.';
      if (!staff.serviceIds.includes(service.id)) return `${staff.firstName} does not provide ${service.name}.`;
      if (staff.status !== 'active') return `${staff.firstName} is inactive.`;
      const dur = +data.duration || service.duration;
      return conflictFor(staff, service, data.date, T.toMin(data.startTime), dur, ignoreId);
    },
    createAppointment(data, source) {
      const err = api.validate(data); if (err) return { ok: false, error: err };
      const service = svcOf(data.serviceId); const dur = +data.duration || service.duration;
      const biz = bizOf(service.businessId);
      const status = data.status || (source === 'public' && biz.bookingSettings.requireApproval ? 'pending' : 'confirmed');
      const appt = store.create('appointments', {
        ref: makeRef(), businessId: service.businessId, customerId: data.customerId, serviceId: service.id, staffId: data.staffId,
        date: data.date, startTime: data.startTime, endTime: T.add(data.startTime, dur), duration: dur,
        price: data.price != null && data.price !== '' ? +data.price : service.price, status, bookingSource: source || 'manual',
        notes: data.notes || '', cancelReason: '', answers: data.answers || {}, paymentStatus: 'unpaid', history: [{ at: D.stamp(), what: 'Created' }]
      });
      return { ok: true, appt };
    },
    updateAppointment(id, patch, what) {
      const cur = store.get('appointments', id); if (!cur) return { ok: false, error: 'Appointment not found.' };
      const next = Object.assign({}, cur, patch);
      const service = svcOf(next.serviceId);
      if (patch.serviceId && patch.serviceId !== cur.serviceId && patch.duration == null) next.duration = service.duration;
      next.endTime = T.add(next.startTime, +next.duration);
      const timingChanged = ['serviceId', 'staffId', 'date', 'startTime', 'duration'].some(k => next[k] !== cur[k]);
      if (timingChanged && next.status !== 'cancelled') { const err = api.validate(next, id); if (err) return { ok: false, error: err }; }
      const hist = (cur.history || []).concat([{ at: D.stamp(), what: what || 'Updated' }]);
      const appt = store.update('appointments', id, Object.assign({}, patch, { duration: +next.duration, endTime: next.endTime, price: +next.price, history: hist }));
      return { ok: true, appt };
    },
    reschedule(id, date, startTime, staffId) {
      const cur = store.get('appointments', id);
      return api.updateAppointment(id, { date, startTime, staffId: staffId || cur.staffId, status: cur.status === 'cancelled' || cur.status === 'noshow' ? 'confirmed' : cur.status }, `Rescheduled from ${D.fmt(cur.date)} ${cur.startTime}`);
    },
    setStatus(id, status, reason) {
      const patch = { status }; if (status === 'cancelled') patch.cancelReason = reason || '';
      if (status === 'completed') patch.paymentStatus = 'paid';
      return api.updateAppointment(id, patch, 'Status → ' + US.STATUSES[status]);
    },
    findOrCreateCustomer(businessId, c) {
      const email = (c.email || '').trim().toLowerCase(), phone = (c.phone || '').replace(/\s/g, '');
      const found = store.list('customers', { businessId }).find(x => (email && x.email.toLowerCase() === email) || (phone && x.phone.replace(/\s/g, '') === phone));
      if (found) return { customer: found, created: false };
      return { customer: store.create('customers', { businessId, firstName: c.firstName.trim(), lastName: (c.lastName || '').trim(), email: c.email.trim(), phone: (c.phone || '').trim(), notes: '' }), created: true };
    },
    customerChangeAllowed(appt, kind) { // kind: 'cancel' | 'reschedule'
      const bs = bizOf(appt.businessId).bookingSettings;
      if (!['pending', 'confirmed'].includes(appt.status)) return 'This appointment can no longer be changed online.';
      if (kind === 'cancel' && !bs.allowCancel) return 'Online cancellation is not available. Please contact the business.';
      if (kind === 'reschedule' && !bs.allowReschedule) return 'Online rescheduling is not available. Please contact the business.';
      const hrs = kind === 'cancel' ? bs.cancelDeadlineHours : bs.rescheduleDeadlineHours;
      if (D.dt(appt.date, appt.startTime) < D.addHoursDT(+hrs)) return `Changes must be made at least ${hrs} hours before the appointment. Please contact the business.`;
      return null;
    }
  };

  // ---------------- Analytics ----------------
  function apptsIn(bizId, from, to, staffId) {
    return store.list('appointments', { businessId: bizId }).filter(a => a.date >= from && a.date <= to && (!staffId || a.staffId === staffId));
  }
  function stats(bizId, from, to, staffId) {
    const list = apptsIn(bizId, from, to, staffId);
    const today = D.today(), nowT = D.nowDT();
    const all = store.list('appointments', { businessId: bizId }).filter(a => !staffId || a.staffId === staffId);
    const count = s => list.filter(a => a.status === s).length;
    const byDay = D.range(from, to).map(d => {
      const day = list.filter(a => a.date === d);
      return { date: d, count: day.filter(a => a.status !== 'cancelled').length, revenue: day.filter(a => a.status === 'completed').reduce((t, a) => t + a.price, 0) };
    });
    const svcCount = {};
    list.filter(a => a.status !== 'cancelled').forEach(a => { svcCount[a.serviceId] = (svcCount[a.serviceId] || 0) + 1; });
    return {
      list,
      today: all.filter(a => a.date === today && a.status !== 'cancelled').length,
      upcoming: all.filter(a => D.dt(a.date, a.startTime) >= nowT && ['confirmed', 'pending'].includes(a.status)).length,
      completed: count('completed'), cancelled: count('cancelled'), noshow: count('noshow'), pending: count('pending'), confirmed: count('confirmed'),
      revenue: list.filter(a => a.status === 'completed').reduce((t, a) => t + a.price, 0),
      expected: list.filter(a => ['confirmed', 'pending'].includes(a.status)).reduce((t, a) => t + a.price, 0),
      customers: store.list('customers', { businessId: bizId }).length,
      byDay, popular: Object.entries(svcCount).map(([id, n]) => ({ service: svcOf(id), n })).filter(x => x.service).sort((a, b) => b.n - a.n)
    };
  }
  function customerInfo(c) {
    const list = store.list('appointments', { customerId: c.id }).sort((a, b) => (D.dt(b.date, b.startTime) > D.dt(a.date, a.startTime) ? 1 : -1));
    const nowT = D.nowDT();
    const past = list.filter(a => D.dt(a.date, a.startTime) < nowT && a.status !== 'cancelled');
    const upcoming = list.filter(a => D.dt(a.date, a.startTime) >= nowT && ['confirmed', 'pending'].includes(a.status));
    const last = past[0] || null;
    let status = 'Inactive';
    if (upcoming.length || (last && D.diff(D.today(), last.date) <= 90)) status = 'Active';
    if (list.length <= 1 && D.diff(D.today(), c.createdAt.slice(0, 10)) <= 30) status = 'New';
    return { list, past, upcoming, cancelled: list.filter(a => a.status === 'cancelled'), last, status, spent: list.filter(a => a.status === 'completed').reduce((t, a) => t + a.price, 0) };
  }

  US.engine = { providers, dayWindow, slots, pickStaff, conflictFor, rulesFor, publicBlockReason, stats, customerInfo, apptsIn };
  US.api = api;
})(window.US);
