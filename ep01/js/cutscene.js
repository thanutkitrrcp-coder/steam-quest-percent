/* STEAM QUEST EP01 · cutscene.js — ระบบเล่นคัตซีนเปิด "คืนผลึกแตก" (Claude ดูแล · ห้าม Gemini แก้)
 * เสียง: ใช้ไฟล์ assets/voice/cs01_01.mp3 … cs01_08.mp3 ถ้ามี · บรรทัดที่ไม่มีไฟล์ใช้เสียงสังเคราะห์ของเครื่อง
 * ซับไทยแสดงเสมอ · ปุ่ม "ข้าม" ตลอดเวลา · เปลี่ยนช็อตด้วยการเฟดดำ (ไม่เคลื่อนกล้อง)
 */
'use strict';

// บทตรงกับเอกสาร "คัตซีนเปิด EP01" — ถ้าแก้บท ต้องสร้างไฟล์เสียงบรรทัดนั้นใหม่ด้วย
var CS_LINES = [
  { shot: 'core-calm',    text: 'ณ สุดขอบจักรวาล มีดาวดวงหนึ่งชื่อว่า ดาวร้อยละ' },
  { shot: 'core-calm',    text: 'ผลึกสมดุลหนึ่งร้อยชิ้นส่องแสงให้ทั้งดาว แต่ละชิ้นคือพลังหนึ่งเปอร์เซ็นต์ เมื่อครบร้อยชิ้น ทุกเมืองก็มีพลังงานอย่างยุติธรรม' },
  { shot: 'lab',          text: 'ดร.โอไรออน นักวิทยาศาสตร์ผู้ดูแลผลึก เฝ้ารักษาสมดุลนี้มาอย่างยาวนาน' },
  { shot: 'core-shatter', text: 'จนกระทั่ง... คืนผลึกแตก' },
  { shot: 'core-shatter', text: 'ผลึกทั้งหนึ่งร้อยชิ้นแตกกระจายไปทั่วดาว ไฟดับ ราคาสินค้าเพี้ยน เมืองถูกตัดขาด' },
  { shot: 'shadow',       text: 'ไม่มีใครรู้ว่าใครอยู่เบื้องหลัง... และ ดร.โอไรออน ก็หายตัวไปในคืนนั้น' },
  { shot: 'vortex',       text: 'ท่ามกลางความโกลาหล ประตูมิติบานหนึ่งหลุดหายไปในแสง พร้อมหุ่นยนต์ตัวเล็กที่ดับลง' },
  { shot: 'title',        text: 'หนึ่งปีต่อมา... โลกมนุษย์' }
];
var CS_SHOT_GROUP = { 'core-calm': 'core', 'core-shatter': 'core', lab: 'lab', shadow: 'shadow', vortex: 'vortex', title: 'title' };

var CS = {
  active: false, li: -1, shot: null, t0: 0, shotT0: 0, shotDur: 1, lineEnd: 0, urls: [], audio: null, done: null,
  durs: [], ui: null, sub: null, subRig: null, title: null, meter: null, skip: null, hidden: [], timer: null, meterVal: 100, loading: null,
  capTimers: [], rigReady: false
};

// ---------- ซับแบบหนัง ----------
// ตัดบรรทัดยาวเป็นท่อน ๆ (ไม่เกิน ~2 บรรทัดบนจอ) แล้วแสดงทีละท่อนตามความยาวเสียง
var CS_CAP_MAX = 50;
function csChunks(text) {
  // ตัดที่ "..." ก่อน (จังหวะหยุดของผู้บรรยาย) แล้วค่อยตัดตามช่องว่างไม่ให้ท่อนยาวเกิน
  var out = [];
  var segs = text.split('... ');
  segs.forEach(function (seg, n) {
    if (n < segs.length - 1) seg += '...';
    var cur = '';
    seg.split(' ').forEach(function (w) {
      var next = cur ? cur + ' ' + w : w;
      if (cur && next.length > CS_CAP_MAX) { out.push(cur); cur = w; } else cur = next;
    });
    if (cur) out.push(cur);
  });
  // ท่อนสุดท้ายสั้นมาก → รวมกับท่อนก่อนหน้า
  for (var i = out.length - 1; i > 0; i--) if (out[i].length < 12 || out[i - 1].length < 12) { out[i - 1] += ' ' + out[i]; out.splice(i, 1); }
  return out;
}
function csShowCaption(t) {
  var dom = document.querySelector('#cineSub span'), who = document.querySelector('#cineSub .who');
  if (dom) dom.textContent = t;
  if (who) who.style.display = 'none';   // คัตซีนมีผู้บรรยายคนเดียว ไม่ต้องแสดงชื่อ
  setText(CS.sub, t);
}
function csClearCaptions() { CS.capTimers.forEach(clearTimeout); CS.capTimers = []; }
function csCaption(text, dur) {
  csClearCaptions();
  var parts = csChunks(text), total = parts.reduce(function (s, p) { return s + p.length; }, 0), at = 0;
  parts.forEach(function (p, k) {
    var ms = at / total * dur * 1000;
    if (k === 0) csShowCaption(p); else CS.capTimers.push(setTimeout(function () { if (CS.active) csShowCaption(p); }, ms));
    at += p.length;
  });
}
function csSubVisible(on) {
  var el = document.getElementById('cineSub');
  if (el) { el.classList.toggle('on', !!on && !SQ.inXR); el.classList.remove('dlg'); }
  document.body.classList.toggle('cine', !!on);   // ย้ายข้อความแจ้งเตือนขึ้นด้านบน ไม่ให้ทับซับ
  document.body.classList.toggle('cinebars', !!on && !SQ.inXR);   // แถบดำบน + ปุ่มข้าม (จอ 2D)
  if (CS.subRig) CS.subRig.object3D.visible = !!on && SQ.inXR;
}

// โหลดไฟล์เสียงล่วงหน้าเป็น blob (เล่นต่อเนื่องไม่สะดุด และ service worker เก็บไว้ใช้ออฟไลน์ได้)
function csPreload() {
  if (CS.loading) return CS.loading;
  CS.loading = Promise.all(CS_LINES.map(function (l, i) {
    var url = 'assets/voice/cs01_' + ('0' + (i + 1)).slice(-2) + '.mp3';
    return fetch(url).then(function (r) { return r.ok ? r.blob() : null; })
      .then(function (b) {
        CS.urls[i] = b && b.size > 1000 ? URL.createObjectURL(b) : null;
        if (!CS.urls[i]) return;
        // วัดความยาวจริงของไฟล์ ใช้จัดจังหวะแอนิเมชันในแต่ละช็อต
        return new Promise(function (res) {
          var a = new Audio(); a.preload = 'metadata';
          a.onloadedmetadata = function () { if (isFinite(a.duration)) CS.durs[i] = a.duration; res(); };
          a.onerror = function () { res(); }; setTimeout(res, 3000); a.src = CS.urls[i];
        });
      })
      .catch(function () { CS.urls[i] = null; });
  }));
  return CS.loading;
}
// เรียกตอนผู้ใช้กดปุ่มเริ่ม (ยังอยู่ใน user gesture) เพื่อปลดล็อกการเล่นเสียงบน iOS / แว่น
function csUnlockAudio() {
  if (CS.audio) return;
  CS.audio = new Audio();
  CS.audio.preload = 'auto';
  try { CS.audio.src = 'data:audio/mpeg;base64,SUQzBAAAAAAAI1RTU0UAAAAPAAADTGF2ZjYwLjE2LjEwMAAAAAAAAAAAAAAA//NwwAAAAAAAAAAAAEluZm8AAAAPAAAABgAAAykAWlpaWlpaWlpaWlpaWlpaWnt7e3t7e3t7e3t7e3t7e3t7nJycnJycnJycnJycnJycnL29vb29vb29vb29vb29vb293t7e3t7e3t7e3t7e3t7e3t7/////////////////////AAAAAExhdmM2MC4zMQAAAAAAAAAAAAAAACQCowAAAAAAAAMpso+sIAAAAAAAAAAAAAAAAAD/80DEAAAAA0gAAAAATEFNRTMuMTAwVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQsRbAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVVUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVf/zQMSkAAADSAAAAABVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NCxKMAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVTEFNRTMuMTAwVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVV//NAxKQAAANIAAAAAFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/80LEowAAA0gAAAAAVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=';
        var p = CS.audio.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
}

function csBuildUI(world) {
  CS.ui = ent(world, {}); CS.ui.object3D.visible = false;
  // ซับ 3 มิติสำหรับในแว่น: ลอยตามสายตาช้า ๆ อยู่ล่างกลางภาพ (บนจอมือถือ/คอมใช้ #cineSub แทน)
  CS.subRig = ent(CS.ui, {});
  CS.sub = textEnt(CS.subRig, '0 0 0', { text: '', width: 1.6, height: 0.32, size: 0.08, bg: 'none', border: 'none', color: '#FFFFFF', variant: 'subtitle', align: 'center', weight: '700' });
  CS.title = textEnt(CS.ui, '0 1.25 -1.9', { text: 'หนึ่งปีต่อมา...\nโลกมนุษย์', width: 1.6, height: 0.5, size: 0.095, border: C.pink, weight: '700' });
  CS.meter = textEnt(CS.ui, '0 1.45 -2.4', { text: 'มาตรวัดสมดุลดาว 100%', width: 1.3, height: 0.2, size: 0.07, border: C.mint, weight: '700' });
  CS.skip = button(CS.ui, '1.05 0.5 -1.4', 'ข้าม ▶▶', 0.34, 0.12, function () { csFinish(true); }, { border: C.pink, size: 0.045 });
}

function playCutscene(done) {
  if (CFG.CUTSCENE === false) { done(); return; }
  CS.active = true; CS.done = done; CS.li = -1; CS.t0 = performance.now() / 1000;
  S.mode = 'cutscene'; applyLayout();
  if (!SQ.inXR && window.innerWidth < window.innerHeight) toast('หมุนมือถือเป็นแนวนอน จะเห็นคัตซีนเต็มจอ');
  // ซ่อนทุกอย่างในโลก ยกเว้นคัตซีน (คืนค่าเดิมตอนจบ)
  CS.hidden = [];
  SQ.world.object3D.children.forEach(function (o) {
    if (o === Cine.group || o === CS.ui.object3D) return;
    CS.hidden.push([o, o.visible]); o.visible = false;
  });
  Cine.group.visible = true; CS.ui.object3D.visible = true; CS.rigReady = false; csShowCaption(''); csSubVisible(false);
  show(CS.skip, SQ.inXR); show(CS.title, false); refreshRaycasters();   // จอ 2D ใช้ปุ่มข้ามบนแถบดำด้านบน
  csPreload().then(function () { if (CS.active && CS.li < 0) csNextLine(); });
}

function csSetShot(shot) {
  CS.shot = shot; CS.shotT0 = performance.now() / 1000;
  var grp = CS_SHOT_GROUP[shot];
  Object.keys(Cine.shots).forEach(function (k) { Cine.shots[k].visible = k === grp; });
  show(CS.meter, shot === 'core-calm' || shot === 'core-shatter');
  if (shot === 'core-calm') { CS.meterVal = 100; setText(CS.meter, 'มาตรวัดสมดุลดาว 100%', { border: C.mint }); }
  show(CS.title, shot === 'title');
  csSubVisible(true); if (shot === 'title') csShowCaption('');   // แถบภาพยนตร์คงไว้ตลอดคัตซีน
  if (CS.subRig) CS.subRig.object3D.visible = SQ.inXR && shot !== 'title';
  // ความยาวช็อต = รวมความยาวบรรทัดที่อยู่ในช็อตนี้ (ใช้คำนวณ k ให้แอนิเมชัน)
  CS.shotDur = 0;
  for (var i = CS.li; i < CS_LINES.length && CS_LINES[i].shot === shot; i++) CS.shotDur += CS.durs && CS.durs[i] || csGuess(CS_LINES[i].text);
}
function csGuess(text) { return Math.max(3, text.length * 0.11 + 0.8); }

function csNextLine() {
  if (!CS.active) return;
  CS.li++;
  if (CS.li >= CS_LINES.length) { csFinish(false); return; }
  var L = CS_LINES[CS.li], prev = CS.li > 0 ? CS_LINES[CS.li - 1].shot : null;
  var go = function () {
    if (L.shot !== prev) csSetShot(L.shot);
    if (L.shot !== 'title') csCaption(L.text, CS.durs[CS.li] || csGuess(L.text));
    csSpeak(CS.li);
  };
  if (prev && L.shot !== prev) { flashScreen('#000000', 0.9); CS.timer = setTimeout(go, 450); } else go();
}

function csSpeak(i) {
  var url = CS.urls[i], next = function () { if (CS.active && CS.li === i) CS.timer = setTimeout(csNextLine, i === CS_LINES.length - 1 ? 1600 : 450); };
  var timed = function () { CS.timer = setTimeout(next, csGuess(CS_LINES[i].text) * 1000); };
  if (url && SQ.sound && CS.audio) {
    CS.audio.onended = next;
    CS.audio.onerror = function () { CS.audio.onerror = null; Voice.say(CS_LINES[i].text); timed(); };
    CS.audio.src = url;
    var p = CS.audio.play();
    if (p && p.catch) p.catch(function () { CS.audio.onended = null; timed(); });   // เล่นไม่ได้ (เช่น ถูกบล็อก) → ใช้เวลาประมาณแทน
  } else {
    if (SQ.sound) Voice.say(CS_LINES[i].text);
    timed();
  }
}

function csFinish(skipped) {
  if (!CS.active) return;
  CS.active = false;
  clearTimeout(CS.timer); csClearCaptions(); csSubVisible(false);
  if (CS.audio) { CS.audio.onended = null; CS.audio.onerror = null; try { CS.audio.pause(); } catch (e) {} }
  if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) {}
  flashScreen('#000000', skipped ? 0.7 : 1.2);
  setTimeout(function () {
    Cine.group.visible = false; CS.ui.object3D.visible = false; show(CS.skip, false);
    CS.hidden.forEach(function (h) { h[0].visible = h[1]; }); CS.hidden = [];
    starsVisible(); applyLayout();
    S.mode = 'idle'; refreshRaycasters();
    var f = CS.done; CS.done = null; if (f) f();
  }, skipped ? 350 : 600);
}

function updateCutscene(t, dt) {
  if (!CS.active || !CS.shot) return;
  var k = Math.min(1, (performance.now() / 1000 - CS.shotT0) / Math.max(1, CS.shotDur));
  updateCinematic(t, dt, CS.shot, k);
  if (SQ.inXR && CS.subRig) csFollowSub(dt);
  if (CS.shot === 'core-shatter') {
    // มาตรวัดดิ่ง 100% → 63% → 21% → 0% (ตามสตอรีบอร์ด)
    var v = k < 0.35 ? 100 : k < 0.55 ? 63 : k < 0.75 ? 21 : 0;
    if (v !== CS.meterVal) {
      CS.meterVal = v; setText(CS.meter, 'มาตรวัดสมดุลดาว ' + v + '%', { border: v === 100 ? C.mint : C.pink });
      if (v < 100) { Sound.tone(220 - (100 - v), 0.25, 'sawtooth', 0.05); haptic(0.4, 120); }
    }
  }
}

// ซับในแว่น: ค่อย ๆ ตามทิศที่หัน (ไม่ล็อกติดหน้า ลดอาการเวียนหัว) อยู่ต่ำกว่าระดับสายตาเล็กน้อยแบบซับหนัง
var _csV = null;
function csFollowSub(dt) {
  if (!_csV) _csV = { p: new THREE.Vector3(), d: new THREE.Vector3(), t: new THREE.Vector3() };
  var cam = document.querySelector('a-scene').camera, o = CS.subRig.object3D;
  cam.getWorldPosition(_csV.p); cam.getWorldDirection(_csV.d);
  _csV.d.y = Math.max(-0.5, Math.min(0.5, _csV.d.y)); _csV.d.normalize();
  _csV.t.copy(_csV.p).addScaledVector(_csV.d, 1.4); _csV.t.y -= 0.34;   // ตำแหน่งเป้าหมาย (พิกัดโลก)
  if (o.parent) o.parent.worldToLocal(_csV.t);
  if (!CS.rigReady) { o.position.copy(_csV.t); CS.rigReady = true; }
  else o.position.lerp(_csV.t, 1 - Math.exp(-(dt || 0.016) * 4));
  o.lookAt(_csV.p);   // หันหน้าเข้าหาผู้เล่น (lookAt ใช้พิกัดโลก)
}

document.addEventListener('DOMContentLoaded', function () {
  var b = document.getElementById('cineSkip');
  if (b) b.addEventListener('click', function () { if (CS.active) { Sound.click(); csFinish(true); } });
});
