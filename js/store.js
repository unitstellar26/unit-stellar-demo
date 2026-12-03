/* Unit Stellar — mock data service.
   Every read/write goes through this module, so it can later be swapped for HTTP calls
   (each method maps 1:1 to a REST resource: GET/POST/PATCH/DELETE /{collection}/{id}). */
(function (US) {
  'use strict';
  const KEY = 'unitstellar.db.v3', SKEY = 'unitstellar.session.v1';
  let db = null, session = null;
  const listeners = new Set();
  let memoryOnly = false;

  function load() {
    db = US.storage.get(KEY);
    if (db && db.version === 3) migrate3to4();
    if (db && db.version === 4) { db.businesses.forEach(b => { if (b.page && ['stone', 'stripes', 'dusk', 'solid'].includes(b.page.cover)) b.page.cover = 'playful'; }); db.version = 5; persist(); }
    if (!db || db.version !== 5) { db = US.seed.build(); persist(); }
    session = US.storage.get(SKEY) || null;
  }
  // Keep everything the user already created; add the platform-admin data on top
  function migrate3to4() {
    const fresh = US.seed.build();
    db.businesses.forEach(b => { if (!b.plan) b.plan = (fresh.businesses.find(x => x.id === b.id) || {}).plan || 'pilot'; if (!b.accountStatus) b.accountStatus = 'active'; });
    ['businesses', 'users', 'staff', 'services', 'customers', 'appointments'].forEach(col => {
      const ids = new Set(db[col].map(r => r.id));
      fresh[col].forEach(r => { if (!ids.has(r.id) && (col === 'businesses' || r.businessId === undefined || !r.businessId.startsWith('biz_') || !['biz_lumiere', 'biz_autocare', 'biz_harbour'].includes(r.businessId))) db[col].push(r); });
    });
    db.admins = fresh.admins; db.supportRequests = fresh.supportRequests; db.plans = fresh.plans; db.version = 4; persist();
  }
  function persist() { if (!US.storage.set(KEY, db)) memoryOnly = true; }
  function emit(change) { listeners.forEach(fn => { try { fn(change); } catch (e) { console.error(e); } }); }

  const store = {
    get db() { return db; },
    get memoryOnly() { return memoryOnly; },
    init: load,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    list(col, where) {
      const rows = db[col] || [];
      if (!where) return rows.slice();
      return rows.filter(r => Object.entries(where).every(([k, v]) => (Array.isArray(v) ? v.includes(r[k]) : r[k] === v)));
    },
    get(col, id) { return (db[col] || []).find(r => r.id === id) || null; },
    create(col, rec) {
      const row = Object.assign({ id: US.uid(col.slice(0, 3)), createdAt: US.D.stamp() }, rec);
      db[col].push(row); persist(); emit({ col, op: 'create', row }); return row;
    },
    update(col, id, patch) {
      const row = store.get(col, id); if (!row) throw new Error('Record not found');
      Object.assign(row, patch, { updatedAt: US.D.stamp() }); persist(); emit({ col, op: 'update', row }); return row;
    },
    remove(col, id) {
      const i = db[col].findIndex(r => r.id === id); if (i < 0) return false;
      const [row] = db[col].splice(i, 1); persist(); emit({ col, op: 'delete', row }); return true;
    },
    reset() { db = US.seed.build(); persist(); emit({ col: '*', op: 'reset' }); },

    // ---- Session (simulated auth; no real security)
    get session() { return session; },
    setSession(s, remember) { session = s; if (remember !== false) US.storage.set(SKEY, s); else US.storage.del(SKEY); emit({ col: 'session' }); },
    clearSession() { session = null; US.storage.del(SKEY); emit({ col: 'session' }); },
    currentUser() { return session && session.userId ? store.get('users', session.userId) : null; },
    currentAdmin() { return session && (session.adminId || session.impersonatedBy) ? store.get('admins', session.adminId || session.impersonatedBy) : null; },
    currentBusiness() { return session ? store.get('businesses', session.businessId) : null; },
    businessBySlug(slug) { return db.businesses.find(b => b.slug === slug) || null; }
  };

  US.store = store;
})(window.US);
