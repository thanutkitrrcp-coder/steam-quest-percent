// ===== แบบทดสอบก่อน/หลังเรียน + บรีฟภารกิจ + บรีฟผลของฉัน =====
// ลำดับ: บทเปิด (เพอร์ซี่ตื่น) → แบบทดสอบก่อนเรียน → บรีฟภารกิจ → ฝึก/6 ด่าน → สรุปผล → ติ๊กภารกิจ → แบบทดสอบหลังเรียน → บรีฟผล
// ข้อสอบแก้ได้ที่ ASSESS_ITEMS (ข้อแรกของ opts คือคำตอบที่ถูก ระบบสลับลำดับให้เองตอนแสดง)
// ผลส่งเข้าแท็บ Logs: level = PRE-1…PRE-5 / POST-1…POST-5 (รายข้อ) และ PRE / POST (คะแนนรวม)

var ASSESS_ITEMS = {
  // EP02: ข้อละ 1 จุดประสงค์ เรียงง่าย → ยาก: 1 K ความสัมพันธ์ · 2 P1 เศษส่วน→ร้อยละ · 3 P1 ทศนิยม→ร้อยละ · 4 P2 ร้อยละ→ทศนิยม · 5 ครบสามรูป
  // ตัวลวงมาจากความเข้าใจผิดจริง (ดูเอกสาร "EP02 ออกแบบสื่อ VR") · ไม่ใช้ 35% และ 75% เพราะเป็นรหัสในเนื้อเรื่อง · ตัวเลขไม่ซ้ำกับในเกมและใบงาน
  pre: [
    { skill: 'ความสัมพันธ์ของเศษส่วนที่มีตัวส่วนเป็น 100 กับร้อยละ', q: 'ข้อใดเท่ากับ 25%?', opts: ['[[25/100]]', '[[25/10]]', '2.5', '[[1/25]]'] },
    { skill: 'เปลี่ยนเศษส่วนเป็นร้อยละ', q: '[[3/5]] เท่ากับร้อยละเท่าใด?', opts: ['60%', '35%', '53%', '30%'] },
    { skill: 'เปลี่ยนทศนิยมเป็นร้อยละ', q: '0.7 เท่ากับร้อยละเท่าใด?', opts: ['70%', '7%', '0.7%', '700%'] },
    { skill: 'เปลี่ยนร้อยละเป็นทศนิยม', q: '4% เขียนเป็นทศนิยมได้เท่าใด?', opts: ['0.04', '0.4', '4.0', '0.004'] },
    { skill: 'เศษส่วน ทศนิยม ร้อยละ ที่เท่ากัน', q: 'การ์ดชุดใดมีค่าเท่ากันทั้ง 3 ใบ?', opts: ['[[3/20]] , 0.15 , 15%', '[[3/20]] , 0.3 , 30%', '[[3/20]] , 0.17 , 17%', '[[3/20]] , 0.23 , 23%'] }
  ],
  post: [
    { skill: 'ความสัมพันธ์ของเศษส่วนที่มีตัวส่วนเป็น 100 กับร้อยละ', q: 'ข้อใดเท่ากับ 40%?', opts: ['[[40/100]]', '[[40/10]]', '4.0', '[[1/40]]'], sol: '40% = 40 ส่วนจาก 100 ส่วน = [[40/100]]' },
    { skill: 'เปลี่ยนเศษส่วนเป็นร้อยละ', q: '[[4/5]] เท่ากับร้อยละเท่าใด?', opts: ['80%', '45%', '54%', '40%'], sol: '[[4/5]] = [[4×20/5×20]] = [[80/100]] = 80%', trap: {'45': 'ไม่ใช่เอาตัวเลขมาต่อกัน ต้องทำตัวส่วนให้เป็น 100 ก่อน', '54': 'ไม่ใช่เอาตัวเลขมาต่อกัน ต้องทำตัวส่วนให้เป็น 100 ก่อน', '40': '4 ส่วนจาก 5 ส่วน ไม่ใช่ 4 ส่วนจาก 10 ส่วน ตัวส่วน 5 ต้องคูณ 20 จึงเป็น 100'} },
    { skill: 'เปลี่ยนทศนิยมเป็นร้อยละ', q: '0.3 เท่ากับร้อยละเท่าใด?', opts: ['30%', '3%', '0.3%', '300%'], sol: '0.3 = [[3/10]] = [[30/100]] = 30% (ทศนิยม × 100)', trap: {'3': '0.3 คือ 3 ส่วนจาก 10 = 30 ส่วนจาก 100 ต้องคูณ 100 ไม่ใช่ 10', '300': '0.3 × 100 = 30 ไม่ใช่ 300'} },
    { skill: 'เปลี่ยนร้อยละเป็นทศนิยม', q: '6% เขียนเป็นทศนิยมได้เท่าใด?', opts: ['0.06', '0.6', '6.0', '0.006'], sol: '6% = [[6/100]] = 0.06 (ร้อยละ ÷ 100)' },
    { skill: 'เศษส่วน ทศนิยม ร้อยละ ที่เท่ากัน', q: 'การ์ดชุดใดมีค่าเท่ากันทั้ง 3 ใบ?', opts: ['[[7/25]] , 0.28 , 28%', '[[7/25]] , 0.7 , 70%', '[[7/25]] , 0.18 , 18%', '[[7/25]] , 0.32 , 32%'], sol: '[[7/25]] = [[28/100]] = 0.28 = 28%' }
  ]
};

// ภารกิจ 3 ข้อ และด่านที่ใช้ติ๊ก (ลำดับด่านเริ่มที่ 0)
var MISSIONS = [
  { text: 'บอกความสัมพันธ์ของเศษส่วนที่มีตัวส่วนเป็น 100 กับร้อยละได้', levels: [0] },
  { text: 'เปลี่ยนเศษส่วนและทศนิยมเป็นร้อยละได้', levels: [1, 2] },
  { text: 'เปลี่ยนร้อยละเป็นเศษส่วนและทศนิยมได้', levels: [3, 4, 5] }
];

// บทพูดเพอร์ซี่ชุดบรีฟ (ไฟล์เสียง assets/voice/dlg/brief_01…09.mp3 ลำดับตรงกับรายการนี้)
var BRIEF_TEXT = [
  'ก่อนถอดรหัส ลองตอบคำถาม 5 ข้อนี้ก่อน ไม่ต้องกังวล ยังไม่ต้องได้เต็ม',
  'ภารกิจที่ 1: บอกให้ได้ว่า เศษส่วนที่มีตัวส่วนเป็น 100 กับร้อยละ เกี่ยวกันอย่างไร',
  'ภารกิจที่ 2: เปลี่ยนเศษส่วนและทศนิยม ให้เป็นร้อยละ',
  'ภารกิจที่ 3: เปลี่ยนร้อยละกลับเป็นเศษส่วนและทศนิยม',
  'ภารกิจสำเร็จครบ! ดูเช็กลิสต์ของตัวเองได้เลย',
  'ตอนนี้ลองตอบคำถามชุดเดิมอีกครั้ง ดูซิว่าพลังสมองเพิ่มขึ้นเท่าไร',
  'สุดยอด! ได้เต็มทุกข้อ เป็นนักถอดรหัสตัวจริง!',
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
