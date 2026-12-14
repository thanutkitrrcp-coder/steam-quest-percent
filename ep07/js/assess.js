// ===== แบบทดสอบก่อน/หลังเรียน + บรีฟภารกิจ + บรีฟผลของฉัน =====
// ลำดับ: บทเปิด (เพอร์ซี่ตื่น) → แบบทดสอบก่อนเรียน → บรีฟภารกิจ → ฝึก/6 ด่าน → สรุปผล → ติ๊กภารกิจ → แบบทดสอบหลังเรียน → บรีฟผล
// ข้อสอบแก้ได้ที่ ASSESS_ITEMS (ข้อแรกของ opts คือคำตอบที่ถูก ระบบสลับลำดับให้เองตอนแสดง)
// ผลส่งเข้าแท็บ Logs: level = PRE-1…PRE-5 / POST-1…POST-5 (รายข้อ) และ PRE / POST (คะแนนรวม)

var ASSESS_ITEMS = {
  // EP07: ทุกข้อเป็นโจทย์ 2 ขั้นตอน เรียงตามด่าน: 1 ลดราคา · 2 กำไร · 3 ราคาเพิ่มขึ้น · 4 หักแล้วเหลือ · 5 ส่วนที่เหลือคิดเป็นร้อยละ
  // ตัวลวง (ดูเอกสาร "STEAM QUEST EP07 — ปฏิบัติการสองขั้นพิชิตรหัส"): ลบ/บวกร้อยละตรง ๆ · ตอบคำตอบขั้นที่ 1 · บวกแทนลบ · ตอบส่วนที่ใช้ไป · ตอบจำนวนแทนร้อยละ
  // ชุดหลังเรียนเป็นข้อคู่ขนาน (ทักษะเดียวกัน ขั้นตอนเดียวกัน ตัวลวงชนิดเดียวกัน ตัวเลขต่างกัน)
  pre: [
    { skill: 'ลดราคา (2 ขั้นตอน)', q: 'ราคา 400 เหรียญ ลด 25%\nต้องจ่ายกี่เหรียญ?', opts: ['300', '375', '100', '500'] },
    { skill: 'กำไร (2 ขั้นตอน)', q: 'ทุน 300 เหรียญ กำไร 20%\nขายกี่เหรียญ?', opts: ['360', '60', '320', '240'] },
    { skill: 'ราคาเพิ่มขึ้น (2 ขั้นตอน)', q: 'ค่าพลังงาน 500 เหรียญ ขึ้น 10%\nราคาใหม่เท่าไร?', opts: ['550', '50', '510', '450'] },
    { skill: 'หักร้อยละแล้วหาส่วนที่เหลือ', q: 'พลังงาน 600 หน่วย ถูกหัก 30%\nเหลือกี่หน่วย?', opts: ['420', '180', '570', '780'] },
    { skill: 'ส่วนที่เหลือคิดเป็นร้อยละ', q: 'พลังงาน 200 หน่วย ใช้ไป 50 หน่วย\nเหลือกี่เปอร์เซ็นต์?', opts: ['75%', '25%', '150', '50%'] }
  ],
  post: [
    { skill: 'ลดราคา (2 ขั้นตอน)', q: 'ราคา 800 เหรียญ ลด 25%\nต้องจ่ายกี่เหรียญ?', opts: ['600', '775', '200', '1,000'], sol: 'ขั้นที่ 1: ส่วนลด = 25% ของ 800 = 200\nขั้นที่ 2: จ่าย = 800 − 200 = 600 เหรียญ', trap: {'775': 'ไม่ใช่ลบ 25 ตรง ๆ ต้องหา 25% ของ 800 ก่อน', '200': '200 คือส่วนลด (ขั้นที่ 1) ยังต้องลบออกจาก 800', '1000': 'ลดราคาต้องลบ ไม่ใช่บวก'} },
    { skill: 'กำไร (2 ขั้นตอน)', q: 'ทุน 400 เหรียญ กำไร 20%\nขายกี่เหรียญ?', opts: ['480', '80', '420', '320'], sol: 'ขั้นที่ 1: กำไร = 20% ของ 400 = 80\nขั้นที่ 2: ขาย = 400 + 80 = 480 เหรียญ', trap: {'80': '80 คือกำไร (ขั้นที่ 1) ยังต้องบวกกับทุน', '420': 'ไม่ใช่บวก 20 ตรง ๆ ต้องหา 20% ของ 400 ก่อน', '320': 'กำไรต้องบวก ไม่ใช่ลบ'} },
    { skill: 'ราคาเพิ่มขึ้น (2 ขั้นตอน)', q: 'ค่าพลังงาน 300 เหรียญ ขึ้น 10%\nราคาใหม่เท่าไร?', opts: ['330', '30', '310', '270'], sol: 'ขั้นที่ 1: ส่วนที่ขึ้น = 10% ของ 300 = 30\nขั้นที่ 2: ราคาใหม่ = 300 + 30 = 330 เหรียญ', trap: {'30': '30 คือส่วนที่ขึ้น (ขั้นที่ 1) ยังต้องบวกกับราคาเดิม', '310': 'ไม่ใช่บวก 10 ตรง ๆ ต้องหา 10% ของ 300 ก่อน', '270': 'ราคาขึ้นต้องบวก ไม่ใช่ลบ'} },
    { skill: 'หักร้อยละแล้วหาส่วนที่เหลือ', q: 'พลังงาน 900 หน่วย ถูกหัก 30%\nเหลือกี่หน่วย?', opts: ['630', '270', '870', '1,170'], sol: 'ขั้นที่ 1: ถูกหัก = 30% ของ 900 = 270\nขั้นที่ 2: เหลือ = 900 − 270 = 630 หน่วย', trap: {'270': '270 คือส่วนที่ถูกหัก โจทย์ถามส่วนที่เหลือ', '870': 'ไม่ใช่ลบ 30 ตรง ๆ ต้องหา 30% ของ 900 ก่อน', '1170': 'ถูกหักต้องลบ ไม่ใช่บวก'} },
    { skill: 'ส่วนที่เหลือคิดเป็นร้อยละ', q: 'พลังงาน 400 หน่วย ใช้ไป 100 หน่วย\nเหลือกี่เปอร์เซ็นต์?', opts: ['75%', '25%', '300', '50%'], sol: 'ขั้นที่ 1: เหลือ = 400 − 100 = 300 หน่วย\nขั้นที่ 2: [[300/400]] = [[75/100]] = 75%', trap: {'25': '25% คือส่วนที่ใช้ไป โจทย์ถามส่วนที่เหลือ', '300': '300 คือจำนวนหน่วยที่เหลือ ต้องเทียบกับ 400 ให้เป็นร้อยละ'} }
  ]
};

// ภารกิจ 3 ข้อ และด่านที่ใช้ติ๊ก (ลำดับด่านเริ่มที่ 0)
var MISSIONS = [
  { text: 'ไขรหัสลดราคาและกำไร หาส่วนที่ลดหรือกำไรก่อน แล้วหาคำตอบสุดท้าย', levels: [0, 1] },
  { text: 'ไขรหัสราคาที่เพิ่มขึ้น และพลังงานที่ถูกหัก', levels: [2, 3] },
  { text: 'หาส่วนที่เหลือคิดเป็นร้อยละ แล้วปลดกุญแจชั้นสุดท้าย', levels: [4, 5] }
];

// บทพูดเพอร์ซี่ชุดบรีฟ (ไฟล์เสียง assets/voice/dlg/brief_01…09.mp3 ลำดับตรงกับรายการนี้)
var BRIEF_TEXT = [
  'ก่อนไขรหัส ลองตอบคำถาม 5 ข้อนี้ก่อน ไม่ต้องกังวล ยังไม่ต้องได้เต็ม',
  'ภารกิจที่ 1: ไขรหัสลดราคาและกำไร หาส่วนที่ลดหรือกำไรก่อน แล้วค่อยหาคำตอบสุดท้าย',
  'ภารกิจที่ 2: ไขรหัสราคาที่เพิ่มขึ้น และพลังงานที่ถูกหัก',
  'ภารกิจที่ 3: หาว่าส่วนที่เหลือคิดเป็นร้อยละเท่าไร แล้วปลดกุญแจชั้นสุดท้าย',
  'ภารกิจสำเร็จครบ! ดูเช็กลิสต์ของตัวเองได้เลย',
  'ตอนนี้ลองตอบคำถามแบบเดิมอีกครั้ง ดูซิว่าพลังสมองเพิ่มขึ้นเท่าไร',
  'สุดยอด! ได้เต็มทุกข้อ ไขรหัสสองขั้นได้ทุกกุญแจ!',
  'เก่งขึ้นจริง ๆ คะแนนเพิ่มขึ้นจากก่อนเล่นแล้ว!',
  'ไม่เป็นไรนะ ข้อที่ยังผิด เดี๋ยวเราไปฝึกต่อในใบงานกัน'
];
function briefLines(idx) {
  var arr = idx.map(function (i) { var ln = ['เพอร์ซี่', BRIEF_TEXT[i]]; ln.vi = i; return ln; });
  arr.vkey = 'brief'; return arr;
}

var Assess = {
  run: null, opts: [], panel: null,
  enabled: function () { return CFG.PREPOST !== false; },
  key: function () { return 'sq_assess_' + CFG.EP + '_' + S.sid; },
  load: function () {
    if (S.trial) return S.assessTrial || (S.assessTrial = {});
    try { return JSON.parse(localStorage.getItem(this.key())) || {}; } catch (e) { return {}; }
  },
  save: function (d) {
    if (S.trial) { S.assessTrial = d; return; }
    try { localStorage.setItem(this.key(), JSON.stringify(d)); } catch (e) {}
  },

  buildUI: function (world) {
    // แผงโฮโลแกรม (ภารกิจ / ผลของฉัน) ลอยหน้าประตู
    this.panel = textEnt(world, '0 1.3 -1.62', { text: '', width: 1.76, height: 0.98, size: 0.062, border: C.cyan, align: 'left', weight: '600' });
    this.panel.object3D.visible = false;
    // ตัวเลือก 4 ข้อ ใต้ตาราง 100 ช่อง (ตำแหน่งเดียวกับกล่องบทพูด ไม่บังตาราง)
    var self = this;
    this.opts = [0, 1, 2, 3].map(function (i) {
      var x = (i % 2 ? 0.45 : -0.45), y = (i < 2 ? 0.44 : 0.25);
      var b = button(world, x + ' ' + y + ' -1.6', '', 0.86, 0.15, function () { if (S.mode === 'level') onChoice(i); else self.pick(i); }, { border: C.cyan, size: 0.054 });
      b.object3D.visible = false; b.classList.remove('clickable');
      return b;
    });
  },
  showPanel: function (text, border) {
    setText(this.panel, text, { border: border || C.cyan });
    show(this.panel, true);
  },
  hidePanel: function () { if (this.panel) this.panel.object3D.visible = false; },

  // ---------- บรีฟภารกิจ ----------
  missionText: function (ticks) {
    return 'ภารกิจของผู้พิทักษ์ร้อยละ\n' + MISSIONS.map(function (m, i) {
      return (ticks ? (ticks[i] ? '✓ ' : '○ ') : '◇ ') + (i + 1) + '. ' + m.text;
    }).join('\n');
  },
  missionTicks: function () {
    return MISSIONS.map(function (m) { return m.levels.every(function (l) { return S.results[l] && S.results[l].correct; }); });
  },
  brief: function (done) {
    if (CFG.BRIEF === false) return done();
    var self = this;
    this.showPanel(this.missionText(null), C.cyan); say('ภารกิจ 3 ข้อ พร้อมไหม?');
    playDialog(briefLines([1, 2, 3]), function () { self.hidePanel(); done(); });
  },

  // ---------- แบบทดสอบ ----------
  pre: function (done) {
    var d = this.load();
    if (!this.enabled() || d.pre) return done();
    var self = this;
    playDialog(briefLines([0]), function () { self.test('pre', done); });
  },
  postPending: function () { return this.enabled() && !this.load().post; },
  test: function (kind, done) {
    var items = ASSESS_ITEMS[kind];
    this.run = { kind: kind, i: -1, items: items, ans: [], done: done, busy: false };
    S.mode = 'test'; setAnswerUI('none'); showRowBtns(false); castTo('side'); setSpeaker('');
    say(kind === 'pre' ? 'เลือกคำตอบที่คิดว่าใช่นะ' : 'ลองดูอีกครั้ง สู้ ๆ!');
    this.next();
  },
  next: function () {
    var r = this.run; r.i++;
    if (r.i >= r.items.length) return this.finish();
    var it = r.items[r.i], label = r.kind === 'pre' ? 'แบบทดสอบก่อนเรียน' : 'แบบทดสอบหลังเรียน';
    S.cells.fill(0);
    if (it.cyan) fillRowMajor(it.cyan, 1, 0);
    if (it.pink) fillRowMajor(it.pink, 2, it.cyan || 0);
    paintAll(true);
    setText(UI.question, label + ' ข้อ ' + (r.i + 1) + '/' + r.items.length + '\n' + it.q, { border: C.cyan });
    // สลับลำดับตัวเลือก
    var order = [0, 1, 2, 3];
    for (var k = 3; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)), t = order[k]; order[k] = order[j]; order[j] = t; }
    r.order = order; r.t0 = performance.now(); r.busy = false;
    this.opts.forEach(function (b, n) { setText(b, it.opts[order[n]], { border: C.cyan }); show(b, true); });
    this.syncPad();
    refreshRaycasters();
  },
  pick: function (n) {
    var r = this.run; if (!r || r.busy || S.mode !== 'test') return;
    r.busy = true;
    var it = r.items[r.i], chosen = r.order[n], correct = chosen === 0, sec = Math.round((performance.now() - r.t0) / 1000);
    r.ans.push({ c: chosen, ok: correct });
    Sound.cell(); haptic(0.3, 30);
    setText(this.opts[n], it.opts[chosen], { border: C.mint });   // แค่ยืนยันว่าเลือกแล้ว ไม่บอกถูก/ผิด
    Logger.add({ ep: CFG.EP, level: (r.kind === 'pre' ? 'PRE-' : 'POST-') + (r.i + 1), goal_code: CFG.GOAL_CODE,
      question: 'skill=' + it.skill + ';q=' + it.q + (it.cyan ? ';cyan=' + it.cyan : '') + (it.pink ? ';pink=' + it.pink : ''),
      answer: it.opts[chosen], correct: correct, attempts: 1, hints_used: 0, time_sec: sec, exp: '', answers: 'opt' + chosen });
    var self = this;
    setTimeout(function () { self.next(); }, 450);
  },
  finish: function () {
    var r = this.run, score = r.ans.filter(function (a) { return a.ok; }).length, d = this.load();
    d[r.kind] = r.ans.map(function (a) { return a.ok ? 1 : 0; }); d[r.kind + 'Score'] = score; this.save(d);
    Logger.add({ ep: CFG.EP, level: r.kind === 'pre' ? 'PRE' : 'POST', goal_code: CFG.GOAL_CODE, question: 'score',
      answer: score + '/' + r.items.length, correct: score, attempts: '', hints_used: '', time_sec: '', exp: '' });
    this.opts.forEach(function (b) { show(b, false); });
    S.cells.fill(0); paintAll();
    setText(UI.question, '', { border: C.cyan });
    this.run = null; this.syncPad(); refreshRaycasters();
    r.done();
  },
  // มือถือแนวตั้ง: ใช้ปุ่มตัวเลือกในฉาก (อยู่ใต้ตาราง มองเห็นได้) จึงซ่อนแป้นตัวเลข 2D
  syncPad: function () { syncPad2D(); },

  // ---------- หลังจบเกม: ติ๊กภารกิจ → แบบทดสอบหลังเรียน → บรีฟผล ----------
  after: function (done) {
    var self = this;
    setText(UI.question, '', { border: C.cyan }); show(UI.btnNext, false); syncPad2D(); refreshRaycasters();
    this.showPanel(this.missionText(this.missionTicks()), C.mint);
    playDialog(briefLines([4]), function () {
      self.hidePanel();
      playDialog(briefLines([5]), function () {
        self.test('post', function () { self.report(done); });
      });
    });
  },
  report: function (done) {
    var d = this.load(), post = d.post || [], pre = d.pre, n = ASSESS_ITEMS.post.length;
    var dots = function (s) { var o = ''; for (var i = 0; i < n; i++) o += i < s ? '●' : '○'; return o; };
    var lines = ['ผลของฉัน'];
    if (pre) lines.push('ก่อนเรียน  ' + dots(d.preScore) + '  ' + d.preScore + '/' + n);
    lines.push('หลังเรียน  ' + dots(d.postScore) + '  ' + d.postScore + '/' + n);
    ASSESS_ITEMS.post.forEach(function (it, i) { lines.push((post[i] ? '✓ ' : '→ ฝึกเพิ่ม: ') + it.skill); });
    this.showPanel(lines.join('\n'), C.mint);
    if (d.postScore >= n || (pre && d.postScore > d.preScore)) { castCheer(); Sound.good(); }
    var which = d.postScore >= n ? 6 : (pre ? d.postScore > d.preScore : d.postScore >= 3) ? 7 : 8;
    playDialog(briefLines([which]), function () { done(); });
  }
};
