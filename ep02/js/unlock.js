/* STEAM QUEST · unlock.js — ระบบล็อกตอน (ใช้ไฟล์เดียวกันทั้งหน้าแรกและทุก EP)
 * ผู้ดูแล: Claude
 * - EP01 เปิดเสมอ · EP ถัดไปเปิดเมื่อผ่านตอนก่อนหน้า (ผ่าน 5 จาก 6 ด่าน)
 * - ผลการผ่านดูจาก 2 ที่: ในเครื่อง (sq_progress_<ห้อง-เลขที่>) และ Google Sheet (Code.gs v2.9.0 ขึ้นไป)
 *   เด็กสลับแว่นได้ เพราะเครื่องใหม่จะถามชีตแล้วจำไว้ในเครื่อง
 * - ครูใส่รหัสที่หน้าแรก เพื่อปลดล็อกทุกตอนบนเครื่องนั้นชั่วคราว
 * - ถ้าวางไฟล์นี้ใน EP (มี CFG และ begin) จะครอบปุ่มเริ่มเล่นให้ตรวจสิทธิ์ก่อน
 */
'use strict';

var SQUnlock = {
  // รหัสครูไม่อยู่ในโค้ดหน้าเว็บแล้ว: ส่งไปตรวจที่ Apps Script (เปลี่ยนรหัสได้จากเมนู STEAM QUEST → ตั้งรหัสครูใหม่)
  TEACHER_HOURS: 4,
  READY: 7,   // ตอนล่าสุดที่เปิดให้เล่นแล้ว (ขึ้น EP07 เมื่อไรให้แก้เป็น 7)
  URL: 'https://script.google.com/macros/s/AKfycbw5JmqcCTX0XMxvlMxjEv2xXyJSfOQcRXGcLFjZUX0Sxd7TdfotFkC56jWs-GVHjLrXng/exec',
  cache: {},

  url: function () {
    // ใน EP ใช้ค่าจาก config.js (ชุดทดสอบตั้งเป็น '' จึงไม่ติดต่อชีตจริง)
    if (typeof CFG !== 'undefined' && CFG && CFG.APPS_SCRIPT_URL !== undefined) return CFG.APPS_SCRIPT_URL;
    return this.URL;
  },
  num: function (ep) { return parseInt(String(ep).replace(/\D/g, ''), 10) || 0; },
  epId: function (n) { return 'EP' + ('0' + n).slice(-2); },
  prevOf: function (ep) { return this.epId(this.num(ep) - 1); },

  // ---------- โหมดครู ----------
  teacher: function () {
    try { var t = JSON.parse(localStorage.getItem('sq_teacher') || 'null'); return !!(t && t.until > Date.now()); }
    catch (e) { return false; }
  },
  teacherUntil: function () {
    try { var t = JSON.parse(localStorage.getItem('sq_teacher') || 'null'); return t ? t.until : 0; } catch (e) { return 0; }
  },
  // ตรวจรหัสครูกับเซิร์ฟเวอร์ · cb(true/false, เหตุผล) · ใส่ผิดหลายครั้งจะถูกล็อก 10 นาที
  checkTeacher: function (code, cb) {
    code = String(code || '').trim(); var u = this.url();
    if (!/^\d{4}$/.test(code)) return cb(false, 'bad');
    if (!u || !window.fetch) return cb(false, 'offline');
    var done = false, t = setTimeout(function () { if (!done) { done = true; cb(false, 'offline'); } }, 8000);
    fetch(u + '?action=verify&student=000-00&pin=' + encodeURIComponent(code), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (done) return; done = true; clearTimeout(t); cb(!!(j && j.valid && j.teacher), j && j.locked ? 'locked' : ''); })
      .catch(function () { if (done) return; done = true; clearTimeout(t); cb(false, 'offline'); });
  },
  setTeacher: function (code, cb) {
    var self = this;
    this.checkTeacher(code, function (ok, why) {
      if (ok) try { localStorage.setItem('sq_teacher', JSON.stringify({ until: Date.now() + self.TEACHER_HOURS * 3600e3 })); } catch (e) {}
      if (cb) cb(ok, why);
    });
  },
  clearTeacher: function () { try { localStorage.removeItem('sq_teacher'); } catch (e) {} },

  // ---------- ผลการผ่านในเครื่อง ----------
  localPassed: function (sid) {
    var out = {};
    if (!sid) return out;
    try {
      var p = JSON.parse(localStorage.getItem('sq_progress_' + sid) || '{}') || {};
      Object.keys(p).forEach(function (k) { if (/^EP\d\d$/.test(k) && p[k] && p[k].done) out[k] = true; });
    } catch (e) {}
    return out;
  },
  // จำผลจากชีตลงเครื่อง (ไม่แตะ EXP และการ์ดเบาะแสที่มีอยู่)
  merge: function (sid, list) {
    if (!sid || !list || !list.length) return;
    try {
      var key = 'sq_progress_' + sid, p = JSON.parse(localStorage.getItem(key) || '{}') || {};
      list.forEach(function (ep) { p[ep] = p[ep] || {}; p[ep].done = true; });
      localStorage.setItem(key, JSON.stringify(p));
    } catch (e) {}
  },
  passed: function (sid) {
    var out = this.localPassed(sid), c = this.cache[sid];
    if (c && c.list) c.list.forEach(function (ep) { out[ep] = true; });
    return out;
  },

  // ---------- เปิดหรือล็อก ----------
  // v3.5: ครูเปิดตอนเป็นรายห้อง (Code.gs ส่ง open = 'EP03' หรือ '' = ไม่จำกัด)
  roomOf: function (sid) { return String(sid || '').split('-')[0]; },
  roomLimit: function (sid) {
    var c = this.cache[sid];
    if (c && c.open !== undefined) return this.num(c.open);
    try { var r = JSON.parse(localStorage.getItem('sq_room_open_' + this.roomOf(sid)) || 'null'); if (r && Date.now() - r.t < 12 * 3600e3) return this.num(r.ep); } catch (e) {}
    return 0;
  },
  roomKnown: function (sid) { var c = this.cache[sid]; return !!(c && c.open !== undefined && Date.now() - c.t < 5 * 60e3); },
  roomBlocks: function (sid, ep) { var lim = this.roomLimit(sid); return !!(lim && this.num(ep) > lim && !this.teacher()); },
  openLocal: function (sid, ep) {
    var n = this.num(ep);
    if (n <= 1 || this.teacher()) return true;
    if (!this.passed(sid)[this.prevOf(ep)]) return false;
    return !this.roomBlocks(sid, ep);
  },
  // เหตุที่ล็อก: 'prev' = ยังไม่ผ่านตอนก่อน · 'room' = ครูยังไม่เปิดให้ห้องนี้
  reason: function (sid, ep) {
    if (this.openLocal(sid, ep)) return '';
    return this.passed(sid)[this.prevOf(ep)] ? 'room' : 'prev';
  },
  // ถามชีตว่าเด็กคนนี้ผ่าน EP ไหนแล้ว  cb(list | null)  null = ติดต่อไม่ได้
  fetch: function (sid, cb) {
    var self = this, url = this.url();
    if (!sid || !url || typeof fetch !== 'function') return cb(null);
    var c = this.cache[sid];
    if (c && Date.now() - c.t < 30e3) return cb(c.list);
    var done = false, timer = setTimeout(function () { if (!done) { done = true; cb(null); } }, 8000);
    fetch(url + '?action=progress&student=' + encodeURIComponent(sid), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (done) return; done = true; clearTimeout(timer);
        if (!j || !j.ok || !Array.isArray(j.passed)) return cb(null);
        var open = typeof j.open === 'string' ? j.open : '';   // Code.gs เก่าไม่มี open = ไม่จำกัด
        self.cache[sid] = { t: Date.now(), list: j.passed, open: open };
        try { localStorage.setItem('sq_room_open_' + self.roomOf(sid), JSON.stringify({ ep: open, t: Date.now() })); } catch (e) {}
        self.merge(sid, j.passed);
        cb(j.passed);
      })
      .catch(function () { if (!done) { done = true; clearTimeout(timer); cb(null); } });
  },
  // cb('open' | 'locked' | 'offline')
  check: function (sid, ep, cb) {
    var self = this;
    if (this.openLocal(sid, ep) && (this.roomKnown(sid) || this.num(ep) <= 1 || this.teacher() || !this.url())) return cb('open');
    if (!sid) return cb('locked');
    this.fetch(sid, function (list) {
      if (self.openLocal(sid, ep)) return cb('open');
      cb(list ? self.reason(sid, ep) === 'room' ? 'room' : 'locked' : 'offline');
    });
  },
  lockText: function (ep, st) {
    var prev = this.prevOf(ep);
    if (st === 'room') return 'ครูยังไม่เปิด ' + ep + ' ให้ห้องนี้ จะเปิดพร้อมเพื่อนในคาบถัดไป ระหว่างนี้ทบทวนตอนเดิม หรืออาสาช่วยเพื่อนได้นะ';
    if (st === 'offline') return 'ตรวจไม่ได้ว่าผ่าน ' + prev + ' แล้วหรือยัง เพราะต่ออินเทอร์เน็ตไม่ได้ ลองใหม่อีกครั้ง หรือให้ครูปลดล็อกที่หน้าแรก';
    return 'ตอนนี้ยังล็อกอยู่ ต้องผ่าน ' + prev + ' ก่อน (ผ่านอย่างน้อย 5 จาก 6 ด่าน)';
  }
};

// =====================================================================
// ส่วนของ EP: ตรวจสิทธิ์ก่อนเริ่มเล่น (หน้าแรกไม่มี begin จึงข้ามส่วนนี้)
// =====================================================================
(function () {
  if (typeof CFG === 'undefined' || typeof begin !== 'function') return;
  var origBegin = begin, ep = CFG.EP, msgEl = null, lastSid = null, lastSt = null;

  function el(id) { return document.getElementById(id); }
  function loginSid() {
    var r = el('room'), n = el('no');
    if (!r || !n) return '';
    var room = r.value.trim(), no = n.value.trim();
    if (!/^\d{3,4}$/.test(room) || !/^\d{1,2}$/.test(no)) return '';
    return room + '-' + ('0' + no).slice(-2);
  }
  function showMsg(text, kind) {
    if (!msgEl) {
      var card = document.querySelector('#overlay .card');
      if (!card) return;
      msgEl = document.createElement('p');
      msgEl.id = 'lockMsg';
      msgEl.setAttribute('role', 'status');
      msgEl.style.cssText = 'margin:10px 0 4px;padding:10px 12px;border-radius:10px;font-size:14px;line-height:1.5;';
      var first = el('btnVR') || el('btn2D');
      card.insertBefore(msgEl, first);
    }
    if (!text) { msgEl.style.display = 'none'; return; }
    var col = kind === 'ok' ? '#5BE3A8' : kind === 'wait' ? '#4FE3FF' : '#FFB454';
    msgEl.style.display = 'block';
    msgEl.style.border = '1.5px solid ' + col;
    msgEl.style.color = col;
    msgEl.style.background = 'rgba(0,0,0,.25)';
    msgEl.textContent = text;
  }
  function render(sid, st) {
    lastSid = sid; lastSt = st;
    if (SQUnlock.num(ep) <= 1) return showMsg('');
    if (SQUnlock.teacher()) return showMsg('โหมดครู: ปลดล็อกทุกตอนบนเครื่องนี้', 'ok');
    if (st === 'open') return showMsg('ปลดล็อกแล้ว เพราะผ่าน ' + SQUnlock.prevOf(ep) + ' แล้ว', 'ok');
    if (st === 'room') return showMsg(SQUnlock.lockText(ep, 'room'), 'lock');
    if (st === 'wait') return showMsg('กำลังตรวจว่าผ่าน ' + SQUnlock.prevOf(ep) + ' แล้วหรือยัง...', 'wait');
    if (!sid) return showMsg('ตอนนี้ล็อกอยู่ ใส่ห้องและเลขที่ เพื่อตรวจว่าผ่าน ' + SQUnlock.prevOf(ep) + ' แล้วหรือยัง', 'lock');
    showMsg(SQUnlock.lockText(ep, st), 'lock');
  }
  function refresh() {
    var sid = loginSid();
    if (SQUnlock.openLocal(sid, ep) && (SQUnlock.roomKnown(sid) || SQUnlock.num(ep) <= 1 || SQUnlock.teacher())) return render(sid, 'open');
    if (!sid) return render('', 'locked');
    render(sid, 'wait');
    SQUnlock.check(sid, ep, function (st) { if (loginSid() === sid) render(sid, st); });
  }

  begin = window.begin = function (mode, trial) {
    var sid = loginSid();
    if (SQUnlock.openLocal(sid, ep) && (!sid || SQUnlock.roomKnown(sid) || SQUnlock.num(ep) <= 1 || SQUnlock.teacher() || !SQUnlock.url())) return origBegin(mode, trial);
    // ยังไม่ใส่ห้อง/เลขที่ในโหมดปกติ: ให้เกมเดิมแจ้งเตือนตามปกติ
    if (!sid && !trial) return origBegin(mode, trial);
    if (!sid) { render('', 'locked'); toast('โหมดทดลองของตอนนี้ล็อกอยู่ ใส่ห้องและเลขที่ หรือให้ครูปลดล็อก'); return; }
    if (lastSid === sid && lastSt === 'wait') { toast('กำลังตรวจสิทธิ์ รอสักครู่แล้วกดอีกครั้ง'); return; }
    render(sid, 'wait');
    SQUnlock.check(sid, ep, function (st) {
      render(sid, st);
      // เริ่มเกมต้องมาจากการกดปุ่ม (เสียงและ VR) จึงให้กดอีกครั้งเมื่อปลดล็อกแล้ว
      if (st === 'open') toast('ปลดล็อกแล้ว กดปุ่มเริ่มอีกครั้งได้เลย');
      else toast(SQUnlock.lockText(ep, st));
    });
  };

  function addHomeLink() {
    var card = document.querySelector('#overlay .card');
    if (!card || el('homeLink')) return;
    var a = document.createElement('a');
    a.id = 'homeLink'; a.href = '../'; a.textContent = '← กลับหน้าแรก (เลือกตอน)';
    a.style.cssText = 'display:block;text-align:center;margin-top:12px;color:#9AA6D6;font-size:14px;text-decoration:none;';
    card.appendChild(a);
  }

  // ---------- หน้าจบตอน: ปุ่มไปตอนต่อไป และกลับหน้าแรก ----------
  var nav = null;
  function nextInfo() {
    var n = SQUnlock.num(ep) + 1, id = SQUnlock.epId(n);
    var ready = n <= SQUnlock.READY, open = ready && SQUnlock.openLocal(loginSid(), id);
    return { n: n, id: id, ready: ready, open: open, url: '../' + id.toLowerCase() + '/' };
  }
  function go(url) {
    try { var s = document.querySelector('a-scene'); if (s && s.is('vr-mode')) s.exitVR(); } catch (e) {}
    setTimeout(function () { location.href = url; }, 150);
  }
  function buildNav() {
    if (nav || typeof UI === 'undefined' || !UI.right) return;
    nav = {};
    // วางกลางฉากหน้าประตู ใกล้กล้องกว่าตัวละคร จึงไม่มีใครยืนบัง (ตัวละครยืนด้านข้าง)
    var world = UI.question.parentEl;
    nav.box = ent(world, { position: '0 0.7 -1.27' });
    nav.bg = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.44), new THREE.MeshBasicMaterial({ color: 0x0b1026, transparent: true, opacity: 0.88 }));
    nav.bg.raycast = function () {}; nav.box.object3D.add(nav.bg); nav.box.object3D.visible = false;
    nav.next = button(world, '0 0.78 -1.25', 'ไปตอนต่อไป ▶', 0.8, 0.17, function () { go(nextInfo().url); }, { border: '#FFD166', color: '#FFD166', size: 0.074 });
    nav.again = button(world, '-0.205 0.8 -1.25', 'เล่นอีกครั้ง ↻', 0.39, 0.12, function () { nav.mainShown = false; UI.btnNext._onClick(); setTimeout(layoutNav, 50); }, { border: C.mint, color: C.mint, size: 0.05 });
    nav.home = button(world, '0.205 0.8 -1.25', 'กลับหน้าแรก', 0.39, 0.12, function () { go('../'); }, { border: C.cyan, size: 0.05 });
    nav.main = button(world, '0 0.7 -1.25', 'ไปต่อ ▶', 0.62, 0.16, function () { nav.mainShown = false; UI.btnNext._onClick(); setTimeout(layoutNav, 50); }, { border: C.mint, color: C.mint, size: 0.07 });
    show(nav.again, false); show(nav.main, false);
    show(nav.next, false); show(nav.home, false);
    var acts = document.querySelector('#pad2d .acts');
    if (acts) {
      nav.next2d = document.createElement('button'); nav.next2d.type = 'button';
      nav.next2d.style.cssText = 'border-color:#FFD166;color:#FFD166;background:rgba(255,209,102,.12);font-weight:700';
      nav.next2d.onclick = function () { go(nextInfo().url); };
      nav.home2d = document.createElement('button'); nav.home2d.type = 'button'; nav.home2d.textContent = 'กลับหน้าแรก';
      nav.home2d.onclick = function () { go('../'); };
      nav.next2d.hidden = nav.home2d.hidden = true;
      acts.appendChild(nav.next2d); acts.appendChild(nav.home2d);
    }
  }
  var navOn = false;
  function showNav(on) { navOn = !!on; layoutNav(); }
  // จัดปุ่มกลางฉากทุกครั้งที่อยู่หน้าสรุปผล ทั้งก่อนแบบทดสอบหลังเรียน ("ไปต่อ") และหน้าจบ
  // ปุ่ม "ถัดไป/ไปต่อ/เล่นอีกครั้ง" เดิมในแผงขวาโดนตัวละครบังได้ จึงย้ายมาไว้ตรงกลางแทนเสมอ
  function layoutNav() {
    buildNav(); if (!nav) return;
    var inResult = typeof S !== 'undefined' && S.mode === 'result';
    var compact = !!(window.SQ && SQ.compact && !SQ.inXR);   // มือถือแนวตั้งใช้ปุ่มแถวล่าง
    var nx = nextInfo(), label = 'ไปตอนที่ ' + nx.n + ' ▶';
    var final = navOn && inResult, canNext = final && nx.open;
    var mainVis = inResult && (UI.btnNext.object3D.visible || nav.mainShown);
    var mainTxt = UI.btnNext.getAttribute('sq-text').text;
    var on3 = inResult && !compact && (final || mainVis);
    var key = [on3, final, canNext, mainVis, mainTxt, compact].join('|');
    if (key !== nav.key) {
      nav.key = key;
      if (canNext) setText(nav.next, label);
      setText(nav.again, mainTxt); setText(nav.main, mainTxt);
      var two = final, rowY = canNext ? 0.58 : 0.7;
      nav.again.setAttribute('position', (two ? '-0.205 ' : '0 ') + rowY + ' -1.25');
      nav.home.setAttribute('position', '0.205 ' + rowY + ' -1.25');
      nav.box.object3D.visible = on3;
      nav.box.object3D.scale.set(two ? 1 : 0.85, canNext ? 1 : 0.55, 1);
      show(nav.next, on3 && canNext); show(nav.home, on3 && final); show(nav.again, on3 && mainVis && two); show(nav.main, on3 && mainVis && !two);   // ก่อนแบบทดสอบหลังเรียน: ปุ่ม "ไปต่อ" ใหญ่ปุ่มเดียว
      nav.mainShown = on3 && mainVis;
      if (on3 && UI.btnNext.object3D.visible) show(UI.btnNext, false);
      if (!on3 && compact && inResult && nav.mainShown === false && mainVis) { show(UI.btnNext, true); if (typeof syncPad2D === 'function') syncPad2D(); }
      refreshRaycasters();
    }
    if (nav.next2d) {
      nav.next2d.textContent = label; nav.next2d.hidden = !(canNext); nav.home2d.hidden = !final;
      var pad = document.getElementById('pad2d');
      if (final && compact && pad) pad.classList.remove('hidden');
    }
    if (!inResult) { nav.mainShown = false; }
  }
  function hookResult() {
    if (typeof showReplay === 'function' && !showReplay._nav) {
      var origReplay = showReplay;
      showReplay = window.showReplay = function (ok) {
        origReplay(ok); showNav(true);
        var nx = nextInfo();
        if (nx.open) say('ตอนที่ ' + nx.n + ' ปลดล็อกแล้ว! กด "ไปตอนที่ ' + nx.n + '" ได้เลย');
        else if (nx.ready && ok && SQUnlock.roomBlocks(loginSid(), nx.id)) say('เก่งมาก! ตอนที่ ' + nx.n + ' จะเปิดพร้อมเพื่อนในคาบถัดไป ระหว่างนี้อาสาช่วยเพื่อนได้นะ');
        else if (!nx.ready && ok) say('ผ่านครบแล้ว! ตอนที่ ' + nx.n + ' กำลังมาเร็ว ๆ นี้');
      };
      showReplay._nav = true;
    }
    if (typeof restart === 'function' && !restart._nav) {
      var origRestart = restart;
      restart = window.restart = function () { showNav(false); return origRestart.apply(this, arguments); };
      restart._nav = true;
    }
  }

  function init() {
    addHomeLink();
    hookResult();
    setInterval(function () { if (typeof UI !== 'undefined' && UI.btnNext && UI.right) layoutNav(); }, 250);
    ['room', 'no'].forEach(function (id) {
      var i = el(id);
      if (i) { i.addEventListener('change', refresh); i.addEventListener('blur', refresh); }
    });
    refresh();
    // เลขที่ถูกเติมจากการแตะเลือก (ไม่มี change event) จึงตรวจซ้ำเมื่อเปลี่ยนคน
    var seen = loginSid();
    setInterval(function () { var s2 = loginSid(); if (s2 !== seen) { seen = s2; refresh(); } }, 1500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(init, 0); });
  else setTimeout(init, 0);
})();
