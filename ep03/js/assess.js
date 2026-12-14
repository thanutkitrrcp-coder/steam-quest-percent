// ===== แบบทดสอบก่อน/หลังเรียน + บรีฟภารกิจ + บรีฟผลของฉัน =====
// ลำดับ: บทเปิด (เพอร์ซี่ตื่น) → แบบทดสอบก่อนเรียน → บรีฟภารกิจ → ฝึก/6 ด่าน → สรุปผล → ติ๊กภารกิจ → แบบทดสอบหลังเรียน → บรีฟผล
// ข้อสอบแก้ได้ที่ ASSESS_ITEMS (ข้อแรกของ opts คือคำตอบที่ถูก ระบบสลับลำดับให้เองตอนแสดง)
// ผลส่งเข้าแท็บ Logs: level = PRE-1…PRE-5 / POST-1…POST-5 (รายข้อ) และ PRE / POST (คะแนนรวม)

var ASSESS_ITEMS = {
  // EP03: ข้อละ 1 จุดประสงค์ เรียงง่าย → ยาก: 1 K ความหมาย · 2–3 P1 ใช้เศษส่วน · 4 P2 บัญญัติไตรยางศ์ · 5 สถานการณ์
  // ตัวลวงมาจากความเข้าใจผิดจริง (ดูเอกสาร "EP03 ออกแบบสื่อ VR"): ตอบตัวเลขร้อยละตรง ๆ · ส่วนที่เหลือ · บวกกัน · หารผิดหลัก
  // ตัวเลขไม่ซ้ำกับโจทย์ในเกมและใบงาน
  pre: [
    { skill: 'ความหมายของร้อยละของจำนวน', q: '20% ของ 100 คือเท่าใด?', opts: ['20', '80', '120', '2'] },
    { skill: 'หาร้อยละของจำนวน (เศษส่วน)', q: '50% ของ 60 คือเท่าใด?', opts: ['30', '50', '110', '10'] },
    { skill: 'หาร้อยละของจำนวน (เศษส่วน)', q: '40% ของ 300 คือเท่าใด?', opts: ['120', '40', '340', '12'] },
    { skill: 'บัญญัติไตรยางศ์', q: 'พลังงาน 100 หน่วย ใช้ 15 หน่วย\nถ้ามี 200 หน่วย จะใช้กี่หน่วย (อัตราเดิม)?', opts: ['30', '215', '115', '3'] },
    { skill: 'ร้อยละของจำนวนในสถานการณ์', q: 'ถังจุ 400 หน่วย มีพลังงาน 25% ของถัง\nมีพลังงานกี่หน่วย?', opts: ['100', '25', '375', '16'] }
  ],
  post: [
    { skill: 'ความหมายของร้อยละของจำนวน', q: '45% ของ 100 คือเท่าใด?', opts: ['45', '55', '145', '4.5'], sol: '45% ของ 100 = [[45/100]] × 100 = 45', trap: {'55': '55 คือส่วนที่เหลือ โจทย์ถาม 45% ของ 100', '145': 'ไม่ต้องบวกกัน 45% ของ 100 = 45 ส่วนจาก 100'} },
    { skill: 'หาร้อยละของจำนวน (เศษส่วน)', q: '25% ของ 40 คือเท่าใด?', opts: ['10', '25', '65', '15'], sol: '25% ของ 40 = [[25/100]] × 40 = [[1/4]] × 40 = 10', trap: {'25': '25 คือร้อยละ ไม่ใช่คำตอบ ต้องหา 25% ของ 40', '65': 'ไม่ต้องบวกกัน ต้องหา 25% ของ 40', '15': 'ลองคิดใหม่: [[25/100]] × 40 = 40 ÷ 4'} },
    { skill: 'หาร้อยละของจำนวน (เศษส่วน)', q: '30% ของ 500 คือเท่าใด?', opts: ['150', '30', '530', '15'], sol: '30% ของ 500 = [[30/100]] × 500 = 30 × 5 = 150', trap: {'30': '30 คือร้อยละ ต้องหา 30% ของ 500', '530': 'ไม่ต้องบวกกัน ต้องหา 30% ของ 500', '15': 'ลองใหม่: 500 ÷ 100 = 5 แล้ว × 30'} },
    { skill: 'บัญญัติไตรยางศ์', q: 'พลังงาน 100 หน่วย ใช้ 12 หน่วย\nถ้ามี 300 หน่วย จะใช้กี่หน่วย (อัตราเดิม)?', opts: ['36', '312', '112', '4'], sol: '100 หน่วย ใช้ 12 → 300 หน่วย (3 เท่า) ใช้ 12 × 3 = 36 หน่วย', trap: {'312': 'ไม่ต้องบวกกัน ทั้งหมดเพิ่ม 3 เท่า ส่วนที่ใช้ก็เพิ่ม 3 เท่า', '112': 'ไม่ต้องบวกกัน ทั้งหมดเพิ่ม 3 เท่า ส่วนที่ใช้ก็เพิ่ม 3 เท่า'} },
    { skill: 'ร้อยละของจำนวนในสถานการณ์', q: 'ถังจุ 600 หน่วย ถูกดูดไป 10%\nถูกดูดไปกี่หน่วย?', opts: ['60', '10', '590', '6'], sol: '10% ของ 600 = [[10/100]] × 600 = 60 หน่วย', trap: {'590': '590 คือการลบ 10 ออก ต้องหา 10% ของ 600', '10': '10 คือร้อยละ ต้องหา 10% ของ 600'} }
  ]
};

// ภารกิจ 3 ข้อ และด่านที่ใช้ติ๊ก (ลำดับด่านเริ่มที่ 0)
var MISSIONS = [
  { text: 'บอกความหมายของร้อยละของจำนวนได้', levels: [0] },
  { text: 'หาร้อยละของจำนวน โดยเขียนร้อยละเป็นเศษส่วนได้', levels: [1, 2] },
  { text: 'หาร้อยละของจำนวน โดยใช้บัญญัติไตรยางศ์ได้', levels: [3, 4, 5] }
];

// บทพูดเพอร์ซี่ชุดบรีฟ (ไฟล์เสียง assets/voice/dlg/brief_01…09.mp3 ลำดับตรงกับรายการนี้)
var BRIEF_TEXT = [
  'ก่อนเติมพลังงาน ลองตอบคำถาม 5 ข้อนี้ก่อน ไม่ต้องกังวล ยังไม่ต้องได้เต็ม',
  'ภารกิจที่ 1: บอกให้ได้ว่า ร้อยละของจำนวน หมายความว่าอย่างไร',
  'ภารกิจที่ 2: หาร้อยละของจำนวน โดยเขียนร้อยละเป็นเศษส่วน',
  'ภารกิจที่ 3: หาร้อยละของจำนวน โดยใช้บัญญัติไตรยางศ์',
  'ภารกิจสำเร็จครบ! ดูเช็กลิสต์ของตัวเองได้เลย',
  'ตอนนี้ลองตอบคำถามชุดเดิมอีกครั้ง ดูซิว่าพลังสมองเพิ่มขึ้นเท่าไร',
  'สุดยอด! ได้เต็มทุกข้อ เป็นวิศวกรพลังงานตัวจริง!',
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
