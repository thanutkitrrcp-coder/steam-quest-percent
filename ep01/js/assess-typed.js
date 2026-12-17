// แบบทดสอบก่อน/หลังเรียน + รอบซ่อมเสริม (ไฟล์กลาง: hub/assess-typed.js → epXX/js/assess-typed.js · โหลดหลัง calc.js)
// ตามหลักการวัดผล:
//   - ก่อนเรียน / หลังเรียน: ทำครั้งเดียว ไม่บอกถูกผิด ไม่ใบ้ ไม่เฉลย → คะแนนวิจัย (E2, t-test, ค่าพัฒนาการ)
//   - ข้อที่คำตอบเป็นจำนวนเต็มหรือร้อยละ: พิมพ์บนแป้นตัวเลข · ข้อแนวคิด/ทศนิยม: เลือกตอบเหมือนเดิม
//   - หลังเรียนได้ต่ำกว่าเกณฑ์ (CFG.POST_PASS ข้อ, ค่าเริ่ม 80%): ซ่อมเสริมเฉพาะข้อที่ผิด
//     ผิดได้ซ้ำ · ผิดครั้งที่ 2 เพอร์ซี่ใบ้ · ผิดครั้งที่ 3 เฉลยพร้อมวิธีคิด · บันทึกเป็น "คะแนนหลังซ่อมเสริม" แยกจากคะแนนวิจัย
//   - เปิดเครื่องคิดเลขได้ทุกช่วงที่ทำโจทย์ (บนจอและในแว่น) ก่อนและหลังเรียนจึงใช้เงื่อนไขเดียวกัน
(function () {
  'use strict';
  function ready() { return typeof Assess !== 'undefined' && Assess.test && typeof UI !== 'undefined' && UI.keys && UI.btnNext && typeof Calc !== 'undefined' && Calc.installed; }
  function boot() { if (!ready()) return setTimeout(boot, 200); install(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  var MAX_TRY = 3;
  function num(s) { var t = String(s).replace(/[,\s%]/g, ''); return /^\d+(\.\d+)?$/.test(t) ? +t : NaN; }
  function typedItem(it) { return /^\d+\s*%?$/.test(String(it.opts[0]).replace(/,/g, '').trim()); }
  function unitOfItem(it) {
    if (it.unit !== undefined) return it.unit;
    var a = String(it.opts[0]), q = String(it.q);
    if (/%/.test(a) || /ร้อยละ|เปอร์เซ็นต์/.test(q)) return '%';
    var m = q.match(/กี่\s*(เหรียญ|หน่วย|บาท|ที่นั่ง|ที่|ช่อง|ชิ้น|คน)/); return m ? m[1] : '';
  }
  function passMark(n) { var p = CFG.POST_PASS; return p ? (p <= 1 ? Math.ceil(p * n) : p) : Math.ceil(0.8 * n); }
  // คำใบ้ / วิธีคิด จากรูปโจทย์ (ข้อไหนมี hint ของตัวเองใน ASSESS_ITEMS จะใช้ของข้อนั้นแทน)
  function hintFor(it) {
    if (it.hint) return it.hint;
    var q = String(it.q).replace(/\n/g, ' ');
    var R = [
      [/ไม่ได้ระบาย|ที่เหลือยังดับ/, 'ทั้งหมดคือ 100% หาส่วนที่ระบาย (หรือสว่าง) ก่อน แล้วเอาไปลบออกจาก 100'],
      [/ระบายสี/, 'นับช่องที่ระบายสี จากทั้งหมด 100 ช่อง จำนวนช่องคือร้อยละ'],
      [/\[\[.*\]\].*ร้อยละ/, 'ทำตัวส่วนให้เป็น 100 ก่อน ตัวเศษที่ได้คือร้อยละ'],
      [/^\s*0\.\d+.*ร้อยละ/, 'ทศนิยม × 100 จะได้ร้อยละ เช่น 0.5 = 50%'],
      [/ถ้าทั้งหมดเป็น 100/, 'ดูว่าทั้งหมดต้องย่อหรือขยายกี่เท่าจึงเป็น 100 แล้วทำอีกจำนวนแบบเดียวกัน'],
      [/อัตรา/, 'ทั้งหมดเพิ่มขึ้นกี่เท่า ส่วนที่ใช้ก็เพิ่มขึ้นเท่านั้น'],
      [/ลดเหลือ.*กี่เปอร์เซ็นต์|ลดไปกี่เปอร์เซ็นต์/, 'หาว่าลดไปกี่บาทก่อน แล้วเทียบกับราคาเดิม ทำให้เป็นส่วนจาก 100'],
      [/(กำไร|ขาดทุน)กี่เปอร์เซ็นต์/, 'หากำไรหรือขาดทุนเป็นบาทก่อน แล้วเทียบกับทุน (ราคาที่ซื้อมา) ทำให้เป็นส่วนจาก 100'],
      [/ขาดทุน.*ขาย/, 'หาส่วนที่ขาดทุนก่อน (ร้อยละของทุน) แล้วเอาไปลบออกจากทุน'],
      [/กำไร.*ขาย/, 'หากำไรก่อน (ร้อยละของทุน) แล้วบวกกับทุน'],
      [/ขึ้น/, 'หาส่วนที่เพิ่มขึ้นก่อน (ร้อยละของราคาเดิม) แล้วบวกกับราคาเดิม'],
      [/ลด.*(จ่าย|เหลือ)/, 'หาส่วนลดก่อน (ร้อยละของราคาเดิม) แล้วเอาไปลบออกจากราคาเดิม'],
      [/ลดกี่/, 'ส่วนลด = ร้อยละ × ราคาเดิม ÷ 100'],
      [/ถูกหัก|ถูกดูด/, 'หาส่วนที่ถูกหักก่อน (ร้อยละของทั้งหมด) แล้วดูว่าโจทย์ถามส่วนไหน'],
      [/เหลือ(อยู่)?กี่เปอร์เซ็นต์|ว่างกี่เปอร์เซ็นต์/, 'หาส่วนที่เหลือก่อน แล้วเทียบกับทั้งหมด ทำให้เป็นส่วนจาก 100'],
      [/เป็นร้อยละเท่าใดของ|คิดเป็นร้อยละ/, 'เขียนเป็นเศษส่วน ส่วนที่ถาม/ทั้งหมด แล้วทำตัวส่วนให้เป็น 100'],
      [/% ของ/, 'a% ของ N = a × N ÷ 100']
    ];
    for (var i = 0; i < R.length; i++) if (R[i][0].test(q)) return R[i][1];
    return 'อ่านโจทย์อีกครั้งว่าถามอะไร แล้วคิดทีละขั้น ใช้เครื่องคิดเลขช่วยได้';
  }
  // ---------- คำแนะนำรายคน (ความเรียงจากเพอร์ซี่) ----------
  // ใช้ผลจริงของเด็ก: ด่านในเกม (ภารกิจ MISSIONS ↔ ด่าน) + แบบทดสอบหลังเรียน + รอบซ่อมเสริม แบ่ง 3 กลุ่ม
  //   ก. ทำได้ดีเยี่ยม → ชมเจาะจง + ท้าทายให้เก่งขึ้นอีก (ไม่ใช้เครื่องคิดเลข / สอนเพื่อน)
  //   ข. ผ่านเกณฑ์แต่ยังไม่เต็ม → ชมสิ่งที่ทำได้ + ชี้ 1 เรื่องที่จะทำให้เต็ม พร้อมวิธีคิด
  //   ค. ยังไม่ถึงเกณฑ์ → ให้กำลังใจ ชื่นชมความพยายามในรอบซ่อม + 1 เรื่องที่ควรฝึก พร้อมวิธีคิด
  function pickOne(a) { return a[Math.floor(Math.random() * a.length)]; }
  function feedback(d) {
    var out = { text: '', log: '' };
    if (!window.S || !S.results) return out;
    var items = ASSESS_ITEMS.post, n = items.length, post = d.post || [], rem = d.rem || {};
    var lv = (typeof MISSIONS !== 'undefined' ? MISSIONS : []).map(function (m, i) {
      var sc = 2;
      m.levels.forEach(function (l) {
        var r = S.results[l]; if (!r || !r.correct) { sc = 0; return; }
        if ((r.attempts || 1) > 1 || (r.hints || 0) > 0) sc = Math.min(sc, 1);
      });
      return { i: i, sc: sc, text: m.text };
    });
    var levelsAll = lv.every(function (x) { return x.sc === 2; });
    var good = -1, weak = -1, ww = 0;
    items.forEach(function (it, k) {
      if (post[k]) { good = k; return; }
      var t = rem[k], w = t < 0 ? 100 : t > 0 ? t : 50;   // ดูเฉลย > ซ่อมหลายครั้ง > ผิดรอบแรก
      if (w > ww) { ww = w; weak = k; }
    });
    var need = passMark(n), postS = d.postScore || 0, preS = d.preScore, remS = d.remScore;
    var how = function (k) { var it = items[k]; return (it.sol || hintFor(it)).split('\n').join(' แล้ว '); };
    var grow = preS !== undefined && postS > preS ? 'คะแนนของเธอเพิ่มจาก ' + preS + ' เป็น ' + postS + ' ข้อ ' : '';
    var group, t;
    if (postS >= n && levelsAll) {
      group = 'A';
      t = pickOne(['สุดยอดมาก! ', 'เยี่ยมไปเลย! ']) + grow + 'เธอตอบแบบทดสอบหลังเรียนถูกครบทุกข้อตั้งแต่ครั้งแรก และผ่านทุกด่านโดยไม่ต้องใช้คำใบ้ ' +
        'แสดงว่าเข้าใจเรื่องนี้จริง ๆ ภารกิจพิเศษของเธอคือ ลองเล่นอีกครั้งโดยไม่ใช้เครื่องคิดเลข หรือช่วยอธิบายวิธีคิดให้เพื่อนฟัง ' +
        'คนที่สอนคนอื่นได้ จะเก่งขึ้นอีกขั้นเสมอนะ';
    } else if (postS >= need) {
      group = 'B';
      t = pickOne(['เก่งมาก! ', 'ทำได้ดีมาก! ']) + grow + 'เธอผ่านเกณฑ์ตั้งแต่รอบแรก' + (good >= 0 ? ' โดยเฉพาะเรื่อง' + items[good].skill + ' ทำได้แม่นมาก' : '') + ' ';
      if (weak >= 0) t += 'อีกนิดเดียวก็จะเต็มแล้ว ลองทบทวนเรื่อง' + items[weak].skill + ' ด้วยวิธีนี้นะ: ' + how(weak) + ' ';
      else t += 'ครั้งหน้าลองผ่านทุกด่านโดยไม่ใช้คำใบ้ดูนะ ';
      t += 'ฉันเชื่อว่าเธอทำได้ครบแน่นอน';
    } else {
      group = 'C';
      var fixed = remS !== undefined ? remS - postS : 0;
      t = pickOne(['เธอสู้มากเลย! ', 'ขอบคุณที่ไม่ยอมแพ้นะ! ']) + grow +
        (fixed > 0 ? 'ตอนซ่อมเสริมเธอลองคิดใหม่จนตอบถูกเพิ่มได้อีก ' + fixed + ' ข้อ แปลว่าเธอเรียนรู้จากข้อผิดพลาดได้ดีมาก ' :
          'ทุกข้อที่ลองคิด ทำให้สมองของเธอแข็งแรงขึ้น ');
      if (weak >= 0) t += 'เรื่องที่ควรฝึกต่อคือ ' + items[weak].skill + ' จำวิธีนี้ไว้นะ: ' + how(weak) + ' ';
      t += 'ผิดไม่เป็นไรเลย ทุกครั้งที่ลองใหม่ เราเก่งขึ้นเสมอ กด "เล่นอีกครั้ง" มาฝึกด้วยกันได้ทุกเมื่อ ฉันรอเธออยู่นะ';
    }
    out.text = t;
    out.log = 'group:' + group + '|good:' + (good >= 0 ? 'Q' + (good + 1) : '-') + '|weak:' + (weak >= 0 ? 'Q' + (weak + 1) : '-') + '|levels:' + lv.map(function (x) { return x.sc; }).join('');
    return out;
  }
  function title(kind) { return kind === 'pre' ? 'แบบทดสอบก่อนเรียน' : kind === 'post' ? 'แบบทดสอบหลังเรียน' : 'ซ่อมเสริม'; }

  function install() {
    var A = Assess;
    Calc.allowed = function () { return typeof S !== 'undefined' && /^(level|explain|test|tutorial)$/.test(S.mode); };

    // ---------- เริ่มรอบ: pre / post (ครั้งเดียว) · rem (ซ่อมเสริม ตอบซ้ำได้) ----------
    A.test = function (kind, done, idx) {
      var all = ASSESS_ITEMS[kind === 'rem' ? 'post' : kind];
      var list = idx || all.map(function (_, i) { return i; });
      this.run = { kind: kind, i: -1, list: list, items: list.map(function (i) { return all[i]; }), ans: [], done: done, busy: false };
      S.mode = 'test'; setAnswerUI('none'); showRowBtns(false); castTo('side'); setSpeaker('');
      say(kind === 'pre' ? 'ตอบตามที่คิดนะ ข้อละครั้งเดียว ใช้เครื่องคิดเลขได้' :
          kind === 'post' ? 'ลองดูอีกครั้ง ข้อละครั้งเดียว สู้ ๆ! ใช้เครื่องคิดเลขได้นะ' :
          'ซ่อมเสริมข้อที่ยังผิด ผิดได้ ลองใหม่ได้ เดี๋ยวช่วยใบ้ให้');
      this.next();
    };

    A.next = function () {
      var r = this.run; r.i++;
      if (r.i >= r.items.length) return this.finish();
      var it = r.items[r.i];
      S.cells.fill(0);
      if (it.cyan) fillRowMajor(it.cyan, 1, 0);
      if (it.pink) fillRowMajor(it.pink, 2, it.cyan || 0);
      paintAll(true);
      this.qText(it, '', C.cyan);
      r.cur = { typed: typedItem(it), tries: 0, wrong: [], hint: 0, rev: false, unit: unitOfItem(it), done: false };
      r.t0 = performance.now(); r.busy = false; S.input = '';
      if (r.cur.typed) {
        this.opts.forEach(function (b) { show(b, false); });
        setAnswerUI('keypad'); this.showInput();
      } else {
        var order = [0, 1, 2, 3].slice(0, it.opts.length);
        for (var k = order.length - 1; k > 0; k--) { var j = Math.floor(Math.random() * (k + 1)), t = order[k]; order[k] = order[j]; order[j] = t; }
        r.order = order;
        this.opts.forEach(function (b, n) { if (n < order.length) { setText(b, it.opts[order[n]], { border: C.cyan }); show(b, true); } else show(b, false); });
        setAnswerUI('choice');
      }
      if (r.kind !== 'rem') show(UI.btnHint, false);   // ก่อน/หลังเรียน: ไม่มีคำใบ้
      this.syncPad(); refreshRaycasters(); if (Calc.sync) Calc.sync();
    };
    A.qText = function (it, extra, border) {
      var r = this.run;
      setText(UI.question, title(r.kind) + ' ข้อ ' + (r.i + 1) + '/' + r.items.length + '\n' + it.q + (extra ? '\n' + extra : ''), { border: border || C.cyan });
    };

    // แก้ข้อมูลเสียจากเวอร์ชันก่อน (ผลแบบทดสอบถูกเก็บรวมใต้คีย์ "undefined" ของเครื่อง) → ลบทิ้ง
    try { var bad = JSON.parse(localStorage.getItem('undefined') || 'null'); if (bad && typeof bad === 'object' && ('pre' in bad || 'post' in bad)) localStorage.removeItem('undefined'); } catch (e) {}
    // นักเรียนที่เคยเล่นตอนนี้แล้วแต่ไม่ได้ทำแบบทดสอบก่อนเรียน (จากปัญหาข้างต้น) ไม่ต้องทำก่อนเรียนย้อนหลัง
    // เพราะเรียนไปแล้ว ผลจะไม่ใช่ "ก่อนเรียน" จริง → บันทึก PRE_SKIP แล้วไปต่อ (ยังทำแบบทดสอบหลังเรียนตามปกติ)
    var opre = A.pre;
    A.pre = function (done) {
      var d = this.load(), played = false;
      try { var pg = Progress.load()[CFG.EP]; played = !!(pg && (pg.best_passed > 0 || pg.done)); } catch (e) {}
      if (this.enabled() && !S.trial && !d.pre && !d.preMissed && played) {
        d.preMissed = true; this.save(d);
        Logger.add({ ep: CFG.EP, level: 'PRE_SKIP', goal_code: CFG.GOAL_CODE, question: 'played_before_pre', answer: 'skip',
          correct: '', attempts: '', hints_used: '', time_sec: '', exp: '' });
        return done();
      }
      return opre.call(this, done);
    };

    A.showInput = function () {
      var r = this.run, u = r && r.cur ? r.cur.unit : '';
      setText(UI.display, 'คำตอบ: ' + (S.input || '_') + (u ? ' ' + u : ''));
      var e = document.getElementById('disp2d'); if (e) e.textContent = (S.input || '_') + (u ? ' ' + u : '');
    };

    // หมายเหตุ: ห้ามใช้ชื่อ A.key — ชื่อนั้นคือคีย์บันทึกผลแบบทดสอบรายนักเรียน (assess.js) ถ้าทับจะทำให้ทุกคนในเครื่องเดียวกันใช้ผลร่วมกัน
    A.keyIn = function (k) {
      var r = this.run; if (!r || !r.cur || r.cur.done || !r.cur.typed || r.busy) return;
      if (k === 'ตกลง') {
        if (S.input === '') { say('พิมพ์ตัวเลขก่อนนะ แล้วค่อยกด "ตกลง"'); return; }
        return this.check(S.input);
      }
      if (k === 'ลบ') S.input = S.input.slice(0, -1);
      else if (/^\d$/.test(k) && S.input.length < 6) S.input = (S.input + k).replace(/^0+(?=\d)/, '');
      this.showInput();
    };
    A.pick = function (n) {
      var r = this.run; if (!r || !r.cur || r.cur.done || r.busy || S.mode !== 'test') return;
      var chosen = r.order[n];
      Sound.cell(); haptic(0.3, 30);
      if (r.kind === 'rem' && chosen !== 0) show(this.opts[n], false);   // ซ่อมเสริม: ตัวเลือกที่ผิดหายไป เลือกใหม่จากที่เหลือ
      else setText(this.opts[n], r.items[r.i].opts[chosen], { border: C.mint });
      this.check(chosen);
      this.syncPad(); refreshRaycasters();
    };

    A.check = function (val) {
      var r = this.run, it = r.items[r.i], cur = r.cur;
      cur.tries++;
      var ok = cur.typed ? num(val) === num(it.opts[0]) : val === 0;
      var shown = cur.typed ? String(num(val)) + (cur.unit === '%' ? '%' : '') : it.opts[val];
      if (!ok) cur.wrong.push(cur.typed ? String(num(val)) : 'opt' + val);
      if (r.kind !== 'rem') return this.resolve(ok, shown);          // ก่อน/หลังเรียน: ครั้งเดียว ไม่บอกถูกผิด
      if (ok) return this.resolve(true, shown);
      Sound.bad(); haptic(0.4, 60);
      S.input = ''; if (cur.typed) this.showInput();
      if (cur.tries >= MAX_TRY) return this.reveal();
      // คำตอบผิดที่ตรงกับกับดักที่รู้จัก (ASSESS_ITEMS[].trap) บอกเด็กว่าพลาดตรงไหน
      var tk = cur.typed ? String(num(val)) : '', trap = it.trap && tk && it.trap[tk];
      if (cur.tries === 2) { cur.hint = Math.max(cur.hint, 1); say((trap ? trap + '\n' : 'ยังไม่ถูก ') + 'ใบ้: ' + hintFor(it)); }
      else say(trap ? 'ยังไม่ถูก: ' + trap : 'ยังไม่ถูก ลองคิดใหม่อีกครั้ง ใช้เครื่องคิดเลขช่วยได้');
    };

    A.resolve = function (ok, shown) {
      var r = this.run, it = r.items[r.i], cur = r.cur; cur.done = true; r.busy = true;
      var sec = Math.round((performance.now() - r.t0) / 1000), first = ok && cur.tries === 1;
      r.ans.push({ ok: r.kind === 'rem' ? ok && !cur.rev : ok, n: cur.tries, w: cur.wrong.slice(), h: cur.hint, rev: cur.rev });
      var lvl = r.kind === 'pre' ? 'PRE-' : r.kind === 'post' ? 'POST-' : 'REM-';
      Logger.add({ ep: CFG.EP, level: lvl + (r.list[r.i] + 1), goal_code: CFG.GOAL_CODE,
        question: 'skill=' + it.skill + ';q=' + it.q + (it.cyan ? ';cyan=' + it.cyan : '') + (it.pink ? ';pink=' + it.pink : '') + ';mode=' + (cur.typed ? 'typed' : 'choice'),
        answer: shown, correct: r.kind === 'rem' ? ok && !cur.rev : ok, attempts: cur.tries, hints_used: cur.hint, time_sec: sec, exp: '',
        answers: r.kind === 'rem' ? cur.wrong.map(function (w) { return 'w:' + w; }).concat([cur.rev ? 'rev:' + it.opts[0] : 'ok:' + shown]).join('|') : (cur.typed ? 'typed:' + shown : 'opt' + (cur.wrong[0] || '0').replace('opt', '')) });
      var self = this;
      setAnswerUI('none');
      if (r.kind !== 'rem') { S.input = ''; setTimeout(function () { self.opts.forEach(function (b) { show(b, false); }); self.next(); }, 450); return; }
      if (ok) {
        Sound.good(); haptic(0.3, 40); say(first ? 'ถูกต้อง!' : 'ถูกแล้ว! ลองผิดลองถูกจนเข้าใจ เก่งมาก');
        this.opts.forEach(function (b) { show(b, false); });
        setTimeout(function () { self.next(); }, 1100);
      }
    };

    A.reveal = function () {
      var r = this.run, it = r.items[r.i], cur = r.cur; cur.rev = true;
      this.resolve(false, '');
      this.opts.forEach(function (b) { show(b, false); });
      var how = it.sol || hintFor(it);
      this.qText(it, 'เฉลย: ' + it.opts[0] + '\nวิธีคิด: ' + how, C.orange);
      say('ดูวิธีคิดบนแผงโจทย์นะ อ่านให้เข้าใจแล้วกด "ถัดไป"');
      r.busy = false; r.wait = 'reveal';
      setText(UI.btnNext, 'ถัดไป ▶'); setAnswerUI('next'); this.syncPad();
    };

    A.finish = function () {
      var r = this.run, d = this.load();
      var score = r.ans.filter(function (a) { return a.ok; }).length;
      if (r.kind === 'rem') {
        var post = (d.post || []).slice(), rem = {};
        r.list.forEach(function (qi, k) { rem[qi] = r.ans[k].ok ? r.ans[k].n : -r.ans[k].n; if (r.ans[k].ok) post[qi] = 1; });
        d.rem = rem; d.remScore = post.filter(function (v) { return v; }).length; this.save(d);
        Logger.add({ ep: CFG.EP, level: 'REM', goal_code: CFG.GOAL_CODE, question: 'remedial;items=' + r.list.length,
          answer: d.remScore + '/' + ASSESS_ITEMS.post.length, correct: d.remScore, attempts: r.ans.reduce(function (s, a) { return s + a.n; }, 0),
          hints_used: r.ans.filter(function (a) { return a.h; }).length, time_sec: '', exp: '',
          answers: r.list.map(function (qi, k) { return (qi + 1) + ':' + (r.ans[k].rev ? 'R' : '') + r.ans[k].n; }).join('|') });
      } else {
        d[r.kind] = r.ans.map(function (a) { return a.ok ? 1 : 0; }); d[r.kind + 'Score'] = score; this.save(d);
        Logger.add({ ep: CFG.EP, level: r.kind === 'pre' ? 'PRE' : 'POST', goal_code: CFG.GOAL_CODE, question: 'score',
          answer: score + '/' + r.items.length, correct: score, attempts: '', hints_used: '', time_sec: '', exp: '' });
      }
      this.opts.forEach(function (b) { show(b, false); });
      setAnswerUI('none'); S.cells.fill(0); paintAll();
      setText(UI.question, '', { border: C.cyan });
      this.run = null; this.syncPad(); refreshRaycasters();
      r.done();
    };

    // ---------- หลังจบเกม: เช็กลิสต์ → หลังเรียน → (ซ่อมเสริม) → ผลของฉัน ----------
    A.after = function (done) {
      var self = this;
      setText(UI.question, '', { border: C.cyan }); show(UI.btnNext, false); syncPad2D(); refreshRaycasters();
      this.showPanel(this.missionText(this.missionTicks()), C.mint);
      playDialog(briefLines([4]), function () {
        self.hidePanel();
        playDialog(briefLines([5]), function () {
          self.test('post', function () { self.remedialIfNeeded(function () { self.report(done); }); });
        });
      });
    };
    A.remedialIfNeeded = function (next) {
      var d = this.load(), post = d.post || [], n = ASSESS_ITEMS.post.length, need = passMark(n);
      var wrong = []; post.forEach(function (v, i) { if (!v) wrong.push(i); });
      if (d.postScore >= need || !wrong.length) return next();
      var self = this;
      this.showPanel('ซ่อมเสริม\nหลังเรียนได้ ' + d.postScore + '/' + n + ' (เกณฑ์ผ่าน ' + need + ' ข้อ)\n' +
        'มาทำข้อที่ยังผิดอีกครั้ง ' + wrong.length + ' ข้อ\nผิดได้ ลองใหม่ได้ เพอร์ซี่จะช่วยใบ้\n' +
        'ผิด 3 ครั้งจะเฉลยพร้อมวิธีคิด\n(คะแนนหลังเรียนรอบแรกยังเก็บไว้เหมือนเดิม)', C.orange);
      say('ยังไม่ถึงเกณฑ์ ไม่เป็นไรนะ มาซ่อมเสริมข้อที่ยังผิดกัน');
      S.mode = 'test'; this.run = { kind: 'remIntro', wait: 'remIntro', go: function () { self.hidePanel(); self.test('rem', next, wrong); } };
      setText(UI.btnNext, 'เริ่มซ่อมเสริม ▶'); setAnswerUI('next'); this.syncPad();
    };

    // บรีฟผลของฉัน: ก่อน → หลังเรียน (รอบแรก) → หลังซ่อมเสริม + ทักษะที่ต้องฝึกเพิ่ม
    A.report = function (done) {
      var d = this.load(), post = d.post || [], pre = d.pre, n = ASSESS_ITEMS.post.length, rem = d.rem || {};
      var dots = function (s) { var o = ''; for (var i = 0; i < n; i++) o += i < s ? '●' : '○'; return o; };
      // หน้าผลของเด็ก: คะแนนบรรทัดเดียว + ข้อความจากเพอร์ซี่ (ข้อมูลละเอียดรายทักษะอยู่ในชีตของครู)
      var lines = ['ผลของฉัน (เต็ม ' + n + ' ข้อ)'];
      var sc = (pre ? 'ก่อนเรียน ' + d.preScore + ' → ' : '') + 'หลังเรียน ' + d.postScore + (d.rem ? ' → หลังซ่อมเสริม ' + d.remScore : '');
      lines.push(sc);
      var fb = feedback(d);
      if (fb.text) lines.push('', '💬 เพอร์ซี่อยากบอกว่า', fb.text);
      this.showPanel(lines.join('\n'), C.mint);
      if (fb.log) Logger.add({ ep: CFG.EP, level: 'FEEDBACK', goal_code: CFG.GOAL_CODE, question: 'feedback', answer: fb.log,
        correct: '', attempts: '', hints_used: '', time_sec: '', exp: '' });
      if (d.postScore >= n || (pre && d.postScore > d.preScore)) { castCheer(); Sound.good(); }
      var which = d.postScore >= n ? 6 : (pre ? d.postScore > d.preScore : d.postScore >= 3) ? 7 : 8;
      playDialog(briefLines([which]), function () { done(); });
    };

    // จอแบน: แสดงแผงตอบระหว่างแบบทดสอบเมื่อเป็นข้อพิมพ์คำตอบ / ปุ่มถัดไป
    function padFix() {
      var pad = document.getElementById('pad2d');
      if (pad && S.mode === 'test' && window.SQ && SQ.compact && !SQ.inXR && (S.answerMode === 'keypad' || S.answerMode === 'next')) pad.classList.remove('hidden');
    }
    A.syncPad = function () { syncPad2D(); };
    var origSync = window.syncPad2D;
    window.syncPad2D = function () { origSync.apply(this, arguments); padFix(); };

    // ---------- เชื่อมแป้น / คำใบ้ / ถัดไป ----------
    var origKey = window.onKey;
    window.onKey = function (k) {
      if (S.mode === 'test' && A.run && A.run.cur && A.run.cur.typed) return A.keyIn(k);
      return origKey.apply(this, arguments);
    };
    function testHint() {
      var r = A.run; if (!r || !r.cur || r.cur.done) return;
      if (r.kind !== 'rem') { say('ระหว่างแบบทดสอบยังใบ้ไม่ได้นะ ตอบตามที่คิดได้เลย'); return; }
      r.cur.hint++; say('ใบ้: ' + hintFor(r.items[r.i]));
    }
    var origHint = window.onHint;
    window.onHint = function () { if (S.mode === 'test') return testHint(); return origHint.apply(this, arguments); };
    // เกมเปลี่ยน UI.btnNext._onClick เองหลายจุด (เช่น หน้าสรุปผล) จึงดักที่ตัวพร็อพเพอร์ตี:
    // เกมตั้งค่าอะไรมาก็เก็บไว้เป็น inner แต่ตอนกดจะผ่านตัวดักของแบบทดสอบก่อนเสมอ
    function guard(btn, pre) {
      var inner = btn._onClick;
      var wrap = function (e) { var r = pre.call(this, e); if (r !== undefined) return r; return inner && inner.call(this, e); };
      Object.defineProperty(btn, '_onClick', { configurable: true, get: function () { return wrap; }, set: function (f) { inner = f; } });
    }
    guard(UI.btnHint, function () { if (S.mode === 'test') { testHint(); return true; } });
    guard(UI.btnNext, function () {
      var r = A.run;
      if (S.mode === 'test' && r && r.wait === 'reveal') { r.wait = null; setAnswerUI('none'); A.next(); return true; }
      if (S.mode === 'test' && r && r.wait === 'remIntro') { r.wait = null; setAnswerUI('none'); r.go(); return true; }
      if (S.mode === 'test') return true;   // ระหว่างแบบทดสอบ ปุ่มถัดไปไม่ทำอย่างอื่น
    });
  }
})();
