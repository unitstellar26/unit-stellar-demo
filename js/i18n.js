/* Unit Stellar — internationalisation.
   Templates are written in English; when another language is active, every text node and
   placeholder / aria-label / title that the app renders is translated on the fly:
     1. exact phrase match from the dictionary,
     2. number-agnostic match ("12 services" matches "{n} services"),
     3. pattern rules for sentences that embed names,
     4. phrases joined with " · " are translated piece by piece.
   Business-entered content (names, descriptions) is left as written.
   To add a language: add a dictionary to US.i18n.DICT and a locale to LOCALES. */
(function (US) {
  'use strict';
  const KEY = 'unitstellar.lang';
  const LOCALES = { en: 'en-GB', el: 'el-GR' };
  const DICT = { el: {} }, RULES = { el: [] };
  let lang = US.storage.get(KEY) || 'en', explicit = !!US.storage.get(KEY);
  let cache = new Map();
  const NUM = /(?:[€£$]\s?)?\d+(?:[.,:]\d+)*(?:\s?[€£$])?/g;

  function lookup(s) {
    const d = DICT[lang]; if (!d) return null;
    if (d[s] != null) return d[s];
    const nums = []; const tpl = s.replace(NUM, m => { nums.push(m); return '{n}'; });
    if (nums.length && d[tpl] != null) { let i = 0; return d[tpl].replace(/\{n\}/g, () => nums[i++]); }
    for (const [re, fn] of (RULES[lang] || [])) { const m = s.match(re); if (m) return fn(m, part); }
    return null;
  }
  // translate one phrase, falling back to the original
  function part(s) { const r = lookup(s); return r == null ? s : r; }

  function tr(s) {
    if (lang === 'en' || s == null) return s;
    const str = String(s); const k = str.replace(/\s+/g, ' ').trim(); if (!k) return str;
    let out = cache.get(k);
    if (out === undefined) {
      out = lookup(k);
      if (out == null) {
        for (const sep of [' · ', ' — ', ' – ', ' | ']) if (k.includes(sep)) {
          const ps = k.split(sep), t = ps.map(p => part(p.trim()));
          if (t.some((x, i) => x !== ps[i].trim())) { out = t.join(sep); break; }
        }
      }
      if (out == null && /[.:!?…,]$/.test(k)) { const base = lookup(k.slice(0, -1)); if (base != null) out = base + k.slice(-1); }
      if (out == null) { const m = k.match(/^([·—–]\s)(.+)$/) || k.match(/^(.+)(\s[·—–])$/); if (m) { const a = m[1].trim() && /^[·—–]/.test(m[1]) ? m[1] + part(m[2]) : part(m[1]) + m[2]; if (a !== k) out = a; } }
      if (out == null && /[.!?]\s+\S/.test(k)) { const ss = k.split(/(?<=[.!?])\s+/), t = ss.map(x => part(x)); if (t.some((x, i) => x !== ss[i])) out = t.join(' '); }
      if (out == null) out = k;
      cache.set(k, out);
    }
    if (out === k) return str;
    const lead = str.match(/^\s*/)[0], trail = str.match(/\s*$/)[0];
    return lead + out + trail;
  }

  const ATTRS = ['placeholder', 'aria-label', 'title'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE']);
  function translateTree(root) {
    if (lang === 'en' || !root) return;
    if (root.nodeType === 3) { const p = root.parentNode; if (p && !SKIP.has(p.nodeName) && !(p.closest && p.closest('[data-notr]'))) { const v = tr(root.nodeValue); if (v !== root.nodeValue) root.nodeValue = v; } return; }
    if (root.nodeType !== 1 || SKIP.has(root.nodeName) || (root.closest && root.closest('[data-notr]'))) return;
    const els = [root, ...root.querySelectorAll('[placeholder],[aria-label],[title]')];
    for (const el of els) for (const a of ATTRS) { if (el.hasAttribute && el.hasAttribute(a) && !el.closest('[data-notr]')) { const v = el.getAttribute(a), t = tr(v); if (t !== v) el.setAttribute(a, t); } }
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => (SKIP.has(n.parentNode.nodeName) || n.parentNode.closest('[data-notr]')) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
    const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    for (const n of nodes) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  }

  let observer = null;
  function watch() {
    if (observer) return;
    observer = new MutationObserver(muts => { if (lang === 'en') return; for (const m of muts) m.addedNodes.forEach(translateTree); });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function apply(l, persist) {
    lang = DICT[l] || l === 'en' ? l : 'en'; cache = new Map();
    if (persist) { explicit = true; US.storage.set(KEY, lang); }
    document.documentElement.lang = lang;
  }
  function set(l) {
    apply(l, true);
    document.querySelectorAll('.modal-bg').forEach(m => m.remove());
    if (US.app && US.app.current) US.app.refresh(); else translateTree(document.body);
    document.title = tr(document.title);
  }
  // Public booking pages follow the business's language until the visitor picks one
  function suggest(l) { if (!explicit && l !== lang) apply(l, false); }

  const locale = () => LOCALES[lang] || 'en-GB';
  const dowShort = (i, style) => new Date(2024, 0, 1 + i).toLocaleDateString(locale(), { weekday: style || 'short' }).replace('.', ''); // i: 0 = Monday
  const dayName = d => new Date(2024, 0, 7 + d).toLocaleDateString(locale(), { weekday: 'long' }).replace(/^./, c => c.toUpperCase()); // d: 0 = Sunday

  US.i18n = { DICT, RULES, tr, translateTree, watch, set, suggest, get lang() { return lang; }, get explicit() { return explicit; } };
  US.t = tr; US.locale = locale; US.dowShort = dowShort; US.dayName = dayName;
  document.documentElement.lang = lang;
})(window.US);
