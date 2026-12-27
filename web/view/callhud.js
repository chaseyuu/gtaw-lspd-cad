  /* ---- call box ----------------------------------------------------------------------------------------------
   * Replaces the content of the game's call box (div.hud-wrapper, outside the CAD) with a static text box. The box
   * stays a child of the original wrapper, so its position, hiding and minimizing keep working. The original content
   * is not displayed, which also stops its endlessly scrolling description. Language and day or night follow the
   * CAD's settings. */
  C1.hud = (function () {
    var LONG = 90;   // about two lines of the box; a longer line can be folded
    var wrap = null, box = null, watcher = null, on = false, last = '', queued = false, opened = {}, call = '';

    function orig(sel) { return [].filter.call(wrap.querySelectorAll(sel), function (n) { return !box.contains(n); }); }
    function clean(n) { return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }

    function read() {
      return {
        no: clean(orig('.hud-call-id')[0]),
        loc: clean(orig('.hud-location')[0] || orig('.hud-location-row')[0]),
        desc: clean(orig('.hud-description')[0]),
        units: orig('.hu-callsign').map(clean).join(', '),
        comments: orig('.hl-entry').map(function (n) { return [].map.call(n.children, clean).join(' '); })
      };
    }

    function line(parent, key, value, id) {
      var d = parent.appendChild(el('div'));
      if (key) d.appendChild(el('span', 'c1-hud-k', key + ': '));
      d.appendChild(document.createTextNode(value));
      if (value.length <= LONG) return;
      var b = parent.appendChild(el('button', 'c1-hud-more'));
      b.type = 'button';
      function show() { d.className = opened[id] ? '' : 'c1-hud-clip'; b.textContent = t(opened[id] ? 'hud.less' : 'hud.more'); }
      b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      b.addEventListener('click', function (e) { e.stopPropagation(); if (e.isTrusted) { opened[id] = !opened[id]; show(); } });
      show();
    }

    function render() {
      queued = false;
      if (!box) return;
      var night = PREF.night === '1';
      if (box.classList.contains('c1-hud-night') !== night) box.classList.toggle('c1-hud-night', night);
      var m = read(), sig = JSON.stringify([LANG, m]);
      if (sig === last) return;
      last = sig;
      if (m.no !== call) { call = m.no; opened = {}; }
      box.querySelector('.c1-hud-title').textContent = t('hud.title') + ': ' + m.no;
      var body = box.querySelector('.c1-hud-body');
      body.textContent = '';
      line(body, t('hud.loc'), m.loc, 'loc');
      line(body, t('hud.desc'), m.desc, 'desc');
      line(body, t('hud.units'), m.units, 'units');
      body.appendChild(el('hr'));
      body.appendChild(el('div', 'c1-hud-k', t('hud.comments') + ':'));
      if (!m.comments.length) body.appendChild(el('div', '', t('gen.none')));
      m.comments.forEach(function (c, i) { line(body, '', c, i + ':' + c); });
    }
    function queue() { if (!queued) { queued = true; requestAnimationFrame(render); } }

    // The original buttons still do the work; ours only press them, and only for a real click.
    function button(label, cls, target) {
      var b = el('button', 'c1-hud-btn' + cls, label);
      b.type = 'button';
      b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        var n = e.isTrusted && orig(target)[0];
        if (n) n.click();
      });
      return b;
    }

    function attach(w) {
      detach();
      wrap = w; last = '';
      box = el('div', 'c1-hud');
      var head = box.appendChild(el('div', 'c1-hud-head'));
      head.appendChild(el('span', 'c1-hud-title'));
      head.appendChild(button('–', '', '.hud-minimize-btn'));
      head.appendChild(button('×', ' c1-hud-x', '.hud-close-btn'));
      // Dragging belongs to the original header, which is hidden: hand the press over to it.
      head.addEventListener('mousedown', function (e) {
        var h = e.isTrusted && (orig('.hud-header-inner')[0] || orig('.hud-header')[0]);
        if (h) h.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window, clientX: e.clientX,
          clientY: e.clientY, screenX: e.screenX, screenY: e.screenY, button: e.button, buttons: e.buttons }));
      });
      box.appendChild(el('div', 'c1-hud-body'));
      w.appendChild(box);
      w.classList.add('c1-hud-on');
      watcher = new MutationObserver(function (list) {
        if (!w.classList.contains('c1-hud-on')) w.classList.add('c1-hud-on');   // the game rewrites the class list
        if (list.some(function (r) { return !box.contains(r.target); })) queue();
      });
      watcher.observe(w, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
      render();
    }
    function detach() {
      if (watcher) watcher.disconnect();
      if (box) box.remove();
      if (wrap) wrap.classList.remove('c1-hud-on');
      watcher = box = wrap = null;
    }
    function find() {
      var w = document.querySelector('.hud-wrapper');
      if (!w) { if (wrap) detach(); return; }
      if (w !== wrap || box.parentNode !== w) attach(w);
    }

    return {
      start: function () { on = true; find(); },
      stop: function () { on = false; detach(); },
      // The game adds the box when a call arrives. Called by the page observer, so ours is in place before the first paint.
      check: function (recs) {
        if (!on) return;
        if (wrap) { if (!wrap.isConnected || box.parentNode !== wrap) find(); return; }
        for (var i = 0; i < recs.length; i++) for (var a = recs[i].addedNodes, j = 0; j < a.length; j++)
          if (a[j].nodeType === 1 && (a[j].classList.contains('hud-wrapper') || (a[j].firstElementChild && a[j].querySelector('.hud-wrapper')))) { find(); return; }
      },
      refresh: function () { render(); }
    };
  })();
