// ===== แบบทดสอบก่อน/หลังเรียน + บรีฟภารกิจ + บรีฟผลของฉัน =====
// ลำดับ: บทเปิด (เพอร์ซี่ตื่น) → แบบทดสอบก่อนเรียน → บรีฟภารกิจ → ฝึก/6 ด่าน → สรุปผล → ติ๊กภารกิจ → แบบทดสอบหลังเรียน → บรีฟผล
// ข้อสอบแก้ได้ที่ ASSESS_ITEMS (ข้อแรกของ opts คือคำตอบที่ถูก ระบบสลับลำดับให้เองตอนแสดง)
// ผลส่งเข้าแท็บ Logs: level = PRE-1…PRE-5 / POST-1…POST-5 (รายข้อ) และ PRE / POST (คะแนนรวม)

var ASSESS_ITEMS = {
  // EP06: ข้อละ 1 จุดประสงค์ เรียงง่าย → ยาก: 1 กำไรร้อยละ · 2 ขาดทุนร้อยละ · 3 ราคาขายเมื่อกำไร · 4 ราคาขายเมื่อขาดทุน · 5 เทียบกำไรร้อยละ
  // ตัวลวงมาจากความเข้าใจผิดจริง (ดูเอกสาร "STEAM QUEST EP06 — สถานีการค้าอวกาศ"): ตอบกำไรเป็นเงิน · เทียบกับราคาขายแทนทุน · บวก/ลบสลับ · เทียบแค่จำนวนเงินกำไร
  // ชุดหลังเรียนเป็นข้อคู่ขนานกับก่อนเรียน (ทักษะเดียวกัน ตัวเลขต่างกัน) · ตัวเลขไม่ซ้ำกับโจทย์ในเกม
  pre: [
    { skill: 'หากำไรร้อยละ', q: 'ซื้อมา 200 บาท ขาย 240 บาท\nได้กำไรกี่เปอร์เซ็นต์?', opts: ['20%', '40%', '17%', '120%'] },
    { skill: 'หาขาดทุนร้อยละ', q: 'ซื้อมา 500 บาท ขาย 450 บาท\nขาดทุนกี่เปอร์เซ็นต์?', opts: ['10%', '50%', '11%', '90%'] },
    { skill: 'หาราคาขายเมื่อรู้กำไร (2 ขั้นตอน)', q: 'ซื้อมา 300 บาท ต้องการกำไร 20%\nต้องขายกี่บาท?', opts: ['360', '60', '320', '240'] },
    { skill: 'หาราคาขายเมื่อรู้ขาดทุน (2 ขั้นตอน)', q: 'ซื้อมา 400 บาท ขายขาดทุน 25%\nขายไปกี่บาท?', opts: ['300', '100', '500', '375'] },
    { skill: 'เปรียบเทียบกำไรร้อยละ', q: 'ร้าน A ทุน 200 บาท กำไร 40 บาท\nร้าน B ทุน 500 บาท กำไร 75 บาท\nร้านไหนได้กำไรร้อยละมากกว่า?', opts: ['ร้าน A', 'ร้าน B', 'เท่ากัน', 'บอกไม่ได้'] }
  ],
  post: [
    { skill: 'หากำไรร้อยละ', q: 'ซื้อมา 400 บาท ขาย 500 บาท\nได้กำไรกี่เปอร์เซ็นต์?', opts: ['25%', '100%', '20%', '125%'], sol: 'กำไร = 500 − 400 = 100 → [[100/400]] = [[25/100]] = 25%', trap: {'100': '100 คือกำไรเป็นบาท ต้องเทียบกับทุน 400', '20': 'ต้องเทียบกำไรกับทุน 400 ไม่ใช่ราคาขาย 500', '125': '125% คือราคาขายเทียบกับทุน โจทย์ถามกำไร'} },
    { skill: 'หาขาดทุนร้อยละ', q: 'ซื้อมา 300 บาท ขาย 240 บาท\nขาดทุนกี่เปอร์เซ็นต์?', opts: ['20%', '60%', '25%', '80%'], sol: 'ขาดทุน = 300 − 240 = 60 → [[60/300]] = [[20/100]] = 20%', trap: {'60': '60 คือขาดทุนเป็นบาท ต้องเทียบกับทุน 300', '25': 'ต้องเทียบกับทุน 300 ไม่ใช่ราคาขาย 240', '80': '80% คือราคาขายเทียบกับทุน โจทย์ถามขาดทุน'} },
    { skill: 'หาราคาขายเมื่อรู้กำไร (2 ขั้นตอน)', q: 'ซื้อมา 500 บาท ต้องการกำไร 10%\nต้องขายกี่บาท?', opts: ['550', '50', '510', '450'], sol: 'ขั้นที่ 1: กำไร = 10% ของ 500 = 50\nขั้นที่ 2: ขาย = 500 + 50 = 550 บาท', trap: {'50': '50 คือกำไร (ขั้นที่ 1) ยังต้องบวกกับทุน', '510': 'ไม่ใช่บวก 10 ต้องหา 10% ของ 500 ก่อน', '450': 'กำไรต้องบวก ไม่ใช่ลบ'} },
    { skill: 'หาราคาขายเมื่อรู้ขาดทุน (2 ขั้นตอน)', q: 'ซื้อมา 600 บาท ขายขาดทุน 10%\nขายไปกี่บาท?', opts: ['540', '60', '660', '590'], sol: 'ขั้นที่ 1: ขาดทุน = 10% ของ 600 = 60\nขั้นที่ 2: ขาย = 600 − 60 = 540 บาท', trap: {'60': '60 คือขาดทุน (ขั้นที่ 1) ยังต้องลบออกจากทุน', '660': 'ขาดทุนต้องลบ ไม่ใช่บวก', '590': 'ไม่ใช่ลบ 10 ต้องหา 10% ของ 600 ก่อน'} },
    { skill: 'เปรียบเทียบกำไรร้อยละ', q: 'ร้าน A ทุน 400 บาท กำไร 60 บาท\nร้าน B ทุน 250 บาท กำไร 50 บาท\nร้านไหนได้กำไรร้อยละมากกว่า?', opts: ['ร้าน B', 'ร้าน A', 'เท่ากัน', 'บอกไม่ได้'], sol: 'ร้าน A: [[60/400]] = 15% · ร้าน B: [[50/250]] = 20% → ร้าน B ได้กำไรร้อยละมากกว่า' }
  ]
};

// ภารกิจ 3 ข้อ และด่านที่ใช้ติ๊ก (ลำดับด่านเริ่มที่ 0)
var MISSIONS = [
  { text: 'หากำไรและขาดทุน คิดเป็นร้อยละของทุนได้', levels: [0, 1] },
  { text: 'หาราคาขาย เมื่อรู้ร้อยละของกำไรหรือขาดทุนได้', levels: [2, 3] },
  { text: 'เปรียบเทียบกำไรร้อยละ และตั้งราคาที่ยุติธรรมได้', levels: [4, 5] }
];

// บทพูดเพอร์ซี่ชุดบรีฟ (ไฟล์เสียง assets/voice/dlg/brief_01…09.mp3 ลำดับตรงกับรายการนี้)
var BRIEF_TEXT = [
  'ก่อนช่วยพ่อค้า ลองตอบคำถาม 5 ข้อนี้ก่อน ไม่ต้องกังวล ยังไม่ต้องได้เต็ม',
  'ภารกิจที่ 1: หากำไรและขาดทุน คิดเป็นร้อยละของทุน',
  'ภารกิจที่ 2: หาราคาขาย เมื่อรู้ร้อยละของกำไรหรือขาดทุน',
  'ภารกิจที่ 3: เปรียบเทียบกำไรร้อยละ และตั้งราคาที่ยุติธรรม',
  'ภารกิจสำเร็จครบ! ดูเช็กลิสต์ของตัวเองได้เลย',
  'ตอนนี้ลองตอบคำถามแบบเดิมอีกครั้ง ดูซิว่าพลังสมองเพิ่มขึ้นเท่าไร',
  'สุดยอด! ได้เต็มทุกข้อ เป็นพ่อค้าที่ยุติธรรมที่สุดในสถานี!',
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
