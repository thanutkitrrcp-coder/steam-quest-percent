// ===== แบบทดสอบก่อน/หลังเรียน + บรีฟภารกิจ + บรีฟผลของฉัน =====
// ลำดับ: บทเปิด (เพอร์ซี่ตื่น) → แบบทดสอบก่อนเรียน → บรีฟภารกิจ → ฝึก/6 ด่าน → สรุปผล → ติ๊กภารกิจ → แบบทดสอบหลังเรียน → บรีฟผล
// ข้อสอบแก้ได้ที่ ASSESS_ITEMS (ข้อแรกของ opts คือคำตอบที่ถูก ระบบสลับลำดับให้เองตอนแสดง)
// ผลส่งเข้าแท็บ Logs: level = PRE-1…PRE-5 / POST-1…POST-5 (รายข้อ) และ PRE / POST (คะแนนรวม)

var ASSESS_ITEMS = {
  // ชุดใหม่ (ธ.ค. 2569 · เริ่มเก็บข้อมูลใหม่ทุกห้อง) ข้อละ 1 จุดประสงค์ เรียงง่าย → ยาก:
  // 1 K ความหมาย · 2 P1 อ่านจากตาราง · 3 P1 แสดงบนตาราง · 4 P2 ส่วนที่เหลือ · 5 P2 สองส่วนและส่วนที่เหลือ (ป.5/9)
  // ตัวลวงมาจากความเข้าใจผิดจริง (สลับหลัก, ตอบส่วนที่ระบายแทนส่วนที่เหลือ, ลบไม่ครบ, ใส่จุดทศนิยมผิด)
  // ไม่ใช้ 35 (รหัสหลักในเกม) และไม่ซ้ำตัวเลขของชุดเดิม · ต้องผ่าน IOC ก่อนใช้เป็นข้อมูลวิจัย
  pre: [
    { skill: 'ความหมายของร้อยละ', q: 'นักเรียน 100 คน ชอบสีฟ้า 40 คน\nเขียนเป็นร้อยละได้อย่างไร?', opts: ['ร้อยละ 40', 'ร้อยละ 60', 'ร้อยละ 4', 'ร้อยละ 140'] },
    { skill: 'อ่านร้อยละจากตาราง', q: 'ตารางนี้ระบายสีไว้ คิดเป็นร้อยละเท่าไร?', cyan: 27, opts: ['27%', '72%', '73%', '2.7%'] },
    { skill: 'แสดงร้อยละบนตาราง', q: 'ต้องจุดไฟให้ได้ 83% ต้องจุดอย่างไร?', opts: ['8 แถวเต็ม กับอีก 3 ช่อง', '3 แถวเต็ม กับอีก 8 ช่อง', '8 ช่อง กับอีก 3 ช่อง', '9 แถวเต็ม กับอีก 7 ช่อง'] },
    { skill: 'ส่วนที่เหลือให้ครบ 100%', q: 'ผลึกสว่างแล้วตามตารางนี้\nผลึกที่ยังดับคิดเป็นร้อยละเท่าไร?', cyan: 59, opts: ['41%', '59%', '51%', '4.1%'] },
    { skill: 'สองส่วนและส่วนที่เหลือ', q: 'ห้องประชุม 100 ที่นั่ง ห้องหนึ่งนั่ง 15% อีกห้องนั่ง 45%\nที่นั่งว่างคิดเป็นร้อยละเท่าไร?', cyan: 15, pink: 45, opts: ['40%', '60%', '30%', '70%'] }
  ],
  post: [
    { skill: 'ความหมายของร้อยละ', q: 'ข้อใดหมายถึง "ร้อยละ 75"?', opts: ['75 ส่วน จากทั้งหมด 100 ส่วน', '25 ส่วน จากทั้งหมด 100 ส่วน', '75 ส่วน จากทั้งหมด 1,000 ส่วน', '100 ส่วน จากทั้งหมด 75 ส่วน'], hint: 'ร้อยละ หมายถึง "ต่อหนึ่งร้อย" ตัวเลขคือจำนวนส่วนจากทั้งหมด 100 ส่วน', sol: 'ร้อยละ 75 หมายถึง 75 ส่วน จากทั้งหมด 100 ส่วน (ร้อยละ = ต่อหนึ่งร้อย)' },
    { skill: 'อ่านร้อยละจากตาราง', q: 'ตารางนี้ระบายสีไว้ คิดเป็นร้อยละเท่าไร?', cyan: 49, opts: ['49%', '94%', '51%', '4.9%'], hint: 'นับแถวเต็มก่อน (แถวละ 10 ช่อง) แล้วนับช่องที่เหลือ', sol: 'นับช่องที่ระบาย: 4 แถวเต็ม = 40 ช่อง กับอีก 9 ช่อง = 49 ช่อง จาก 100 ช่อง → 49%', trap: {'94': 'สลับหลักกันอยู่ 94 ไม่ใช่ 49 ลองนับแถวเต็มก่อน แล้วนับช่องที่เหลือ', '51': '51 คือส่วนที่ไม่ได้ระบาย โจทย์ถามส่วนที่ระบาย'} },
    { skill: 'แสดงร้อยละบนตาราง', q: 'ต้องจุดไฟให้ได้ 38% ต้องจุดอย่างไร?', opts: ['3 แถวเต็ม กับอีก 8 ช่อง', '8 แถวเต็ม กับอีก 3 ช่อง', '3 ช่อง กับอีก 8 ช่อง', '4 แถวเต็ม กับอีก 2 ช่อง'], hint: 'หลักสิบบอกจำนวนแถวเต็ม หลักหน่วยบอกจำนวนช่องที่เหลือ', sol: '38% = 38 ช่องจาก 100 ช่อง = 3 แถวเต็ม (30 ช่อง) กับอีก 8 ช่อง' },
    { skill: 'ส่วนที่เหลือให้ครบ 100%', q: 'ผลึกสว่างแล้วตามตารางนี้\nผลึกที่ยังดับคิดเป็นร้อยละเท่าไร?', cyan: 87, opts: ['13%', '87%', '23%', '1.3%'], hint: 'ทั้งหมดคือ 100% เอาส่วนที่สว่างไปลบออกจาก 100', sol: 'ทั้งหมด 100 ช่อง สว่าง 87 ช่อง → ดับ = 100 − 87 = 13 ช่อง → 13%', trap: {'87': '87% คือส่วนที่สว่าง โจทย์ถามส่วนที่ยังดับ', '23': 'ลองลบใหม่ 100 − 87 = 13'} },
    { skill: 'สองส่วนและส่วนที่เหลือ', q: 'แบตเตอรี่ยาน 100 หน่วย ใช้กับไฟ 40% ใช้กับเครื่องยนต์ 32%\nแบตเตอรี่เหลือกี่เปอร์เซ็นต์?', cyan: 40, pink: 32, opts: ['28%', '72%', '38%', '68%'], hint: 'บวกสองส่วนที่ใช้ไปก่อน แล้วเอาไปลบออกจาก 100', sol: 'ใช้ไป = 40% + 32% = 72% → เหลือ = 100% − 72% = 28%', trap: {'72': '72% คือส่วนที่ใช้ไปแล้ว (ไฟ + เครื่องยนต์) โจทย์ถามส่วนที่เหลือ', '38': 'ลองบวกสองส่วนก่อน 40 + 32 = 72 แล้วค่อยลบจาก 100', '68': 'ต้องลบทั้งสองส่วนออกจาก 100'} }
  ]
};

// ภารกิจ 3 ข้อ และด่านที่ใช้ติ๊ก (ลำดับด่านเริ่มที่ 0)
var MISSIONS = [
  { text: 'บอกได้ว่าร้อยละคือจำนวนส่วนจาก 100 ส่วน', levels: [0, 2] },
  { text: 'แสดงร้อยละบนตาราง 100 ช่องได้', levels: [1, 4] },
  { text: 'หาส่วนที่เหลือให้ครบ 100% ได้', levels: [3, 5] }
];

// บทพูดเพอร์ซี่ชุดใหม่ (ไฟล์เสียง assets/voice/dlg/brief_01…09.mp3 ลำดับตรงกับรายการนี้)
var BRIEF_TEXT = [
  'ก่อนเริ่มภารกิจ ลองตอบคำถาม 5 ข้อดูก่อนนะ ตอบตามที่เข้าใจ ยังไม่รู้ก็ไม่เป็นไร',
  'ก่อนเปิดประตู ผู้พิทักษ์ร้อยละต้องทำภารกิจ 3 ข้อ ภารกิจที่ 1 บอกให้ได้ว่า ร้อยละ คือจำนวนส่วน จาก 100 ส่วน',
  'ภารกิจที่ 2 แสดงร้อยละบนตาราง 100 ช่องให้ได้',
  'ภารกิจที่ 3 หาส่วนที่เหลือ ให้ครบ 100% ทำครบ 3 ข้อ ประตูมิติจะยอมรับเรา!',
  'มาดูกันว่า ทำภารกิจสำเร็จกี่ข้อ',
  'ตอบคำถาม 5 ข้ออีกครั้งนะ ดูซิว่าตอนนี้เก่งขึ้นแค่ไหน',
  'สุดยอด! ทำได้ครบทุกข้อ ผู้พิทักษ์ร้อยละตัวจริงเลย',
  'เก่งขึ้นกว่าตอนเริ่มเยอะเลย! ดูข้อที่มีลูกศร แล้วฝึกต่ออีกนิดนะ',
  'ไม่เป็นไรนะ ร้อยละต้องใช้เวลาฝึก ลองเล่นอีกรอบ แล้วถามครูในข้อที่มีลูกศรดูนะ'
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
      var b = button(world, x + ' ' + y + ' -1.6', '', 0.86, 0.15, function () { self.pick(i); }, { border: C.cyan, size: 0.054 });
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
