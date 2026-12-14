// ===== แบบทดสอบก่อน/หลังเรียน + บรีฟภารกิจ + บรีฟผลของฉัน =====
// ลำดับ: บทเปิด (เพอร์ซี่ตื่น) → แบบทดสอบก่อนเรียน → บรีฟภารกิจ → ฝึก/6 ด่าน → สรุปผล → ติ๊กภารกิจ → แบบทดสอบหลังเรียน → บรีฟผล
// ข้อสอบแก้ได้ที่ ASSESS_ITEMS (ข้อแรกของ opts คือคำตอบที่ถูก ระบบสลับลำดับให้เองตอนแสดง)
// ผลส่งเข้าแท็บ Logs: level = PRE-1…PRE-5 / POST-1…POST-5 (รายข้อ) และ PRE / POST (คะแนนรวม)

var ASSESS_ITEMS = {
  // EP04: ข้อละ 1 จุดประสงค์ เรียงง่าย → ยาก: 1 K ความหมาย · 2–3 P1 ทำตัวส่วนเป็น 100 · 4 P2 บัญญัติไตรยางศ์ · 5 สถานการณ์ 2 ขั้นตอน
  // ตัวลวงมาจากความเข้าใจผิดจริง (ดูเอกสาร "STEAM QUEST EP04 — เอกสารออกแบบ"): ตอบจำนวนที่มี · ตอบส่วนที่เหลือ · เอาทั้งหมดหารส่วน
  // ตัวเลขไม่ซ้ำกับโจทย์ในเกมและใบงาน
  pre: [
    { skill: 'ความหมายของ "เป็นร้อยละเท่าใดของ"', q: 'ทั้งหมด 50 มีอยู่ 20\nคิดเป็นร้อยละเท่าใด?', opts: ['40', '20', '30', '70'] },
    { skill: 'หาร้อยละ (ทำตัวส่วนเป็น 100)', q: '60 เป็นร้อยละเท่าใดของ 200?', opts: ['30', '60', '140', '120'] },
    { skill: 'หาร้อยละ (ทำตัวส่วนเป็น 100)', q: '75 เป็นร้อยละเท่าใดของ 300?', opts: ['25', '75', '4', '225'] },
    { skill: 'บัญญัติไตรยางศ์', q: 'ทั้งหมด 600 เสียหาย 90\nถ้าทั้งหมดเป็น 100 จะเสียหายเท่าใด?', opts: ['15', '90', '510', '690'] },
    { skill: 'ร้อยละในสถานการณ์ (2 ขั้นตอน)', q: 'ถังจุ 400 หน่วย ใช้ไป 300 หน่วย\nเหลืออยู่กี่เปอร์เซ็นต์?', opts: ['25', '75', '100', '300'] }
  ],
  post: [
    { skill: 'ความหมายของ "เป็นร้อยละเท่าใดของ"', q: 'ทั้งหมด 25 มีอยู่ 9\nคิดเป็นร้อยละเท่าใด?', opts: ['36', '9', '16', '34'], sol: '[[9/25]] = [[9×4/25×4]] = [[36/100]] = 36%', trap: {'9': '9 คือจำนวนที่มี ต้องเทียบกับทั้งหมด 25 แล้วทำตัวส่วนเป็น 100', '16': 'ไม่ใช่ลบกัน ต้องเขียน [[9/25]] แล้วทำตัวส่วนเป็น 100', '34': 'ไม่ใช่บวกกัน ต้องเขียน [[9/25]] แล้วทำตัวส่วนเป็น 100'} },
    { skill: 'หาร้อยละ (ทำตัวส่วนเป็น 100)', q: '80 เป็นร้อยละเท่าใดของ 400?', opts: ['20', '80', '320', '5'], sol: '[[80/400]] = [[20/100]] = 20% (ตัวเศษและตัวส่วนหารด้วย 4)', trap: {'80': '80 คือจำนวนที่มี ต้องเทียบกับ 400', '320': 'ไม่ใช่ลบกัน ต้องเขียน [[80/400]] แล้วทำตัวส่วนเป็น 100', '5': 'กลับเศษกับส่วนอยู่ ต้องเป็น [[80/400]] ไม่ใช่ [[400/80]]'} },
    { skill: 'หาร้อยละ (ทำตัวส่วนเป็น 100)', q: '90 เป็นร้อยละเท่าใดของ 150?', opts: ['60', '90', '40', '240'], sol: '[[90/150]] = [[60/100]] = 60% (หารด้วย 3 แล้วคูณ 2 หรือ 90 ÷ 1.5)', trap: {'90': '90 คือจำนวนที่มี ต้องเทียบกับ 150', '40': '40% คือส่วนที่เหลือ โจทย์ถาม 90 เป็นร้อยละเท่าใดของ 150'} },
    { skill: 'บัญญัติไตรยางศ์', q: 'ทั้งหมด 700 เสียหาย 140\nถ้าทั้งหมดเป็น 100 จะเสียหายเท่าใด?', opts: ['20', '140', '560', '5'], sol: '700 ย่อเป็น 100 (÷ 7) → เสียหาย 140 ÷ 7 = 20', trap: {'140': '140 คือที่เสียหายจากทั้งหมด 700 ต้องย่อทั้งสองจำนวนด้วย 7', '560': '560 คือส่วนที่ไม่เสียหาย และยังไม่ได้ย่อเป็น 100'} },
    { skill: 'ร้อยละในสถานการณ์ (2 ขั้นตอน)', q: 'ยานมี 250 ที่นั่ง มีคนนั่ง 200 ที่\nที่นั่งว่างกี่เปอร์เซ็นต์?', opts: ['20', '80', '50', '200'], sol: 'ว่าง = 250 − 200 = 50 ที่ → [[50/250]] = [[20/100]] = 20%', trap: {'80': '80% คือที่นั่งที่มีคนนั่ง โจทย์ถามที่นั่งว่าง', '50': '50 คือจำนวนที่ว่าง ต้องเทียบกับ 250 ให้เป็นร้อยละ'} }
  ]
};

// ภารกิจ 3 ข้อ และด่านที่ใช้ติ๊ก (ลำดับด่านเริ่มที่ 0)
var MISSIONS = [
  { text: 'บอกได้ว่า "จำนวนหนึ่งเป็นร้อยละเท่าใดของทั้งหมด" หมายความว่าอย่างไร', levels: [0] },
  { text: 'หาว่าเป็นร้อยละเท่าใด โดยทำตัวส่วนให้เป็น 100 ได้', levels: [1, 2] },
  { text: 'หาว่าเป็นร้อยละเท่าใด โดยใช้บัญญัติไตรยางศ์ได้', levels: [3, 4, 5] }
];

// บทพูดเพอร์ซี่ชุดบรีฟ (ไฟล์เสียง assets/voice/dlg/brief_01…09.mp3 ลำดับตรงกับรายการนี้)
var BRIEF_TEXT = [
  'ก่อนออกเดินทาง ลองตอบคำถาม 5 ข้อนี้ก่อน ไม่ต้องกังวล ยังไม่ต้องได้เต็ม',
  'ภารกิจที่ 1: บอกให้ได้ว่า จำนวนหนึ่งเป็นกี่เปอร์เซ็นต์ของทั้งหมด หมายความว่าอย่างไร',
  'ภารกิจที่ 2: หาว่าเป็นกี่เปอร์เซ็นต์ โดยทำตัวส่วนให้เป็น 100',
  'ภารกิจที่ 3: หาว่าเป็นกี่เปอร์เซ็นต์ โดยใช้บัญญัติไตรยางศ์',
  'ภารกิจสำเร็จครบ! ดูเช็กลิสต์ของตัวเองได้เลย',
  'ตอนนี้ลองตอบคำถามชุดเดิมอีกครั้ง ดูซิว่าพลังสมองเพิ่มขึ้นเท่าไร',
  'สุดยอด! ได้เต็มทุกข้อ เป็นนักนำร่องตัวจริง!',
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
