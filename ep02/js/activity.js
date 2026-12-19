/* STEAM QUEST · activity.js — สัญญาณการใช้งานสำหรับหน้ามอนิเตอร์ของครู
 * ส่งทุก 30 วินาทีขณะเปิดสื่ออยู่ และส่งทันทีเมื่อออกจากหน้าสื่อ/กลับเข้ามา
 * เฉพาะนักเรียนที่เข้าด้วยรหัส (ไม่ส่งในโหมดทดลองหรือโหมดผู้สนใจ) · ไม่เก็บข้อมูลส่วนตัว
 */
(function () {
  'use strict';
  var BEAT_MS = 30000;
  var A = {
    sid: null, sess: null, seq: 0, last: '', lastLevel: '', lastAt: 0,
    act: 0, hid: 0, mark: Date.now(), vis: true, timer: null
  };

  function on() {
    try {
      if (!window.CFG || !CFG.APPS_SCRIPT_URL || !window.S || !S.sid || S.trial) return false;
      if (window.SQVisit && SQVisit.get && SQVisit.get()) return false;
      return true;
    } catch (e) { return false; }
  }
  function tick() {                       // สะสมเวลาที่อยู่ในสื่อ / ออกไป
    var now = Date.now(), d = Math.max(0, Math.min(now - A.mark, 120000)) / 1000;
    if (A.vis) A.act += d; else A.hid += d;
    A.mark = now;
  }
  function state() {
    if (!A.vis) return 'hidden';
    try { if (window.SQ && SQ.inXR) return 'vr'; } catch (e) {}
    return 'active';
  }
  function payload(ev) {
    tick();
    var room = '', no = '';
    try { var m = String(S.sid).split('-'); room = m[0]; no = m[1] || ''; } catch (e) {}
    return {
      sid: S.sid, room: room, no: no, ep: CFG.EP, sess: A.sess, seq: ++A.seq, ev: ev, state: state(),
      level: A.lastLevel, level_at: A.lastAt, mode: (window.S && S.mode) || '',
      act_s: Math.round(A.act), hid_s: Math.round(A.hid), hs: (window.S && S.hs) || '',
      device: (window.SQ && SQ.inXR) ? 'VR_QUEST' : 'WEB_2D', v: CFG.APP_VERSION || '', t: Date.now()
    };
  }
  function send(ev, beacon) {
    if (!on()) return;
    if (A.sid !== S.sid) { A.sid = S.sid; A.sess = S.sid + '_' + CFG.EP + '_' + Date.now().toString(36); A.seq = 0; A.act = 0; A.hid = 0; A.mark = Date.now(); }
    var body = JSON.stringify({ live: [payload(ev)] });
    if (beacon && navigator.sendBeacon) {
      try { if (navigator.sendBeacon(CFG.APPS_SCRIPT_URL, new Blob([body], { type: 'text/plain;charset=utf-8' }))) return; } catch (e) {}
    }
    try { fetch(CFG.APPS_SCRIPT_URL, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body }).catch(function () {}); } catch (e) {}
  }
  function later() { clearTimeout(A.timer); A.timer = setTimeout(beat, BEAT_MS + Math.random() * 4000); }
  function beat() { later(); if (A.vis) send('beat'); }

  // จับขั้นที่ทำล่าสุดจากบันทึกคะแนน (PRE-1…, 1…6, POST-…, END)
  var hook = setInterval(function () {
    if (!window.Logger || !Logger.add || Logger.add._act) return;
    var orig = Logger.add;
    Logger.add = function (ev) {
      try { if (ev && ev.level !== undefined && ev.level !== '') { A.lastLevel = String(ev.level); A.lastAt = Date.now(); } } catch (e) {}
      var r = orig.apply(this, arguments);
      if (ev && /^(PRE|POST|END|REM)$/.test(String(ev.level))) send('step');
      return r;
    };
    Logger.add._act = true;
  }, 500);

  // ใช้สถานะจาก picker.js (รู้ว่าอยู่ใน VR) · ไม่มี picker → ใช้การซ่อนหน้าเว็บตามปกติ
  function onPresence(awayNow) {
    tick();
    var vis = !awayNow; if (vis === A.vis) return;
    A.vis = vis;
    send(vis ? 'back' : 'away', !vis);
    if (vis) later();
  }
  window.addEventListener('sq-presence', function (e) { onPresence(e.detail.away); });
  document.addEventListener('visibilitychange', function () { if (!window.SQPresence) onPresence(document.hidden); });
  window.addEventListener('pagehide', function () { tick(); A.vis = false; send('close', true); });

  // เริ่มเมื่อนักเรียนกดเริ่ม (S.sid ถูกตั้งใน begin)
  var start = setInterval(function () {
    if (on() && A.sid !== S.sid) { send('start'); later(); }
  }, 2000);

  window.SQActivity = { _a: A, send: send, stop: function () { clearInterval(start); clearInterval(hook); clearTimeout(A.timer); } };
})();
