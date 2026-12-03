/* Unit Stellar — core utilities (no DOM rendering here) */
window.US = window.US || {};
(function (US) {
  'use strict';
  const pad = n => String(n).padStart(2, '0');

  const esc = v => String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  const uid = (p = 'id') => p + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

  const slugify = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'business';

  // ---- Dates: all appointment dates are local "YYYY-MM-DD", times "HH:MM" in business local time
  const D = {
    iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); },
    parse(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); },
    today() { return D.iso(new Date()); },
    add(s, n) { const d = D.parse(s); d.setDate(d.getDate() + n); return D.iso(d); },
    addMonths(s, n) { const d = D.parse(s); d.setDate(1); d.setMonth(d.getMonth() + n); return D.iso(d); },
    dow(s) { return D.parse(s).getDay(); }, // 0 = Sunday
    diff(a, b) { return Math.round((D.parse(a) - D.parse(b)) / 864e5); },
    startOfWeek(s) { const w = (D.dow(s) + 6) % 7; return D.add(s, -w); }, // Monday
    startOfMonth(s) { return s.slice(0, 8) + '01'; },
    endOfMonth(s) { const d = D.parse(s); return D.iso(new Date(d.getFullYear(), d.getMonth() + 1, 0)); },
    range(a, b) { const out = []; for (let c = a; c <= b; c = D.add(c, 1)) out.push(c); return out; },
    fmt(s, o) { return D.parse(s).toLocaleDateString(US.locale ? US.locale() : 'en-GB', o || { weekday: 'short', day: 'numeric', month: 'short' }); },
    long(s) { return D.fmt(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); },
    month(s) { return D.fmt(s, { month: 'long', year: 'numeric' }); },
    nowMin() { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); },
    dt(date, time) { return date + 'T' + time; }, // sortable local datetime string
    nowDT() { const n = new Date(); return D.iso(n) + 'T' + pad(n.getHours()) + ':' + pad(n.getMinutes()); },
    addHoursDT(h) { const n = new Date(Date.now() + h * 36e5); return D.iso(n) + 'T' + pad(n.getHours()) + ':' + pad(n.getMinutes()); },
    stamp() { return new Date().toISOString(); },
    fromStamp(s) { return new Date(s).toLocaleString(US.locale ? US.locale() : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  };
  const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];

  const T = {
    toMin(t) { const [h, m] = t.split(':').map(Number); return h * 60 + m; },
    fromMin(m) { m = Math.max(0, Math.min(24 * 60 - 1, m)); return pad(Math.floor(m / 60)) + ':' + pad(m % 60); },
    add(t, mins) { return T.fromMin(T.toMin(t) + mins); },
    dur(m) { if (m < 60) return m + ' min'; const h = Math.floor(m / 60), r = m % 60; return h + ' h' + (r ? ' ' + r + ' min' : ''); }
  };

  const money = (v, cur) => {
    try { return new Intl.NumberFormat(US.locale && US.locale() === 'el-GR' ? 'el-GR' : 'en-IE', { style: 'currency', currency: cur || 'EUR', maximumFractionDigits: v % 1 ? 2 : 0 }).format(v || 0); }
    catch (e) { return (cur || '') + ' ' + Number(v || 0).toFixed(2); }
  };

  const initials = (a, b) => ((a || '?')[0] + ((b || '')[0] || '')).toUpperCase();
  const fullName = o => o ? (o.firstName + ' ' + (o.lastName || '')).trim() : '—';
  const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(s || '').trim());
  const debounce = (fn, ms = 150) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const by = (k, dir = 1) => (a, b) => (a[k] > b[k] ? dir : a[k] < b[k] ? -dir : 0);
  const clone = o => JSON.parse(JSON.stringify(o));

  // Safe browser storage (may be unavailable inside sandboxed viewers)
  const storage = {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };

  const CATEGORIES = ['Beauty', 'Hair & Barber', 'Automotive', 'Healthcare', 'Fitness', 'Wellness', 'Education', 'Professional Services', 'Other'];
  const CURRENCIES = ['EUR', 'GBP', 'USD', 'CHF', 'SEK', 'NOK', 'DKK', 'PLN', 'CZK', 'RON', 'AUD', 'CAD'];
  const COUNTRIES = ['Cyprus', 'Greece', 'United Kingdom', 'Ireland', 'Germany', 'France', 'Spain', 'Italy', 'Netherlands', 'Belgium', 'Portugal', 'Austria', 'Switzerland', 'Sweden', 'Denmark', 'Norway', 'Poland', 'Romania', 'United States', 'Canada', 'Australia', 'Other'];
  const TIMEZONES = ['Asia/Nicosia', 'Europe/Athens', 'Europe/London', 'Europe/Dublin', 'Europe/Berlin', 'Europe/Paris', 'Europe/Madrid', 'Europe/Rome', 'Europe/Amsterdam', 'Europe/Lisbon', 'Europe/Stockholm', 'Europe/Warsaw', 'Europe/Bucharest', 'America/New_York', 'America/Chicago', 'America/Los_Angeles', 'America/Toronto', 'Australia/Sydney', 'UTC'];
  const LANGUAGES = ['English', 'Greek', 'German', 'French', 'Spanish', 'Italian'];
  const STATUSES = { pending: 'Pending', confirmed: 'Confirmed', completed: 'Completed', cancelled: 'Cancelled', noshow: 'No-show' };
  const STAFF_COLORS = ['#2f6fdf', '#d9480f', '#2b8a3e', '#9c36b5', '#c2255c', '#0b7285', '#e67700', '#5c5f66', '#1864ab', '#a61e4d'];
  const BRAND_COLORS = ['#e4002b', '#111111', '#2f6fdf', '#0b7285', '#2b8a3e', '#9c36b5', '#c2255c', '#d9480f', '#7a5c3e', '#334155'];
  const COVERS = {
    solid: b => b,
    dusk: b => `linear-gradient(120deg, ${b}, #111 120%)`,
    stripes: b => `repeating-linear-gradient(135deg, ${b} 0 22px, color-mix(in srgb, ${b} 82%, #000) 22px 44px)`,
    grid: b => `linear-gradient(rgba(255,255,255,.14) 1px, transparent 1px) 0 0/28px 28px, linear-gradient(90deg, rgba(255,255,255,.14) 1px, transparent 1px) 0 0/28px 28px, ${b}`,
    stone: b => `radial-gradient(circle at 80% 20%, color-mix(in srgb, ${b} 60%, #fff), ${b} 60%)`,
    playful: b => `url('data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='600' height='240' viewBox='0 0 600 240'><g fill='none' stroke-linecap='round'><circle cx='70' cy='60' r='46' fill='#ffffff' fill-opacity='.14'/><circle cx='520' cy='190' r='80' fill='#ffffff' fill-opacity='.10'/><circle cx='430' cy='40' r='14' fill='#ffd166'/><circle cx='190' cy='200' r='9' fill='#ffffff' fill-opacity='.7'/><path d='M230 70c20-24 40 24 60 0s40 24 60 0' stroke='#ffffff' stroke-opacity='.55' stroke-width='8'/><path d='M40 180l14-14M54 180l-14-14' stroke='#ffd166' stroke-width='6'/><path d='M560 70l10 22 22 10-22 10-10 22-10-22-22-10 22-10z' fill='#ffffff' fill-opacity='.8' stroke='none'/><rect x='300' y='160' width='40' height='40' rx='10' transform='rotate(18 320 180)' fill='#ffffff' fill-opacity='.16'/><circle cx='120' cy='130' r='5' fill='#ffd166'/><path d='M470 130c10 0 10 14 20 14s10-14 20-14' stroke='#ffd166' stroke-width='6'/></g></svg>`).replace(/'/g, '%27')}') center/600px auto repeat, linear-gradient(135deg, ${b}, color-mix(in srgb, ${b} 70%, #ff9a3c))`
  };

  Object.assign(US, { pad, esc, uid, slugify, D, T, DOW, DOW_ORDER, money, initials, fullName, isEmail, debounce, by, clone, storage, CATEGORIES, CURRENCIES, COUNTRIES, TIMEZONES, LANGUAGES, STATUSES, STAFF_COLORS, BRAND_COLORS, COVERS });
})(window.US);
