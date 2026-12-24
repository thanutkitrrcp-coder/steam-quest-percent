// เข้าเกมด้วยบัตรนักสำรวจ (ไฟล์กลาง: hub/picker.js → ใช้ที่หน้าแรก และคัดลอกไป epXX/js/picker.js)
// 1) แตะเลือกห้อง  2) แตะเลขที่  3) พิมพ์รหัสลับ 4 หลักจากบัตร → ขึ้นสัญลักษณ์ประจำตัว (เช่น 🦊) แทนชื่อ
// ความเป็นส่วนตัว: เว็บไม่มีชื่อ ไม่มีรายชื่อ ไม่มีรหัส · ชีตของครูตรวจรหัสทีละครั้ง ตอบแค่ ถูก/ผิด + สัญลักษณ์
// - ผิด 5 ครั้ง ชีตล็อกเลขที่นั้น 10 นาที (กันเดารหัสเพื่อน)
// - ต่อชีตไม่ได้: ยังเล่นได้ แต่บันทึกว่า "ยังไม่ยืนยันรหัส" ให้ครูเห็น · รหัสครูใช้แทนรหัสนักเรียนได้
// - ยืนยันแล้วจำไว้เฉพาะแท็บนี้ (sessionStorage): ปิดหน้าเว็บ = ออกจากระบบทันที · เปลี่ยนไปตอนอื่นในแท็บเดิมไม่ต้องใส่รหัสใหม่
// - บังคับออกจากระบบ: (1) เล่นจบตอน (2) ออกจากหน้าสื่อ/ถอดแว่นนานเกิน 5 นาที · มีปุ่ม "ไม่ใช่ฉัน / เปลี่ยนคน"
// - ช่อง #room / #no เดิมยังอยู่ (ซ่อนไว้) โค้ดเกมเดิมอ่านค่าจากช่องนี้เหมือนเดิม
(function () {
  'use strict';
  // ห้องและจำนวนคน (ปีการศึกษา 2569) แก้ได้เมื่อเปลี่ยนปี · 599 = ผู้ทดสอบระบบ (ไม่นับในผลวิจัย)
  var ROOMS = [['501', 'ป.5/1', 25], ['502', 'ป.5/2', 28], ['503', 'ป.5/3', 33], ['599', 'ทดสอบ', 10]];
  var KEEP_MS = 3 * 3600e3, TIMEOUT = 7000;   // รหัสครูตรวจที่เซิร์ฟเวอร์เท่านั้น (ไม่มีในโค้ดหน้าเว็บ)

  function $(id) { return document.getElementById(id); }
  function url() {
    if (typeof CFG !== 'undefined' && CFG && CFG.APPS_SCRIPT_URL !== undefined) return CFG.APPS_SCRIPT_URL;
    return window.SQUnlock && SQUnlock.URL || '';
  }
  var ST = (function () { try { sessionStorage.setItem('_sq', '1'); sessionStorage.removeItem('_sq'); return sessionStorage; } catch (e) { return localStorage; } })();
  try { if (ST !== localStorage) { localStorage.removeItem('sq_who'); localStorage.removeItem('sq_login_t'); } } catch (e) {}   // ล้างการจำแบบถาวรของเวอร์ชันก่อน
  var AWAY_LOGOUT_MS = 5 * 60e3;
  function load() { try { var w = JSON.parse(ST.getItem('sq_who') || 'null'); return w && Date.now() - w.t < KEEP_MS ? w : null; } catch (e) { return null; } }
  function clearWho() { try { ST.removeItem('sq_who'); ST.removeItem('sq_login_t'); localStorage.removeItem('sq_who'); localStorage.removeItem('sq_login_t'); } catch (e) {} }
  function save(w) {
    try { ST.setItem('sq_who', JSON.stringify(w)); ST.setItem('sq_login_t', String(w.t)); } catch (e) {}
    try { if (window.SQVisit) SQVisit.clear(); } catch (e) {}   // นักเรียนเข้าระบบ → ออกจากโหมดผู้สนใจในเครื่องนี้
  }
  function info(r) { for (var i = 0; i < ROOMS.length; i++) if (ROOMS[i][0] === r) return ROOMS[i]; return null; }
  function label(r, n) { var ri = info(r); return (ri ? ri[1] : 'ห้อง ' + r) + ' เลขที่ ' + (+n); }

  function boot() {
    var room = $('room'), no = $('no'); if (!room || !no || $('pick')) return;
    var css = document.createElement('style');
    css.textContent = [
      '#pick{margin:6px 0 4px;text-align:left;}',
      '#pick .pl{font-size:14px;margin:8px 0 6px;opacity:.9;}',
      '#pick .rooms{display:grid;grid-template-columns:repeat(' + ROOMS.length + ',1fr);gap:8px;}',
      '#pick .nums{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:6px;}',
      '#pick button{margin:0;min-height:46px;padding:4px;border-radius:12px;font:inherit;font-weight:700;font-size:18px;cursor:pointer;width:auto;',
      ' color:#E8F7FF;background:rgba(0,229,255,.08);border:1.5px solid rgba(0,229,255,.45);-webkit-tap-highlight-color:transparent;}',
      '#pick .rooms button{font-size:16px;}',
      '#pick .rooms button[data-r="599"]{border-style:dashed;opacity:.8;}',
      '#pick button.on{background:#00E5FF;color:#0B1026;border-color:#00E5FF;box-shadow:0 0 14px rgba(0,229,255,.6);}',
      '#pick button:active{transform:scale(.96);}',
      '#pick .pin{display:none;}',
      '#pick.step-pin .pin{display:block;} #pick.step-pin .rooms,#pick.step-pin .nums,#pick.step-pin .pl.p12{display:none;}',
      '#pick .dots{display:flex;justify-content:center;gap:14px;margin:6px 0 10px;}',
      '#pick .dots i{width:18px;height:18px;border-radius:50%;border:2px solid #00E5FF;display:block;}',
      '#pick .dots i.f{background:#00E5FF;box-shadow:0 0 10px rgba(0,229,255,.7);}',
      '#pick .pad{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;max-width:300px;margin:0 auto;}',
      '#pick .pad .del{border-color:rgba(255,107,74,.9);background:rgba(255,107,74,.14);font-size:16px;}',
      '#pick .pad .back{border-color:rgba(159,179,232,.6);background:transparent;font-size:15px;}',
      '#pick .msg{min-height:22px;text-align:center;font-size:14px;margin-top:8px;color:#FFB4A8;}',
      '#pick .sum{margin:12px 0 2px;padding:10px 12px;border-radius:12px;text-align:center;font-weight:700;font-size:20px;',
      ' border:1.5px dashed rgba(255,209,102,.7);color:#FFD166;background:rgba(255,209,102,.06);}',
      '#pick .sum .ic{font-size:30px;vertical-align:middle;margin-right:6px;}',
      '#pick .sum.ok{border-style:solid;border-color:#3CFFA0;color:#3CFFA0;background:rgba(60,255,160,.08);}',
      '#pick .sum.warn{border-style:solid;border-color:#FFD166;color:#FFD166;}',
      '#pick .links{display:flex;justify-content:space-between;gap:10px;margin-top:8px;font-size:13px;color:#9FB3E8;}',
      '#pick .links span{cursor:pointer;text-decoration:underline;}',
      '#pick.done .rooms,#pick.done .nums,#pick.done .pl,#pick.done .pin{display:none;}',
      '#pick:not(.done) .out{display:none;}',
      '#pick.typing .rooms,#pick.typing .nums,#pick.typing .pl.p12{display:none;}',
      '#overlay{overflow-y:auto;align-items:flex-start !important;} #overlay .card{margin:auto 0;}',
      '.player #pick{flex-basis:100%;margin:0;} .player #pick .sum{font-size:18px;}'
    ].join('\n');
    document.head.appendChild(css);

    var wrapR = room.parentNode, wrapN = no.parentNode, host = wrapR.parentNode;
    var p = document.createElement('div'); p.id = 'pick';
    p.innerHTML = '<div class="pl p12">1. แตะเลือกห้อง</div><div class="rooms"></div>' +
      '<div class="pl p12">2. แตะเลขที่ของตัวเอง</div><div class="nums"></div>' +
      '<div class="pin"><div class="pl">3. พิมพ์รหัสลับ 4 หลักจากบัตรนักสำรวจ</div><div class="dots"><i></i><i></i><i></i><i></i></div>' +
      '<div class="pad"></div><div class="msg"></div></div>' +
      '<div class="sum"></div>' +
      '<div class="links"><span class="out" role="button" tabindex="0">ไม่ใช่ฉัน / เปลี่ยนคน</span><span class="man" role="button" tabindex="0">ห้องอื่น / พิมพ์เอง</span></div>';
    if (host.tagName === 'FORM') host.insertBefore(p, host.firstChild); else host.parentNode.insertBefore(p, host);
    var rooms = p.querySelector('.rooms'), nums = p.querySelector('.nums'), pad = p.querySelector('.pad'), dots = p.querySelectorAll('.dots i');
    var msg = p.querySelector('.msg'), sum = p.querySelector('.sum'), man = p.querySelector('.man'), out = p.querySelector('.out');
    ROOMS.forEach(function (r) { var b = document.createElement('button'); b.type = 'button'; b.dataset.r = r[0]; b.textContent = r[1]; rooms.appendChild(b); });
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'back', '0', 'del'].forEach(function (k) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.k = k;
      b.textContent = k === 'del' ? 'ลบ' : k === 'back' ? '← เลขที่' : k; if (k === 'del' || k === 'back') b.className = k; pad.appendChild(b);
    });

    var who = load(), pin = '', busy = false, typing = false;
    // ค่าเดิมจากเกม: ห้องจำไว้เสมอ · เลขที่ใช้ได้เฉพาะเมื่อยืนยันรหัสแล้วภายใน 3 ชั่วโมง
    if (who) { room.value = who.room; no.value = ('0' + who.no).slice(-2); } else no.value = '';
    function sid() { var r = room.value.trim(), n = no.value.trim(); return /^\d{3,4}$/.test(r) && /^\d{1,2}$/.test(n) && +n > 0 ? r + '-' + ('0' + n).slice(-2) : ''; }
    function ok() { var w = load(); return !!(w && w.sid === sid()); }
    function step() { return ok() ? 'done' : !room.value ? 'room' : !sid() ? 'no' : 'pin'; }
    function draw() {
      var r = room.value.trim(), n = no.value.trim(), ri = info(r), st = step(), w = load();
      p.classList.toggle('done', st === 'done'); p.classList.toggle('step-pin', st === 'pin' && !typing);
      [].forEach.call(rooms.children, function (b) { b.classList.toggle('on', b.dataset.r === r); });
      if (nums.dataset.r !== r) {
        nums.dataset.r = r; nums.innerHTML = '';
        for (var i = 1; i <= (ri ? ri[2] : 0); i++) { var b = document.createElement('button'); b.type = 'button'; b.dataset.n = i; b.textContent = i; nums.appendChild(b); }
      }
      [].forEach.call(nums.children, function (b) { b.classList.toggle('on', +b.dataset.n === +n); });
      [].forEach.call(dots, function (d, i) { d.classList.toggle('f', i < pin.length); });
      sum.className = 'sum' + (st === 'done' ? (w.v === 'offline' ? ' warn' : ' ok') : '');
      sum.innerHTML = st === 'done' ? '<span class="ic">' + (w.icon || '⭐') + '</span>ผู้เล่น: ' + label(w.room, w.no) + ' ✓' +
          (w.v === 'offline' ? '<div style="font-size:13px;font-weight:400;margin-top:4px">ต่อชีตไม่ได้ เล่นได้ แต่ยังไม่ยืนยันรหัส</div>' : '') +
          (w.v === 'teacher' ? '<div style="font-size:13px;font-weight:400;margin-top:4px">เข้าด้วยรหัสครู</div>' : '')
        : st === 'room' ? 'ยังไม่ได้เลือกห้อง' : st === 'no' ? 'ยังไม่ได้เลือกเลขที่' : label(r, n) + ' · ใส่รหัสลับ';
      man.style.display = st === 'done' ? 'none' : '';
    }
    function setVal(input, v) { input.value = v; try { input.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {} }
    function persistLogin() {
      var s = {}; try { s = JSON.parse(localStorage.getItem('sq_login') || '{}') || {}; } catch (e) {}
      s.room = room.value.trim(); s.no = no.value.trim();
      try { localStorage.setItem('sq_login', JSON.stringify(s)); } catch (e) {}
    }
    function accept(v, icon) {
      var r = room.value.trim(), n = +no.value.trim();
      save({ sid: sid(), room: r, no: n, icon: icon || '', v: v, t: Date.now() });
      persistLogin(); pin = ''; msg.textContent = ''; draw();
      if (host.tagName === 'FORM') { try { host.requestSubmit(); } catch (er) { host.dispatchEvent(new Event('submit', { cancelable: true })); } }
    }
    function verify() {
      var s = sid(), code = pin; if (!s || code.length < 4 || busy) return;
      var u = url();
      busy = true; msg.style.color = '#BFF6FF'; msg.textContent = 'กำลังตรวจรหัส...';
      var done = false, timer = setTimeout(function () { finish(null); }, TIMEOUT);
      function finish(res) {
        if (done) return; done = true; clearTimeout(timer); busy = false; msg.style.color = '';
        if (!res) { accept('offline', ''); return; }
        if (res.valid) return accept(res.teacher ? 'teacher' : 'ok', res.icon);
        pin = ''; draw();
        msg.textContent = res.locked || res.left === 0 ? 'ใส่ผิดหลายครั้ง เลขที่นี้ถูกล็อกชั่วคราว รอ 10 นาที หรือให้ครูช่วย' :
          res.error === 'no-pin' ? 'ยังไม่มีรหัสสำหรับเลขที่นี้ ให้ครูสร้างรหัสในชีตก่อน' :
          'รหัสไม่ตรง ลองอีกครั้ง ดูบัตรนักสำรวจให้ดีนะ' + (res.left !== undefined && res.left <= 2 ? ' (ใส่ผิดได้อีก ' + res.left + ' ครั้ง)' : '');
      }
      if (!u) return finish(null);
      fetch(u + '?action=verify&student=' + encodeURIComponent(s) + '&pin=' + encodeURIComponent(code), { cache: 'no-store' })
        .then(function (r) { return r.json(); }).then(function (j) { finish(j && j.ok ? j : null); })
        .catch(function () { finish(null); });
    }

    rooms.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (room.value !== b.dataset.r) setVal(no, '');
      setVal(room, b.dataset.r); pin = ''; msg.textContent = ''; draw();
    });
    nums.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      setVal(no, ('0' + b.dataset.n).slice(-2)); pin = ''; msg.textContent = ''; draw();
    });
    pad.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b || busy) return; var k = b.dataset.k;
      if (k === 'back') { setVal(no, ''); pin = ''; msg.textContent = ''; return draw(); }
      if (k === 'del') pin = pin.slice(0, -1); else if (pin.length < 4) pin += k;
      draw(); if (pin.length === 4) verify();
    });
    out.addEventListener('click', function () {
      clearWho();
      setVal(no, ''); pin = ''; msg.textContent = ''; draw();
    });
    man.addEventListener('click', function () {
      typing = !typing; p.classList.toggle('typing', typing);
      wrapR.style.display = wrapN.style.display = typing ? '' : 'none';
      man.textContent = typing ? 'กลับไปแตะเลือก' : 'ห้องอื่น / พิมพ์เอง'; draw();
    });
    room.addEventListener('input', draw); no.addEventListener('input', draw);
    wrapR.style.display = wrapN.style.display = 'none';

    // เริ่มเล่นได้เฉพาะเมื่อยืนยันตัวตนแล้ว (โหมดทดลองไม่ต้อง)
    function gate(e) {
      if (ok() || (window.SQVisit && SQVisit.get())) return;   // ผู้สนใจทั่วไปไม่ต้องใช้รหัส
      e.preventDefault(); e.stopImmediatePropagation();
      var st = step();
      msg.style.color = ''; msg.textContent = st === 'pin' ? 'ใส่รหัสลับ 4 หลักก่อนเริ่มนะ' : '';
      if (sum.animate) sum.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 300 });
      if (p.scrollIntoView) p.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    ['btn2D', 'btnVR'].forEach(function (id) { var b = $(id); if (b) b.addEventListener('click', gate, true); });
    if (host.tagName === 'FORM') host.addEventListener('submit', gate, true);

    // บันทึกการเข้าเกม 1 แถวต่อการเปิดตอน (ครูเห็นว่าใครยืนยันรหัสแล้ว / เข้าแบบออฟไลน์ / ใช้รหัสครู)
    if (typeof window.begin === 'function' && !window.begin._pick) {
      var ob = window.begin, logged = false;
      window.begin = function (mode, trial) {
        var r = ob.apply(this, arguments);
        if (!trial && !logged && window.S && S.sid && S.sid !== 'TRIAL' && window.Logger && Logger.add) {
          var w = load(); logged = true;
          Logger.add({ ep: CFG.EP, level: 'LOGIN', goal_code: CFG.GOAL_CODE, question: 'login', answer: w ? w.v : 'none',
            correct: !!(w && w.v === 'ok'), attempts: '', hints_used: '', time_sec: '', exp: '' });
        }
        return r;
      };
      window.begin._pick = true;
    }
    window.SQPicker = { redraw: draw, rooms: ROOMS, who: load, logout: function () { clearWho(); setVal(no, ''); pin = ''; draw(); } };
    draw();
    autoLogout();
  }

  // ---------- บังคับออกจากระบบ ----------
  function playing() { try { return !!(window.S && S.sid && !S.trial && S.sid !== 'TRIAL'); } catch (e) { return false; } }
  function autoLogout() {
    // (1) จบตอน: หลังแบบทดสอบหลังเรียนและแบบประเมิน ปุ่มท้ายเกมขึ้น "เล่นอีกครั้ง ↻" (จาก showReplay)
    //     → ออกจากระบบ และเปลี่ยนปุ่มให้กลับไปหน้าเข้าเกมสำหรับคนถัดไป
    var ended = false;
    function replayShown() {
      try {
        if (S.mode !== 'result' || !UI.btnNext || !UI.btnNext.object3D.visible) return false;
        var t = (UI.btnNext.getAttribute('sq-text') || {}).text || '';
        return /อีกครั้ง\s*↻/.test(t);
      } catch (e) { return false; }
    }
    setInterval(function () {
      if (ended || !playing() || !replayShown()) return;
      ended = true; clearWho();
      try {
        if (window.UI && UI.btnNext && typeof setText === 'function') {
          UI.btnNext._onClick = function () { location.reload(); };
          setText(UI.btnNext, 'ออกจากระบบแล้ว · ส่งต่อให้เพื่อน ↻');
        }
      } catch (e) {}
    }, 1000);
    // (2) ออกจากหน้าสื่อ / ถอดแว่น / จอดับ นานเกิน 5 นาที → กลับมาต้องเข้าระบบใหม่
    window.addEventListener('sq-presence', function (e) {
      if (e.detail.away || e.detail.gone < AWAY_LOGOUT_MS || !load()) return;
      clearWho();
      if (playing()) location.reload();
      else { try { window.SQPicker.logout(); } catch (er) {} }
    });
  }

  // ---------- อยู่ในสื่อหรือไม่ (รองรับ VR) ----------
  // ขณะอยู่ใน VR หน้าเว็บ 2D อาจถูกนับว่า "ซ่อน" ทั้งที่นักเรียนเล่นอยู่ จึงดูสถานะของเซสชัน VR แทน
  // away = ออกจากหน้าสื่อจริง: สลับแอป/ปิดจอ (นอก VR) หรือเซสชัน VR ถูกซ่อน (ถอดแว่น/เมนูระบบ)
  (function presence() {
    var xrHidden = false, away = null, since = Date.now();
    function inXR() { try { return !!(window.SQ && SQ.inXR); } catch (e) { return false; } }
    function calc() { return inXR() ? xrHidden : document.hidden; }
    function update() {
      var a = calc(); if (a === away) return;
      var now = Date.now(), gone = away ? now - since : 0;
      away = a; since = now;
      try { window.dispatchEvent(new CustomEvent('sq-presence', { detail: { away: a, gone: gone } })); } catch (e) {}
    }
    document.addEventListener('visibilitychange', function () { setTimeout(update, 50); });
    setInterval(function () {
      try {
        var sc = document.querySelector('a-scene'), ses = sc && sc.renderer && sc.renderer.xr && sc.renderer.xr.getSession && sc.renderer.xr.getSession();
        if (ses && !ses._sqv) {
          ses._sqv = 1;
          ses.addEventListener('visibilitychange', function () { xrHidden = ses.visibilityState === 'hidden'; update(); });
          ses.addEventListener('end', function () { xrHidden = false; setTimeout(update, 300); });
        }
      } catch (e) {}
      update();
    }, 1000);
    update();
    window.SQPresence = { away: function () { return !!away; }, since: function () { return since; } };
  })();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
