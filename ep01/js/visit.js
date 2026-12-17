/* STEAM QUEST · visit.js — ทางเข้าสำหรับครูและผู้สนใจทั่วไป + สถิติการเผยแพร่ (ไฟล์กลาง: hub/visit.js → คัดลอกไป epXX/js/visit.js)
 * - ผู้สนใจเลือกบทบาทครั้งเดียว แล้วเล่นได้ทุกตอนที่เปิดแล้ว ไม่ต้องใช้รหัส · คะแนนเป็นโหมดทดลอง ไม่ปนกับข้อมูลนักเรียน
 * - เก็บสถิติแบบไม่ระบุตัวตน: บทบาท อุปกรณ์ จังหวัดโดยประมาณ (จาก /api/geo ของ Cloudflare) ตอนที่เล่น เข้า VR หรือไม่ เวลาเล่น
 *   ไม่เก็บชื่อ ไม่เก็บ IP · ส่งไปแท็บ "ผู้ใช้ทั่วไป" ของชีต (Code.gs v3.2.0 ขึ้นไป)
 * - โหลดหลัง unlock.js และ picker.js
 */
'use strict';

var SQVisit = (function () {
  var KEY = 'sq_visitor', KEEP = 90 * 864e5;
  var ROLES = [['teacher', '👩‍🏫', 'ครู'], ['admin', '🏫', 'ผู้บริหาร'], ['student_ext', '🎒', 'นักเรียน/นักศึกษา โรงเรียนอื่น'],
    ['parent', '👨‍👩‍👧', 'ผู้ปกครอง'], ['other', '🙂', 'บุคคลทั่วไป']];
  var NOTE = 'เว็บไซต์นี้เก็บสถิติการใช้งานแบบไม่ระบุตัวตน (บทบาท อุปกรณ์ และจังหวัดโดยประมาณ) เพื่อพัฒนาและรายงานการเผยแพร่สื่อการเรียนรู้ ไม่เก็บชื่อหรือข้อมูลส่วนตัว';
  var t0 = Date.now(), geo = null, geoWait = [], sentKeys = {};

  function $(id) { return document.getElementById(id); }
  // โหมดผู้สนใจเก็บใน sessionStorage (หมดเมื่อปิดแท็บ) — แว่นในห้องเรียนใช้ร่วมกัน ถ้าเก็บถาวร
  // นักเรียนคนถัดไปจะติดโหมดผู้สนใจและผลไม่ถูกบันทึก · เลขผู้สนใจ (ไม่ระบุตัวตน) เก็บถาวรเพื่อนับคนซ้ำ
  var IDKEY = 'sq_visitor_id';
  function vid() {
    try { var i = localStorage.getItem(IDKEY); if (!i) { i = 'v' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); localStorage.setItem(IDKEY, i); } return i; }
    catch (e) { return 'v' + Date.now().toString(36); }
  }
  function get() {
    try { var v = JSON.parse(sessionStorage.getItem(KEY) || 'null'); return v && v.role && Date.now() - v.t < KEEP ? (v.id = vid(), v) : null; }
    catch (e) { return null; }
  }
  function set(role) {
    var v = { id: vid(), role: role, t: Date.now() };
    try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch (e) {}
    return v;
  }
  function clear() { try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch (e) {} }
  try { localStorage.removeItem(KEY); } catch (e) {}   // ล้างค่าแบบถาวรจากเวอร์ชันก่อน
  function roleName(r) { for (var i = 0; i < ROLES.length; i++) if (ROLES[i][0] === r) return ROLES[i][2]; return r || ''; }

  // ---------- อุปกรณ์ (อ่านจากเบราว์เซอร์ ไม่ต้องถาม) ----------
  function device() {
    var ua = navigator.userAgent || '', touch = (navigator.maxTouchPoints || 0) > 1;
    var type = /OculusBrowser|Quest|Pico|Wolvic/i.test(ua) ? 'แว่น VR'
      : /iPad|Tablet/i.test(ua) || (/Macintosh/.test(ua) && touch) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ? 'แท็บเล็ต'
      : /Mobi|iPhone|Android/i.test(ua) ? 'มือถือ' : 'คอมพิวเตอร์';
    var os = /Quest|OculusBrowser/i.test(ua) ? 'Meta Quest' : /Windows/i.test(ua) ? 'Windows' : /iPhone|iPad/i.test(ua) || (/Macintosh/.test(ua) && touch) ? 'iOS/iPadOS'
      : /Android/i.test(ua) ? 'Android' : /CrOS/i.test(ua) ? 'ChromeOS' : /Mac OS X/i.test(ua) ? 'macOS' : /Linux/i.test(ua) ? 'Linux' : 'อื่น ๆ';
    var br = /OculusBrowser/i.test(ua) ? 'Meta Quest Browser' : /Edg\//.test(ua) ? 'Edge' : /SamsungBrowser/.test(ua) ? 'Samsung Internet'
      : /Line\//.test(ua) ? 'LINE' : /FBAN|FBAV/.test(ua) ? 'Facebook' : /Firefox|FxiOS/.test(ua) ? 'Firefox'
      : /Chrome|CriOS/.test(ua) ? 'Chrome' : /Safari/.test(ua) ? 'Safari' : 'อื่น ๆ';
    return { device_type: type, os: os, browser: br, screen: (screen.width || 0) + 'x' + (screen.height || 0) };
  }
  var vrCap = '';
  try {
    if (navigator.xr && navigator.xr.isSessionSupported) navigator.xr.isSessionSupported('immersive-vr').then(function (ok) { vrCap = ok ? 'ได้' : 'ไม่ได้'; }).catch(function () { vrCap = 'ไม่ได้'; });
    else vrCap = 'ไม่ได้';
  } catch (e) { vrCap = 'ไม่ได้'; }

  // ---------- จังหวัดโดยประมาณ (Cloudflare) ----------
  function withGeo(cb) {
    if (geo) return cb(geo);
    geoWait.push(cb); if (geoWait.length > 1) return;
    var done = function (g) { geo = g || {}; var w = geoWait; geoWait = []; w.forEach(function (f) { f(geo); }); };
    try {
      var c = JSON.parse(sessionStorage.getItem('sq_geo') || 'null'); if (c) return done(c);
    } catch (e) {}
    var timer = setTimeout(function () { done({}); }, 4000);
    fetch('/api/geo', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) {
      clearTimeout(timer); var g = { country: j.country || '', region: j.region || '', city: j.city || '' };
      try { sessionStorage.setItem('sq_geo', JSON.stringify(g)); } catch (e) {}
      if (!geo) done(g);
    }).catch(function () { clearTimeout(timer); if (!geo) done({}); });
  }

  // ---------- ส่งสถิติ ----------
  function url() {
    if (typeof CFG !== 'undefined' && CFG && CFG.APPS_SCRIPT_URL !== undefined) return CFG.APPS_SCRIPT_URL;
    return typeof SQUnlock !== 'undefined' ? SQUnlock.URL : '';
  }
  function epId() { return typeof CFG !== 'undefined' && CFG && CFG.EP ? CFG.EP : ''; }
  function build(event, extra) {
    var v = get(); if (!v) return null;
    var d = device(), g = geo || {};
    return Object.assign({
      event_id: v.id + '_' + event + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5),
      visitor_id: v.id, event: event, role: v.role, ep: epId(), mode: '', vr_capable: vrCap,
      country: g.country || '', region: g.region || '', city: g.city || '',
      duration_sec: Math.round((Date.now() - t0) / 1000),
      app_version: typeof CFG !== 'undefined' && CFG ? CFG.APP_VERSION || '' : ''
    }, d, extra || {});
  }
  function send(event, extra, once) {
    if (once) { if (sentKeys[event]) return; sentKeys[event] = 1; }
    var u = url(); if (!u || !get()) return;
    withGeo(function () {
      var ev = build(event, extra); if (!ev) return;
      try { window.__sqVisitLog = (window.__sqVisitLog || []).concat([ev]); } catch (e) {}
      try {
        fetch(u, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ visit: [ev] }) }).catch(function () {});
      } catch (e) {}
    });
  }
  function beacon(event, extra) {
    var u = url(), ev = build(event, extra); if (!u || !ev) return;
    try { window.__sqVisitLog = (window.__sqVisitLog || []).concat([ev]); } catch (e) {}
    try { navigator.sendBeacon(u, new Blob([JSON.stringify({ visit: [ev] })], { type: 'text/plain;charset=utf-8' })); } catch (e) {}
  }

  // ---------- หน้าต่างเลือกบทบาท ----------
  function css() {
    if ($('sqVisitCss')) return;
    var s = document.createElement('style'); s.id = 'sqVisitCss';
    s.textContent = [
      '#visitBox{margin:0 0 22px;padding:14px 18px;border-radius:16px;border:1.5px dashed rgba(255,200,87,.55);background:rgba(255,200,87,.07);display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center;justify-content:space-between;}',
      '#visitBox .t{font-weight:700;color:#FFC857;font-size:16px}#visitBox .s{font-size:14px;opacity:.85;margin-top:2px}',
      '#visitBox button,#visitDlg button{font:inherit;cursor:pointer;border-radius:12px;padding:10px 16px;font-weight:700;border:1.5px solid #FFC857;background:transparent;color:#FFC857}',
      '#visitBox button.solid,#visitDlg button.solid{background:#FFC857;color:#14213D}',
      '#visitDlg{max-width:460px;width:calc(100% - 32px);border:0;border-radius:18px;padding:20px;background:#101A3A;color:#EAF2FF}',
      '#visitDlg::backdrop{background:rgba(0,0,0,.6)}#visitDlg h2{margin:0 0 6px;font-size:20px}#visitDlg p{margin:6px 0;font-size:14px;line-height:1.55;opacity:.9}',
      '#visitDlg .roles{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:12px 0}',
      '#visitDlg .roles button{border-color:rgba(234,242,255,.35);color:#EAF2FF;text-align:left;font-weight:600}',
      '#visitDlg .roles button.on{border-color:#FFC857;background:rgba(255,200,87,.15);color:#FFC857}',
      '#visitDlg .row{display:flex;gap:8px;justify-content:flex-end;margin-top:12px}#visitDlg .note{font-size:12.5px;opacity:.7}',
      'body.visitor .player{display:none !important}',
      'body.visitor #pick,body.visitor #btnTrial,body.visitor #lockMsg,body.visitor #hs,body.visitor label[for=hs],body.visitor div:has(>#hs){display:none !important}',
      '#visitNote{margin:10px 0 4px;padding:10px 12px;border-radius:10px;font-size:14px;line-height:1.5;border:1.5px solid #FFC857;color:#FFC857;background:rgba(0,0,0,.25)}',
      '.pdpa-note{display:block;max-width:640px;margin:10px auto 0;font-size:12px;opacity:.65;line-height:1.5}'
    ].join('\n');
    document.head.appendChild(s);
  }
  function openDialog(onDone) {
    css();
    var d = $('visitDlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'visitDlg';
      d.innerHTML = '<h2>ทดลองใช้สื่อ STEAM QUEST</h2><p>สำหรับบุคคลภายนอก เล่นได้ทุกตอนที่เปิดแล้ว ไม่ต้องใช้รหัส <b>(นักเรียนในห้องเรียน กดยกเลิก แล้วเข้าด้วยรหัสลับ)</b></p>' +
        '<p><b>คุณคือ...</b></p><div class="roles">' + ROLES.map(function (r) { return '<button type="button" data-r="' + r[0] + '">' + r[1] + ' ' + r[2] + '</button>'; }).join('') + '</div>' +
        '<p class="note">' + NOTE + '</p><div class="row"><button type="button" data-x="cancel">ยกเลิก</button><button type="button" class="solid" data-x="go" disabled>เริ่มใช้งาน</button></div>';
      document.body.appendChild(d);
      var pick = '';
      d.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.r) {
          pick = b.dataset.r;
          [].forEach.call(d.querySelectorAll('.roles button'), function (x) { x.classList.toggle('on', x === b); });
          d.querySelector('[data-x=go]').disabled = false;
        } else if (b.dataset.x === 'cancel') d.close();
        else if (b.dataset.x === 'go' && pick) { set(pick); d.close(); send('register'); if (d._done) d._done(); }
      });
    }
    var cur = get(); d._done = onDone;
    if (cur) [].forEach.call(d.querySelectorAll('.roles button'), function (x) { x.classList.toggle('on', x.dataset.r === cur.role); });
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  }

  // ---------- หน้าแรก ----------
  function hub() {
    css();
    var wrap = document.querySelector('.wrap'), player = document.querySelector('.player');
    if (!wrap || !player) return;
    var box = document.createElement('section'); box.id = 'visitBox'; box.setAttribute('aria-label', 'สำหรับครูและผู้สนใจ');
    wrap.insertBefore(box, player.nextSibling);
    function paint() {
      var v = get();
      document.body.classList.toggle('visitor', !!v);
      box.innerHTML = v
        ? '<div><div class="t">โหมดผู้สนใจ · ' + roleName(v.role) + '</div><div class="s">เล่นได้ทุกตอนที่เปิดแล้ว คะแนนไม่ถูกบันทึกเป็นข้อมูลนักเรียน</div></div>' +
          '<div><button type="button" data-a="role">เปลี่ยนบทบาท</button> <button type="button" data-a="out">ออก (ฉันเป็นนักเรียน)</button></div>'
        : '<div><div class="t">ครูและผู้สนใจทั่วไป (บุคคลภายนอก)</div><div class="s">ทดลองใช้ได้ทุกตอนทันที ไม่ต้องใช้รหัส · นักเรียนในห้องเรียน ให้เข้าด้วยห้อง เลขที่ และรหัสลับด้านบน</div></div>' +
          '<div><button type="button" class="solid" data-a="in">ทดลองใช้สื่อ →</button></div>';
      if (typeof window.render === 'function') try { window.render(false); } catch (e) {}
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.a === 'out') { clear(); paint(); return; }
      openDialog(paint);
    });
    var foot = document.querySelector('footer');
    if (foot && !foot.querySelector('.pdpa-note')) { var n = document.createElement('small'); n.className = 'pdpa-note'; n.textContent = NOTE; foot.appendChild(n); }
    paint();
    if (get()) send('hub_view', null, true);
  }

  // ---------- หน้า EP ----------
  function ep() {
    css();
    if (!get()) return;
    document.body.classList.add('visitor');
    var card = document.querySelector('#overlay .card');
    if (card && !$('visitNote')) {
      var p = document.createElement('p'); p.id = 'visitNote';
      p.textContent = 'โหมดผู้สนใจ (' + roleName(get().role) + '): ไม่ต้องใช้รหัส กดเริ่มได้เลย คะแนนเป็นโหมดทดลอง ไม่ปนกับข้อมูลนักเรียน ';
      var out = document.createElement('button'); out.type = 'button'; out.textContent = 'ฉันเป็นนักเรียน (เข้าด้วยรหัส)';
      out.style.cssText = 'margin-top:8px;display:block;width:100%;padding:10px;border-radius:10px;border:1.5px solid #FFC857;background:transparent;color:#FFC857;font:inherit;font-weight:700;cursor:pointer';
      out.onclick = function () { clear(); location.reload(); };
      p.appendChild(out);
      var first = $('btnVR') || $('btn2D'); card.insertBefore(p, first);
    }
    var ob = window.begin, started = false;
    window.begin = function (mode, trial) {
      if (!get()) return ob.apply(this, arguments);
      if (!started) { started = true; t0 = Date.now(); send('start', { mode: mode === 'vr' ? 'VR' : 'จอ' }); }
      return ob.call(this, mode, true);
    };
    var sc = document.querySelector('a-scene');
    if (sc) sc.addEventListener('enter-vr', function () { send('enter_vr', { mode: 'VR' }, true); });
    setInterval(function () {
      if (window.S && S.mode === 'result' && S.started) send('finish', { mode: window.SQ && SQ.inXR ? 'VR' : 'จอ' }, true);
    }, 2000);
    addEventListener('pagehide', function () { if (started) beacon('leave', { mode: window.SQ && SQ.inXR ? 'VR' : 'จอ' }); });
    send('open_ep', null, true);
  }

  // ผู้สนใจเปิดได้ทุกตอนที่พร้อมแล้ว (ระบบล็อกตอนใช้กับนักเรียนเท่านั้น)
  if (typeof SQUnlock !== 'undefined' && !SQUnlock._visit) {
    var ol = SQUnlock.openLocal;
    SQUnlock.openLocal = function (sid, e) { return get() ? true : ol.apply(this, arguments); };
    SQUnlock._visit = true;
  }

  function boot() {
    var isEP = typeof CFG !== 'undefined' && typeof window.begin === 'function';
    if (isEP) ep(); else hub();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);

  return { get: get, set: set, clear: clear, device: device, send: send, open: openDialog, roles: ROLES };
})();
