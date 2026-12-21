/* STEAM QUEST · survey.js — แบบประเมินความพึงพอใจท้ายทุกตอน (ไฟล์กลาง: hub/survey.js → คัดลอกไป epXX/js/survey.js)
 * ขึ้นหลังแบบทดสอบหลังเรียน/ซ่อมเสริม ก่อนหน้า "ผลของฉัน" (หรือก่อนปุ่มเล่นอีกครั้ง ถ้าไม่มีแบบทดสอบหลังเรียน)
 * - นักเรียน: หน้ายิ้ม 6 ข้อ + ความยาก + ด่านที่ยากที่สุด + (ถ้าเข้า VR) ความสบาย + ข้อความถึงเพอร์ซี่ (ไม่บังคับ)
 * - ครูและผู้สนใจ: มาตรวัด 5 ระดับ 5 ข้อ + ความยากสำหรับ ป.5 + ข้อเสนอแนะ (ไม่บังคับ)
 * - ตอบครั้งเดียวต่อคนต่อตอน · ส่งไป Apps Script (v3.3.0) แท็บ "ความพึงพอใจ_นักเรียน" / "ความพึงพอใจ_ผู้สนใจ"
 * - ส่งไม่สำเร็จ (เน็ตหลุด) เก็บคิวไว้ในเครื่องแล้วส่งใหม่ครั้งถัดไป
 * - โหลดหลัง assess-typed.js, picker.js, visit.js
 */
'use strict';

var SQSurvey = (function () {
  var QKEY = 'sq_survey_q', usedVR = false;
  var TOPIC = { EP01: 'ความหมายของร้อยละ', EP02: 'เศษส่วน ทศนิยม และร้อยละ', EP03: 'ร้อยละของจำนวน',
    EP04: 'การหาว่าเป็นร้อยละเท่าใด', EP05: 'การลดราคา', EP06: 'กำไรและขาดทุน', EP07: 'โจทย์ร้อยละ 2 ขั้นตอน', EP08: 'ร้อยละ' };
  var FACES = ['😞', '🙁', '😐', '🙂', '😍'];
  function $(id) { return document.getElementById(id); }
  function ep() { return (typeof CFG !== 'undefined' && CFG.EP) || ''; }
  function url() { return typeof CFG !== 'undefined' && CFG ? CFG.APPS_SCRIPT_URL : ''; }
  function visitor() { return window.SQVisit && SQVisit.get ? SQVisit.get() : null; }
  function sid() { return window.S && S.sid ? String(S.sid) : ''; }
  function who() {
    var v = visitor(); if (v) return { kind: 'visitor', id: v.id, role: v.role };
    var s = sid(); if (s && s !== 'TRIAL' && !(window.S && S.trial)) return { kind: 'student', id: s };
    return null;
  }
  function doneKey(w) { return 'sq_survey_done_' + w.kind + '_' + w.id + '_' + ep(); }
  function isDone(w) { try { return !!localStorage.getItem(doneKey(w)); } catch (e) { return false; } }
  function markDone(w) { try { localStorage.setItem(doneKey(w), String(Date.now())); } catch (e) {} }

  // ---------- ส่ง + คิว ----------
  function readQ() { try { return JSON.parse(localStorage.getItem(QKEY) || '[]') || []; } catch (e) { return []; } }
  function writeQ(q) { try { localStorage.setItem(QKEY, JSON.stringify(q.slice(-40))); } catch (e) {} }
  function flush() {
    var u = url(), q = readQ(); if (!u || !q.length) return;
    fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ survey: q }) })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) { var ids = {}; q.forEach(function (x) { ids[x.event_id] = 1; }); writeQ(readQ().filter(function (x) { return !ids[x.event_id]; })); } })
      .catch(function () {});
  }
  function queue(rec) { var q = readQ(); q.push(rec); writeQ(q); try { window.__sqSurveyLog = (window.__sqSurveyLog || []).concat([rec]); } catch (e) {} flush(); }

  // ---------- หน้าตา ----------
  function css() {
    if ($('sqSurveyCss')) return;
    var s = document.createElement('style'); s.id = 'sqSurveyCss';
    s.textContent = [
      '#sqSurvey{position:fixed;inset:0;z-index:300;background:rgba(5,9,26,.94);overflow-y:auto;-webkit-overflow-scrolling:touch;color:#EAF2FF;font-family:inherit}',
      '#sqSurvey .wrap{max-width:620px;margin:0 auto;padding:18px 16px 40px}',
      '#sqSurvey h2{margin:4px 0 4px;font-size:22px;color:#4FE3FF}#sqSurvey .sub{margin:0 0 14px;font-size:15px;opacity:.85;line-height:1.5}',
      '#sqSurvey .item{border:1.5px solid rgba(79,227,255,.25);border-radius:14px;padding:12px;margin:10px 0;background:rgba(16,26,58,.75)}',
      '#sqSurvey .item.bad{border-color:#FF7A59}#sqSurvey .q{font-size:17px;line-height:1.5;margin:0 0 10px}',
      '#sqSurvey .row{display:flex;gap:6px}#sqSurvey .row button{flex:1;min-height:52px;border-radius:12px;border:1.5px solid rgba(234,242,255,.28);background:transparent;color:#EAF2FF;font:inherit;font-size:16px;cursor:pointer;padding:6px 4px}',
      '#sqSurvey .row.face button{font-size:28px}#sqSurvey .row button.on{border-color:#FFC857;background:rgba(255,200,87,.2);color:#FFC857}',
      '#sqSurvey .row.wrapx{flex-wrap:wrap}#sqSurvey .row.wrapx button{flex:1 0 28%}',
      '#sqSurvey .lg{display:flex;justify-content:space-between;font-size:13px;opacity:.7;margin-top:4px}',
      '#sqSurvey .err{color:#FF9A7A;font-size:14px;margin-top:6px;display:none}#sqSurvey .item.bad .err{display:block}',
      '#sqSurvey textarea{width:100%;box-sizing:border-box;min-height:70px;border-radius:12px;border:1.5px solid rgba(234,242,255,.28);background:rgba(0,0,0,.25);color:#EAF2FF;font:inherit;font-size:16px;padding:10px}',
      '#sqSurvey .send{display:block;width:100%;margin-top:16px;min-height:56px;border-radius:14px;border:0;background:#FFC857;color:#14213D;font:inherit;font-size:19px;font-weight:700;cursor:pointer}',
      '#sqSurvey .msg{margin-top:10px;font-size:15px;color:#FF9A7A;text-align:center;min-height:20px}'
    ].join('\n');
    document.head.appendChild(s);
  }
  function scale(name, q, faces) {
    var b = ''; for (var i = 1; i <= 5; i++) b += '<button type="button" data-n="' + name + '" data-v="' + i + '" aria-label="' + i + '">' + (faces ? FACES[i - 1] : i) + '</button>';
    return '<div class="item" data-req="' + name + '"><p class="q">' + q + '</p><div class="row' + (faces ? ' face' : '') + '">' + b + '</div>' +
      '<div class="lg"><span>น้อยที่สุด</span><span>มากที่สุด</span></div><div class="err">เลือกคำตอบข้อนี้ก่อนนะ</div></div>';
  }
  function choice(name, q, opts, req) {
    return '<div class="item"' + (req ? ' data-req="' + name + '"' : '') + '><p class="q">' + q + '</p><div class="row' + (opts.length > 3 ? ' wrapx' : '') + '">' +
      opts.map(function (o) { return '<button type="button" data-n="' + name + '" data-v="' + o + '">' + o + '</button>'; }).join('') +
      '</div><div class="err">เลือกคำตอบข้อนี้ก่อนนะ</div></div>';
  }

  function render(w, next) {
    css();
    var box = document.createElement('div'); box.id = 'sqSurvey'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    var topic = TOPIC[ep()] || 'ร้อยละ', n = (typeof LEVELS !== 'undefined' && LEVELS.length) || 6, stages = [];
    for (var i = 1; i <= n; i++) stages.push('ด่าน ' + i); stages.push('ไม่มี');
    var h;
    if (w.kind === 'student') {
      h = '<h2>เพอร์ซี่อยากรู้ว่าหนูรู้สึกอย่างไร</h2><p class="sub">ตอนที่ ' + ep().slice(2) * 1 + ' · ตอบตามที่รู้สึกจริง ไม่มีถูกหรือผิด ประมาณ 1 นาที</p>' +
        scale('q1', '1. ตอนนี้ช่วยให้หนูเข้าใจเรื่อง' + topic + 'มากขึ้น', true) +
        scale('q2', '2. หนูสนุกกับภารกิจในตอนนี้', true) +
        scale('q3', '3. หนูอยากเล่นตอนต่อไป', true) +
        scale('q4', '4. หนูอ่านโจทย์และตัวหนังสือได้ชัด', true) +
        scale('q5', '5. หนูกดหรือเลือกคำตอบได้ง่าย', true) +
        scale('q6', '6. หนูนำเรื่องนี้ไปใช้ในชีวิตจริงได้', true) +
        choice('difficulty', 'ตอนนี้ยากแค่ไหน', ['ง่ายไป', 'พอดี', 'ยากไป'], true) +
        choice('hardest', 'ด่านไหนยากที่สุด', stages, true) +
        (usedVR ? choice('vr_comfort', 'ใส่แว่นแล้วรู้สึกอย่างไร', ['สบายดี', 'เวียนหัวนิดหน่อย', 'เวียนหัวมาก'], true) : '') +
        '<div class="item"><p class="q">อยากบอกอะไรเพอร์ซี่ไหม (ไม่ต้องตอบก็ได้)</p><textarea data-n="comment" maxlength="300" placeholder="ชอบตรงไหน หรืออยากให้แก้ตรงไหน"></textarea></div>' +
        '<button type="button" class="send">ส่งให้เพอร์ซี่ ▶</button><div class="msg" aria-live="polite"></div>';
    } else {
      h = '<h2>แบบประเมินความพึงพอใจ ตอนที่ ' + ep().slice(2) * 1 + '</h2><p class="sub">1 = น้อยที่สุด, 5 = มากที่สุด · ไม่เก็บชื่อ · ประมาณ 1 นาที</p>' +
        scale('q1', '1. เนื้อหาตอนนี้ถูกต้องและสอดคล้องกับตัวชี้วัด') +
        scale('q2', '2. กิจกรรมในเกมช่วยให้ผู้เรียนเข้าใจแนวคิดของตอนนี้') +
        scale('q3', '3. ภาพ เสียง และเรื่องราวน่าสนใจ') +
        scale('q4', '4. ใช้งานได้ราบรื่นบนอุปกรณ์ของท่าน') +
        scale('q5', '5. ท่านจะนำตอนนี้ไปใช้หรือแนะนำผู้อื่น') +
        choice('difficulty', 'ความยากเหมาะกับนักเรียน ป.5 หรือไม่', ['ง่ายไป', 'พอดี', 'ยากไป'], true) +
        '<div class="item"><p class="q">ข้อเสนอแนะ (ไม่บังคับ)</p><textarea data-n="comment" maxlength="300" placeholder="ข้อเสนอแนะเพื่อพัฒนาสื่อ"></textarea></div>' +
        '<button type="button" class="send">ส่งแบบประเมิน</button><div class="msg" aria-live="polite"></div>';
    }
    box.innerHTML = '<div class="wrap">' + h + '</div>';
    document.body.appendChild(box);
    var ans = {};
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.n) {
        ans[b.dataset.n] = b.dataset.v;
        [].forEach.call(box.querySelectorAll('button[data-n="' + b.dataset.n + '"]'), function (x) { x.classList.toggle('on', x === b); });
        var it = b.closest('.item'); if (it) it.classList.remove('bad');
        return;
      }
      if (b.classList.contains('send')) {
        var miss = [].filter.call(box.querySelectorAll('[data-req]'), function (it) { return !ans[it.dataset.req]; });
        miss.forEach(function (it) { it.classList.add('bad'); });
        if (miss.length) {
          box.querySelector('.msg').textContent = 'ยังเหลืออีก ' + miss.length + ' ข้อ';
          miss[0].scrollIntoView({ behavior: 'smooth', block: 'center' }); return;
        }
        var ta = box.querySelector('textarea'); ans.comment = ta ? ta.value.trim().slice(0, 300) : '';
        submit(w, ans); markDone(w);
        box.remove();
        next();
      }
    });
    box.scrollTop = 0;
  }

  function submit(w, a) {
    var d = window.SQVisit && SQVisit.device ? SQVisit.device() : {}, now = Date.now();
    var rec = {
      event_id: w.id + '_' + ep() + '_SV_' + now.toString(36) + Math.random().toString(36).slice(2, 6),
      kind: w.kind, ep: ep(), q1: a.q1, q2: a.q2, q3: a.q3, q4: a.q4, q5: a.q5, q6: a.q6 || '',
      difficulty: a.difficulty || '', hardest: a.hardest || '', vr_comfort: a.vr_comfort || '', comment: a.comment || '',
      device_type: d.device_type || '', used_vr: usedVR ? 'ใช่' : 'ไม่', app_version: (CFG && CFG.APP_VERSION) || ''
    };
    if (w.kind === 'student') { rec.student_id = w.id; rec.room = w.id.split('-')[0]; }
    else {
      rec.visitor_id = w.id; rec.role = w.role;
      try { var g = JSON.parse(sessionStorage.getItem('sq_geo') || 'null') || {}; rec.country = g.country || ''; rec.region = g.region || ''; } catch (e) {}
    }
    queue(rec);
  }

  // ถามก่อนไปต่อ (ถ้ายังไม่เคยตอบตอนนี้)
  function ask(next) {
    var w = who();
    if (!w || isDone(w) || $('sqSurvey')) return next();
    var go = function () { render(w, function () { next(); if (wasVR && window.toast) toast('กดไอคอนแว่น 🥽 (ข้างปุ่มซูม) เพื่อกลับเข้าห้อง'); }); };
    var wasVR = !!(window.SQ && SQ.inXR);
    if (wasVR) {
      // แบบประเมินเป็นหน้าเว็บ: ออกจากโหมด VR ชั่วคราว (แว่นจะแสดงหน้าเว็บให้กดตอบด้วยจอย)
      try { var p = $('scene').exitVR(); if (p && p.then) p.then(go, go); else setTimeout(go, 300); } catch (e) { go(); }
    } else go();
  }

  function boot() {
    var sc = document.querySelector('a-scene');
    if (sc) sc.addEventListener('enter-vr', function () { usedVR = true; });
    // assess-typed.js ติดตั้ง Assess.report ทีหลัง จึงคอยห่อซ้ำทุกครั้งที่ฟังก์ชันถูกแทนที่
    function hook() {
      if (window.Assess && typeof Assess.report === 'function' && !Assess.report._sv) {
        var orep = Assess.report;
        Assess.report = function () { var self = this, args = arguments; ask(function () { orep.apply(self, args); }); };
        Assess.report._sv = true;
      }
      if (typeof window.showReplay === 'function' && !window.showReplay._sv) {
        var orp = window.showReplay;
        window.showReplay = function () { var self = this, args = arguments; ask(function () { orp.apply(self, args); }); };
        window.showReplay._sv = true;
      }
    }
    hook(); setInterval(hook, 400);
    setTimeout(flush, 3000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);

  return { ask: ask, flush: flush, _render: render };
})();
