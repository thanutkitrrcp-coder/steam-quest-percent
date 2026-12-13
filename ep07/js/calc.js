/* STEAM QUEST · calc.js — เครื่องคิดเลขแบบซ่อน (ใช้ไฟล์เดียวกันทุก EP)
 * ผู้ดูแล: Claude
 * - เปิดได้เฉพาะตอนเล่นด่าน (S.mode level / explain) ปิดในแบบทดสอบก่อน–หลัง บทพูด และคัตซีน
 * - มีแค่ + − × ÷ = . ลบ ล้าง ไม่มีปุ่ม % เพื่อให้เด็กเขียนร้อยละเป็นเศษส่วนเอง เช่น 20 ÷ 100 × 800
 * - คิดจากซ้ายไปขวาแบบเครื่องคิดเลขทั่วไปในชั้นเรียน และแสดงสิ่งที่กดไว้ให้เห็นทั้งบรรทัด
 * - ในแว่น VR เป็นแผง 3 มิติกลางฉาก · บนคอมและมือถือเป็นแผงบนจอ
 * - จำนวนครั้งที่กด = ต่อท้ายคอลัมน์ question ในชีตเป็น ;calc=N (ไม่ต้องแก้ Code.gs)
 */
'use strict';

var Calc = {
  open: false, toks: [], shown: '', cur: '0', entering: false, acc: null, op: null, uses: 0, t0: null,
  OPS: { '+': 1, '−': 1, '×': 1, '÷': 1 },

  allowed: function () {
    return typeof S !== 'undefined' && (S.mode === 'level' || S.mode === 'explain');
  },
  fmt: function (n) {
    if (!isFinite(n)) return 'ผิดพลาด';
    var r = Math.round(n * 1e8) / 1e8;
    return Math.abs(r) >= 1e12 ? r.toExponential(4) : String(r);
  },
  calc: function (a, op, b) {
    return op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : (b === 0 ? NaN : a / b);
  },
  clean: function (s) { return s.slice(-1) === '.' ? s.slice(0, -1) : s; },
  press: function (k) {
    if (k === 'C') { this.toks = []; this.shown = ''; this.cur = '0'; this.entering = false; this.acc = null; this.op = null; return this.render(); }
    if (k === '⌫') {
      if (this.entering) { this.cur = this.cur.length > 1 ? this.cur.slice(0, -1) : '0'; }
      return this.render();
    }
    if (/^\d$/.test(k) || k === '.') {
      if (!this.entering) {
        if (this.op === null) { this.toks = []; this.acc = null; }      // เริ่มโจทย์ใหม่หลังกด =
        this.shown = ''; this.cur = k === '.' ? '0.' : k; this.entering = true;
      } else if (k === '.' && this.cur.indexOf('.') >= 0) return;
      else if (this.cur.replace('.', '').length >= 10) return;
      else this.cur = this.cur === '0' && k !== '.' ? k : this.cur + k;
      return this.render();
    }
    if (this.OPS[k]) {
      this.shown = '';
      if (this.entering) {
        var v = parseFloat(this.cur);
        this.toks.push(this.clean(this.cur));
        this.acc = this.op ? this.calc(this.acc, this.op, v) : v;
        this.entering = false;
        if (!isFinite(this.acc)) return this.fail();
      } else if (this.toks.length && this.OPS[this.toks[this.toks.length - 1]]) {
        this.toks.pop();                                                   // เปลี่ยนเครื่องหมาย
      } else {
        this.acc = this.acc !== null ? this.acc : parseFloat(this.cur);    // ต่อจากผลลัพธ์เดิม
        this.toks = [this.fmt(this.acc)];
      }
      this.op = k; this.toks.push(k); this.cur = this.fmt(this.acc);
      return this.render();
    }
    if (k === '=') {
      if (this.op === null) return;
      var b = this.entering ? parseFloat(this.cur) : this.acc;
      this.toks.push(this.entering ? this.clean(this.cur) : this.fmt(this.acc));
      var res = this.calc(this.acc, this.op, b);
      this.shown = this.toks.join(' ') + ' =';
      this.toks = []; this.op = null; this.entering = false; this.count();
      if (!isFinite(res)) return this.fail();
      this.acc = res; this.cur = this.fmt(res);
      return this.render();
    }
  },
  fail: function () { this.acc = null; this.op = null; this.toks = []; this.entering = false; this.cur = 'หารด้วย 0 ไม่ได้'; this.render(); },
  count: function () {
    if (typeof S === 'undefined') return;
    if (this.t0 !== S.t0) { this.t0 = S.t0; this.uses = 0; }
    this.uses++;
  },
  usesNow: function () { return typeof S !== 'undefined' && this.t0 === S.t0 ? this.uses : 0; },

  // ---------- แสดงผล ----------
  render: function () {
    var top = this.shown || this.toks.join(' ') || ' ', big = this.cur;
    if (this.dom) { this.dom.querySelector('.cx').textContent = top; this.dom.querySelector('.cv').textContent = big; }
    if (this.disp3d && window.SQ && SQ.inXR) setText(this.disp3d, top + '\n' + big);
    this.dirty3d = !(window.SQ && SQ.inXR);
  },
  toggle: function () { this.open = !this.open; this.sync(); if (this.open) Sound.click(); },
  close: function () { if (this.open) { this.open = false; this.sync(); } },
  sync: function () {
    var ok = this.allowed(), xr = !!(window.SQ && SQ.inXR);
    if (!ok) this.open = false;
    var key = ok + '|' + this.open + '|' + xr;
    if (key === this.last) return;
    this.last = key;
    var label = this.open ? 'ปิดเครื่องคิดเลข' : 'เครื่องคิดเลข';
    if (this.tg3d) { show(this.tg3d, ok); setText(this.tg3d, label); }
    if (this.tg2d) { this.tg2d.hidden = !ok; this.tg2d.textContent = label; }
    if (this.panel3d) {
      var on3 = this.open && xr;
      this.panel3d.object3D.visible = on3;
      this.keys3d.forEach(function (b) { b.classList.toggle('clickable', on3); });
    }
    if (this.dom) this.dom.classList.toggle('on', this.open && !xr);
    if (xr && this.dirty3d) this.render();
    refreshRaycasters();
  },

  // ---------- สร้างแผง ----------
  KEYS: [['7', '8', '9', '÷'], ['4', '5', '6', '×'], ['1', '2', '3', '−'], ['0', '.', '=', '+'], ['C', '⌫']],
  build3d: function () {
    var self = this, world = UI.question.parentEl;
    this.tg3d = button(UI.left, '0 -0.57 0', 'เครื่องคิดเลข', 0.72, 0.11, function () { self.toggle(); }, { border: C.mint, size: 0.044 });
    show(this.tg3d, false);
    var p = ent(world, { position: '0 0.86 -1.42' }); this.panel3d = p;
    var bg = new THREE.Mesh(new THREE.PlaneGeometry(0.66, 0.86), new THREE.MeshBasicMaterial({ color: 0x0b1026, transparent: true, opacity: 0.92 }));
    bg.position.z = -0.005; bg.raycast = function () {}; p.object3D.add(bg);
    textEnt(p, '-0.15 0.37 0', { text: 'เครื่องคิดเลข', width: 0.3, height: 0.07, size: 0.034, bg: 'none', border: 'none', color: '#9AE8FF', align: 'left' });
    this.keys3d = [];
    this.keys3d.push(button(p, '0.12 0.37 0', 'ย้าย ⇆', 0.16, 0.07, function () { self.move3d(); }, { border: C.cyan, size: 0.034 }));
    this.keys3d.push(button(p, '0.27 0.37 0', '✕', 0.08, 0.07, function () { self.close(); }, { border: C.orange, size: 0.04 }));
    this.disp3d = textEnt(p, '0 0.24 0', { text: ' \n0', width: 0.6, height: 0.16, size: 0.045, border: C.mint, align: 'right' });
    this.KEYS.forEach(function (row, r) {
      row.forEach(function (k, c) {
        var wide = r === 4, w = wide ? 0.29 : 0.135, x = wide ? (c === 0 ? -0.15 : 0.15) : (c - 1.5) * 0.15;
        var col = k === '=' ? C.mint : (Calc.OPS[k] ? C.cyan : (k === 'C' || k === '⌫') ? C.orange : '#8A9BE0');
        self.keys3d.push(button(p, x + ' ' + (0.08 - r * 0.115) + ' 0', k === 'C' ? 'ล้าง' : k === '⌫' ? 'ลบ' : k, w, 0.1,
          function () { self.press(k); }, { border: col, size: k.length > 1 ? 0.04 : 0.052 }));
      });
    });
    p.object3D.visible = false;
    this.keys3d.forEach(function (b) { b.classList.remove('clickable'); });
  },
  // ในแว่น: กด "ย้าย" สลับตำแหน่ง กลาง → ซ้าย → ขวา (ไม่ให้บังโจทย์หรือตาราง)
  SPOTS: [{ p: '0 0.86 -1.42', r: '0 0 0' }, { p: '-0.6 0.82 -1.38', r: '0 18 0' }, { p: '0.6 0.82 -1.38', r: '0 -18 0' }],
  spot: 0,
  move3d: function () {
    this.spot = (this.spot + 1) % this.SPOTS.length;
    var s = this.SPOTS[this.spot];
    this.panel3d.setAttribute('position', s.p); this.panel3d.setAttribute('rotation', s.r);
  },
  build2d: function () {
    var self = this, css = document.createElement('style');
    css.textContent = [
      '#calc2d{position:fixed;z-index:9;left:50%;bottom:16px;transform:translate(-50%,20px);width:min(92vw,300px);padding:12px;border-radius:18px;',
      'background:rgba(11,16,38,.95);border:1.5px solid rgba(60,255,160,.7);box-shadow:0 10px 40px rgba(0,0,0,.6);opacity:0;pointer-events:none;',
      'transition:opacity .2s,transform .2s;font-family:inherit;color:#fff;user-select:none;-webkit-user-select:none}',
      '#calc2d.on{opacity:1;pointer-events:auto;transform:translate(-50%,0)}',
      '#calc2d .hd{display:flex;align-items:center;gap:6px;font-size:14px;color:#9AE8FF;margin:-4px -4px 8px;padding:6px 6px 6px 10px;border-radius:10px;',
      'background:rgba(60,255,160,.08);cursor:grab;touch-action:none}',
      '#calc2d .hd:active{cursor:grabbing}',
      '#calc2d .hd span{flex:1}',
      '#calc2d .hd .grip{font-size:16px;letter-spacing:-2px;color:#6FD9B0}',
      '#calc2d .hd button{all:unset;cursor:pointer;font-size:17px;line-height:1;padding:6px 10px;border-radius:8px;color:#FFB454;background:rgba(255,255,255,.06)}',
      '#calc2d.min .kg{display:none}',
      '#calc2d.min .sc{margin-bottom:0}',
      '#calc2d.moved{transform:none !important;transition:opacity .2s}',
      '#calc2d .sc{background:rgba(0,0,0,.4);border:1px solid rgba(60,255,160,.5);border-radius:12px;padding:8px 12px;text-align:right;margin-bottom:10px}',
      '#calc2d .cx{font-size:14px;color:#A9B3DD;min-height:18px;word-break:break-all}',
      '#calc2d .cv{font-size:30px;font-weight:700;line-height:1.2;word-break:break-all}',
      '#calc2d .kg{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}',
      '#calc2d .kg button{font:inherit;font-size:21px;font-weight:700;min-height:46px;border-radius:12px;cursor:pointer;color:#fff;',
      'background:rgba(138,155,224,.14);border:1.5px solid rgba(138,155,224,.6)}',
      '#calc2d .kg button:active{transform:scale(.95)}',
      '#calc2d .kg .op{border-color:rgba(0,229,255,.8);background:rgba(0,229,255,.12)}',
      '#calc2d .kg .eq{border-color:rgba(60,255,160,.9);background:rgba(60,255,160,.18)}',
      '#calc2d .kg .fn{border-color:rgba(255,107,74,.9);background:rgba(255,107,74,.14);font-size:17px;grid-column:span 2}',
      '#pad2d .acts{grid-template-columns:repeat(auto-fit,minmax(0,1fr)) !important}',
      '#pad2d button#calc2dTg{border-color:rgba(60,255,160,.9);background:rgba(60,255,160,.12);font-size:16px}',
      'body.compact #calc2d{bottom:auto;top:8px;padding:10px}',
      'body.compact #calc2d .kg button{min-height:40px}'
    ].join('');
    document.head.appendChild(css);
    var d = document.createElement('div'); d.id = 'calc2d'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'เครื่องคิดเลข');
    var html = '<div class="hd" title="ลากตรงนี้เพื่อย้าย"><b class="grip">⋮⋮</b><span>เครื่องคิดเลข · ลากเพื่อย้าย</span>' +
      '<button type="button" data-k="m" aria-label="ย่อหรือขยาย">—</button><button type="button" data-k="x" aria-label="ปิด">✕</button></div>' +
      '<div class="sc"><div class="cx"> </div><div class="cv">0</div></div><div class="kg">';
    this.KEYS.forEach(function (row) {
      row.forEach(function (k) {
        var cls = k === '=' ? 'eq' : Calc.OPS[k] ? 'op' : (k === 'C' || k === '⌫') ? 'fn' : '';
        html += '<button type="button" class="' + cls + '" data-k="' + k + '">' + (k === 'C' ? 'ล้าง' : k === '⌫' ? 'ลบ' : k) + '</button>';
      });
    });
    d.innerHTML = html + '</div>';
    d.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      e.stopPropagation();
      if (b.dataset.k === 'x') return self.close();
      if (b.dataset.k === 'm') { var mn = d.classList.toggle('min'); b.textContent = mn ? '+' : '—'; self.clampPos(); return; }
      Sound.click(); self.press(b.dataset.k);
    });
    document.body.appendChild(d); this.dom = d;
    this.dragInit(d, d.querySelector('.hd'));
    // ปุ่มเปิดบนมือถือแนวตั้ง อยู่แถวเดียวกับ "ขอคำใบ้" ในแผงด้านล่าง
    var acts = document.querySelector('#pad2d .acts');
    if (acts) {
      var tg = document.createElement('button'); tg.id = 'calc2dTg'; tg.type = 'button'; tg.textContent = 'เครื่องคิดเลข'; tg.hidden = true;
      tg.addEventListener('click', function (e) { e.stopPropagation(); self.toggle(); });
      acts.insertBefore(tg, acts.firstChild.nextSibling); this.tg2d = tg;
    }
  },
  // ---------- ลากย้ายแผงบนจอ (จำตำแหน่งแยกแนวตั้ง/แนวนอน) ----------
  posKey: function () { return 'sq_calc_pos_' + (window.innerWidth < window.innerHeight ? 'p' : 'l'); },
  dragInit: function (d, h) {
    var self = this, sx, sy, ox, oy, dragging = false;
    h.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      var r = d.getBoundingClientRect();
      dragging = true; sx = e.clientX; sy = e.clientY; ox = r.left; oy = r.top;
      d.classList.add('moved'); d.style.left = ox + 'px'; d.style.top = oy + 'px'; d.style.bottom = 'auto';
      try { h.setPointerCapture(e.pointerId); } catch (err) {}
      e.preventDefault();
    });
    h.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      self.place(ox + e.clientX - sx, oy + e.clientY - sy);
    });
    function end() {
      if (!dragging) return; dragging = false;
      try { localStorage.setItem(self.posKey(), JSON.stringify({ x: parseFloat(d.style.left), y: parseFloat(d.style.top) })); } catch (err) {}
    }
    h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    window.addEventListener('resize', function () { self.restorePos(); });
    this.restorePos();
  },
  place: function (x, y) {
    var d = this.dom, w = d.offsetWidth, hh = d.offsetHeight;
    x = Math.max(4, Math.min(window.innerWidth - w - 4, x));
    y = Math.max(4, Math.min(window.innerHeight - hh - 4, y));
    d.style.left = x + 'px'; d.style.top = y + 'px';
  },
  clampPos: function () { if (this.dom && this.dom.classList.contains('moved')) this.place(parseFloat(this.dom.style.left), parseFloat(this.dom.style.top)); },
  restorePos: function () {
    var d = this.dom, p = null;
    try { p = JSON.parse(localStorage.getItem(this.posKey()) || 'null'); } catch (e) {}
    if (p) { d.classList.add('moved'); d.style.bottom = 'auto'; this.place(p.x, p.y); }
    else { d.classList.remove('moved'); d.style.left = ''; d.style.top = ''; d.style.bottom = ''; }
  },

  install: function () {
    if (this.installed || typeof UI === 'undefined' || !UI.left || !UI.question) return false;
    this.installed = true;
    this.build3d(); this.build2d(); this.render();
    // ซ่อนปุ่มบนจอเมื่อมีแผง 3 มิติให้กดอยู่แล้ว (คอมแนวนอน) · มือถือแนวตั้งใช้ปุ่มบนจอ
    var self = this, origSet = window.setAnswerUI;
    if (typeof origSet === 'function') setAnswerUI = window.setAnswerUI = function (m) { origSet(m); self.sync(); };
    if (window.Logger && Logger.add) {
      var origAdd = Logger.add;
      Logger.add = function (ev) {
        if (ev && typeof ev.level === 'number') { var n = self.usesNow(); if (n) ev.question = (ev.question || '') + ';calc=' + n; }
        return origAdd.call(Logger, ev);
      };
    }
    setInterval(function () {
      self.sync();
      var compact = !!(window.SQ && SQ.compact && !SQ.inXR);
      document.body.classList.toggle('compact', compact);
    }, 300);
    return true;
  }
};
(function wait() { if (!Calc.install()) setTimeout(wait, 300); })();
