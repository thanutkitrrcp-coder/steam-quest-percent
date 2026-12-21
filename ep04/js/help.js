/* STEAM QUEST · help.js — จิตอาสาช่วยเพื่อน (ต้องใช้ Code.gs v3.5.0)
 * ผู้ขอ: ปุ่ม "✋ ขอเพื่อนช่วย" ระหว่างเล่นด่าน (บนจอเป็นปุ่มลอย · ในแว่นเป็นปุ่มใต้เพอร์ซี่)
 *        ตอบผิดด่านเดิม 3 ครั้ง เพอร์ซี่ชวนให้กดขอ · ผ่านด่านแล้วส่งผลอัตโนมัติ + ให้คะแนนเพื่อน 😀😐🙁
 * อาสาสมัคร: ปุ่ม "🤝 อาสาช่วยเพื่อน" ที่หน้าจบตอน (และหน้าแรกเมื่อเข้าระบบแล้ว)
 *        เห็นรายการเพื่อนที่ขอ (เฉพาะเลขที่ ตอน ด่าน เวลารอ) → กดไปช่วย → ช่วยเสร็จ → เขียนสะท้อน (ไม่บังคับ)
 * ไม่ทำงานในโหมดทดลอง / โหมดผู้สนใจ · ไม่มีแต้มหรืออันดับ
 */
(function () {
  'use strict';
  var H = { req: null, wrong: {}, hinted: {}, vol: false, panel: null, poll: 0, helping: null, pendingRate: null, btn: null, btn3: null, volBtn: null };
  function url() {
    try { if (typeof CFG !== 'undefined' && CFG) return CFG.APPS_SCRIPT_URL || ''; } catch (e) {}
    try { return window.SQUnlock ? SQUnlock.url() || '' : ''; } catch (e) { return ''; }
  }
  function inGame() { return typeof window.S !== 'undefined' && typeof window.begin === 'function'; }
  function visitor() { try { return !!(window.SQVisit && SQVisit.get && SQVisit.get()); } catch (e) { return false; } }
  function sid() {
    if (visitor()) return '';
    try { if (window.S && S.sid && !S.trial && S.sid !== 'TRIAL') return String(S.sid); } catch (e) {}
    try { var w = window.SQPicker && SQPicker.who && SQPicker.who(); if (w && w.sid && !inGame()) return w.sid; } catch (e) {}
    return '';
  }
  function room(s) { return String(s || '').split('-')[0]; }
  function no(s) { return +(String(s || '').split('-')[1] || 0); }
  function ep() { try { return CFG.EP; } catch (e) { return ''; } }
  function inXR() { try { return !!(window.SQ && SQ.inXR); } catch (e) { return false; } }
  function post(h) {
    var u = url(); if (!u) return Promise.resolve(null);
    return fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ help: h }) })
      .then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function queue(s) {
    var u = url(); if (!u || !s) return Promise.resolve(null);
    return fetch(u + '?action=helpq&room=' + room(s) + '&sid=' + encodeURIComponent(s), { cache: 'no-store' })
      .then(function (r) { return r.json(); }).catch(function () { return null; });
  }
  function tell(t) {
    try { if (typeof say === 'function') say(t); } catch (e) {}
    try { if (!inXR() && typeof toast === 'function') toast(t); } catch (e) {}
  }
  function el(tag, css, txt) {
    var e = document.createElement(tag);
    if (css) e.style.cssText = (tag === 'button' ? 'all:unset;box-sizing:border-box;text-align:center;display:inline-block;border:0;border-radius:14px;font-family:inherit;font-weight:700;cursor:pointer;line-height:1.3;' : '') + css;
    if (txt !== undefined) e.textContent = txt; return e;
  }
  var BTN = '';

  // =================== ผู้ขอความช่วยเหลือ ===================
  function levelNow() { try { return S.mode === 'level' || S.mode === 'explain' ? String((S.li || 0) + 1) : ''; } catch (e) { return ''; } }
  function label() {
    if (!H.req) return '✋ ขอเพื่อนช่วย';
    if (H.req.helperNo) return '🤝 เลขที่ ' + H.req.helperNo + ' กำลังมาช่วย';
    return '⏳ รอเพื่อนอาสา · แตะเพื่อยกเลิก';
  }
  function press() {
    var s = sid(); if (!s) return;
    if (H.req) {
      if (H.req.helperNo) return tell('เลขที่ ' + H.req.helperNo + ' กำลังมาช่วยนะ');
      post({ type: 'cancel', sid: s, rid: H.req.rid }); H.req = null; sync(); return tell('ยกเลิกคำขอแล้ว');
    }
    var lv = levelNow(); if (!lv) return;
    H.req = { rid: '', level: lv, ep: ep(), t: Date.now(), tries: 0, helperNo: 0, helper: '' };
    sync();
    post({ type: 'request', sid: s, ep: ep(), level: lv }).then(function (j) {
      if (j && j.ok && j.rid && H.req) { H.req.rid = j.rid; tell('ส่งคำขอแล้ว เพื่อนอาสาจะเห็นเลขที่ของเธอ ระหว่างรอลองคิดต่อได้นะ'); }
      else if (H.req) { H.req = null; sync(); tell('ส่งคำขอไม่สำเร็จ ยกมือเรียกครูหรือเพื่อนได้เลย'); }
    });
  }
  function sync() {
    var lv = levelNow(), s = sid(), on = !!(s && inGame() && S.started && (lv || H.req) && S.mode !== 'result');
    // บนจอ: ใส่เป็นปุ่มเต็มแถวในแผงปุ่มของเกม (#pad2d .acts) จะได้ไม่บังปุ่มอื่น
    var pad = document.querySelector('#pad2d .acts');
    if (inGame() && pad && !H.btn) {
      H.btn = document.createElement('button'); H.btn.type = 'button'; H.btn.className = 'sq-help';
      H.btn.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:700;border-color:#FFC857;color:#FFE3A1;background:rgba(255,200,87,.14)';
      H.btn.onclick = press; pad.parentNode.insertBefore(H.btn, pad.nextSibling);
    }
    if (H.btn) {
      H.btn.hidden = !(on && !inXR());
      H.btn.textContent = label();
      H.btn.style.borderColor = H.req ? (H.req.helperNo ? '#3CFFA0' : '#4FE3FF') : '#FFC857';
      H.btn.style.color = H.req ? (H.req.helperNo ? '#B9FFDD' : '#BFF6FF') : '#FFE3A1';
    }
    // ปุ่มในแว่น (ใต้ปุ่มเสียงของเพอร์ซี่)
    try {
      if (!H.btn3 && window.UI && UI.left && typeof button === 'function') {
        H.btn3 = button(UI.left, '0 -0.71 0', label(), 0.72, 0.11, press, { border: '#FFC857', color: '#FFE3A1', size: 0.04 });
        show(H.btn3, false);
      }
      if (H.btn3) {
        var v = on && inXR();
        if (v) setText(H.btn3, label());
        if (H.btn3.object3D.visible !== v) { show(H.btn3, v); if (typeof refreshRaycasters === 'function') refreshRaycasters(); }
      }
    } catch (e) {}
  }
  // ติดตามคำตอบจากบันทึกคะแนน: ผิดซ้ำ → ชวนขอ · ผ่านด่านหลังขอ → ส่งผล
  setInterval(function () {
    if (!window.Logger || !Logger.add || Logger.add._help) return;
    var orig = Logger.add;
    Logger.add = function (ev) {
      try {
        var lv = ev && String(ev.level), ok = ev && (ev.correct === true || String(ev.correct).toUpperCase() === 'TRUE');
        if (/^\d+$/.test(lv) && sid()) {
          if (H.req && H.req.ep === ev.ep) H.req.tries++;
          if (!ok) {
            var k = ev.ep + '_' + lv; H.wrong[k] = (H.wrong[k] || 0) + 1;
            if (H.wrong[k] >= 3 && !H.hinted[k] && !H.req && url()) { H.hinted[k] = 1; setTimeout(function () { tell('ด่านนี้ยากใช่ไหม กด "✋ ขอเพื่อนช่วย" ได้นะ เพื่อนอาสาจะมาช่วยคิด'); }, 1500); }
          } else if (H.req && H.req.ep === ev.ep && +lv >= +H.req.level) resolve();
        }
      } catch (e) {}
      return orig.apply(this, arguments);
    };
    Logger.add._help = true;
  }, 600);
  function resolve() {
    var r = H.req; H.req = null; sync();
    if (!r || !r.rid) return;
    post({ type: 'resolved', sid: sid(), rid: r.rid, value: String(Math.round((Date.now() - r.t) / 60000)), note: String(r.tries) });
    if (r.helper) { H.pendingRate = r; tell('ผ่านด่านแล้ว! ขอบคุณเลขที่ ' + r.helperNo + ' ด้วยนะ'); }
  }
  function rateBox() {
    var r = H.pendingRate; if (!r || inXR() || document.getElementById('sqRate')) return;
    H.pendingRate = null;
    var box = el('div', 'position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;background:rgba(4,8,22,.7);padding:16px;font-family:inherit');
    box.id = 'sqRate';
    var card = el('div', 'width:min(400px,100%);background:#0F1A3A;border:1.5px solid rgba(0,229,255,.55);border-radius:20px;padding:20px;color:#E8F7FF;text-align:center');
    card.append(el('div', 'font-size:20px;font-weight:700;margin-bottom:6px', 'เพื่อนเลขที่ ' + r.helperNo + ' ช่วยให้เข้าใจไหม'), el('div', 'opacity:.75;margin-bottom:14px', 'ตอบตามจริง ไม่มีผลกับคะแนนของใคร'));
    var row = el('div', 'display:flex;gap:8px;justify-content:center');
    [[3, '😀', 'เข้าใจ'], [2, '😐', 'พอได้'], [1, '🙁', 'ยังไม่เข้าใจ']].forEach(function (o) {
      var b = el('button', 'flex:1;padding:12px 6px;font-size:15px;background:rgba(255,255,255,.08);color:#E8F7FF;border:1.5px solid rgba(0,229,255,.35);' + BTN);
      b.type = 'button'; b.append(el('div', 'font-size:34px', o[1]), el('div', '', o[2]));
      b.onclick = function () { post({ type: 'rating', sid: sid(), rid: r.rid, helper: r.helper, value: String(o[0]), ep: r.ep, level: r.level }); box.remove(); };
      row.appendChild(b);
    });
    var skip = el('button', 'margin-top:12px;background:none;color:#9AA6D6;font-size:14px;' + BTN, 'ข้าม'); skip.type = 'button'; skip.onclick = function () { box.remove(); };
    card.append(row, skip); box.appendChild(card); document.body.appendChild(box);
  }
  // ถามสถานะคำขอ: มีคนรับแล้วหรือยัง
  setInterval(function () {
    sync(); rateBox();
    if (!H.req || !H.req.rid || document.hidden) return;
    if (inGame() && S.mode === 'result') { post({ type: 'cancel', sid: sid(), rid: H.req.rid }); H.req = null; return sync(); }
    if (Date.now() - (H.req.polled || 0) < 8000) return;
    H.req.polled = Date.now();
    queue(sid()).then(function (q) {
      if (!q || !q.ok || !H.req) return;
      if (!q.mine) { H.req.miss = (H.req.miss || 0) + 1; if (H.req.miss >= 3 && Date.now() - H.req.t > 20000) { H.req = null; return sync(); } return; }
      H.req.miss = 0;
      if (q.mine.helperNo && !H.req.helperNo) { H.req.helperNo = q.mine.helperNo; H.req.helper = q.mine.helper; tell('เลขที่ ' + q.mine.helperNo + ' กำลังมาช่วยแล้ว!'); }
      sync();
    });
  }, 1000);

  // =================== อาสาสมัคร ===================
  function canVolunteer() {
    var s = sid(); if (!s || !url()) return false;
    if (!inGame()) return true;   // หน้าแรก: เข้าระบบแล้ว
    try { var t = (UI.btnNext.getAttribute('sq-text') || {}).text || ''; return S.mode === 'result' && /อีกครั้ง|ส่งต่อ/.test(t) && !inXR(); } catch (e) { return false; }
  }
  function volButton() {
    var on = canVolunteer() && !H.panel;
    if (on && !H.volBtn) {
      var pad = inGame() && document.querySelector('#pad2d .acts');
      if (pad) {   // หน้าจบตอน: ปุ่มเต็มแถวในแผงปุ่มของเกม
        H.volBtn = document.createElement('button'); H.volBtn.textContent = '🤝 อาสาช่วยเพื่อน';
        H.volBtn.style.cssText = 'display:block;width:100%;margin-top:8px;font-weight:700;border-color:#3CFFA0;color:#B9FFDD;background:rgba(60,255,160,.14)';
        pad.parentNode.insertBefore(H.volBtn, pad.nextSibling);
      } else {     // หน้าแรก: ปุ่มลอยมุมขวาล่าง
        H.volBtn = el('button', 'position:fixed;right:12px;bottom:max(12px,env(safe-area-inset-bottom));z-index:60;padding:12px 18px;font-size:16px;background:linear-gradient(135deg,#3CFFA0,#00E5FF);color:#06261A;box-shadow:0 8px 22px rgba(0,229,255,.35);', '🤝 อาสาช่วยเพื่อน');
        document.body.appendChild(H.volBtn);
      }
      H.volBtn.type = 'button'; H.volBtn.onclick = openPanel;
    }
    if (H.volBtn) H.volBtn.hidden = !on;
  }
  setInterval(volButton, 1000);

  function openPanel() {
    var s = sid(); if (!s) return;
    H.me = s;
    if (!H.vol) { H.vol = true; post({ type: 'volunteer', sid: s, ep: ep() }); }
    var box = el('div', 'position:fixed;inset:0;z-index:9997;display:flex;align-items:center;justify-content:center;background:rgba(4,8,22,.78);backdrop-filter:blur(3px);padding:14px;font-family:inherit');
    var card = el('div', 'width:min(460px,100%);max-height:88vh;overflow:auto;background:#0F1A3A;border:1.5px solid rgba(60,255,160,.55);border-radius:20px;padding:18px;color:#E8F7FF');
    box.appendChild(card); document.body.appendChild(box);
    H.panel = { box: box, card: card };
    render(null); refreshQ();
    H.poll = setInterval(refreshQ, 6000);
  }
  function closePanel(quit) {
    if (!H.panel) return;
    clearInterval(H.poll); H.panel.box.remove(); H.panel = null;
    if (quit && H.vol) { H.vol = false; post({ type: 'unvolunteer', sid: H.me }); }
  }
  function refreshQ() { if (H.panel && !H.helping) queue(H.me).then(function (q) { if (H.panel && !H.helping) render(q); }); }
  function head(card, title, sub) {
    card.replaceChildren();
    card.append(el('div', 'font-size:21px;font-weight:700', title), el('div', 'opacity:.75;margin:2px 0 12px', sub));
  }
  function tips() {
    var t = el('div', 'background:rgba(255,200,87,.1);border:1px solid rgba(255,200,87,.35);border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.6;margin:10px 0');
    t.textContent = 'ช่วยด้วยคำถามนำ ไม่บอกคำตอบ · ให้เพื่อนกดตอบเอง · พูดสุภาพ ให้กำลังใจ';
    return t;
  }
  function render(q) {
    var card = H.panel.card;
    head(card, '🤝 ผู้พิทักษ์จิตอาสา', 'เลขที่ ' + no(H.me) + ' · ขอบคุณที่อาสาช่วยเพื่อน');
    card.appendChild(tips());
    if (!q) { card.appendChild(el('div', 'opacity:.7;padding:10px 0', 'กำลังดูว่ามีเพื่อนขอความช่วยเหลือไหม…')); }
    else if (!q.ok) { card.appendChild(el('div', 'color:#FFB454;padding:10px 0', 'ต่อระบบไม่ได้ ลองใหม่อีกครั้ง')); }
    else {
      var open = q.req.filter(function (r) { return !r.mine; });
      if (!open.length) card.appendChild(el('div', 'opacity:.8;padding:14px 4px;text-align:center;line-height:1.6', 'ตอนนี้ยังไม่มีเพื่อนขอความช่วยเหลือ 🎉\nรอสักครู่ รายการจะอัปเดตเอง'));
      open.forEach(function (r) {
        var row = el('div', 'display:flex;align-items:center;gap:10px;padding:10px;border-radius:14px;margin-bottom:8px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1)');
        var n = el('div', 'flex:none;width:46px;height:46px;border-radius:12px;display:grid;place-items:center;font-size:20px;font-weight:800;background:rgba(255,200,87,.18);color:#FFE3A1', String(r.no));
        var tx = el('div', 'flex:1;min-width:0;font-size:14px;line-height:1.45');
        tx.append(el('div', 'font-weight:700;font-size:15px', 'เลขที่ ' + r.no + ' · ' + r.ep + ' ด่าน ' + r.level), el('div', 'opacity:.7', r.status === 'accepted' ? 'เลขที่ ' + r.helperNo + ' กำลังช่วยอยู่' : 'รอมา ' + (r.wait < 60 ? r.wait + ' วินาที' : Math.round(r.wait / 60) + ' นาที')));
        row.append(n, tx);
        if (r.status === 'open') {
          var b = el('button', 'flex:none;padding:10px 14px;font-size:15px;background:#3CFFA0;color:#06261A;' + BTN, 'ไปช่วย'); b.type = 'button';
          b.onclick = function () { b.disabled = true; b.textContent = '…'; accept(r); };
          row.appendChild(b);
        }
        card.appendChild(row);
      });
    }
    var quit = el('button', 'display:block;width:100%;margin-top:10px;padding:12px;font-size:15px;background:transparent;color:#BFF6FF;border:1.5px solid rgba(0,229,255,.4);' + BTN, 'เลิกอาสา / ปิด');
    quit.type = 'button'; quit.onclick = function () { closePanel(true); }; card.appendChild(quit);
  }
  function accept(r) {
    post({ type: 'accept', sid: H.me, rid: r.rid }).then(function (j) {
      if (!H.panel) return;
      if (!j || !j.ok) { try { if (typeof toast === 'function') toast(j && j.error === 'taken' ? 'มีเพื่อนรับไปช่วยแล้ว' : 'รับไม่สำเร็จ ลองใหม่'); } catch (e) {} return refreshQ(); }
      H.helping = r; helpingView();
    });
  }
  function helpingView() {
    var r = H.helping, card = H.panel.card;
    head(card, 'กำลังช่วยเลขที่ ' + r.no, r.ep + ' ด่าน ' + r.level + ' · เดินไปหาเพื่อนได้เลย');
    card.appendChild(tips());
    var ideas = el('div', 'font-size:14px;line-height:1.7;opacity:.9;margin-bottom:10px');
    ideas.textContent = 'ตัวอย่างคำถามนำ: "โจทย์ถามหาอะไร" · "ฐานของร้อยละคือจำนวนไหน" · "ขั้นแรกต้องหาอะไรก่อน" · "ลองใช้ตาราง 100 ช่องดูไหม"';
    card.appendChild(ideas);
    var done = el('button', 'display:block;width:100%;padding:14px;font-size:17px;background:#3CFFA0;color:#06261A;' + BTN, '✓ ช่วยเสร็จแล้ว'); done.type = 'button';
    done.onclick = function () { post({ type: 'done', sid: H.me, rid: r.rid }); reflectView(); };
    card.appendChild(done);
  }
  function reflectView() {
    var r = H.helping, card = H.panel.card;
    head(card, 'ขอบคุณที่ช่วยเลขที่ ' + r.no + ' 💚', 'เล่าสั้น ๆ ว่าช่วยอย่างไร (ไม่บังคับ)');
    var ta = el('textarea', 'width:100%;min-height:90px;border-radius:12px;border:1.5px solid rgba(0,229,255,.4);background:rgba(255,255,255,.06);color:#E8F7FF;font:inherit;font-size:15px;padding:10px;box-sizing:border-box');
    ta.maxLength = 300; ta.placeholder = 'เช่น ช่วยให้เพื่อนหาฐานของร้อยละก่อน แล้วเพื่อนคิดต่อเองได้';
    card.appendChild(ta);
    var save = el('button', 'display:block;width:100%;margin-top:10px;padding:13px;font-size:16px;background:#00E5FF;color:#0B1026;' + BTN, 'บันทึก แล้วดูรายการเพื่อนต่อ'); save.type = 'button';
    var skip = el('button', 'display:block;width:100%;margin-top:8px;padding:11px;font-size:15px;background:transparent;color:#BFF6FF;border:1.5px solid rgba(0,229,255,.4);' + BTN, 'ข้าม'); skip.type = 'button';
    function back() { H.helping = null; render(null); refreshQ(); }
    save.onclick = function () { var t = ta.value.trim(); if (t) post({ type: 'reflect', sid: H.me, rid: r.rid, requester: H.me.split('-')[0] + '-' + ('0' + r.no).slice(-2), ep: r.ep, level: r.level, note: t }); back(); };
    skip.onclick = back;
    card.append(save, skip);
  }
  window.addEventListener('pagehide', function () {
    try {
      var u = url(); if (!u || !navigator.sendBeacon) return;
      if (H.req && H.req.rid) navigator.sendBeacon(u, new Blob([JSON.stringify({ help: { type: 'cancel', sid: sid(), rid: H.req.rid } })], { type: 'text/plain;charset=utf-8' }));
      if (H.vol) navigator.sendBeacon(u, new Blob([JSON.stringify({ help: { type: 'unvolunteer', sid: H.me } })], { type: 'text/plain;charset=utf-8' }));
    } catch (e) {}
  });
  window.SQHelp = { _h: H, press: press, open: openPanel };
})();
