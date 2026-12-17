/* STEAM QUEST · resume.js — เล่นต่อจากที่ค้างไว้ได้ทุกเครื่อง
 * หลังนักเรียนเข้าระบบ ถามชีต (?action=resume) ว่าเลขที่นี้ทำตอนนี้ถึงไหนแล้ว
 * - ทำก่อนเรียน/หลังเรียนแล้ว → จำผลไว้ในเครื่องนี้ ไม่ต้องทำซ้ำ
 * - ผ่านด่านไปแล้ว → ถามว่า "เล่นต่อจากด่าน n" หรือ "เริ่มใหม่"
 * - เล่นครบ 6 ด่านแล้วแต่ยังไม่ทำหลังเรียน → ไปทำแบบทดสอบหลังเรียนได้ทันที
 * ต่อชีตไม่ได้ / โหมดทดลอง / โหมดผู้สนใจ → เล่นตามปกติ
 */
(function () {
  'use strict';
  var R = {}, RES = null, WAIT_MS = 4000;
  function url() { try { return CFG.APPS_SCRIPT_URL || ''; } catch (e) { return ''; } }
  function sidNow() {
    try {
      var w = window.SQPicker && SQPicker.who && SQPicker.who(); if (w && w.sid) return w.sid;
      var r = document.getElementById('room').value.trim(), n = document.getElementById('no').value.trim();
      return /^\d{3,4}$/.test(r) && /^\d{1,2}$/.test(n) ? r + '-' + ('0' + n).slice(-2) : '';
    } catch (e) { return ''; }
  }
  function fetchR(sid, cb) {
    if (R[sid] && R[sid].at && Date.now() - R[sid].at < 60000) return cb && cb(R[sid].d);
    if (R[sid] && R[sid].busy) { R[sid].cbs.push(cb); return; }
    var u = url(); if (!u || !sid) return cb && cb(null);
    var slot = R[sid] = { busy: true, cbs: [cb] };
    function end(d) { slot.busy = false; slot.d = d; slot.at = Date.now(); slot.cbs.forEach(function (f) { if (f) f(d); }); slot.cbs = []; }
    fetch(u + '?action=resume&student=' + encodeURIComponent(sid) + '&ep=' + encodeURIComponent(CFG.EP), { cache: 'no-store' })
      .then(function (r) { return r.json(); }).then(function (j) { end(j && j.ok && j.sid === sid ? j : null); })
      .catch(function () { end(null); slot.at = 0; });
  }
  // ดึงล่วงหน้าตั้งแต่ยืนยันรหัส จะได้ไม่ต้องรอตอนกดเริ่ม
  setInterval(function () { try { var w = window.SQPicker && SQPicker.who && SQPicker.who(); if (w && w.sid && !(window.S && S.started)) fetchR(w.sid); } catch (e) {} }, 1000);

  function nPassed(d) { var n = 0; for (var k in d.levels) if (d.levels[k]) n++; return n; }
  function offerOf(d) {
    if (!d) return null;
    if (d.ended && !d.post) return { post: true };
    if (d.next >= 2 && d.next <= 6) return { k: d.next - 1 };
    return null;
  }
  // ผลแบบทดสอบจากชีต → เก็บในเครื่องนี้ (ไม่ต้องทำซ้ำ)
  function syncAssess(d) {
    if (!d || !window.Assess || !Assess.load) return;
    try {
      var a = Assess.load(), ch = false;
      if (d.pre && !a.pre) { a.pre = d.pre.items; a.preScore = d.pre.score; ch = true; }
      if (!d.pre && d.preSkip && !a.pre && !a.preMissed) { a.preMissed = true; ch = true; }
      if (d.post && !a.post) { a.post = d.post.items; a.postScore = d.post.score; ch = true; }
      if (ch) Assess.save(a);
    } catch (e) {}
  }

  // ---------- กล่องถาม "เล่นต่อ / เริ่มใหม่" ----------
  function ask(sid, d, off, go) {
    var old = document.getElementById('sqResume'); if (old) old.remove();
    var box = document.createElement('div'); box.id = 'sqResume';
    box.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(4,8,22,.78);backdrop-filter:blur(4px);font-family:inherit;padding:16px';
    var card = document.createElement('div');
    card.style.cssText = 'width:min(440px,100%);background:#0F1A3A;border:1.5px solid rgba(0,229,255,.55);border-radius:20px;padding:22px 20px;color:#E8F7FF;box-shadow:0 0 40px rgba(0,229,255,.25);text-align:center';
    var h = document.createElement('div'); h.textContent = 'ยินดีต้อนรับกลับ!'; h.style.cssText = 'font-size:24px;font-weight:700;margin-bottom:4px';
    var who = document.createElement('div'); who.textContent = 'เลขที่ ' + (+sid.split('-')[1]) + ' · ' + CFG.EP; who.style.cssText = 'opacity:.8;margin-bottom:14px';
    var steps = document.createElement('div'); steps.style.cssText = 'display:grid;grid-template-columns:1.4fr repeat(6,1fr) 1.4fr;gap:4px;margin:6px 0 6px';
    var cells = [d.pre || d.preSkip ? 2 : 0];
    for (var i = 1; i <= 6; i++) cells.push(d.ended || d.levels[i] !== undefined ? 2 : (off.k + 1 === i ? 1 : 0));
    cells.push(d.post ? 2 : off.post ? 1 : 0);
    cells.forEach(function (c) { var s = document.createElement('i'); s.style.cssText = 'height:10px;border-radius:4px;background:' + (c === 2 ? 'linear-gradient(90deg,#00E5FF,#3CFFA0)' : c === 1 ? 'transparent;box-shadow:0 0 0 2px #FFC857 inset' : 'rgba(255,255,255,.12)'); steps.appendChild(s); });
    var lab = document.createElement('div'); lab.style.cssText = 'display:grid;grid-template-columns:1.4fr repeat(6,1fr) 1.4fr;gap:4px;font-size:11px;opacity:.6;margin-bottom:14px';
    ['ก่อนเรียน', '1', '2', '3', '4', '5', '6', 'หลังเรียน'].forEach(function (t) { var s = document.createElement('span'); s.textContent = t; lab.appendChild(s); });
    var msg = document.createElement('div'); msg.style.cssText = 'font-size:17px;margin-bottom:16px;line-height:1.5';
    msg.textContent = off.post ? 'เล่นครบ 6 ด่านแล้ว (ผ่าน ' + (d.endPassed || nPassed(d)) + ' ด่าน) เหลือแบบทดสอบหลังเรียน'
      : 'ทำถึงด่าน ' + off.k + ' แล้ว (ผ่าน ' + nPassed(d) + ' ด่าน)';
    function btn(t, primary, fn) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = t;
      b.style.cssText = 'display:block;width:100%;margin-top:10px;padding:14px;border-radius:14px;font:inherit;font-size:18px;font-weight:700;cursor:pointer;' +
        (primary ? 'background:#00E5FF;color:#0B1026;border:0;box-shadow:0 0 18px rgba(0,229,255,.5)' : 'background:transparent;color:#BFF6FF;border:1.5px solid rgba(0,229,255,.45)');
      b.onclick = function () { box.remove(); fn(); };
      return b;
    }
    card.append(h, who, steps, lab, msg,
      btn(off.post ? '▶ ไปทำแบบทดสอบหลังเรียน' : '▶ เล่นต่อจากด่าน ' + (off.k + 1), true, function () { go(off); }),
      btn('เริ่มตอนนี้ใหม่ตั้งแต่ต้น', false, function () { go(null); }));
    box.appendChild(card); document.body.appendChild(box);
  }

  // ---------- ข้ามไปยังจุดที่ค้างไว้ ----------
  function prep(k) {
    var ep = CFG.EP;
    try {
      if ((ep === 'EP02' || ep === 'EP03' || ep === 'EP04') && k > 3) { labAlarm(true); Music.play('m4_puzzle_b'); }
      if (ep === 'EP05' && typeof makePlan === 'function') {
        S.plan = makePlan();
        if (S.plan) { var b = BUDGET0; S.cart = []; for (var i = 0; i < k; i++) { b -= S.plan[i].cost; S.cart[i] = true; } S.budget = b; if (typeof refreshMsg === 'function') refreshMsg(); }
      }
      if (ep === 'EP07' && k > 3 && typeof lockOpenRing === 'function') lockOpenRing(0);
    } catch (e) {}
  }
  function fastForward(k, d) {
    S.results = [];
    for (var i = 0; i < k; i++) S.results[i] = { correct: !!d.levels[i + 1], attempts: 1, hints: 0, exp: 0 };
    try { if (window.Music) Music.play(k >= 4 ? 'm4_puzzle_b' : 'm2_puzzle_a'); } catch (e) {}
    prep(k);
    if (CFG.EP === 'EP05' && !S.plan) return startLevel(0);
    S.li = k - 1; S.mode = 'explain';
    onNext();
  }
  function goPost(d) {
    S.results = [];
    for (var i = 1; i <= 6; i++) S.results[i - 1] = { correct: !!d.levels[i], attempts: 1, hints: 0, exp: 0 };
    var passed = d.endPassed || nPassed(d), ok = passed >= CFG.PASS_LEVELS;
    try { Progress.save(passed, ok); } catch (e) {}
    try { castTo('side'); } catch (e) {}
    Assess.after(function () { showReplay(ok); });
  }

  function install() {
    if (typeof window.begin !== 'function' || window.begin._resume || !window.begin._pick) return false;
    var orig = window.begin;
    var wrapped = function (mode, trial) {
      if (trial || (window.SQVisit && SQVisit.get && SQVisit.get()) || !url() || (window.S && S.started)) return orig(mode, trial);
      var sid = sidNow(); if (!sid) return orig(mode, trial);
      var ok = window.SQPicker && SQPicker.who && SQPicker.who(); if (!ok) return orig(mode, trial);   // ให้ตัวกั้นรหัสลับทำงานตามเดิม
      var done = false, t = setTimeout(function () { finish(null); }, WAIT_MS);
      function finish(d) {
        if (done) return; done = true; clearTimeout(t);
        var off = offerOf(d);
        if (!off) return start(mode, d, null);
        ask(sid, d, off, function (choice) { start(mode, d, choice); });
      }
      fetchR(sid, finish);
    };
    function start(mode, d, choice) {
      RES = choice ? { c: choice, d: d } : null;
      hookAssess();
      orig(mode, false);
      syncAssess(d);
      if (RES) try { Logger.add({ ep: CFG.EP, level: 'RESUME', goal_code: CFG.GOAL_CODE, question: choice.post ? 'to=POST' : 'to=L' + (choice.k + 1), answer: '', correct: '', attempts: '', hints_used: '', time_sec: '', exp: '' }); } catch (e) {}
    }
    wrapped._pick = true; wrapped._resume = true;
    window.begin = wrapped;
    // ข้ามคัตซีน บทเปิด แบบทดสอบก่อนเรียน และบรีฟ เมื่อเล่นต่อ
    var pc = window.playCutscene;
    if (typeof pc === 'function') window.playCutscene = function (done) { if (RES) return done(); return pc.apply(this, arguments); };
    var pd = window.playDialog;
    if (typeof pd === 'function') window.playDialog = function (lines, done) {
      if (RES && typeof INTRO !== 'undefined' && lines === INTRO) return done();
      return pd.apply(this, arguments);
    };
    return true;
  }
  // Assess ถูกเขียนทับโดย assess-typed ภายหลัง จึงครอบตอนเริ่มเล่นจริง
  function hookAssess() {
    if (!window.Assess) return;
    if (!Assess.pre._rs) { var op = Assess.pre; Assess.pre = function (done) { if (RES) return done(); return op.apply(this, arguments); }; Assess.pre._rs = 1; }
    if (!Assess.brief._rs) {
      var ob = Assess.brief;
      Assess.brief = function (done) {
        if (!RES) return ob.apply(this, arguments);
        var r = RES; RES = null;
        if (r.c.post) goPost(r.d); else fastForward(r.c.k, r.d);
      };
      Assess.brief._rs = 1;
    }
  }
  var iv = setInterval(function () { if (install()) clearInterval(iv); }, 300);
  window.SQResume = { _R: R, fetch: fetchR, offer: offerOf };
})();
