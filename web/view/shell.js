  /* ---- shell: our own interface drawn over the original CAD. Data is read from the original DOM and every action
   * is forwarded to the original control. ---- */
  bridge.pressEl = function (el, ev) {
    if (!ev || ev.isTrusted !== true) { emit('blocked', { why: 'untrusted' }); return false; }
    if (!el) return false;
    el.click();
    after();
    return true;
  };

  var Shell = C1.shell = (function () {
    var $t = C1.t, gm = C1.gm, gx = C1.gx;
    var host = null, root = null, strip = {}, who, login, incEl, incSig = '', lastActive = '', lastPage = '';
    var STRIP = [
      ['nav.home', 'home', 'nav-myunit'], ['nav.calls', 'incident', 'tab-incidents'], ['nav.units', 'piu', 'tab-units'],
      ['nav.bolo', 'apx', 'tab-bolo'], ['nav.dmv', 'dmv', 'nav-stolen'], null,
      ['st.avail', 'avail', 'nav-avail'], ['st.unavail', 'unavail', 'nav-unavail'],
      ['st.enroute', 'enroute', 'nav-resp'], ['st.c6', 'code6', 'nav-c6']
    ];
    function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
    function icon(id, vb) { return '<svg viewBox="' + vb + '"><use href="#c1i-' + id + '"/></svg>'; }
    function orig(role) { return (q('root') || document).querySelector('[data-c1="' + role + '"]'); }
    // Skip writes that change nothing; each write costs a layout.
    function setText(el, v) { if (el && el.textContent !== v) el.textContent = v; }
    function press(role) { return function (e) { bridge.press(role, e); }; }

    // Action bar: the original status-option buttons (on the My Unit tab) + Save.
    // [dictionary key, badge colour]
    var ACTS = [['act.c6a', 'c6'], ['act.c6c', 'c6'], ['act.c7', 'c6'], ['st.tac', 'tac'], ['st.backup', 'go']].map(function (a) {
      return [a[0], gm('buttons', a[0]), a[1]];
    });
    // [menu label key, typeable commands (all languages), original button texts]
    var CMDS = ['cmd.leave', 'cmd.clear'].map(function (k) { return [k, gm('commands', k, 'type'), gm('commands', k, 'btn')]; });
    var parts = [], badge = null, themeBtn = null, themeOn = null, acts = [], clock = null, clockT = 0, cmdMenu = null;

    function byText(scope, sel, texts) {
      return [].filter.call(scope.querySelectorAll(sel), function (b) { return texts.indexOf(norm(T(b))) >= 0; })[0] || null;
    }
    /* Presses buttons on the My Unit tab in order. Only the active tab exists in the DOM, so a closed tab is opened
     * first and the buttons are pressed once React has drawn them. Runs only from a user click. */
    function viaMyUnit(ev, finders) {
      if (!ev || ev.isTrusted !== true) { emit('blocked', { why: 'untrusted' }); return; }
      // Each step runs after the page has drawn the previous one (the CAD sets the Status field from a state update;
      // a Save pressed in the same tick would send the old value and the field would fall back).
      function run(tab, i) {
        i = i || 0;
        var el = finders[i](tabEl('my-unit-tab') || tab); if (el) el.click();
        after();
        if (i + 1 < finders.length) setTimeout(function () { run(tab, i + 1); }, 150);
      }
      var tab = tabEl('my-unit-tab');
      if (tab && finders[0](tab)) { run(tab); return; }
      if (!bridge.press('nav-myunit', ev)) return;
      var n = 0;
      (function wait() {
        var t = tabEl('my-unit-tab');
        if (t && finders[0](t)) { run(t); return; }
        if (++n < 30) setTimeout(wait, 50); else emit('miss', { role: 'my-unit' });
      })();
    }
    function saveBtn(tab) { return byText(tab, 'button', ['kaydet', 'save']); }
    function runCmd(text, ev, known) {
      var t = norm(text), c = known || CMDS.filter(function (x) { return x[1].indexOf(t) >= 0; })[0];
      if (!c) return false;
      viaMyUnit(ev, [function (tab) { return byText(tab, 'button', c[2]); }]);
      return true;
    }
    function tick() {
      if (!clock) return;
      var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
      var hh = d.getHours() % 12 || 12;
      setText(clock.firstChild, hh + ':' + p(d.getMinutes()) + ' ' + (d.getHours() < 12 ? 'AM' : 'PM'));
      setText(clock.lastChild, p(d.getDate()) + '.' + p(d.getMonth() + 1) + '.' + d.getFullYear());
    }

    function mount() {
      if (host && host.isConnected) return true;
      var header = q('header'); if (!header || !header.parentNode) return false;
      host = h('div'); host.id = 'c1-shell';
      var sp = h('div', 'c1-sprite'); sp.innerHTML = ICONS; host.appendChild(sp);

      var nav = h('nav', 'c1-strip'); nav.setAttribute('aria-label', $t('nav.aria')); strip = {};
      STRIP.forEach(function (s) {
        if (!s) { nav.appendChild(h('div', 'c1-sep')); return; }
        var b = h('button', 'c1-fk'); b.type = 'button'; b.innerHTML = icon(s[1], '0 0 40 40') + '<span>' + $t(s[0]) + '</span>';
        b.addEventListener('click', press(s[2])); strip[s[2]] = b; nav.appendChild(b);
      });
      host.appendChild(nav);

      // command line
      var cmd = h('div', 'c1-cmd'), ci = h('input', 'c1-in'); ci.type = 'text'; ci.placeholder = $t('cmd.ph');
      ci.autocomplete = 'off'; ci.spellcheck = false; ci.setAttribute('aria-label', $t('cmd.ph'));
      var cb = h('button', 'c1-cmdd'); cb.type = 'button'; cb.setAttribute('aria-label', $t('cmd.ph'));
      cb.innerHTML = '<svg viewBox="0 0 9 6"><path d="M0 0 4.5 6 9 0z" fill="#404040"/></svg>';
      cmdMenu = h('div', 'c1-menu'); cmdMenu.hidden = true;
      CMDS.forEach(function (c) {
        var m = h('button', null, $t(c[0])); m.type = 'button';
        m.addEventListener('click', function (e) { cmdMenu.hidden = true; runCmd(c[1][0], e, c); }); cmdMenu.appendChild(m);
      });
      cb.addEventListener('click', function () { cmdMenu.hidden = !cmdMenu.hidden; });
      ci.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') { if (runCmd(ci.value, e)) ci.value = ''; }
        else if (e.key === 'Escape') cmdMenu.hidden = true;
      });
      cmd.appendChild(ci); cmd.appendChild(cb); cmd.appendChild(cmdMenu);
      host.appendChild(cmd);

      var info = h('div', 'c1-info');
      who = h('div', 'c1-who');
      login = h('div', 'c1-login'); login.innerHTML = '<b>P</b><i></i>';
      var mail = h('button', 'c1-mail'); mail.type = 'button'; mail.innerHTML = icon('mailstar', '0 0 20 16') + '<span>' + $t('info.msgs') + '</span><em></em>';
      mail.addEventListener('click', press('nav-msgs')); strip['nav-msgs'] = mail;
      themeBtn = h('button', 'c1-mail c1-theme'); themeBtn.type = 'button'; themeBtn.setAttribute('aria-label', $t('info.theme')); themeBtn.title = $t('info.theme');
      themeBtn.addEventListener('click', function (e) { if (e.isTrusted) C1.setPref('night', C1.pref('night') === '1' ? '0' : '1'); });
      badge = h('div', 'c1-badge');
      info.appendChild(who); info.appendChild(login); info.appendChild(mail); info.appendChild(themeBtn); info.appendChild(badge);
      host.appendChild(info);

      incEl = h('div', 'c1-page'); incEl.id = 'c1-pg'; incSig = ''; host.appendChild(incEl);

      // action bar
      var ab = h('div', 'c1-ab'); ab.setAttribute('role', 'toolbar'); ab.setAttribute('aria-label', $t('act.aria')); acts = [];
      ACTS.forEach(function (a) {
        var b = h('button', 'c1-abb', $t(a[0])); b.type = 'button'; b.dataset.s = a[2];
        b.addEventListener('click', function (e) { viaMyUnit(e, [function (tab) { return byText(tab, '.status-btn', a[1]); }, saveBtn]); });
        acts.push({ el: b, texts: a[1] }); ab.appendChild(b);
      });
      var sv = h('button', 'c1-abb act', $t('act.save')); sv.type = 'button';
      sv.addEventListener('click', function (e) { viaMyUnit(e, [saveBtn]); }); ab.appendChild(sv);
      host.appendChild(ab);

      // task bar
      var tb = h('div', 'c1-tb');
      tb.innerHTML = '<div class="c1-it start" aria-hidden="true">' + icon('win', '0 0 24 24') + '</div>' +
        '<div class="c1-it on" title="ChaseOne Mobile Client"><div class="c1-logo" aria-hidden="true">C</div></div>' +
        '<div class="c1-it" aria-hidden="true">' + icon('alert', '0 0 24 24') + '</div>' +
        '<div class="c1-it" aria-hidden="true">' + icon('doc', '0 0 24 24') + '</div><div class="c1-spc"></div>';
      var tray = h('div', 'c1-tray'); tray.innerHTML = icon('up', '0 0 16 16');
      var gear = h('button', 'c1-tg'); gear.type = 'button'; gear.title = $t('set.title'); gear.setAttribute('aria-label', $t('set.title'));
      gear.innerHTML = icon('gear-w', '0 0 16 16'); gear.addEventListener('click', press('cog'));
      tray.appendChild(gear); tray.insertAdjacentHTML('beforeend', icon('vol', '0 0 16 16'));
      clock = h('div', 'c1-clock'); clock.appendChild(h('div')); clock.appendChild(h('div')); tray.appendChild(clock);
      tb.appendChild(tray); host.appendChild(tb);
      tick(); if (!clockT) clockT = setInterval(tick, 15000);

      header.parentNode.insertBefore(host, header.nextSibling);
      document.addEventListener('mousedown', closeMenu, true);
      return true;
    }
    function closeMenu(e) {
      if (cmdMenu && !cmdMenu.hidden && !(e.target.closest && e.target.closest('.c1-cmd'))) cmdMenu.hidden = true;
      if (ddOpen && !(e.target.closest && (e.target.closest('.c1-ddm') || e.target === ddOpen.btn))) closeDD(true);
    }
    function unmount() {
      if (host && host.parentNode) host.parentNode.removeChild(host);
      closeDD(true); closeTip(); host = null; incSig = ''; clock = null; themeOn = null;
      if (clockT) { clearInterval(clockT); clockT = 0; }
      document.removeEventListener('mousedown', closeMenu, true);
      cls(root, 'c1-shell-on', false); cls(root, 'c1-pg', false);
    }

    // The type in "2A80 (Amir)" is shown under its dictionary name. Display only: matching uses the original text.
    function csLabel(cs) {
      return cs.replace(/\(\s*([^()]+?)\s*\)\s*$/, function (all, t) { var l = typeLabel(t); return l === t ? all : '(' + l + ')'; });
    }
    // Watch suffix on our own call sign. Only division 1-28 units of these types get one. G/GL are watch 5 and
    // FB/FBL watch 6; the rest follow the clock (W3 from 18:45 to 06:15, else W2) unless a watch is picked in settings.
    var WATCH_CS = /^(\d{1,2})(FBL|FB|TL|XL|GL|SL|A|L|B|C|T|X|G|S)\d+$/;
    function watchOf(cs) {
      var m = cs.match(WATCH_CS); if (!m || +m[1] < 1 || +m[1] > 28) return '';
      if (C1.pref('watch') !== 'auto') return C1.pref('watch');
      if (m[2] === 'G' || m[2] === 'GL') return '5';
      if (m[2] === 'FB' || m[2] === 'FBL') return '6';
      var d = new Date(), t = d.getHours() * 60 + d.getMinutes();
      return (t >= 18 * 60 + 45 || t < 6 * 60 + 15) ? '3' : '2';
    }
    function withSuffix(cs) {
      var m = cs.match(/^(.*?)\s*\(\s*([^()]+?)\s*\)\s*$/);
      if (m) return withSuffix(m[1]) + ' (' + typeLabel(m[2]) + ')';
      cs = cs.toUpperCase();
      if (/-/.test(cs) || C1.pref('wtag') !== '1') return cs;
      var w = watchOf(cs); return w ? cs + '-W' + w : cs;
    }
    function badgeState(t) {
      t = norm(t);
      if (gx('badge.unavail').test(t)) return 'off';
      if (gx('badge.go').test(t)) return 'go';
      if (t.indexOf('tac') >= 0) return 'tac';
      if (gx('badge.backup').test(t)) return 'go';
      if (gx('badge.code').test(t)) return 'c6';
      return 'ok';
    }

    function activeTabId() {
      var a = (q('root') || document).querySelector('[data-c1="content"] .tab-content.active');
      return a ? a.id : '';
    }

    function prio(t) {
      t = norm(t);
      if (gx('prio.high').test(t) || /^1/.test(t)) return '1';
      if (gx('prio.mid').test(t) || /^2/.test(t)) return '2';
      if (gx('prio.low').test(t) || /^3/.test(t)) return '3';
      return '2';
    }

    // The original row is found by call number (React may reorder rows); by position if not found.
    function incRow(no, n) {
      var rs = document.querySelectorAll('#incidents-tab tbody tr.incident-row');
      for (var i = 0; i < rs.length; i++) { var c = rs[i].children[0]; if (c && c.textContent.trim() === no) return rs[i]; }
      return no ? null : rs[n];
    }
    var incV = null;
    function renderInc() {
      var tab = document.getElementById('incidents-tab'); if (!tab) return;
      var tbtn = tab.querySelectorAll('.incident-tab-btn'), fbtn = tab.querySelectorAll('.incident-filter-btn');
      var rows = tab.querySelectorAll('tbody tr.incident-row'), data = [];
      for (var i = 0; i < rows.length; i++) {
        var td = rows[i].children, tm = (td[1] && td[1].textContent || '').match(/\d{1,2}:\d{2}/);
        data.push({ i: i, btn: !!rows[i].querySelector('button.btn-primary'), no: td[0] ? td[0].textContent.trim() : '', time: ampm(tm ? tm[0] : (td[1] ? td[1].textContent.trim() : '')),
          caller: td[2] ? td[2].textContent.trim() : '', desc: td[3] ? td[3].textContent.trim() : '', loc: td[4] ? td[4].textContent.trim() : '',
          p: prio(td[5] ? td[5].textContent : ''), resp: td[6] ? td[6].textContent.trim() : '' });
      }
      var ti = 0, fi = 0, k;
      for (k = 0; k < tbtn.length; k++) if (tbtn[k].classList.contains('active')) ti = k;
      for (k = 0; k < fbtn.length; k++) if (fbtn[k].classList.contains('active')) fi = k;
      if (!incV || !incV.body.isConnected) {
        incEl.textContent = ''; incSig = 'inc';
        var tabs = h('div', 'c1-tabs'), tb = [], fb = [];
        [$t('calls.active'), $t('calls.done')].forEach(function (t, n) {
          var b = h('button', 'c1-tab', t); b.type = 'button'; tb.push(b);
          b.addEventListener('click', function (e) { bridge.pressEl(document.querySelectorAll('#incidents-tab .incident-tab-btn')[n], e); }); tabs.appendChild(b);
        });
        incEl.appendChild(tabs);
        var panel = h('div', 'c1-panel'), bar = h('div', 'c1-bar'), seg = h('div', 'c1-seg');
        [$t('calls.all'), $t('calls.911'), $t('calls.inc')].forEach(function (t, n) {
          var b = h('button', null, t); b.type = 'button'; fb.push(b);
          b.addEventListener('click', function (e) { bridge.pressEl(document.querySelectorAll('#incidents-tab .incident-filter-btn')[n], e); }); seg.appendChild(b);
        });
        var mk = h('button', 'c1-btn pri', $t('calls.new')); mk.type = 'button';
        mk.addEventListener('click', function (e) { var t2 = tabEl('incidents-tab'); bridge.pressEl(t2 && t2.querySelector('.roster-header button.btn-primary'), e); });
        bar.appendChild(seg); bar.appendChild(h('span', 'c1-grow')); bar.appendChild(mk);
        panel.appendChild(bar);
        var hd = h('div', 'c1-row c1-thead');
        var last;
        ['calls.no', 'calls.time', 'calls.caller', 'calls.status', 'calls.loc', 'calls.units', ''].forEach(function (k) { var c = hd.appendChild(h('div', null, k && $t(k))); if (k === 'calls.units') last = c; });
        panel.appendChild(hd);
        var body = h('div', 'c1-tbody'); panel.appendChild(body); incEl.appendChild(panel);
        incV = { body: body, last: last, rows: {}, empty: null, tb: tb, fb: fb };
      }
      setText(incV.last, $t(ti === 1 ? 'calls.closer' : 'calls.units'));   // completed calls list who closed them
      incV.tb.forEach(function (b, n) { cls(b, 'off', n !== ti); });
      incV.fb.forEach(function (b, n) { cls(b, 'on', n === fi); });
      syncRows(incV, data, function (d) { return d.no || '#' + d.i; },
        function (d) { return [d.time, d.caller, d.desc, d.loc, d.p, d.resp, d.btn ? 1 : 0, d.no ? '' : d.i].join('~'); },
        function (d) {
          var r = h('div', 'c1-row c1-r'); r.dataset.p = d.p;
          var at = function () { return incRow(d.no, d.i); };
          [d.no, d.time, d.caller].forEach(function (t) { var c = h('div', null, t); c.title = t; r.appendChild(c); });
          var ds = h('div', null, d.desc.length > 14 ? d.desc.slice(0, 14).replace(/\s+$/, '') + '...' : d.desc); ds.title = d.desc; r.appendChild(ds);
          var lc = h('div', null, d.loc); lc.title = d.loc; r.appendChild(lc);
          var rs = h('div', null, C1.none(d.resp)); rs.title = rs.textContent; r.appendChild(rs);
          var ac = h('div');
          if (d.btn) {
            var rb = h('button', 'c1-btn', 'R'); rb.type = 'button'; rb.title = $t('calls.respond'); rb.setAttribute('aria-label', $t('calls.respond'));
            rb.addEventListener('click', function (e) { e.stopPropagation(); var tr = at(); bridge.pressEl(tr && tr.querySelector('button.btn-primary'), e); }); ac.appendChild(rb);
          }
          r.appendChild(ac);
          r.addEventListener('click', function (e) { selRow(r); bridge.pressEl(at(), e); });
          return r;
        });
    }

    /* ---- shared helpers ---- */
    function T(el) { return el ? el.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function selRow(r) { var b = r.parentNode, o = b && b.querySelector('.sel'); if (o) o.classList.remove('sel'); r.classList.add('sel'); }
    /* Keyed list update (call sign / call number): only changed rows are rebuilt, so selection and an open menu
     * survive. The menu closes if its own row changes or rows move. */
    function dropIn(el) {
      if (ddOpen && el.contains(ddOpen.btn)) closeDD(true);
      if (tipOpen && el.contains(tipOpen.el)) closeTip();
    }
    function syncRows(v, data, key, sig, build) {
      var prev = v.rows, next = {}, list = [], moved = false, body = v.body;
      data.forEach(function (d) {
        var k = key(d); while (next[k]) k += '\u0001';
        var sg = sig(d), o = prev[k], e = o;
        if (!o || o.sig !== sg) {
          e = { el: build(d), sig: sg };
          if (o) { if (o.el.classList.contains('sel')) e.el.classList.add('sel'); dropIn(o.el); if (o.el.parentNode === body) body.replaceChild(e.el, o.el); }
        }
        next[k] = e; list.push(e.el);
      });
      Object.keys(prev).forEach(function (k) { if (!next[k]) { dropIn(prev[k].el); if (prev[k].el.parentNode) prev[k].el.parentNode.removeChild(prev[k].el); moved = true; } });
      if (!data.length) { if (!v.empty) v.empty = body.appendChild(h('div', 'c1-empty', $t('gen.none'))); }
      else if (v.empty) { body.removeChild(v.empty); v.empty = null; }
      for (var i = 0; i < list.length; i++) if (body.children[i] !== list[i]) { body.insertBefore(list[i], body.children[i] || null); moved = true; }
      if (moved) { closeDD(true); closeTip(); }
      v.rows = next;
    }
    function tabEl(id) { return document.getElementById(id); }
    function begin(sig) { if (sig === incSig) return false; incSig = sig; incEl.textContent = ''; return true; }
    function head(title) { var t = h('div', 'c1-tabs'); t.appendChild(h('span', 'c1-tab', title)); incEl.appendChild(t);
      var p = h('div', 'c1-panel'); incEl.appendChild(p); return p; }
    function pressTo(el) { return function (e) { bridge.pressEl(el, e); }; }
    // Two-way input mirror. With lab, the value shows its dictionary name until the field is focused; typing
    // always goes to the original as is.
    function mirrorInput(mine, theirs, lab) {
      mine.addEventListener('input', function (e) { if (e.isTrusted) bridge.set(theirs, mine.value, e); });
      if (lab) {
        mine.addEventListener('focus', function () { mine.value = theirs.value; });
        mine.addEventListener('blur', function () { mine.value = lab(theirs.value); });
      }
      return function () {
        if (document.activeElement === mine) return;
        var v = lab ? lab(theirs.value) : theirs.value; if (mine.value !== v) mine.value = v;
      };
    }
    function search(panel, tabId, ph) {
      var o = tabEl(tabId).querySelector('input.form-input'); if (!o) return null;
      var bar = h('div', 'c1-bar'), i = h('input', 'c1-in'); i.type = 'text'; i.placeholder = ph; i.value = o.value;
      i.autocomplete = 'off'; i.spellcheck = false;
      var x = h('button', 'c1-btn', '×'); x.type = 'button'; x.title = $t('gen.clear');
      x.addEventListener('click', function (e) { i.value = ''; bridge.set(o, '', e); });
      var sync = mirrorInput(i, o); bar.appendChild(i); bar.appendChild(x); panel.appendChild(bar); return sync;
    }
    var TYPE_KEY = ['command', 'supervisor', 'patrol', 'specialized'];
    var TYPE_RANK = {};
    TYPE_KEY.forEach(function (k, rank) { gm('types', k).forEach(function (name) { TYPE_RANK[name] = rank; }); });
    function rankOf(t) { t = norm(t); return TYPE_RANK[t] != null ? TYPE_RANK[t] : 9; }
    // Unit type and status under their dictionary names; unknown values are shown as is. Display only.
    function typeLabel(t) { var r = rankOf(t); return r < 9 ? $t('type.' + TYPE_KEY[r]) : t; }
    var STATUS_ID = {};
    ['avail', 'unavail', 'enroute', 'backup', 'tac'].forEach(function (k) { gm('status', k).forEach(function (name) { STATUS_ID[name] = k; }); });
    var CODE_SFX = { adam: 'a', charles: 'c', george: 'g' };
    function statusLabel(t) {
      var n = norm(t), id = STATUS_ID[n]; if (id) return $t('st.' + id);
      // "911 Çağrısına Gidiyor: #25384"; in Turkish the game's own wording stays.
      var no = C1.lang() !== 'tr' && gx('status.call').test(n) && n.match(/#\s*(\S+)/);
      if (no) return $t('st.respcall', { n: no[1].toUpperCase() });
      var m = n.match(/^(?:code|kod)\s*(\d+)\s*(.*)$/);
      if (m) {
        if (!m[2] && (m[1] === '6' || m[1] === '7')) return $t('st.c' + m[1]);
        if (m[1] === '6' && CODE_SFX[m[2]]) return $t('st.c6' + CODE_SFX[m[2]]);
        var loc = C1.lang() === 'tr' ? 'tr' : 'en';
        return ($t('st.code') + ' ' + m[1] + ' ' + m[2].replace(/(^|\s)(\S)/g, function (_, a, c) { return a + c.toLocaleUpperCase(loc); })).trim();
      }
      return t;
    }
    // "Status: Code 6 ADAM" → "Status: Code 6 Adam".
    function badgeLabel(t) {
      var i = t.indexOf(':'); if (i < 0) return statusLabel(t);
      var pre = norm(t.slice(0, i)), rest = statusLabel(t.slice(i + 1).trim());
      return pre === 'durum' || pre === 'status' ? $t('badge', { s: rest }) : t.slice(0, i + 1) + ' ' + rest;
    }

    /* ---- Units ---- */
    // Looked up on every use: React may have redrawn the row.
    function rowOf(cs) {
      var t = tabEl('roster-tab'); if (!t) return null;
      return [].filter.call(t.querySelectorAll('#roster-list .roster-row'), function (r) { return T(r.querySelector('.roster-callsign > div')) === cs; })[0] || null;
    }
    // Positions a popup below its anchor (above if it does not fit), converting for the window's CSS zoom.
    function place(pop, anchor, beside) {
      incEl.appendChild(pop);
      var p = incEl.getBoundingClientRect(), a = anchor.getBoundingClientRect(), z = (p.width / (incEl.offsetWidth || 1)) || 1;
      var left = ((beside ? a.right + 4 : a.left) - p.left) / z, top = ((beside ? a.top : a.bottom) - p.top) / z;
      var W = incEl.clientWidth, H = incEl.clientHeight, w = pop.offsetWidth, hh = pop.offsetHeight;
      if (left + w > W - 4) left = Math.max(4, beside ? (a.left - p.left) / z - w - 4 : W - 4 - w);
      if (top + hh > H - 4) top = Math.max(4, beside ? H - 4 - hh : (a.top - p.top) / z - hh);
      pop.style.left = left + 'px'; pop.style.top = top + 'px';
    }

    /* Supervisor status/type menu. The original draws its options only when opened, so the click opens it, our menu
     * lists them, and the chosen one is clicked in the original. */
    var ddOpen = null;
    function origMenu(d) { var t = d && d.tog(); return t && t.parentNode && t.parentNode.querySelector('.dropdown-menu-custom'); }
    function closeDD(closeOrig) {
      if (!ddOpen) return; var d = ddOpen; ddOpen = null;
      if (d.menu.parentNode) d.menu.parentNode.removeChild(d.menu);
      d.btn.classList.remove('open'); d.btn.setAttribute('aria-expanded', 'false');
      var m = origMenu(d); if (closeOrig && m && m.classList.contains('show')) d.tog().click();
    }
    function ddCell(cs, kind, text, lab) {
      lab = lab || function (x) { return x; };
      var cell = h('div', 'c1-ddc'), b = h('button', 'c1-dd'); b.type = 'button'; b.title = lab(text);
      b.setAttribute('aria-haspopup', 'listbox'); b.setAttribute('aria-expanded', 'false');
      b.appendChild(h('span', null, lab(text))); b.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 9 6" aria-hidden="true"><path d="M0 0 4.5 6 9 0z"/></svg>');
      var tog = function () { var r = rowOf(cs); return r && r.querySelector('.roster-' + kind + '-dropdown .dropdown-toggle'); };
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (!e.isTrusted) { emit('blocked', { why: 'untrusted' }); return; }
        if (ddOpen && ddOpen.btn === b) { closeDD(true); return; }
        closeDD(true); closeTip();
        var t = tog(); if (!t) { emit('miss', { role: 'roster-' + kind }); return; }
        var dd = { btn: b, tog: tog, menu: h('div', 'c1-menu c1-ddm') }; dd.menu.setAttribute('role', 'listbox');
        if (!origMenu(dd).classList.contains('show')) t.click();
        var n = 0;
        (function wait() {
          var m = origMenu(dd), items = m ? m.querySelectorAll('.dropdown-item-custom') : [];
          if (!items.length) { if (++n < 20) setTimeout(wait, 50); else emit('miss', { role: 'roster-' + kind + '-items' }); return; }
          [].forEach.call(items, function (it) {
            var label = T(it), x = h('button', norm(label) === norm(text) ? 'on' : null, lab(label)); x.type = 'button'; x.setAttribute('role', 'option');
            x.addEventListener('click', function (ev) {
              ev.stopPropagation(); if (!ev.isTrusted) return;
              var mm = origMenu(dd), o = mm && [].filter.call(mm.querySelectorAll('.dropdown-item-custom'), function (y) { return T(y) === label; })[0];
              ddOpen = dd; closeDD(false);
              if (o) { o.click(); after(); } else emit('miss', { role: 'roster-' + kind + '-item' });
            });
            dd.menu.appendChild(x);
          });
          ddOpen = dd; b.classList.add('open'); b.setAttribute('aria-expanded', 'true'); place(dd.menu, b);
        })();
      });
      cell.appendChild(b); return cell;
    }

    /* Personnel tooltip: hovering opens the original one and its content is shown in our box; Call presses the
     * original button. */
    var tipOpen = null, tipT = 0;
    function wrapOf(cs, j) { var r = rowOf(cs); return r ? r.querySelectorAll('.personnel-name-wrapper')[j] : null; }
    function hoverOrig(w, on) {
      if (!w) return; var s = w.querySelector('span') || w;
      s.dispatchEvent(new MouseEvent(on ? 'mouseover' : 'mouseout', { bubbles: true, cancelable: true, view: window, relatedTarget: document.body }));
    }
    function closeTip() {
      clearTimeout(tipT); if (!tipOpen) return; var t = tipOpen; tipOpen = null;
      if (t.box.parentNode) t.box.parentNode.removeChild(t.box);
      hoverOrig(wrapOf(t.cs, t.j), false);
    }
    function nameEl(cs, j, name) {
      var s = h('span', 'c1-pn', name);
      s.addEventListener('mouseenter', function (e) {
        if (!e.isTrusted) return; clearTimeout(tipT);
        if (tipOpen && tipOpen.el === s) return;
        closeTip(); closeDD(true);
        var w = wrapOf(cs, j); if (!w) return;
        var cur = tipOpen = { el: s, cs: cs, j: j, box: h('div', 'c1-tip') };
        cur.box.addEventListener('mouseenter', function () { clearTimeout(tipT); });
        cur.box.addEventListener('mouseleave', function () { tipT = setTimeout(closeTip, 200); });
        hoverOrig(w, true);
        var n = 0;
        (function wait() {
          if (tipOpen !== cur) return;
          var w2 = wrapOf(cs, j), tip = w2 && w2.querySelector('.personnel-tip');
          if (!tip || !tip.children.length) { if (++n < 10) setTimeout(wait, 40); else emit('miss', { role: 'personnel-tip' }); return; }
          var rk = T(tip.querySelector('.personnel-tip-rank')), nm = T(tip.querySelector('.personnel-tip-name')) || name, call = tip.querySelector('.personnel-tip-call');
          if (rk) cur.box.appendChild(h('div', 'c1-tip-rk', rk));
          cur.box.appendChild(h('div', 'c1-tip-nm', nm));
          if (call) {
            var cb = h('button', 'c1-btn c1-call', $t('units.call')); cb.type = 'button';
            cb.addEventListener('click', function (ev) {
              ev.stopPropagation(); var w3 = wrapOf(cs, j), c3 = w3 && w3.querySelector('.personnel-tip-call');
              if (bridge.pressEl(c3, ev)) closeTip();
            });
            cur.box.appendChild(cb);
          }
          place(cur.box, s, true);
        })();
      });
      s.addEventListener('mouseleave', function () { tipT = setTimeout(closeTip, 200); });
      return s;
    }

    // + / Map buttons, looked up at click time.
    function supBtn(cs, plus) {
      var r = rowOf(cs), bs = r ? r.querySelectorAll('.supervisor-btn') : [];
      for (var k = 0; k < bs.length; k++) if ((T(bs[k]) === '+') === plus) return bs[k];
      return null;
    }
    var unitV = null;
    function renderUnits() {
      var tab = tabEl('roster-tab'); if (!tab) return;
      var rows = tab.querySelectorAll('#roster-list .roster-row'), data = [];
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i], names = [].map.call(r.querySelectorAll('.personnel-name-wrapper > span'), T);
        var cs = r.querySelector('.roster-callsign > div'), st = r.querySelector('.roster-status, .roster-status-dropdown .dropdown-toggle > span');
        var ty = r.querySelector('.roster-type, .roster-type-dropdown .dropdown-toggle > span'), lc = r.querySelector('.roster-location');
        var bs = r.querySelectorAll('.supervisor-btn'), plus = false, map = false;
        for (var k = 0; k < bs.length; k++) { if (T(bs[k]) === '+') plus = true; else map = true; }
        data.push({ i: i, cs: T(cs), names: names, st: T(st), ty: T(ty), lc: T(lc), plus: plus, map: map,
          sd: !!r.querySelector('.roster-status-dropdown .dropdown-toggle'), td: !!r.querySelector('.roster-type-dropdown .dropdown-toggle') });
      }
      data.forEach(function (d) { d.rk = rankOf(d.ty); });
      data.sort(function (a, b) { return a.rk - b.rk || a.i - b.i; });
      if (!unitV || !unitV.body.isConnected) {
        closeDD(true); closeTip(); incEl.textContent = ''; incSig = 'units';
        var panel = head($t('units.title')), sy = search(panel, 'roster-tab', $t('units.search'));
        var hd = h('div', 'c1-row c1-u c1-thead'); ['units.c.unit', 'units.c.status', 'units.c.type', 'units.c.loc', '', ''].forEach(function (k) { hd.appendChild(h('div', null, k && $t(k))); }); panel.appendChild(hd);
        var body = h('div', 'c1-tbody');
        body.addEventListener('scroll', function () { closeDD(true); closeTip(); });
        panel.appendChild(body);
        unitV = { body: body, rows: {}, empty: null, sync: sy };
      }
      if (unitV.sync) unitV.sync();
      syncRows(unitV, data, function (d) { return d.cs; },
        function (d) { return [d.names.join(','), d.st, d.ty, d.lc, d.plus ? 1 : 0, d.map ? 1 : 0, d.sd ? 1 : 0, d.td ? 1 : 0].join('~'); },
        function (d) {
          var r = h('div', 'c1-row c1-u c1-r');
          var c = h('div', 'c1-uc'), cl = csLabel(d.cs); c.appendChild(h('b', null, cl));
          var ns = h('span', 'c1-ns'); c.appendChild(ns);
          d.names.forEach(function (nm, j) { if (j) ns.appendChild(document.createTextNode(', ')); ns.appendChild(nameEl(d.cs, j, nm)); });
          c.title = cl + ' ' + d.names.join(', '); r.appendChild(c);
          if (d.sd) r.appendChild(ddCell(d.cs, 'status', d.st, statusLabel)); else { var s2 = h('div', null, statusLabel(d.st)); s2.title = statusLabel(d.st); r.appendChild(s2); }
          if (d.td) r.appendChild(ddCell(d.cs, 'type', d.ty, typeLabel)); else { var y = h('div', null, typeLabel(d.ty)); y.title = typeLabel(d.ty); r.appendChild(y); }
          var l = h('div', null, d.lc); l.title = d.lc; r.appendChild(l);
          [[d.plus, true, $t('units.add')], [d.map, false, $t('units.map')]].forEach(function (b) {
            var cell = h('div');
            if (b[0]) { var bb = h('button', 'c1-btn c1-ic'); bb.type = 'button'; bb.title = b[2]; bb.setAttribute('aria-label', b[2]);
              if (b[1]) bb.textContent = '+'; else bb.innerHTML = icon('gps', '0 0 16 16');
              bb.addEventListener('click', function (e) { bridge.pressEl(supBtn(d.cs, b[1]), e); }); cell.appendChild(bb); }
            r.appendChild(cell);
          });
          r.addEventListener('click', function () { selRow(r); });
          return r;
        });
    }

    /* ---- Broadcasts (BOLO) ---- */
    // "Name - 27/12 16:04 - 2L15 (LSPD)" followed by the message, with nothing between them in the text.
    var BOLO = /^\s*(.+?)\s+-\s+(\d{1,2})\/(\d{1,2})(?:\/\d{2,4})?\s+(\d{1,2}):(\d{2})(?:\s*[AP]M)?\s+-\s+([^()]*?\([^()]+\))\s*([\s\S]*)$/i;
    function readBolo(el) {
      var c = el.cloneNode(true); [].forEach.call(c.querySelectorAll('button'), function (b) { b.remove(); });
      var m = c.textContent.match(BOLO); if (!m) return { text: ampm(T(c)) };
      // Months count from January; the hour is 24-hour in the game's text.
      return { from: m[1], time: ampm(c.textContent.match(/\d{1,2}\/\d{1,2}(?:\/\d{2,4})?\s+\d{1,2}:\d{2}(?:\s*[AP]M)?/i)[0]), month: +m[3],
        at: ((+m[3] * 31 + +m[2]) * 24 + +m[4]) * 60 + +m[5], unit: m[6].replace(/\s+/g, ' ').trim(), text: m[7].trim() };
    }
    // Newest first. The dates carry no year, so December counts as older than January. Without dates the game's order stays.
    function newestFirst(list) {
      if (!list.length || list.some(function (d) { return d.at === undefined; })) return list;
      var wraps = list.some(function (d) { return d.month === 12; }) && list.some(function (d) { return d.month === 1; });
      list.forEach(function (d, i) { d.i = i; if (wraps && d.month > 6) d.at -= 13 * 31 * 24 * 60; });
      var rising = list[0].at < list[list.length - 1].at;   // the game's own order decides within the same minute
      return list.sort(function (a, b) { return b.at - a.at || (rising ? b.i - a.i : a.i - b.i); });
    }
    var boloV = null;
    function renderBolo() {
      var tab = tabEl('bolo-tab'); if (!tab) return;
      var ta = tab.querySelector('textarea'), list = tab.querySelector('#bolo-list');
      var items = newestFirst(list ? [].filter.call(list.children, function (x) { var t = T(x); return t && !gx('bolo.empty', '^', 'i').test(t); }).map(readBolo) : []);
      // The form stays while only the list changes, so a new broadcast does not interrupt typing.
      if (!boloV || !boloV.list.isConnected || boloV.ta !== ta) {
        incEl.textContent = ''; incSig = 'bolo';
        var panel = head($t('bolo.title')), body = h('div', 'c1-pbody c1-bolo');
        var fg = h('div', 'c1-fg'); fg.appendChild(h('label', null, $t('bolo.msg')));
        var mine = h('textarea', 'c1-in'); mine.rows = 4; if (ta) mine.value = ta.value; if (ta) mine.addEventListener('input', function (e) { if (e.isTrusted) bridge.set(ta, mine.value, e); });
        fg.appendChild(mine);
        var sb = h('button', 'c1-btn pri', $t('bolo.send')); sb.type = 'button'; sb.style.marginTop = '8px';
        sb.addEventListener('click', function (e) {
          var send = [].filter.call(tabEl('bolo-tab').querySelectorAll('button.btn'), function (b) { return !b.closest('#bolo-history'); })[0];
          if (bridge.pressEl(send, e)) mine.value = '';
        });
        fg.appendChild(sb); body.appendChild(fg);
        body.appendChild(h('div', 'c1-sub', $t('bolo.recent')));
        var box = h('div', 'c1-list'); body.appendChild(box); panel.appendChild(body);
        boloV = { list: box, ta: ta, sig: null };
      }
      var sig = JSON.stringify(items); if (sig === boloV.sig) return;
      boloV.sig = sig;
      var lst = boloV.list, top = lst.scrollTop, tall = lst.scrollHeight;
      lst.textContent = '';
      if (!items.length) lst.appendChild(h('div', 'c1-empty', $t('bolo.none.sent')));
      items.forEach(function (d) {
        var r = h('div', 'c1-msg');
        if (d.at !== undefined) {
          [['unit', d.unit], ['from', d.from], ['time', d.time]].forEach(function (f) {
            var l = h('div'); l.appendChild(h('b', null, $t('bolo.c.' + f[0]) + ': ')); l.appendChild(document.createTextNode(f[1])); r.appendChild(l);
          });
          r.appendChild(h('hr'));
        }
        r.appendChild(h('div', 'c1-msgt', d.text)); lst.appendChild(r);
      });
      // At the top the newest comes into view; further down the reader keeps their place.
      if (top > 0) lst.scrollTop = top + lst.scrollHeight - tall;
    }

    /* ---- DMV (stolen vehicles) ---- */
    function renderDmv() {
      var tab = tabEl('stolen-vehicles-tab'); if (!tab) return;
      var rows = [].filter.call(tab.querySelectorAll('tbody tr'), function (r) { return !r.querySelector('td[colspan]'); }), data = [].map.call(rows, function (r) { return [ampm(T(r.children[0])), T(r.children[1]), T(r.children[2])]; });
      var q0 = tab.querySelector('input.form-input'), sig = (q0 ? q0.value : '') + '|' + data.join('^');
      if (!begin(sig)) return;
      var panel = head($t('dmv.title')); search(panel, 'stolen-vehicles-tab', $t('dmv.search'));
      var hd = h('div', 'c1-row c1-d c1-thead'); ['dmv.c.time', 'dmv.c.plate', 'dmv.c.model'].forEach(function (k) { hd.appendChild(h('div', null, $t(k))); }); panel.appendChild(hd);
      var body = h('div', 'c1-tbody');
      if (!data.length) body.appendChild(h('div', 'c1-empty', $t('gen.none')));
      data.forEach(function (d) { var r = h('div', 'c1-row c1-d c1-r'); d.forEach(function (t, n) { var c = h(n === 1 ? 'b' : 'div', null, t); if (n === 1) { var w = h('div'); w.appendChild(c); w.title = t; r.appendChild(w); } else { c.title = t; r.appendChild(c); } }); body.appendChild(r); });
      panel.appendChild(body);
    }

    // Reply / Reply All keep the game's text in its own language.
    function replyLabel(o) {
      var tx = T(o); if (C1.lang() === 'tr') return tx;
      var n = norm(tx); return gx('msg.all').test(n) ? $t('msg.replyall') : gx('msg.reply').test(n) ? $t('msg.reply') : tx;
    }
    /* ---- Messages: list + show message / send message ---- */
    var msgSync = null;
    function renderMsgs() {
      var tab = tabEl('messages-tab'); if (!tab) return;
      var sel = tab.querySelector('select'), opts = sel ? [].map.call(sel.options, T) : [];
      var mt = tab.querySelectorAll('.message-tab'), act = tab.querySelector('.message-tab.active');
      var sending = !!act && act === mt[1];
      var mc = tab.querySelector('.message-content'), ta = mc && mc.querySelector('textarea');
      var to = sending && mc ? mc.querySelector('input') : null;
      var btns = mc ? mc.querySelectorAll('.message-buttons .btn') : [];
      var si = sel ? sel.selectedIndex : -1;
      var sig = (sending ? 'send' : 'show') + '|' + opts.join('^') + '|' + si + '|' + btns.length + '|' + (sending ? '' : (ta ? ta.value : ''));
      if (msgSync && msgSync.ta === ta && msgSync.to === to && sig === incSig) { msgSync.run(); return; }
      incSig = sig; incEl.textContent = '';
      var panel = head($t('msg.title')), box = h('div', 'c1-tbody c1-msgs');
      panel.appendChild(h('div', 'c1-bhead', $t('msg.list')));
      if (!opts.length) box.appendChild(h('div', 'c1-empty', $t('gen.none')));
      opts.forEach(function (t, n) {
        var r = h('div', 'c1-r c1-m' + (n === si ? ' sel' : ''), ampm(t)); r.title = ampm(t);
        r.addEventListener('click', function (e) { if (!e.isTrusted || !sel) return; sel.selectedIndex = n; sel.dispatchEvent(new Event('change', { bubbles: true })); after(); });
        box.appendChild(r);
      });
      panel.appendChild(box);
      var pane = h('div', 'c1-pbody c1-mpane'), seg = h('div', 'c1-seg'), syncs = [];
      [$t('msg.show'), $t('msg.send')].forEach(function (t, n) {
        var b = h('button', (n === 1) === sending ? 'on' : '', t); b.type = 'button';
        b.addEventListener('click', function (e) { bridge.pressEl(tabEl('messages-tab').querySelectorAll('.message-tab')[n], e); }); seg.appendChild(b);
      });
      pane.appendChild(seg);
      if (!sending) {
        pane.appendChild(h('div', 'c1-mtext', ta && ta.value ? ampm(ta.value) : $t('msg.pick')));
        var rb = h('div', 'c1-acts');
        [].forEach.call(btns, function (o) { var b = h('button', 'c1-btn', replyLabel(o)); b.type = 'button'; b.addEventListener('click', pressTo(o)); rb.appendChild(b); });
        pane.appendChild(rb);
      } else {
        var g1 = h('div', 'c1-fg'); g1.appendChild(h('label', null, $t('msg.to')));
        var i1 = h('input', 'c1-in'); i1.type = 'text'; i1.placeholder = $t('msg.to.ph'); i1.autocomplete = 'off'; i1.spellcheck = false;
        if (to) syncs.push(mirrorInput(i1, to)); g1.appendChild(i1); pane.appendChild(g1);
        var g2 = h('div', 'c1-fg'); g2.appendChild(h('label', null, $t('msg.body')));
        var i2 = h('textarea', 'c1-in'); i2.rows = 3; if (ta) { i2.maxLength = ta.maxLength > 0 ? ta.maxLength : 512; syncs.push(mirrorInput(i2, ta)); }
        g2.appendChild(i2); pane.appendChild(g2);
        var ga = h('div', 'c1-acts c1-end');
        var go = [].filter.call(btns, function (o) { return gx('msg.send', '', 'i').test(T(o)); })[0] || btns[btns.length - 1];
        if (go) { var gb = h('button', 'c1-btn pri', $t('msg.go')); gb.type = 'button'; gb.addEventListener('click', pressTo(go)); ga.appendChild(gb); }
        pane.appendChild(ga);
      }
      panel.appendChild(pane);
      msgSync = { ta: ta, to: to, run: function () { syncs.forEach(function (f) { f(); }); } }; msgSync.run();
    }

    /* ---- My Unit ---- */
    var myRefs = null;
    function field(tab, key) {
      // Matches the start of the label ("Phone" → "Phone Number").
      var wants = gm('native', 'fields', key).map(function (label) { return norm(label).split(' ')[0]; });
      var g = [].filter.call(tab.querySelectorAll('.form-group'), function (x) {
        var l = x.querySelector('label'), tx = l && norm(T(l));
        return tx && wants.some(function (want) { return tx.indexOf(want) === 0; });
      })[0];
      if (!g) return null;
      return g.querySelector('input.form-input, input[type="text"], input:not([type]), input[type="tel"]');
    }
    function btnBy(tab, text) { return [].filter.call(tab.querySelectorAll('button'), function (b) { return norm(T(b)) === norm(text); })[0]; }
    function renderMy() {
      var tab = tabEl('my-unit-tab'); if (!tab) return;
      var f = { cs: field(tab, 'cs'), st: field(tab, 'st'), lc: field(tab, 'lc'), ph: field(tab, 'ph') };
      var ut = tab.querySelector('#unit-type-group .dropdown-toggle'), sig = [!!f.cs, !!f.st, !!f.lc, !!f.ph, !!ut].join();
      if (myRefs && myRefs.sig === sig && incEl.firstChild && myRefs.cs === f.cs && myRefs.st === f.st && myRefs.lc === f.lc && myRefs.ph === f.ph && myRefs.ut === ut) { myRefs.sync(); return; }
      incSig = sig; incEl.textContent = '';
      var panel = head($t('my.title')), body = h('div', 'c1-pbody'), left = h('div'), syncs = [];
      function fg(label) { var g = h('div', 'c1-fg'); g.appendChild(h('label', null, label)); return g; }
      function inp(key, label, ph, lab) {
        var g = fg(label), i = h('input', 'c1-in'); i.type = 'text'; i.autocomplete = 'off'; i.spellcheck = false; if (ph) i.placeholder = ph;
        if (f[key]) syncs.push(mirrorInput(i, f[key], lab)); g.appendChild(i); return { g: g, i: i };
      }
      left.appendChild(inp('cs', $t('my.cs')).g);
      var gt = fg($t('my.type')), sel = h('select', 'c1-in');
      // Option value = original text. A current type missing from the list is added so the selection is never wrong.
      gm('native', 'types').forEach(function (t) { var o = h('option', null, typeLabel(t)); o.value = t; sel.appendChild(o); });
      function syncType() {
        if (!ut || document.activeElement === sel) return;
        var curT = T(ut), k, found = -1;
        for (k = sel.options.length - 1; k >= 0; k--) if (sel.options[k].dataset.extra && sel.options[k].value !== curT) sel.remove(k);
        for (k = 0; k < sel.options.length; k++) if (rankOf(sel.options[k].value) === rankOf(curT) && (rankOf(curT) < 9 || sel.options[k].value === curT)) found = k;
        if (found < 0 && curT) { var o = h('option', null, typeLabel(curT)); o.value = curT; o.dataset.extra = '1'; sel.insertBefore(o, sel.firstChild); found = 0; }
        if (found >= 0 && sel.selectedIndex !== found) sel.selectedIndex = found;
      }
      syncType(); syncs.push(syncType);
      sel.addEventListener('change', function (e) { if (!e.isTrusted || !ut) return; ut.click();
        var it = [].filter.call(tab.querySelectorAll('.dropdown-item'), function (x) { return T(x) === sel.value || rankOf(T(x)) === rankOf(sel.value); })[0]; if (it) it.click(); });
      gt.appendChild(sel); left.appendChild(gt);
      left.appendChild(inp('st', $t('my.status'), null, statusLabel).g);
      var lg = inp('lc', $t('my.loc')), lrow = h('div', 'c1-rowf'), pinO = f.lc && f.lc.parentNode && f.lc.parentNode.querySelector('button');
      lg.g.removeChild(lg.i); lrow.appendChild(lg.i);
      if (pinO) { var pin = h('button', 'c1-btn c1-ic'); pin.type = 'button'; pin.title = $t('my.getloc'); pin.setAttribute('aria-label', $t('my.getloc'));
        pin.innerHTML = icon('pin', '0 0 16 16'); pin.addEventListener('click', pressTo(pinO)); lrow.appendChild(pin); }
      lg.g.appendChild(lrow); left.appendChild(lg.g);
      left.appendChild(inp('ph', $t('my.phone')).g);
      body.appendChild(left); panel.appendChild(body);
      myRefs = { sig: sig, cs: f.cs, st: f.st, lc: f.lc, ph: f.ph, ut: ut, sync: function () { syncs.forEach(function (s) { s(); }); } }; myRefs.sync();
    }

    /* While our page is open the original tab content gets display:none (data-c1x) so it costs no layout. Branches
     * holding a dialog (.modal-overlay) stay visible. */
    function hideOrig(el, depth) {
      if (!el) return; depth = depth || 0;
      for (var c = el.firstElementChild; c; c = c.nextElementSibling) {
        var keep = c.classList.contains('modal-overlay') || (depth < 6 && c.querySelector('.modal-overlay'));
        if (keep && !c.classList.contains('modal-overlay')) { if (c.hasAttribute('data-c1x')) c.removeAttribute('data-c1x'); hideOrig(c, depth + 1); }
        else if (keep) { if (c.hasAttribute('data-c1x')) c.removeAttribute('data-c1x'); }
        else if (!c.hasAttribute('data-c1x')) c.setAttribute('data-c1x', '');
      }
    }

    var PAGES = {
      'incidents-tab': { render: renderInc },
      'roster-tab': { render: renderUnits },
      'bolo-tab': { render: renderBolo },
      'stolen-vehicles-tab': { render: renderDmv },
      'messages-tab': { render: renderMsgs, live: true },
      'my-unit-tab': { render: renderMy, live: true }
    };

    function refresh(r) {
      root = r || root; if (!root || !mount()) return;
      cls(root, 'c1-shell-on', true);
      var t = q('title'), txt = (t ? t.textContent : '').replace(/\s+/g, ' ').trim();
      var cs = txt.split(':').slice(1).join(':').trim(), none = !cs || /YOK|NO CALLSIGN/i.test(cs);
      setText(who, $t('info.who', { cs: none ? '' : withSuffix(cs) }));
      var lt = $t(none ? 'info.out' : 'info.in');
      if (login.title !== lt) { login.dataset.on = none ? '0' : '1'; login.title = lt; setText(login.lastChild, lt); }
      var night = C1.pref('night') === '1';
      if (themeOn !== night) { themeOn = night; themeBtn.innerHTML = icon(night ? 'moon' : 'sun', '0 0 16 16') + '<span>' + $t(night ? 'info.night' : 'info.day') + '</span>'; }
      var b = q('badge'), bt = b ? T(b) : '', bs = badgeState(bt);
      var bl = badgeLabel(bt); if (badge.textContent !== bl) badge.textContent = bl;
      if (badge.getAttribute('data-s') !== bs) badge.setAttribute('data-s', bs);
      var st = norm(bt.split(':').slice(1).join(':'));
      acts.forEach(function (a) { cls(a.el, 'on', a.texts.indexOf(st) >= 0); });
      var om = orig('nav-msgs'), nb = om && om.querySelector('.nav-badge'), n = nb ? T(nb) : '';
      if (strip['nav-msgs']) setText(strip['nav-msgs'].lastChild, n && n !== '0' ? '(' + n + ')' : '');
      Object.keys(strip).forEach(function (role) {
        var o = orig(role), on = !!(o && o.classList.contains('active'));
        if (role.indexOf('nav-') === 0 && /avail|unavail|resp|c6/.test(role)) cls(strip[role], 'on', on);
        else if (on !== strip[role].hasAttribute('aria-current')) { if (on) strip[role].setAttribute('aria-current', 'page'); else strip[role].removeAttribute('aria-current'); }
      });
      var act = activeTabId(), pr = PAGES[act], on = false, dirty = C1.isDirty();
      if (pr && (!pr.when || pr.when())) {
        on = true;
        if (lastPage !== act) { incSig = ''; lastPage = act; myRefs = null; msgSync = null; incEl.textContent = ''; dirty = true; }
        // List pages re-render only on change; live pages (input values) sync every time.
        if (dirty || pr.live) pr.render();
        if (dirty) hideOrig(tabEl(act));
      }
      cls(root, 'c1-pg', on);
      if (!on) { lastPage = ''; incSig = ''; myRefs = null; msgSync = null; }
    }
    // Language change: drop the shell and cached views; the caller rebuilds in the same task.
    function relang() {
      unmount(); incV = null; unitV = null; boloV = null; myRefs = null; msgSync = null; lastPage = ''; incSig = '';
    }
    return { refresh: refresh, unmount: unmount, relang: relang };
  })();
