/* Page script, run in an isolated world inside the CAD frame.
  * adapter: finds and tags the original DOM. bridge: forwards user actions to the original controls.
  * skin: CSS. shell: our own interface. No network requests, no messages to the game, no automatic clicks;
  * actions only follow trusted user events. uninstall() restores the original page. */
(function () {
  'use strict';
  var O = (typeof __C1_OPTS !== 'undefined' && __C1_OPTS) || {};
  var prev = window.__c1;
  if (prev && prev.uninstall) { try { prev.uninstall('replace'); } catch (e) {} }

  var C1 = window.__c1 = { version: '1.2.0', mode: O.mode || 'skin' };
  var Q = [];

  /* ---- language packs (i18n/), inlined at build time. English is the default. ---- */
  /*@LANG@*/
  var LT = window.__C1_LANG || {}; try { delete window.__C1_LANG; } catch (e) { window.__C1_LANG = undefined; }
  var LANG = 'en';
  // lang=tr|en in the ini fixes the language; auto uses the stored choice.
  if (O.lang && O.lang !== 'auto' && LT[O.lang]) LANG = O.lang;
  else try { var sv = localStorage.getItem('c1.lang'); if (sv && LT[sv]) LANG = sv; } catch (e) {}
  // t('key', { name: value }): text in the selected language; falls back to English, then to the key itself.
  function t(k, v) {
    var s = (LT[LANG] || {})[k]; if (s == null) s = (LT.en || {})[k]; if (s == null) return k;
    return v ? s.replace(/\{(\w+)\}/g, function (_, n) { return v[n] != null ? v[n] : ''; }) : s;
  }
  C1.t = t; C1.lang = function () { return LANG; };
  /* The game's own CAD vocabulary lives in the packs (_game), merged across packs so the CAD is recognised in
   * any language. */
  function gm(group, key, sub) {   // merged list from every pack: _game[group][key] (or [key][sub])
    var out = [];
    for (var k in LT) {
      var g = LT[k]._game, v = g && g[group] && g[group][key];
      if (v && sub) v = v[sub];
      if (v) out = out.concat(v);
    }
    return out;
  }
  function gs(name) { return gm('patterns', name).join('|'); }
  var gxCache = Object.create(null);
  function gx(name, pre, flags) {   // RegExp over the merged pattern fragments, e.g. gx('inc.desc', '^')
    var id = name + '\u0001' + (pre || '') + '\u0001' + (flags || '');
    return gxCache[id] || (gxCache[id] = new RegExp((pre || '') + '(?:' + gs(name) + ')', flags || ''));
  }
  C1.gm = gm; C1.gs = gs; C1.gx = gx;
  C1.langs = function () { return Object.keys(LT).map(function (k) { return [k, LT[k]._name || k]; }); };

  /* ---- log queue, read by the injector through drain() ---- */
  function emit(kind, data) {
    if (Q.length < 300) { try { Q.push(JSON.stringify({ k: kind, d: data })); } catch (e) {} }
  }
  C1.drain = function () { var s = Q.join('\n'); Q.length = 0; return s; };

  /* ---- adapter: selector table ---- */
  var SEL = {
    root:     ['.pcad-root'],
    ui:       ['.callout-interface'],
    header:   ['.callout-interface > .header-bar', '.header-bar'],
    title:    ['.header-title'],
    badge:    ['.status-badge'],
    nav:      ['.callout-interface > .nav-bar', '.nav-bar'],
    statusNav:['#status-nav-buttons'],
    tabs:     ['.callout-interface > .bottom-tabs', '.bottom-tabs'],
    content:  ['.content-area'],
    notif:    ['.notification-bar'],
    settings: ['.settings-dialog'],
    resize:   ['.resize-handle-e']
  };
  var REQUIRED = ['ui', 'header', 'nav', 'tabs', 'content'];

  function first(list, scope) {
    for (var i = 0; i < list.length; i++) {
      var e = (scope || document).querySelector(list[i]);
      if (e) return e;
    }
    return null;
  }
  /* Lookups stay inside the CAD root; the root is found again if it leaves the document. */
  var rootCache = null;
  function findRoot() {
    if (rootCache && rootCache.isConnected) return rootCache;
    return (rootCache = first(SEL.root));
  }
  function q(name) {
    if (name === 'root') return findRoot();
    var r = findRoot(), e = r && first(SEL[name] || [], r);
    return e || (r && name !== 'settings' ? null : first(SEL[name] || []));
  }

  /* Button label -> logical key. */
  var LABELS = {};
  ['avail', 'unavail', 'resp', 'c6', 'stolen', 'msgs', 'myunit', 'incidents', 'bolo', 'units'].forEach(function (k) {
    gm('labels', k).forEach(function (label) { LABELS[label] = k; });
  });
  // Change classes only when needed: a redundant write still wakes the observer.
  function cls(el, c, on) { if (el && el.classList.contains(c) !== !!on) el.classList.toggle(c, !!on); }
  C1.cls = cls;
  // Every 24-hour "HH:MM" in the text → "h:mm AM/PM", and the month in "11/ARA 23:04" in the chosen language.
  var MONTHS = {};
  Object.keys(LT).forEach(function (k) { (LT[k]['gen.months'] || '').split(' ').forEach(function (m, i) { MONTHS[m] = i; }); });
  function ampm(t) {
    return String(t || '').replace(/\b(\d{1,2}\/)([^\s\d\/]{3})(?=\s+\d{1,2}:\d{2})/g, function (all, d, m) {
      return m in MONTHS ? d + LT[LANG]['gen.months'].split(' ')[MONTHS[m]] : all;
    }).replace(/\b([01]?\d|2[0-3]):([0-5]\d)(?!\s*[AP]M)\b/gi, function (_, h, m) {
      h = +h; return (h % 12 || 12) + ':' + m + ' ' + (h < 12 ? 'AM' : 'PM');
    });
  }
  C1.ampm = ampm;
  // Cached: the same texts are normalised on every update.
  var normC = Object.create(null), normN = 0;
  function norm(s) {
    s = s || ''; var v = normC[s]; if (v !== undefined) return v;
    if (++normN > 2000) { normC = Object.create(null); normN = 0; }
    return (normC[s] = s.replace(/\s+/g, ' ').trim().toLocaleLowerCase('tr'));
  }

  function tag(el, role) {
    if (!el) return false;
    if (el.getAttribute('data-c1') !== role) { el.setAttribute('data-c1', role); }
    return true;
  }

  /* The roles found last time are kept while changes stay inside the content area (a unit's status, a new call). */
  var found = null, foundRoot = null, layoutChanged = true;
  /*@ICONS@*/

  function scan() {
    if (found && !layoutChanged && foundRoot && foundRoot.isConnected) return found;
    var f = {};
    Object.keys(SEL).forEach(function (k) { f[k] = tag(q(k), k); });
    var nav = q('nav'), tabs = q('tabs');
    [[nav, 'nav-'], [tabs, 'tab-']].forEach(function (p) {
      if (!p[0]) return;
      var items = p[0].querySelectorAll('button, span.nav-item, .nav-item, .bottom-tab');
      for (var i = 0; i < items.length; i++) {
        var key = LABELS[norm(items[i].textContent)];
        if (key) f[p[1] + key] = tag(items[i], p[1] + key);
      }
    });
    // The two title-bar buttons: settings (gear icon / title) and close (x).
    var hd = q('header');
    if (hd) [].forEach.call(hd.querySelectorAll('button'), function (b) {
      if (b.querySelector('.fa-cog, .fa-gear, .fa-cogs') || b.hasAttribute('title')) f.cog = tag(b, 'cog');
      else if (/^[×x✕]$/i.test((b.textContent || '').trim())) f.close = tag(b, 'close');
    });
    found = f; foundRoot = q('root'); layoutChanged = false;
    return f;
  }

  function compat() {
    var f = scan(), miss = REQUIRED.filter(function (k) { return !f[k]; });
    return { ok: miss.length === 0, missing: miss, roles: f };
  }

  /* ---- bridge: actions go to the original controls, and only from a real user click ---- */
  function nativeSet(input, value) {
    var proto = input.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
  // An action can change input values without a DOM mutation, so refresh now and again after React settles.
  function after() { dirty = true; schedule(); setTimeout(function () { dirty = true; schedule(); }, 300); }
  C1.after = after;
  var bridge = {
    /* role: 'nav-avail', 'tab-incidents', ... ; ev: the user's click event */
    press: function (role, ev) {
      if (!ev || ev.isTrusted !== true) { emit('blocked', { role: role, why: 'untrusted' }); return false; }
      var el = document.querySelector('[data-c1="' + role + '"]');
      if (!el) { emit('miss', { role: role }); return false; }
      el.click();
      after();
      return true;
    },
    set: function (el, value, ev) {
      if (!ev || ev.isTrusted !== true) return false;
      nativeSet(el, String(value));
      after();
      return true;
    }
  };
  C1.bridge = bridge;

  /* ---- apply ---- */
  var styleEl = null, mo = null, mo2 = null, mo2Root = null, timer = 0, rootEl = null;
  /* Tracks which part changed so unchanged pages are not read again. */
  var contentEl = null, dirty = true;
  /* Rows read from the original tables, kept until something inside the row changes. */
  var rowData = new WeakMap();
  C1.readRow = function (row, read) {
    var d = rowData.get(row);
    if (!d) rowData.set(row, d = read(row));
    return d;
  };
  // Rows that come back into the page may have changed while they were out of it.
  function forgetRows(list) {
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.nodeType !== 1) continue;
      if (n.matches('.roster-row, .incident-row')) rowData.delete(n);
      else if (n.querySelector('.roster-row, .incident-row')) { rowData = new WeakMap(); return; }
    }
  }
  function touch(el) {
    var inside = contentEl && contentEl.isConnected && contentEl !== el && contentEl.contains(el);
    if (!inside) layoutChanged = true;
    var row = el.closest('.roster-row, .incident-row');
    if (row) rowData.delete(row);
    if (dirty) return;
    if (inside || !contentEl || !contentEl.isConnected || contentEl === el) dirty = true;
  }
  C1.isDirty = function () { return dirty; };
  // Did these nodes mount or unmount the CAD?
  function touchesCad(list) {
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.nodeType !== 1) continue;
      if ((n.matches && n.matches('.pcad-root, .callout-interface')) || (n.querySelector && n.querySelector('.pcad-root, .callout-interface'))) return true;
    }
    return false;
  }
  function watchRoot() {
    var r = q('root');
    if (r === mo2Root) return;
    if (mo2) { mo2.disconnect(); mo2 = null; }
    mo2Root = r;
    if (!r) return;
    // characterData too: React updates single-text elements by replacing the text node only.
    mo2 = new MutationObserver(function (recs) {
      var any = false;
      for (var i = 0; i < recs.length; i++) {
        var t = recs[i].target, el = t.nodeType === 1 ? t : t.parentElement;
        if (!el || el.closest('#c1-shell')) continue;
        any = true; touch(el);
      }
      if (any) schedule();
    });
    mo2.observe(r, { attributes: true, attributeFilter: ['class'], characterData: true, subtree: true });
  }

  /* ---- dialogs: parts of the original windows are tagged by their text; styling is in dialogs.css and labels
    * change through data-c1l. ---- */
  function setA(el, a, v) { if (el && el.getAttribute(a) !== v) el.setAttribute(a, v); }
  // A placeholder or tooltip on a game control. The game's own is kept in data-c1o-<name> for uninstall.
  function setTip(el, a, v) {
    if (!el || el.getAttribute(a) === v) return;
    if (!el.hasAttribute('data-c1o-' + a)) el.setAttribute('data-c1o-' + a, el.getAttribute(a) || '');
    el.setAttribute(a, v);
  }
  // A value shown under another text; none when it needs no change.
  function setL(el, v) { if (v !== el.textContent.trim()) setA(el, 'data-c1l', v); else if (el.hasAttribute('data-c1l')) el.removeAttribute('data-c1l'); }
  C1.none = function (s) { return LANG !== 'tr' && gx('none').test(norm(s)) ? t('calls.nounit') : s; };
  function prioName(s) {
    var n = norm(s), k = gx('prio.high', '^').test(n) ? 1 : gx('prio.mid', '^').test(n) ? 2 : gx('prio.low', '^').test(n) ? 3 : 0;
    return k && LANG !== 'tr' ? t('inc.p' + k).replace(/^\d\s*-\s*/, '') : s;
  }
  var FOOT = [
    [gx('f.share'), 'm-share', 'det.share'], [gx('f.resp'), 'm-resp', 'det.resp'],
    [gx('f.map'), 'm-map', 'det.map'], [gx('f.close'), 'm-end', 'det.close'],
    [gx('f.assign'), 'm-assign', 'det.assign']
  ];
  /* In another language, known game labels show the pack's wording (data-c1l). data-c1e marks them, for
    * switching back. The element's own text stays the game's, so a dropdown that shows another choice is matched again. */
  function enLabels(scope, table) {
    var els = scope.querySelectorAll(table.sel);
    for (var i = 0; i < els.length; i++) {
      var el = els[i], kept = el.getAttribute('data-c1e');
      if (kept == null && el.children.length) continue;
      var key = null, tx = norm(el.textContent);
      for (var k = 0; k < table.map.length; k++) if (table.map[k][0].test(tx)) { key = table.map[k][1]; break; }
      if (LANG === 'tr' || !key) { if (kept != null) { el.removeAttribute('data-c1e'); el.removeAttribute('data-c1l'); } continue; }
      if (kept == null) el.setAttribute('data-c1e', '');
      setA(el, 'data-c1l', t(key));
    }
  }
  var CREATE_EN = { sel: '.modal-body .form-label, .modal-body label, .modal-actions .btn-secondary, .custom-dropdown .dropdown-toggle > span:first-child, .custom-dropdown .dropdown-item', map: [
    [gx('inc.desc', '^'), 'inc.desc'], [gx('inc.loc', '^'), 'inc.loc'], [gx('inc.prio.ph', '^'), 'inc.prio.ph'], [gx('inc.prio', '^'), 'inc.prio'],
    [gx('inc.cancel', '^'), 'inc.cancel'], [/^1\s*-/, 'inc.p1'], [/^2\s*-/, 'inc.p2'], [/^3\s*-/, 'inc.p3'] ] };
  var DETAIL_EN = { sel: '.detail-label', map: [
    [gx('inc.prio', '^'), 'det.f.prio'], [gx('det.no', '^'), 'det.f.no'], [gx('det.caller', '^'), 'det.f.caller'],
    [gx('det.time', '^'), 'det.f.time'], [gx('det.status', '^'), 'det.f.status'], [gx('inc.loc', '^'), 'det.f.loc'], [gx('inc.desc', '^'), 'det.f.desc'] ] };
  var SETTINGS_EN = { sel: '.dialog-header span, .dialog-label, .settings-theme-toggle > span:first-child, .settings-theme-item', map: [
    [gx('set.title', '^'), 'set.title'], [gx('set.size', '^'), 'set.size'], [gx('set.theme', '^'), 'set.theme'],
    [gx('th.default', '^'), 'set.th.default'], [gx('th.mpd', '^'), 'set.th.mpd'], [gx('th.msd', '^'), 'set.th.msd'],
    [gx('th.modern', '^'), 'set.th.modern'], [gx('th.dark', '^'), 'set.th.dark'] ] };
  /* Preferences kept in the page's storage: the watch suffix on or off, the user's own watch, and day or night. */
  var PREF = { wtag: '1', watch: 'auto', night: '0' };
  Object.keys(PREF).forEach(function (k) { try { var v = localStorage.getItem('c1.' + k); if (v != null) PREF[k] = v; } catch (e) {} });
  C1.pref = function (k) { return PREF[k]; };
  C1.setPref = function (k, v) {
    if (!(k in PREF) || PREF[k] === v) return;
    PREF[k] = v; try { localStorage.setItem('c1.' + k, v); } catch (e) {}
    dirty = true; schedule();
    C1.hud.refresh();
  };

  /* Rows added to the original settings window; re-added whenever React redraws it. */
  function settingsRow(body, id, label, options, value, pick) {
    var row = body.querySelector('[data-c1set="' + id + '"]');
    if (!row) {
      row = document.createElement('div'); row.className = 'dialog-row'; row.setAttribute('data-c1set', id);
      row.appendChild(document.createElement('span')).className = 'dialog-label';
      var sl = row.appendChild(document.createElement('select'));
      sl.addEventListener('change', function (e) { if (e.isTrusted) pick(sl.value); else sl.value = row.c1v; });
      body.appendChild(row);
    }
    var lab = row.firstChild, sel = row.lastChild, sig = options.join('|');
    if (lab.textContent !== label) { lab.textContent = label; sel.setAttribute('aria-label', label); }
    if (row.c1o !== sig) {
      sel.textContent = '';
      options.forEach(function (o) { var op = document.createElement('option'); op.value = o[0]; op.textContent = o[1]; sel.appendChild(op); });
      row.c1o = sig;
    }
    row.c1v = value; if (sel.value !== value) sel.value = value;
  }
  function settingsRows() {
    var d = document.querySelector('.settings-dialog'), body = d && d.querySelector('.dialog-body');
    if (!body) return;
    enLabels(d, SETTINGS_EN);
    settingsRow(body, 'lang', t('set.lang'), C1.langs(), LANG, C1.setLang);
    settingsRow(body, 'wtag', t('set.wtag'), [['1', t('set.on')], ['0', t('set.off')]], PREF.wtag, function (v) { C1.setPref('wtag', v); });
    settingsRow(body, 'watch', t('set.watch'), [['auto', t('set.watch.auto')]].concat(['2', '3', '4', '5', '6', '7'].map(function (w) { return [w, t('set.w' + w)]; })),
      PREF.watch, function (v) { C1.setPref('watch', v); });
  }
  var WIDE = gx('wide', '^');
  function dialogs() {
    var mods = document.querySelectorAll('.pcad-root .modal-content');
    for (var i = 0; i < mods.length; i++) {
      var m = mods[i], h3 = m.querySelector('.modal-header h3');
      if (m.classList.contains('create-incident-modal-content') || (m.parentNode && m.parentNode.classList.contains('create-incident-modal'))) {
        setA(m, 'data-c1d', 'create');
        if (h3) setA(h3, 'data-c1l', t('inc.title'));
        var pb = m.querySelector('.modal-actions .btn-primary'); if (pb) setA(pb, 'data-c1l', t('inc.ok'));
        enLabels(m, CREATE_EN);
        setTip(m.querySelector('textarea'), 'placeholder', t('inc.desc.ph'));
        var li = m.querySelector('input[type="text"]'); setTip(li, 'placeholder', t('inc.loc.ph'));
        setTip(li && li.parentNode.querySelector('button'), 'title', t('my.getloc'));
      } else if (m.classList.contains('incident-modal-content') || (m.parentNode && m.parentNode.classList.contains('incident-modal'))) {
        setA(m, 'data-c1d', 'incident');
        var hn = h3 && (h3.textContent.match(/#\s*([A-Z]{0,3}\d+)/) || [])[1];
        if (!hn) [].forEach.call(m.querySelectorAll('.detail-item'), function (it) {
          var l = it.querySelector('.detail-label'), v = it.querySelector('.detail-value');
          if (l && v && gx('det.no', '^').test(norm(l.textContent))) hn = v.textContent.trim();
        });
        if (h3) setA(h3, 'data-c1l', hn ? t('det.title', { n: hn }) : t('det.generic'));
        enLabels(m, DETAIL_EN);
        // location header: the first non-table child of the details section
        var ds = m.querySelector('.incident-details-section'), loc = ds && ds.firstElementChild;
        if (loc && !loc.classList.contains('incident-details-grid')) { setA(loc, 'data-c1', 'm-loc'); setA(loc, 'data-c1p', t('det.loc', { x: '' })); }
        // "------ INCIDENT OPENED: 11/DEC 23:04 ------" -> "Call opened." + time
        [].forEach.call(m.querySelectorAll('.incident-log-section *'), function (el) {
          if (el.children.length) return;
          var mm = el.textContent.match(new RegExp('^\\s*-*\\s*(?:' + gs('log.subject') + ')\\s+(?:(' + gs('log.closed') + ')|' + gs('log.verb') + ')\\s*:?\\s*(.*?)\\s*-*\\s*$', 'i'));
          if (mm) { setA(el, 'data-c1log', t(mm[1] ? 'det.closed' : 'det.opened')); setA(el, 'data-c1t', ampm(mm[2] || '')); }
        });
        var bs = m.querySelectorAll('.modal-actions button');
        for (var k = 0; k < bs.length; k++) {
          var tx = norm(bs[k].textContent);
          for (var f = 0; f < FOOT.length; f++) if (FOOT[f][0].test(tx)) { setA(bs[k], 'data-c1', FOOT[f][1]); setA(bs[k], 'data-c1l', t(FOOT[f][2])); if (bs[k].title) setTip(bs[k], 'title', t(FOOT[f][2])); break; }
        }
        [].forEach.call(m.querySelectorAll('.incident-comments-content > *'), function (el) {
          if (!el.classList.contains('comment-entry') && gx('comments.none', '^', 'i').test(el.textContent.trim())) setA(el, 'data-c1l', t('gen.none'));
        });
        [].forEach.call(m.querySelectorAll('.comment-time, .log-time:not([data-c1log])'), function (el) {
          if (!el.children.length) setL(el, ampm(el.textContent.trim()));
        });
        var add = m.querySelector('.comment-input-area button'); if (add) setA(add, 'data-c1l', t('det.add'));
        setTip(m.querySelector('.comment-input-area textarea'), 'placeholder', t('det.add.ph'));
        var items = m.querySelectorAll('.detail-item');
        for (k = 0; k < items.length; k++) {
          var lb = items[k].querySelector('.detail-label');
          if (lb && WIDE.test(norm(lb.textContent))) setA(items[k], 'data-c1w', '1');
          if (lb && gx('det.units', '^').test(norm(lb.textContent))) setA(lb, 'data-c1l', t('det.f.units'));
          var vv = items[k].querySelector('.detail-value');
          var isPrio = lb && gx('inc.prio', '^').test(norm(lb.textContent));
          if (isPrio && vv && vv.children.length) vv = vv.querySelector('.priority-badge') || vv;
          if (vv && !vv.children.length) { var tv = vv.textContent.trim(); setL(vv, isPrio ? prioName(tv) : C1.none(ampm(tv))); }
        }
        // section headings: the first text element of the section
        [['.incident-log-section', t('det.log')], ['.incident-comments-section', t('det.comments')]].forEach(function (sx) {
          var sec = m.querySelector(sx[0]), hd = sec && sec.firstElementChild;
          if (hd && !hd.matches('.log-entry, .comment-entry, .incident-comments-content, .comment-input-area, textarea')) { setA(hd, 'data-c1', 'm-sh'); setA(hd, 'data-c1l', sx[1]); }
        });
      } else setA(m, 'data-c1d', 'other');
    }
  }

  var lastOk = null;
  C1.stats = { applies: 0 };
  C1.__applyForTest = function (full) { if (full) { dirty = layoutChanged = true; rowData = new WeakMap(); } return apply(); };
  function apply() {
    C1.stats.applies++;
    var c = compat();
    if (c.ok !== lastOk) {
      lastOk = c.ok;
      emit('compat', { ok: c.ok, missing: c.missing, roles: Object.keys(c.roles).filter(function (k) { return c.roles[k]; }).length });
    }
    rootEl = q('root') || (q('ui') && q('ui').parentElement);
    if (!c.ok) { cls(rootEl, 'c1-on', false); if (C1.shell) C1.shell.unmount(); return c; }
    cls(rootEl, 'c1-on', true); cls(rootEl, 'c1-night', PREF.night === '1');
    dialogs(); settingsRows();
    contentEl = q('content');
    if (C1.mode === 'shell' && C1.shell) C1.shell.refresh(rootEl);
    dirty = false;
    return c;
  }
  /* Updates run before paint: the first change in a microtask, later ones batched into requestAnimationFrame, so at
    * most two updates per frame and the original UI never flashes. A 250 ms timer covers pages that stop painting. */
  var pending = false, frameRan = false, deferred = false, raf = 0;
  function run() {
    pending = false; frameRan = true;
    if (!raf) { raf = requestAnimationFrame(endFrame); if (!timer) timer = setTimeout(endFrame, 250); }
    try { watchRoot(); apply(); } catch (e) { emit('error', String(e)); }
  }
  function endFrame() {
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (timer) { clearTimeout(timer); timer = 0; }
    frameRan = false;
    if (deferred) { deferred = false; run(); }
  }
  function schedule() {
    if (pending) return;
    if (frameRan) { deferred = true; return; }
    pending = true;
    Promise.resolve().then(run);
  }

  /* Rebuilds the shell in the same task so a language switch does not flicker. */
  C1.setLang = function (l) {
    if (!LT[l] || l === LANG) return;
    LANG = l; try { localStorage.setItem('c1.lang', l); } catch (e) {}
    if (C1.shell && C1.shell.relang) C1.shell.relang();
    C1.hud.refresh();
    dirty = true;
    try { run(); } catch (e) { emit('error', String(e)); }
  };

  C1.install = function (css) {
    try {
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'c1-style';
        document.head.appendChild(styleEl);
      }
      styleEl.textContent = css || '';
      dirty = layoutChanged = true;
      var c = apply();
      var theme = '';
      if (rootEl) rootEl.className.split(/\s+/).forEach(function (n) { if (/^theme-/.test(n)) theme = n; });
      emit('ready', { version: C1.version, mode: C1.mode, ok: c.ok, missing: c.missing, theme: theme,
                      roles: Object.keys(c.roles).filter(function (k) { return c.roles[k]; }) });
      if (!mo) {
        // Body: child list only, to notice the CAD mounting. Changes inside the CAD are watched on its root.
        mo = new MutationObserver(function (recs) {
          var r0 = q('root'), any = false;
          // A new, removed or replaced CAD root means a rebuild. Nodes outside the CAD get one contains() test.
          if (r0 !== mo2Root) { any = true; dirty = layoutChanged = true; }
          C1.hud.check(recs);
          for (var i = 0; i < recs.length; i++) {
            var t = recs[i].target, el = t.nodeType === 1 ? t : t.parentElement;
            if (!el) continue;
            if (r0) {
              if (!r0.contains(el)) continue;
              if (el.closest && el.closest('#c1-shell')) continue;     // our own interface
              any = true; forgetRows(recs[i].addedNodes); touch(el);
            } else if (touchesCad(recs[i].addedNodes)) { any = true; dirty = layoutChanged = true; }   // no CAD yet: wait for it
          }
          if (any) schedule();
        });
        mo.observe(document.body, { childList: true, subtree: true });
      }
      watchRoot();
      C1.hud.start();
      return c.ok ? 'ok' : 'compat:' + c.missing.join(',');
    } catch (e) { emit('error', String(e)); return 'error:' + e; }
  };

  C1.uninstall = function (why) {
    if (mo) { mo.disconnect(); mo = null; }
    if (mo2) { mo2.disconnect(); mo2 = null; mo2Root = null; }
    if (timer) { clearTimeout(timer); timer = 0; }
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
    if (C1.shell) C1.shell.unmount();
    C1.hud.stop();
    if (rootEl) rootEl.classList.remove('c1-on', 'c1-night');
    [].forEach.call(document.querySelectorAll('[data-c1set]'), function (el) { el.parentNode.removeChild(el); });
    [].forEach.call(document.querySelectorAll('[data-c1l],[data-c1d],[data-c1w],[data-c1log],[data-c1x],[data-c1]'), function (el) {
      ['data-c1l', 'data-c1d', 'data-c1w', 'data-c1log', 'data-c1t', 'data-c1x'].forEach(function (a) { el.removeAttribute(a); });
      el.removeAttribute('data-c1');
    });
    ['placeholder', 'title'].forEach(function (a) {
      [].forEach.call(document.querySelectorAll('[data-c1o-' + a + ']'), function (el) { el.setAttribute(a, el.getAttribute('data-c1o-' + a)); el.removeAttribute('data-c1o-' + a); });
    });
    if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    styleEl = null;
    emit('uninstalled', why || '');
  };

  /*@SHELL@*/
  /*@HUD@*/

})();
