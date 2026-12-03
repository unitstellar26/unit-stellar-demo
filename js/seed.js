/* Unit Stellar — fictional demo data. Dates are generated relative to today so the demo always looks live. */
(function (US) {
  'use strict';
  const { D, T } = US;

  // Deterministic RNG so every reset produces the same demo
  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  const hours = (spec) => { // spec: {1:['09:00','18:00',[['13:00','13:30','Lunch']]], ...}
    const out = {};
    for (let d = 0; d < 7; d++) {
      const s = spec[d];
      out[d] = s ? { open: true, start: s[0], end: s[1], breaks: (s[2] || []).map(b => ({ start: b[0], end: b[1], label: b[2] || 'Break' })) }
        : { open: false, start: '09:00', end: '17:00', breaks: [] };
    }
    return out;
  };

  const defaultBooking = (o) => Object.assign({
    minNoticeHours: 2, maxAdvanceDays: 60, slotInterval: 15,
    cancelDeadlineHours: 24, rescheduleDeadlineHours: 24,
    allowCancel: true, allowReschedule: true, requireApproval: false,
    staffSelection: true, allowNotes: true, questions: [],
    paymentMode: 'location', depositPercent: 20, cancellationFee: 0
  }, o || {});

  const defaultNotifications = () => ({
    channels: { email: true, sms: false, whatsapp: false },
    events: { confirmation: true, cancellation: true, rescheduled: true, reminder: true, completed: false, pending: true },
    reminders: [24, 2],
    templates: {
      confirmation: 'Hi {customer}, your {service} at {business} is confirmed for {date} at {time}. Ref {ref}.',
      cancellation: 'Hi {customer}, your {service} on {date} at {time} has been cancelled. We hope to see you soon.',
      rescheduled: 'Hi {customer}, your {service} has been moved to {date} at {time}.',
      reminder: 'Reminder: {service} at {business} on {date} at {time}. Reply if you need to change it.',
      completed: 'Thanks for visiting {business}, {customer}! We hope you enjoyed your {service}.',
      pending: 'Hi {customer}, we received your request for {service} on {date} at {time}. We will confirm shortly.'
    }
  });

  function build() {
    const r = rng(20261203);
    const pick = a => a[Math.floor(r() * a.length)];
    const now = D.stamp();
    const today = D.today();

    const businesses = [
      {
        id: 'biz_lumiere', slug: 'lumiere-beauty-studio', name: 'Lumière Beauty Studio',
        description: 'A calm, light-filled studio for cuts, colour, nails and grooming. Our team of three keeps things relaxed, precise and on time.',
        category: 'Beauty', logo: null, email: 'hello@lumiere.example', phone: '+357 25 000 101', website: 'https://lumiere.example',
        social: { instagram: 'https://instagram.com/lumiere.example', facebook: 'https://facebook.com/lumiere.example' },
        address: '14 Anexartisias Street', city: 'Limassol', country: 'Cyprus', postalCode: '3036',
        locationDesc: 'Ground floor, next to the pharmacy. Street parking on Gladstonos.', atLocation: true, remote: false,
        timezone: 'Asia/Nicosia', currency: 'EUR', language: 'English', status: 'active',
        openingHours: hours({ 1: ['09:00', '18:00'], 2: ['09:00', '18:00'], 3: ['09:00', '18:00'], 4: ['09:00', '20:00'], 5: ['09:00', '18:00'], 6: ['09:00', '14:00'] }),
        serviceCategories: ['Hair', 'Nails', 'Barber'],
        bookingSettings: defaultBooking({ staffSelection: true, questions: [{ id: 'q1', label: 'Current hair length', type: 'select', options: ['Short', 'Medium', 'Long'], required: false }] }),
        page: { brandColor: '#c2255c', cover: 'playful', onlineBooking: true, showStaff: true, instructions: 'Please arrive 5 minutes early. Colour services include a short consultation.', hiddenServiceIds: [] },
        notifications: defaultNotifications(), createdAt: '2026-03-02T09:00:00.000Z'
      },
      {
        id: 'biz_autocare', slug: 'autocare-garage', name: 'AutoCare Garage',
        description: 'Independent garage for servicing, inspections, tyres and full detailing. Fixed prices and a clear report on every visit.',
        category: 'Automotive', logo: null, email: 'bookings@autocare.example', phone: '+357 22 000 202', website: 'https://autocare.example',
        social: { instagram: '', facebook: 'https://facebook.com/autocare.example' },
        address: '7 Industrial Avenue, Strovolos', city: 'Nicosia', country: 'Cyprus', postalCode: '2034',
        locationDesc: 'Enter through the blue gate; reception is on the left.', atLocation: true, remote: false,
        timezone: 'Asia/Nicosia', currency: 'EUR', language: 'English', status: 'active',
        openingHours: hours({ 1: ['08:00', '17:00', [['13:00', '14:00', 'Lunch']]], 2: ['08:00', '17:00', [['13:00', '14:00', 'Lunch']]], 3: ['08:00', '17:00', [['13:00', '14:00', 'Lunch']]], 4: ['08:00', '17:00', [['13:00', '14:00', 'Lunch']]], 5: ['08:00', '17:00', [['13:00', '14:00', 'Lunch']]], 6: ['08:00', '13:00'] }),
        serviceCategories: ['Maintenance', 'Tyres', 'Detailing'],
        bookingSettings: defaultBooking({ staffSelection: false, minNoticeHours: 12, maxAdvanceDays: 45, questions: [
          { id: 'q1', label: 'Vehicle registration number', type: 'text', required: true },
          { id: 'q2', label: 'Make and model', type: 'text', required: false }] }),
        page: { brandColor: '#1864ab', cover: 'playful', onlineBooking: true, showStaff: false, instructions: 'Drop the car off at your slot time. We will call you when it is ready.', hiddenServiceIds: [] },
        notifications: defaultNotifications(), createdAt: '2026-05-18T09:00:00.000Z'
      },
      {
        id: 'biz_harbour', slug: 'harbour-wellness-clinic', name: 'Harbour Wellness Clinic',
        description: 'Physiotherapy, massage and movement classes by the marina. Sessions in the clinic or online.',
        category: 'Wellness', logo: null, email: 'care@harbourwellness.example', phone: '+357 24 000 303', website: 'https://harbourwellness.example',
        social: { instagram: 'https://instagram.com/harbourwellness.example', facebook: '' },
        address: '2 Piale Pasha Promenade', city: 'Larnaca', country: 'Cyprus', postalCode: '6028',
        locationDesc: 'First floor, lift available.', atLocation: true, remote: true,
        timezone: 'Asia/Nicosia', currency: 'EUR', language: 'English', status: 'active',
        openingHours: hours({ 1: ['08:00', '19:00'], 2: ['08:00', '19:00'], 3: ['08:00', '19:00'], 4: ['08:00', '19:00'], 5: ['08:00', '16:00'], 6: ['09:00', '13:00'] }),
        serviceCategories: ['Consultation', 'Massage', 'Training'],
        bookingSettings: defaultBooking({ staffSelection: true, requireApproval: true, minNoticeHours: 4, questions: [{ id: 'q1', label: 'Preferred consultation type', type: 'select', options: ['In person', 'Online'], required: true }] }),
        page: { brandColor: '#0b7285', cover: 'playful', onlineBooking: true, showStaff: true, instructions: 'Wear comfortable clothing. Please do not share medical records through this form; bring them to your visit.', hiddenServiceIds: [] },
        notifications: defaultNotifications(), createdAt: '2026-07-01T09:00:00.000Z'
      }
    ];

    const svc = (biz, id, name, cat, dur, price, desc, extra) => Object.assign({
      id, businessId: biz, name, description: desc, category: cat, duration: dur, price, currency: 'EUR', image: null,
      bufferBefore: 0, bufferAfter: 0, minNoticeHours: null, maxAdvanceDays: null, onlineBookingEnabled: true, status: 'active', deleted: false, createdAt: now
    }, extra || {});
    const services = [
      svc('biz_lumiere', 'svc_cut', 'Haircut & blow-dry', 'Hair', 45, 30, 'Wash, precision cut and blow-dry finish.', { bufferAfter: 15 }),
      svc('biz_lumiere', 'svc_colour', 'Hair colouring', 'Hair', 120, 80, 'Full colour with consultation and gloss.', { bufferAfter: 15 }),
      svc('biz_lumiere', 'svc_balayage', 'Balayage', 'Hair', 150, 120, 'Hand-painted highlights for a soft, natural finish.', { bufferAfter: 15, minNoticeHours: 24 }),
      svc('biz_lumiere', 'svc_mani', 'Manicure', 'Nails', 60, 25, 'Shape, cuticle care and polish of your choice.'),
      svc('biz_lumiere', 'svc_pedi', 'Gel pedicure', 'Nails', 60, 32, 'Soak, scrub, shape and long-wear gel colour.'),
      svc('biz_lumiere', 'svc_mens', "Men's haircut", 'Barber', 30, 18, 'Clipper and scissor cut, styled.'),
      svc('biz_lumiere', 'svc_beard', 'Beard trim', 'Barber', 20, 12, 'Shape-up with hot towel finish.'),
      svc('biz_autocare', 'svc_insp', 'General vehicle inspection', 'Maintenance', 60, 40, '40-point check with written report.'),
      svc('biz_autocare', 'svc_oil', 'Oil change', 'Maintenance', 45, 50, 'Oil and filter change with fluid top-up.', { bufferAfter: 15 }),
      svc('biz_autocare', 'svc_brake', 'Brake check', 'Maintenance', 60, 45, 'Pads, discs and fluid inspection.'),
      svc('biz_autocare', 'svc_tyre', 'Tyre change (set of 4)', 'Tyres', 45, 35, 'Fitting and balancing. Tyres not included.'),
      svc('biz_autocare', 'svc_detail', 'Full detailing', 'Detailing', 240, 150, 'Interior deep clean, exterior wash, clay and wax.', { minNoticeHours: 48 }),
      svc('biz_harbour', 'svc_physio1', 'Initial physio consultation', 'Consultation', 45, 60, 'Assessment of movement and a personal treatment plan.', { bufferAfter: 15 }),
      svc('biz_harbour', 'svc_physio2', 'Follow-up appointment', 'Consultation', 30, 40, 'Progress review and treatment.', { bufferAfter: 10 }),
      svc('biz_harbour', 'svc_sport', 'Sports massage', 'Massage', 60, 55, 'Deep tissue work focused on recovery.', { bufferAfter: 15 }),
      svc('biz_harbour', 'svc_relax', 'Relaxing massage', 'Massage', 90, 75, 'Full-body massage with warm oils.', { bufferAfter: 15 }),
      svc('biz_harbour', 'svc_yoga', 'Private yoga session', 'Training', 60, 45, 'One-to-one session for any level.')
    ];

    const stf = (biz, id, fn, ln, title, color, serviceIds, wh, role) => ({
      id, businessId: biz, firstName: fn, lastName: ln, email: fn.toLowerCase() + '@' + biz.slice(4) + '.example',
      phone: '+357 99 ' + String(100000 + Math.floor(r() * 899999)), profileImage: null, color, jobTitle: title,
      serviceIds, workingHours: wh, status: 'active', role: role || 'staff', createdAt: now
    });
    const L = businesses[0].openingHours, A = businesses[1].openingHours, H = businesses[2].openingHours;
    const staff = [
      stf('biz_lumiere', 'stf_elena', 'Elena', 'Charalambous', 'Owner & senior stylist', '#c2255c', ['svc_cut', 'svc_colour', 'svc_balayage'], hours({ 1: ['09:00', '18:00', [['13:00', '13:45', 'Lunch']]], 2: ['09:00', '18:00', [['13:00', '13:45', 'Lunch']]], 3: ['09:00', '18:00', [['13:00', '13:45', 'Lunch']]], 4: ['11:00', '20:00', [['15:00', '15:30', 'Break']]], 5: ['09:00', '18:00', [['13:00', '13:45', 'Lunch']]] }), 'owner'),
      stf('biz_lumiere', 'stf_maria', 'Maria', 'Georgiou', 'Nail technician', '#2f6fdf', ['svc_mani', 'svc_pedi'], hours({ 2: ['10:00', '18:00', [['14:00', '14:30', 'Lunch']]], 3: ['10:00', '18:00', [['14:00', '14:30', 'Lunch']]], 4: ['10:00', '20:00', [['14:00', '14:30', 'Lunch']]], 5: ['10:00', '18:00'], 6: ['09:00', '14:00'] })),
      stf('biz_lumiere', 'stf_andreas', 'Andreas', 'Kyriakou', 'Barber & stylist', '#2b8a3e', ['svc_mens', 'svc_beard', 'svc_cut'], hours({ 1: ['09:00', '17:00', [['13:00', '13:30', 'Lunch']]], 2: ['09:00', '17:00', [['13:00', '13:30', 'Lunch']]], 4: ['12:00', '20:00'], 5: ['09:00', '17:00', [['13:00', '13:30', 'Lunch']]], 6: ['09:00', '14:00'] }), 'admin'),
      stf('biz_autocare', 'stf_nikos', 'Nikos', 'Petrou', 'Owner & head mechanic', '#d9480f', ['svc_insp', 'svc_oil', 'svc_brake', 'svc_tyre'], US.clone(A), 'owner'),
      stf('biz_autocare', 'stf_stelios', 'Stelios', 'Ioannou', 'Technician & detailer', '#0b7285', ['svc_oil', 'svc_tyre', 'svc_detail', 'svc_insp'], US.clone(A)),
      stf('biz_harbour', 'stf_sophia', 'Sophia', 'Andreou', 'Physiotherapist (owner)', '#0b7285', ['svc_physio1', 'svc_physio2', 'svc_sport'], hours({ 1: ['08:00', '16:00', [['12:00', '12:30', 'Lunch']]], 2: ['08:00', '16:00', [['12:00', '12:30', 'Lunch']]], 3: ['11:00', '19:00'], 4: ['08:00', '16:00', [['12:00', '12:30', 'Lunch']]], 5: ['08:00', '14:00'] }), 'owner'),
      stf('biz_harbour', 'stf_christina', 'Christina', 'Hadjioannou', 'Massage therapist', '#9c36b5', ['svc_sport', 'svc_relax'], hours({ 1: ['11:00', '19:00'], 2: ['11:00', '19:00'], 4: ['11:00', '19:00'], 5: ['09:00', '16:00'], 6: ['09:00', '13:00'] })),
      stf('biz_harbour', 'stf_petros', 'Petros', 'Nicolaou', 'Movement coach', '#e67700', ['svc_yoga'], hours({ 1: ['08:00', '12:00'], 3: ['08:00', '12:00'], 5: ['08:00', '12:00'], 6: ['09:00', '13:00'] }))
    ];

    const names = {
      biz_lumiere: [['Anna', 'Constantinou'], ['Katerina', 'Pavlou'], ['Sofia', 'Michael'], ['Chloe', 'Bennett'], ['Ioanna', 'Demetriou'], ['Lucas', 'Martin'], ['Marios', 'Antoniou'], ['Eleni', 'Panayiotou'], ['Rachel', 'Owens'], ['Despina', 'Christodoulou']],
      biz_autocare: [['George', 'Hadjigeorgiou'], ['Michalis', 'Zenonos'], ['Tom', 'Fletcher'], ['Kyriakos', 'Loizou'], ['Natalia', 'Ivanova'], ['Panayiotis', 'Savva'], ['Alexis', 'Theodorou'], ['Laura', 'Schmidt']],
      biz_harbour: [['Maria', 'Stylianou'], ['Daniel', 'Reyes'], ['Christos', 'Kallis'], ['Emma', 'Lindqvist'], ['Andri', 'Vasiliou'], ['Yiannis', 'Mavrou'], ['Olivia', 'Grant'], ['Stavroula', 'Ellinas']]
    };
    const customers = [];
    Object.entries(names).forEach(([biz, list]) => list.forEach(([fn, ln], i) => customers.push({
      id: 'cus_' + biz.slice(4, 8) + i, businessId: biz, firstName: fn, lastName: ln,
      email: (fn + '.' + ln).toLowerCase() + '@mail.example', phone: '+357 9' + (6 + (i % 4)) + ' ' + String(200000 + Math.floor(r() * 799999)),
      notes: i === 0 ? 'Prefers morning appointments.' : i === 3 ? 'Regular customer — offer loyalty discount.' : '',
      createdAt: D.add(today, -90 + i * 3) + 'T10:00:00.000Z'
    })));

    const blocked = [
      { id: 'blk_1', businessId: 'biz_lumiere', staffId: 'stf_maria', start: D.add(today, 8) + 'T00:00', end: D.add(today, 10) + 'T23:59', reason: 'Annual leave', type: 'leave' },
      { id: 'blk_2', businessId: 'biz_autocare', staffId: null, start: D.add(today, 12) + 'T00:00', end: D.add(today, 12) + 'T23:59', reason: 'Workshop equipment maintenance', type: 'maintenance' },
      { id: 'blk_3', businessId: 'biz_harbour', staffId: null, start: '2026-12-25T00:00', end: '2026-12-26T23:59', reason: 'Christmas holidays', type: 'holiday' },
      { id: 'blk_4', businessId: 'biz_harbour', staffId: 'stf_sophia', start: D.add(today, 3) + 'T14:00', end: D.add(today, 3) + 'T16:00', reason: 'Staff meeting', type: 'other' }
    ];

    // ---- Appointments: fill each staff member's working days without conflicts
    const appointments = [];
    const occ = {};
    const svcById = Object.fromEntries(services.map(s => [s.id, s]));
    const bizById = Object.fromEntries(businesses.map(b => [b.id, b]));
    const nowMin = D.nowMin();
    let refN = 0;
    const isBlocked = (st, date, s, e) => blocked.some(b => b.businessId === st.businessId && (!b.staffId || b.staffId === st.id) &&
      D.dt(date, T.fromMin(s)) < b.end && D.dt(date, T.fromMin(e)) > b.start);

    for (const date of D.range(D.add(today, -24), D.add(today, 16))) {
      const dow = D.dow(date), off = D.diff(date, today);
      for (const st of staff) {
        const biz = bizById[st.businessId];
        const wh = st.workingHours[dow], bh = biz.openingHours[dow];
        if (!wh.open || !bh.open) continue;
        const start = Math.max(T.toMin(wh.start), T.toMin(bh.start)), end = Math.min(T.toMin(wh.end), T.toMin(bh.end));
        const near = off >= 0 && off <= 2;
        let n = 0; const roll = r();
        if (near) n = roll < .5 ? 2 : roll < .85 ? 3 : 1; else if (off < 0) n = roll < .3 ? 0 : roll < .75 ? 1 : 2; else n = roll < .45 ? 0 : roll < .85 ? 1 : 2;
        const key = st.id + date; occ[key] = occ[key] || [];
        const brks = [...wh.breaks, ...bh.breaks].map(b => [T.toMin(b.start), T.toMin(b.end)]);
        for (let k = 0; k < n; k++) {
          for (let tries = 0; tries < 12; tries++) {
            const sv = svcById[pick(st.serviceIds)];
            const s = start + Math.floor(r() * ((end - start - sv.duration) / 30 + 1)) * 30;
            const e = s + sv.duration, pe = e + sv.bufferAfter;
            if (e > end || s < start) continue;
            if (brks.some(([a, b]) => s < b && e > a)) continue;
            if (occ[key].some(([a, b]) => s < b && pe > a)) continue;
            if (isBlocked(st, date, s, e)) continue;
            occ[key].push([s, pe]);
            const custs = customers.filter(c => c.businessId === st.businessId);
            const c = pick(custs);
            const past = off < 0 || (off === 0 && e <= nowMin);
            const x = r();
            let status = past ? (x < .8 ? 'completed' : x < .88 ? 'noshow' : 'cancelled') : (x < .8 ? 'confirmed' : x < .92 ? 'pending' : 'cancelled');
            if (!biz.bookingSettings.requireApproval && status === 'pending' && !past) status = 'confirmed';
            const source = r() < .55 ? 'public' : 'manual';
            refN++;
            appointments.push({
              id: 'apt_' + refN, ref: 'US-' + (73000 + refN * 37).toString(36).toUpperCase(), businessId: st.businessId, customerId: c.id,
              serviceId: sv.id, staffId: st.id, date, startTime: T.fromMin(s), endTime: T.fromMin(e), duration: sv.duration, price: sv.price,
              status, bookingSource: source, notes: r() < .2 ? pick(['First visit.', 'Customer asked for a quiet room.', 'Running 5 min late last time.', 'Bring previous report.']) : '',
              cancelReason: status === 'cancelled' ? pick(['Customer request', 'Illness', 'Schedule conflict']) : '',
              answers: st.businessId === 'biz_autocare' ? { q1: 'KXY ' + (100 + Math.floor(r() * 899)), q2: pick(['Toyota Yaris', 'Mazda 3', 'VW Golf', 'Nissan Qashqai', 'Kia Sportage']) } : {},
              paymentStatus: status === 'completed' ? 'paid' : 'unpaid',
              createdAt: D.add(date, -Math.floor(2 + r() * 14)) + 'T09:' + String(10 + Math.floor(r() * 49)) + ':00.000Z'
            });
            break;
          }
        }
      }
    }

    const users = [
      { id: 'usr_elena', firstName: 'Elena', lastName: 'Charalambous', email: 'elena@lumiere.example', password: 'demo1234', phone: '+357 99 111 222', role: 'owner', businessId: 'biz_lumiere', staffId: 'stf_elena', status: 'active' },
      { id: 'usr_maria', firstName: 'Maria', lastName: 'Georgiou', email: 'maria@lumiere.example', password: 'demo1234', phone: '', role: 'staff', businessId: 'biz_lumiere', staffId: 'stf_maria', status: 'active' },
      { id: 'usr_nikos', firstName: 'Nikos', lastName: 'Petrou', email: 'nikos@autocare.example', password: 'demo1234', phone: '+357 99 333 444', role: 'owner', businessId: 'biz_autocare', staffId: 'stf_nikos', status: 'active' },
      { id: 'usr_sophia', firstName: 'Sophia', lastName: 'Andreou', email: 'sophia@harbourwellness.example', password: 'demo1234', phone: '+357 99 555 666', role: 'owner', businessId: 'biz_harbour', staffId: 'stf_sophia', status: 'active' }
    ];

    // Platform fields on the three detailed demo businesses
    Object.assign(businesses[0], { plan: 'pro', accountStatus: 'active' });
    Object.assign(businesses[1], { plan: 'starter', accountStatus: 'active' });
    Object.assign(businesses[2], { plan: 'pilot', accountStatus: 'active' });

    const extra = buildExtras(today);
    return {
      version: 5, seededOn: today,
      businesses: businesses.concat(extra.businesses), users: users.concat(extra.users), staff: staff.concat(extra.staff),
      services: services.concat(extra.services), customers: customers.concat(extra.customers), appointments: appointments.concat(extra.appointments), blocked,
      admins: [{ id: 'adm_1', firstName: 'Andreas', lastName: 'Stellar', email: 'admin@unitstellar.example', password: 'admin1234', role: 'superadmin' }],
      supportRequests: supportSeed(today), plans: plansSeed()
    };
  }

  // ---- Lighter demo businesses so the platform admin console has a realistic account list
  const EXTRAS = [
    ['peak', 'peak-fitness-studio', 'Peak Fitness Studio', 'Fitness', 'Paphos', ['Costas', 'Michaelides'], '#2b8a3e', 'starter', 'active', 'active', '2026-08-14', [['Personal training session', 'Training', 60, 40], ['Fitness assessment', 'Assessment', 45, 35], ['Small group class', 'Classes', 45, 15]]],
    ['bright', 'bright-minds-tutoring', 'Bright Minds Tutoring', 'Education', 'Nicosia', ['Irene', 'Solomou'], '#1864ab', 'pilot', 'active', 'active', '2026-09-02', [['Maths lesson', 'Lessons', 60, 30], ['Exam preparation', 'Exam prep', 90, 45]]],
    ['ledra', 'ledra-barbers', 'Ledra Barbers', 'Hair & Barber', 'Nicosia', ['Pavlos', 'Efthymiou'], '#111111', 'pro', 'active', 'active', '2026-06-20', [["Men's haircut", 'Barber', 30, 16], ['Skin fade', 'Barber', 45, 20], ['Beard trim', 'Barber', 20, 10]]],
    ['smile', 'smile-point-dental', 'Smile Point Dental', 'Healthcare', 'Limassol', ['Alexandra', 'Kyprianou'], '#0b7285', 'pro', 'active', 'active', '2026-04-11', [['Check-up and clean', 'Consultation', 45, 60], ['Teeth whitening consultation', 'Consultation', 30, 0]]],
    ['lefkara', 'lefkara-legal-advisors', 'Lefkara Legal Advisors', 'Professional Services', 'Larnaca', ['Stavros', 'Georgiades'], '#334155', 'starter', 'unavailable', 'active', '2026-10-05', [['Initial consultation', 'Consultation', 30, 50], ['Contract review meeting', 'Meeting', 60, 120]]],
    ['zen', 'zen-den-massage', 'Zen Den Massage', 'Wellness', 'Ayia Napa', ['Lina', 'Hadjikyriakou'], '#9c36b5', 'pilot', 'active', 'suspended', '2026-07-22', [['Relaxing massage', 'Massage', 60, 50], ['Hot stone massage', 'Massage', 90, 70]]],
    ['paws', 'paws-and-claws-grooming', 'Paws & Claws Grooming', 'Other', 'Limassol', ['Marina', 'Petrides'], '#d9480f', 'pilot', 'active', 'active', D.add(D.today(), -4), [['Small dog groom', 'General', 60, 30]]],
    ['shine', 'shine-car-wash', 'Shine Car Wash', 'Automotive', 'Paralimni', ['Giorgos', 'Constantinou'], '#e67700', 'starter', 'closed', 'active', '2026-05-30', [['Exterior wash', 'Detailing', 30, 12], ['Interior valet', 'Detailing', 60, 35]]]
  ];
  function buildExtras(today) {
    const r = rng(4242), pick = a => a[Math.floor(r() * a.length)];
    const out = { businesses: [], users: [], staff: [], services: [], customers: [], appointments: [] };
    const wk = hours({ 1: ['09:00', '18:00'], 2: ['09:00', '18:00'], 3: ['09:00', '18:00'], 4: ['09:00', '18:00'], 5: ['09:00', '17:00'], 6: ['09:00', '13:00'] });
    const custNames = [['Eleni', 'Ioannou'], ['Mark', 'Davies'], ['Christiana', 'Nicolaou'], ['Petros', 'Charalambous'], ['Sara', 'Nilsson'], ['Kostas', 'Pittas']];
    let n = 0;
    EXTRAS.forEach(([k, slug, name, cat, city, [fn, ln], color, plan, status, acct, created, svcs]) => {
      const id = 'biz_' + k, onboarded = k !== 'paws', domain = slug.split('-')[0] + '.example';
      out.businesses.push({ id, slug, name, description: `${name} in ${city}. Book online in a few taps.`, category: cat, logo: null, email: 'hello@' + domain, phone: '+357 2' + (10 + n) + ' 000 ' + (400 + n), website: 'https://' + domain,
        social: { instagram: '', facebook: '' }, address: (12 + n * 7) + ' Main Street', city, country: 'Cyprus', postalCode: String(3000 + n * 111), locationDesc: '', atLocation: true, remote: false,
        timezone: 'Asia/Nicosia', currency: 'EUR', language: 'English', status, plan, accountStatus: acct, openingHours: US.clone(wk), serviceCategories: Array.from(new Set(svcs.map(s => s[1]))),
        bookingSettings: defaultBooking({ staffSelection: false }), page: { brandColor: color, cover: 'playful', onlineBooking: true, showStaff: true, instructions: '', hiddenServiceIds: [] },
        notifications: defaultNotifications(), onboarded, onboardingStep: onboarded ? 5 : 2, createdAt: created + 'T10:00:00.000Z', suspendedReason: acct === 'suspended' ? 'Terms of service review' : '' });
      const sids = svcs.map((s, i) => { const sid = 'svc_' + k + i; out.services.push({ id: sid, businessId: id, name: s[0], description: '', category: s[1], duration: s[2], price: s[3], currency: 'EUR', image: null, bufferBefore: 0, bufferAfter: 0, minNoticeHours: null, maxAdvanceDays: null, onlineBookingEnabled: true, status: 'active', deleted: false, createdAt: created + 'T10:00:00.000Z' }); return sid; });
      const stid = 'stf_' + k;
      out.staff.push({ id: stid, businessId: id, firstName: fn, lastName: ln, email: fn.toLowerCase() + '@' + domain, phone: '', profileImage: null, color, jobTitle: 'Owner', serviceIds: onboarded ? sids : [], workingHours: US.clone(wk), status: 'active', role: 'owner', createdAt: created + 'T10:00:00.000Z' });
      out.users.push({ id: 'usr_' + k, firstName: fn, lastName: ln, email: fn.toLowerCase() + '@' + domain, password: 'demo1234', phone: '', role: 'owner', businessId: id, staffId: stid, status: 'active' });
      if (!onboarded) { n++; return; }
      const cids = custNames.slice(0, 3 + (n % 4)).map(([a, b2], i) => { const cid = 'cus_' + k + i; out.customers.push({ id: cid, businessId: id, firstName: a, lastName: b2, email: (a + '.' + b2 + '.' + k).toLowerCase() + '@mail.example', phone: '+357 99 ' + (300000 + n * 1000 + i), notes: '', createdAt: created + 'T12:00:00.000Z' }); return cid; });
      // a light booking history: one slot per working day at most, never overlapping
      const startDate = created > D.add(today, -60) ? created : D.add(today, -60);
      const density = { pro: .55, starter: .35, pilot: .2 }[plan] * (status === 'active' && acct === 'active' ? 1 : .4);
      for (const date of D.range(startDate, D.add(today, 10))) {
        const dow = D.dow(date); if (!wk[dow].open || r() > density) continue;
        if (status !== 'active' && date > today) continue;
        const sid = pick(sids), svc = out.services.find(x => x.id === sid); const s = T.toMin(wk[dow].start) + Math.floor(r() * 6) * 60; const e = s + svc.duration;
        if (e > T.toMin(wk[dow].end)) continue;
        const past = date < today; const x = r();
        out.appointments.push({ id: 'apx_' + k + date.replace(/-/g, ''), ref: 'US-X' + k.slice(0, 2).toUpperCase() + date.slice(5).replace('-', ''), businessId: id, customerId: pick(cids), serviceId: svc.id, staffId: stid, date,
          startTime: T.fromMin(s), endTime: T.fromMin(e), duration: svc.duration, price: svc.price, status: past ? (x < .85 ? 'completed' : x < .93 ? 'cancelled' : 'noshow') : 'confirmed',
          bookingSource: r() < .6 ? 'public' : 'manual', notes: '', cancelReason: '', answers: {}, paymentStatus: past ? 'paid' : 'unpaid', createdAt: D.add(date, -3) + 'T09:00:00.000Z' });
      }
      n++;
    });
    return out;
  }

  function plansSeed() {
    return [
      { id: 'pilot', name: 'Free pilot', price: 0, staffLimit: 3, features: 'Booking page, calendar, up to 3 staff. For early adopters during validation.', active: true },
      { id: 'starter', name: 'Starter', price: 19, staffLimit: 5, features: 'Everything in Pilot, up to 5 staff, email reminders.', active: true },
      { id: 'pro', name: 'Pro', price: 49, staffLimit: 25, features: 'Up to 25 staff, SMS and WhatsApp reminders, deposits, multiple locations.', active: true }
    ];
  }

  function supportSeed(today) {
    const t = d => D.add(today, d) + 'T09:30:00.000Z';
    return [
      { id: 'sup_1', businessId: 'biz_autocare', subject: 'Customers asking for SMS reminders', message: 'Several customers forget their slot. When will SMS reminders be available?', priority: 'normal', status: 'open', createdAt: t(-1), replies: [] },
      { id: 'sup_2', businessId: 'biz_lefkara', subject: 'How do I pause bookings during court weeks?', message: 'I need to stop online bookings for two weeks without losing my page.', priority: 'normal', status: 'pending', createdAt: t(-3), replies: [{ from: 'admin', text: 'You can block the dates under Availability → Time off and closures, or set the business to Temporarily unavailable.', at: t(-2) }] },
      { id: 'sup_3', businessId: 'biz_zen', subject: 'Account suspended — please review', message: 'My account was suspended. I have updated my business details, can you check again?', priority: 'high', status: 'open', createdAt: t(-2), replies: [] },
      { id: 'sup_4', businessId: 'biz_lumiere', subject: 'Add a second location', message: 'We are opening a second studio in Paphos next spring. Can one account manage both?', priority: 'low', status: 'open', createdAt: t(-6), replies: [] },
      { id: 'sup_5', businessId: 'biz_ledra', subject: 'Invoice for October', message: 'Please send the October invoice to our accountant.', priority: 'normal', status: 'resolved', createdAt: t(-20), replies: [{ from: 'admin', text: 'Sent to accounts@ledra.example. Thanks!', at: t(-19) }] },
      { id: 'sup_6', businessId: 'biz_paws', subject: 'Stuck on the hours step', message: 'I cannot work out how to add a lunch break during setup.', priority: 'normal', status: 'open', createdAt: t(0), replies: [] }
    ];
  }

  US.seed = { build, hours, defaultBooking, defaultNotifications };
})(window.US);
