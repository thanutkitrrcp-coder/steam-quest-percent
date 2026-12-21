/* STEAM QUEST · challenge.js — ภารกิจท้าทายตัวเอง (หลังจบตอน มีเวลาเหลือ)
 * เมื่อเล่นจบตอน (ทำแบบทดสอบหลังเรียนและแบบประเมินแล้ว) นักเรียนเลือกได้ 2 ทาง:
 *   ⭐ ท้าทายตัวเอง: เล่น 6 ด่านอีกรอบ ไม่มีคำใบ้ ไม่มีเครื่องคิดเลข จับเวลา สะสมดาว (ด่านละ 0–3 ดวง)
 *   🤝 อาสาช่วยเพื่อน (help.js)
 * ดาว: ถูกครั้งแรกภายใน 40 วินาที = 3 · ถูกครั้งแรก = 2 · ถูกหลังตอบผิด = 1 · ไม่ถูก = 0
 * บันทึกเป็น level CH-1…CH-6 และ CH-END (ไม่ปนกับคะแนนวิจัย ไม่นับเป็นการผ่านตอน) · สถิติดีที่สุดเก็บในเครื่อง
 */
(function () {
  'use strict';
  var C3 = 40, CH = null, chooseShown = false, btn = null, statusTimer = 0;
  function ready() { return typeof S !== 'undefined' && typeof restart === 'function' && typeof showResult === 'function' && window.UI && UI.btnNext && window.Logger; }
  function visitor() { try { return !!(window.SQVisit && SQVisit.get && SQVisit.get()); } catch (e) { return false; } }
  function student() { return !!(S.sid && !S.trial && S.sid !== 'TRIAL' && !visitor()); }
  function inXR() { try { return !!(window.SQ && SQ.inXR); } catch (e) { return false; } }
  function replayShown() {
    try { var t = (UI.btnNext.getAttribute('sq-text') || {}).text || ''; return S.mode === 'result' && /อีกครั้ง|ส่งต่อ/.test(t); } catch (e) { return false; }
  }
  function bestKey() { return 'sq_challenge_' + S.sid + '_' + CFG.EP; }
  function best() { try { return JSON.parse(localStorage.getItem(bestKey()) || 'null'); } catch (e) { return null; } }
  function tellX(t) { try { if (typeof say === 'function') say(t); } catch (e) {} try { if (!inXR() && typeof toast === 'function') toast(t); } catch (e) {} }
  function el(tag, css, txt) {
    var e = document.createElement(tag);
    e.style.cssText = (tag === 'button' ? 'all:unset;box-sizing:border-box;text-align:center;display:inline-block;border-radius:14px;font-family:inherit;font-weight:700;cursor:pointer;line-height:1.3;' : '') + (css || '');
    if (txt !== undefined) e.textContent = txt; return e;
  }
  function stars(n) { return '★'.repeat(n) + '☆'.repeat(Math.max(0, 3 - n)); }
  function mmss(s) { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  // ---------- เริ่ม / จบ ----------
  function start() {
    var box = document.getElementById('sqChoose'); if (box) box.remove();
    if (!student()) return;
    CH = { t0: Date.now(), lv: {}, tLv: Date.now() };
    hookOnce();
    tellX('ภารกิจท้าทาย! ไม่มีคำใบ้ ไม่มีเครื่องคิดเลข ตอบถูกครั้งแรกเร็ว ๆ ได้ 3 ดาว');
    try { Logger.add({ ep: CFG.EP, level: 'CH-START', goal_code: CFG.GOAL_CODE, question: 'challenge', answer: '', correct: '', attempts: '', hints_used: '', time_sec: '', exp: '' }); } catch (e) {}
    restart();
  }
  function finish() {
    var c = CH; CH = null;
    var total = 0, per = [];
    for (var i = 1; i <= 6; i++) { var n = c.lv[i] || 0; total += n; per.push(n); }
    var sec = (Date.now() - c.t0) / 1000, b = best(), isBest = !b || total > b.stars || (total === b.stars && sec < b.sec);
    if (isBest) try { localStorage.setItem(bestKey(), JSON.stringify({ stars: total, sec: Math.round(sec), t: Date.now() })); } catch (e) {}
    try { Logger.add({ ep: CFG.EP, level: 'CH-END', goal_code: CFG.GOAL_CODE, question: 'stars=' + total + '/18', answer: per.join(''), correct: total >= 12, attempts: '', hints_used: 0, time_sec: Math.round(sec), exp: '' }); } catch (e) {}
    restoreTools();
    showReplay(true);
    summary(total, per, sec, isBest, b);
    tellX('ภารกิจท้าทายจบแล้ว ได้ ' + total + ' ดาว จาก 18 ดวง' + (isBest ? ' สถิติใหม่!' : ''));
  }
  function summary(total, per, sec, isBest, b) {
    if (inXR()) return;
    var box = el('div', 'position:fixed;inset:0;z-index:9996;display:flex;align-items:center;justify-content:center;background:rgba(4,8,22,.75);backdrop-filter:blur(3px);padding:16px;font-family:inherit');
    var card = el('div', 'width:min(440px,100%);background:#0F1A3A;border:1.5px solid rgba(255,209,102,.6);border-radius:20px;padding:20px;color:#E8F7FF;text-align:center;box-shadow:0 0 40px rgba(255,209,102,.2)');
    card.append(el('div', 'font-size:22px;font-weight:700', '⭐ ผลภารกิจท้าทาย ' + CFG.EP),
      el('div', 'font-size:44px;font-weight:800;color:#FFD166;margin:8px 0 2px', total + ' / 18'),
      el('div', 'opacity:.8;margin-bottom:12px', 'ใช้เวลา ' + mmss(sec) + (isBest ? ' · 🏆 สถิติใหม่ของฉัน!' : b ? ' · สถิติดีที่สุด ' + b.stars + ' ดาว' : '')));
    var grid = el('div', 'display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px');
    per.forEach(function (n, i) { grid.appendChild(el('div', 'background:rgba(255,255,255,.06);border-radius:10px;padding:6px', 'ด่าน ' + (i + 1) + '\n')).appendChild(el('div', 'color:#FFD166;font-size:18px;letter-spacing:2px', stars(n))); });
    card.appendChild(grid);
    var again = el('button', 'display:block;width:100%;padding:13px;font-size:16px;background:#FFD166;color:#2A1C00', 'ท้าทายอีกครั้ง ⭐'); again.type = 'button';
    again.onclick = function () { box.remove(); start(); };
    var close = el('button', 'display:block;width:100%;margin-top:8px;padding:11px;font-size:15px;background:transparent;color:#BFF6FF;border:1.5px solid rgba(0,229,255,.4)', 'ปิด (อาสาช่วยเพื่อนได้ที่ปุ่ม 🤝)'); close.type = 'button';
    close.onclick = function () { box.remove(); };
    card.append(again, close); box.appendChild(card); document.body.appendChild(box);
  }

  // ---------- ระหว่างท้าทาย ----------
  var hooked = false;
  function hookOnce() {
    if (hooked) return; hooked = true;
    var oLog = Logger.add;
    Logger.add = function (ev) {
      if (CH && ev && /^\d+$/.test(String(ev.level))) {
        var lv = +ev.level, ok = ev.correct === true || String(ev.correct).toUpperCase() === 'TRUE';
        var tries = +ev.attempts || 1, hints = +ev.hints_used || 0, t = +ev.time_sec || (Date.now() - CH.tLv) / 1000;
        if (ok) CH.lv[lv] = Math.max(CH.lv[lv] || 0, tries > 1 || hints ? 1 : t <= C3 ? 3 : 2);
        else if (CH.lv[lv] === undefined) CH.lv[lv] = 0;
        ev = Object.assign({}, ev, { level: 'CH-' + lv });
      } else if (CH && ev && String(ev.level) === 'END') return;   // จบรอบท้าทาย: บันทึก CH-END เองใน finish()
      return oLog.call(this, ev);
    };
    var oSR = window.showResult;
    window.showResult = showResult = function () { if (CH) return finish(); return oSR.apply(this, arguments); };
    var oSL = window.startLevel;
    if (typeof oSL === 'function') window.startLevel = startLevel = function (i) { if (CH) CH.tLv = Date.now(); return oSL.apply(this, arguments); };
  }
  // ไม่มีคำใบ้ / เครื่องคิดเลข ระหว่างท้าทาย + แสดงเวลา
  function enforce() {
    if (!CH) return;
    try { if (UI.btnHint && UI.btnHint.object3D.visible) { show(UI.btnHint, false); if (typeof syncPad2D === 'function') syncPad2D(); } } catch (e) {}
    try { var h = document.querySelector('#pad2d [data-k="hint"]'); if (h) h.hidden = true; } catch (e) {}
    try { if (window.Calc) { if (Calc.open) Calc.close(); if (Calc.tg3d && Calc.tg3d.object3D.visible) show(Calc.tg3d, false); var tg = document.getElementById('calc2dTg'); if (tg) tg.hidden = true; } } catch (e) {}
    if (Date.now() - statusTimer > 1000 && S.mode === 'level') {
      statusTimer = Date.now();
      var got = 0; for (var k in CH.lv) got += CH.lv[k];
      try { setText(UI.status, '⭐ ภารกิจท้าทาย · ด่าน ' + (S.li + 1) + '/6\n⏱ ' + mmss((Date.now() - CH.tLv) / 1000) + ' · ดาวสะสม ' + got); } catch (e) {}
    }
  }
  function restoreTools() {
    try { if (window.Calc && Calc.tg3d) show(Calc.tg3d, true); if (typeof Calc !== 'undefined' && Calc.sync) Calc.sync(); } catch (e) {}
    try { if (typeof refreshStatus === 'function') refreshStatus(); } catch (e) {}
  }

  // ---------- ทางเลือกหลังจบตอน ----------
  function choose() {
    if (inXR() || document.getElementById('sqChoose') || document.getElementById('sqResume')) return;
    var box = el('div', 'position:fixed;inset:0;z-index:9995;display:flex;align-items:center;justify-content:center;background:rgba(4,8,22,.72);backdrop-filter:blur(3px);padding:16px;font-family:inherit');
    box.id = 'sqChoose';
    var card = el('div', 'width:min(460px,100%);background:#0F1A3A;border:1.5px solid rgba(0,229,255,.55);border-radius:20px;padding:22px 20px;color:#E8F7FF;text-align:center');
    card.append(el('div', 'font-size:22px;font-weight:700;margin-bottom:4px', 'ภารกิจสำเร็จ! 🎉'), el('div', 'opacity:.8;margin-bottom:16px;line-height:1.6', 'ยังมีเวลาเหลือ เลือกได้ว่าจะทำอะไรต่อ'));
    var b = best();
    var c1 = el('button', 'display:block;width:100%;padding:14px;font-size:17px;background:#FFD166;color:#2A1C00;margin-bottom:10px', '⭐ ท้าทายตัวเอง'); c1.type = 'button';
    c1.appendChild(el('div', 'font-size:13px;font-weight:500;opacity:.85;margin-top:2px', 'ไม่มีคำใบ้ ไม่มีเครื่องคิดเลข จับเวลา สะสมดาว' + (b ? ' · สถิติ ' + b.stars + '/18' : '')));
    c1.onclick = start;
    var c2 = el('button', 'display:block;width:100%;padding:14px;font-size:17px;background:#3CFFA0;color:#06261A;margin-bottom:10px', '🤝 อาสาช่วยเพื่อน'); c2.type = 'button';
    c2.appendChild(el('div', 'font-size:13px;font-weight:500;opacity:.85;margin-top:2px', 'ไปช่วยเพื่อนที่กดขอความช่วยเหลือ'));
    c2.onclick = function () { box.remove(); try { if (window.SQHelp) SQHelp.open(); } catch (e) {} };
    var c3 = el('button', 'display:block;width:100%;padding:11px;font-size:15px;background:transparent;color:#BFF6FF;border:1.5px solid rgba(0,229,255,.4)', 'ปิด'); c3.type = 'button';
    c3.onclick = function () { box.remove(); };
    card.append(c1, c2, c3); box.appendChild(card); document.body.appendChild(box);
  }
  function padButton() {
    var on = !CH && student() && replayShown() && !inXR();
    if (on && !btn) {
      var pad = document.querySelector('#pad2d .acts');
      if (!pad) return;
      btn = document.createElement('button'); btn.type = 'button'; btn.textContent = '⭐ ท้าทายตัวเอง';
      btn.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:700;border-color:#FFD166;color:#FFE7A8;background:rgba(255,209,102,.14)';
      btn.onclick = start; pad.parentNode.insertBefore(btn, pad.nextSibling);
    }
    if (btn) btn.hidden = !on;
    if (on && !chooseShown) { chooseShown = true; setTimeout(choose, 1200); }
  }
  function boot() {
    if (!ready()) return setTimeout(boot, 400);
    setInterval(function () { enforce(); padButton(); }, 300);
  }
  boot();
  window.SQChallenge = { start: start, get active() { return !!CH; }, _ch: function () { return CH; } };
})();
