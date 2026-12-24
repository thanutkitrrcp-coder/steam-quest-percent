/* STEAM QUEST EP07 · game.js — ปฏิบัติการสองขั้นพิชิตรหัส: ด่าน 2 ขั้น โจทย์ คำใบ้ EXP บทพูด และการควบคุม
 * ผู้ดูแล: Claude
 */
'use strict';

AFRAME.registerComponent('sq-text', {
  schema: {
    text: { default: '' }, width: { default: 1 }, height: { default: 0.3 }, size: { default: 0.07 },
    color: { default: C.text }, bg: { default: C.panel }, border: { default: C.cyan }, align: { default: 'center' },
    weight: { default: '600' }, glow: { default: false }, variant: { default: 'panel' }, hover: { default: false }, tag: { default: '' },
    lead: { default: '' }, leadColor: { default: '#FFFFFF' }
  },
  init: function () {
    this.canvas = document.createElement('canvas');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.anisotropy = 2;
    this.mat = new THREE.MeshBasicMaterial({ map: this.tex, transparent: true, depthWrite: false });
    SQ.texts.add(this);
  },
  update: function (old) {
    var d = this.data;
    if (!this.mesh || old.width !== d.width || old.height !== d.height) {
      if (this.mesh) this.mesh.geometry.dispose();
      this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(d.width, d.height), this.mat);
      this.el.setObject3D('mesh', this.mesh);
    }
    this.draw();
  },
  draw: function () {
    var d = this.data, ppm = QP[SQ.quality].ppm;
    var W = Math.max(32, Math.round(d.width * ppm)), H = Math.max(32, Math.round(d.height * ppm));
    var cv = this.canvas;
    if (cv.width !== W || cv.height !== H) {
      cv.width = W; cv.height = H;
      this.tex.dispose();
      this.tex = new THREE.CanvasTexture(cv); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 2;
      this.mat.map = this.tex; this.mat.needsUpdate = true;
    }
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, W, H);
    var accent = d.border === 'none' ? C.cyan : d.border, isBtn = d.variant === 'button';
    if (d.bg !== 'none') {
      drawChrome(ctx, W, H, ppm, accent, isBtn, d.hover);
    }
    var fs = d.size * ppm, pad = W * (isBtn ? 0.08 : 0.07), lines, lh;
    for (var i = 0; i < 6; i++) {
      ctx.font = d.weight + ' ' + Math.round(fs) + 'px ' + FONT;
      lines = wrapLines(ctx, d.text, W - pad * 2); lh = fs * (hasFrac(d.text) ? 1.9 : 1.32);
      if (d.lead) lines = [d.lead].concat(lines);
      if (lines.length * lh <= H * 0.84) break;
      fs *= 0.86;
    }
    ctx.fillStyle = (isBtn && d.hover) ? '#FFFFFF' : d.color;
    ctx.textBaseline = 'middle'; ctx.textAlign = d.align;
    if (d.variant === 'subtitle') {
      // ซับแบบหนัง: ขอบดำหนารอบตัวอักษร อ่านออกบนทุกฉาก
      var sx = d.align === 'left' ? pad : d.align === 'right' ? W - pad : W / 2, sy = H / 2 - (lines.length - 1) * lh / 2;
      ctx.lineJoin = 'round'; ctx.lineWidth = fs * 0.2; ctx.strokeStyle = 'rgba(0,0,0,0.92)';
      ctx.shadowColor = 'rgba(0,0,0,0.8)'; ctx.shadowBlur = fs * 0.25;
      lines.forEach(function (ln, k) { drawRich(ctx, ln, sx, sy + k * lh, d.align, true); });
      ctx.shadowBlur = 0;
      if (d.lead) { ctx.fillStyle = d.leadColor; ctx.fillText(lines[0], sx, sy); ctx.fillStyle = d.color; lines = lines.slice(1); sy += lh;
        lines.forEach(function (ln, k) { drawRich(ctx, ln, sx, sy + k * lh, d.align); }); this.tex.needsUpdate = true; return; }
    } else if (d.glow) { ctx.shadowColor = d.color; ctx.shadowBlur = fs * 0.5; }
    else if (QUALITY_ORDER.indexOf(SQ.quality) >= 1) { ctx.shadowColor = rgba(accent, 0.45); ctx.shadowBlur = fs * 0.16; }
    var x = d.align === 'left' ? pad : d.align === 'right' ? W - pad : W / 2;
    var y0 = H / 2 - (lines.length - 1) * lh / 2;
    var base = ctx.fillStyle;
    lines.forEach(function (ln, k) { ctx.fillStyle = (d.lead && k === 0) ? d.leadColor : base; drawRich(ctx, ln, x, y0 + k * lh, d.align); });
    ctx.shadowBlur = 0;
    this.tex.needsUpdate = true;
  },
  remove: function () { SQ.texts.delete(this); this.tex.dispose(); this.mat.dispose(); if (this.mesh) this.mesh.geometry.dispose(); }
});
function redrawAllTexts() { SQ.texts.forEach(function (t) { t.draw(); }); }

// ปุ่มที่กดได้ทั้งเลเซอร์ แตะ และเมาส์
AFRAME.registerComponent('sq-button', {
  init: function () {
    var el = this.el;
    el.classList.add('clickable');
    el.setAttribute('sq-text', 'variant', 'button');
    el.addEventListener('mouseenter', function () { el._scaleTo = 1.07; el.setAttribute('sq-text', 'hover', true); });
    el.addEventListener('mouseleave', function () { el._scaleTo = 1; el.setAttribute('sq-text', 'hover', false); });
    Tweens.add(el);
    el.addEventListener('click', function (e) {
      if (!el.object3D.visible) return;
      var now = performance.now(); if (now - (el._last || 0) < 250) return; el._last = now;
      Sound.click(); haptic(0.3, 30);
      if (el._onClick) el._onClick(e);
    });
  }
});

function textEnt(parent, pos, opts, rot) {
  var a = { position: pos, 'sq-text': opts }; if (rot) a.rotation = rot;
  return ent(parent, a);
}
function button(parent, pos, label, w, h, onClick, opts) {
  var o = Object.assign({ text: label, width: w, height: h, size: Math.min(h * 0.44, 0.056) }, opts || {});
  var e = ent(parent, { position: pos, 'sq-text': o, 'sq-button': '' });
  e._onClick = onClick; return e;
}
function setText(e, text, extra) { e.setAttribute('sq-text', Object.assign({ text: text }, extra || {})); }
function show(e, on) {
  if (on && !e.object3D.visible) { e.object3D.scale.setScalar(0.88); Tweens.add(e); e._scaleTo = 1; }
  e.object3D.visible = on;
  if (e.hasAttribute('sq-button') || e.classList.contains('cell')) e.classList.toggle('clickable', on);
}
function refreshRaycasters() {
  document.querySelectorAll('[raycaster]').forEach(function (r) {
    var c = r.components.raycaster; if (c && c.refreshObjects) c.refreshObjects();
  });
}

// ---------- เสียงและการสั่น ----------
var Sound = {
  ctx: null,
  init: function () { try { this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)(); this.ctx.resume(); } catch (e) {} },
  tone: function (f, dur, type, vol, delay) {
    if (!SQ.sound || !this.ctx) return;
    var t = this.ctx.currentTime + (delay || 0), o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  click: function () { this.tone(880, 0.06, 'triangle', 0.06); },
  cell: function () { this.tone(620, 0.05, 'sine', 0.05); },
  good: function () { var s = this; [523, 659, 784, 1046].forEach(function (f, i) { s.tone(f, 0.18, 'triangle', 0.12, i * 0.08); }); },
  bad: function () { this.tone(180, 0.25, 'sawtooth', 0.06); },
  zero: function () { this.tone(110, 0.9, 'sine', 0.2); this.tone(55, 1.2, 'triangle', 0.12, 0.1); },
  sweep: function (f1, f2, dur, type, vol, delay) {
    if (!SQ.sound || !this.ctx) return;
    var t = this.ctx.currentTime + (delay || 0), o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.12, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + dur + 0.05);
  },
  boot: function () { this.sweep(220, 880, 0.5, 'sine', 0.1); this.tone(1320, 0.12, 'triangle', 0.08, 0.55); },
  warp: function () { this.sweep(120, 1400, 1.1, 'sawtooth', 0.07); this.sweep(80, 40, 1.4, 'sine', 0.15, 0.6); },
  open: function () { this.sweep(200, 1200, 1.2, 'triangle', 0.1); this.tone(523, 0.4, 'sine', 0.1, 1.1); this.tone(784, 0.6, 'sine', 0.1, 1.25); }
};
function haptic(intensity, ms) {
  document.querySelectorAll('[laser-controls]').forEach(function (h) {
    try {
      var tc = h.components['tracked-controls'], src = tc && tc.controller;
      var act = src && src.gamepad && src.gamepad.hapticActuators && src.gamepad.hapticActuators[0];
      if (act && act.pulse) act.pulse(intensity, ms);
    } catch (e) {}
  });
}
var Voice = {
  v: null,
  init: function () {
    if (!('speechSynthesis' in window)) return;
    var pick = function () { Voice.v = speechSynthesis.getVoices().find(function (x) { return /^th/i.test(x.lang); }) || null; };
    pick(); speechSynthesis.onvoiceschanged = pick;
  },
  say: function (text) {
    if (!CFG.VOICE || !SQ.sound || !this.v) return;
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(text); u.voice = this.v; u.lang = this.v.lang; u.rate = 1; speechSynthesis.speak(u); } catch (e) {}
  }
};

// ---------- ระบบคุณภาพกราฟิก ----------
function pickAutoQuality() {
  var ua = navigator.userAgent;
  if (/OculusBrowser|Quest/i.test(ua)) return 'MEDIUM';
  if (/Mobi|Android|iPad|iPhone/i.test(ua)) return (navigator.deviceMemory && navigator.deviceMemory <= 3) ? 'LOW' : 'MEDIUM';
  return 'HIGH';
}
function applyQuality(q, why) {
  SQ.quality = q;
  var sc = $('scene'), r = sc.renderer, p = QP[q];
  if (r) {
    if (!r.xr.isPresenting) {
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, p.pr));
      try { r.xr.setFramebufferScaleFactor(p.xr); } catch (e) {}
    }
    try { r.xr.setFoveation(p.fov); } catch (e) {}
  }
  buildStars(); starsVisible();
  // ของตกแต่งที่สร้างครั้งเดียวตอนเปิดเกม: ซ่อนในระดับ LOW (เช่น เปลี่ยนเป็น LOW ระหว่างเล่น)
  if (Env.ringA) Env.ringA.visible = true;   // วงแหวนเรืองแสงใช้ทรัพยากรน้อย แสดงทุกระดับ
  if (Env.ringB) Env.ringB.visible = true;
  redrawAllTexts();
  if (UI.btnQuality) setText(UI.btnQuality, 'คุณภาพ: ' + QNAME[q]);
  $('btnQuality2d').textContent = 'คุณภาพ: ' + QNAME[q];
  if (why) toast(why);
}
function cycleQuality() {
  SQ.autoQuality = false;
  // กดเองวนแค่ กลาง → สูง → สูงสุด → กลาง (ไม่วนกลับไป "ต่ำ" ซึ่งปิดเอฟเฟกต์และภาพจะเบลอในแว่น)
  // ระดับ "ต่ำ" ให้ระบบเลือกเองเฉพาะเครื่องที่ช้าจริงเท่านั้น
  var manual = ['MEDIUM', 'HIGH', 'ULTRA'];
  var i = (manual.indexOf(SQ.quality) + 1) % manual.length;
  applyQuality(manual[i], 'คุณภาพกราฟิก: ' + QNAME[manual[i]]);
}

AFRAME.registerSystem('sq-loop', {
  tick: function (time, dt) {
    if (!dt || dt > 500) return;
    Fps.t += dt; Fps.n++; Fps.levelT += dt; Fps.levelN++;
    if (time - Fps.lastCheck > 5000) {
      var avg = Fps.n / (Fps.t / 1000), target = SQ.inXR ? 72 : 50;
      if (SQ.autoQuality && time > Fps.warm && avg < target * 0.85) {
        var i = QUALITY_ORDER.indexOf(SQ.quality);
        if (i > 0) { applyQuality(QUALITY_ORDER[i - 1], 'ลดคุณภาพเป็น "' + QNAME[QUALITY_ORDER[i - 1]] + '" เพื่อให้ลื่นขึ้น'); Fps.warm = time + 4000; }
      }
      Fps.t = 0; Fps.n = 0; Fps.lastCheck = time;
    }
    updateParticles(dt / 1000);
    updateAnims(performance.now() / 1000);
  }
});

function percyBoot() { Anim.bootUntil = performance.now() / 1000 + 0.7; Sound.boot(); setTimeout(function () { percyEyeColor(C.cyan); }, 720); }

// ---------- อนุภาคและแอนิเมชัน ----------
function burst(center, color) {
  var n = QP[SQ.quality].particles;
  for (var i = 0; i < n; i++) {
    var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    m.position.copy(center); m.scale.setScalar(0.06 + Math.random() * 0.05);
    m.userData = { v: new THREE.Vector3((Math.random() - 0.5) * 2.2, Math.random() * 2, (Math.random() - 0.1) * 1.4), life: 1 };
    SQ.world.object3D.add(m); SQ.particles.push(m);
  }
}
function updateParticles(dt) {
  for (var i = SQ.particles.length - 1; i >= 0; i--) {
    var m = SQ.particles[i], u = m.userData;
    u.life -= dt * 1.1; u.v.y -= 2.0 * dt; m.position.addScaledVector(u.v, dt);
    m.material.opacity = Math.max(0, u.life);
    if (u.life <= 0) { SQ.world.object3D.remove(m); m.material.dispose(); SQ.particles.splice(i, 1); }
  }
}
var Tweens = { set: new Set(), add: function (el) { if (el._scaleTo === undefined) el._scaleTo = 1; this.set.add(el); },
  tick: function (dt) {
    var k = Math.min(1, dt * 14);
    this.set.forEach(function (el) { var s = el.object3D.scale.x, t = el._scaleTo; if (Math.abs(t - s) > 0.001) el.object3D.scale.setScalar(s + (t - s) * k); });
  } };
var Anim = { zeroUntil: 0, flashRows: [], flashUntil: 0, last: 0, fadeT0: 0, fadeDur: 0, bootUntil: 0 };
function flashScreen(color, dur) {
  if (!Env.fade) return;
  Env.fade.material.color.set(color); Anim.fadeT0 = performance.now() / 1000; Anim.fadeDur = dur;
  var cc = Env.fade.material.color; Anim.fadePeak = (0.3 * cc.r + 0.59 * cc.g + 0.11 * cc.b) > 0.4 ? 0.5 : 0.95;   // แสงวาบสีสว่างไม่เต็มตา (ลดอาการเวียนหัว) · ตัดฉากสีดำยังทึบเหมือนเดิม
}
function updateAnims(t) {
  var dt = Anim.last ? Math.min(0.1, t - Anim.last) : 0.016; Anim.last = t;
  if (Env.fade) {
    var fp = Anim.fadeDur ? (t - Anim.fadeT0) / Anim.fadeDur : 1;
    Env.fade.material.opacity = fp >= 1 ? 0 : Math.sin(Math.min(1, fp) * Math.PI) * (Anim.fadePeak || 0.95);
    Env.fade.visible = Env.fade.material.opacity > 0.01;
  }
  if (t < Anim.bootUntil) percyEyeColor(Math.floor(t * 6) % 2 ? C.cyan : '#141C44');
  updateEnv(t, dt); Tweens.tick(dt); updateCells(dt); updateCast(t, dt); updateCutscene(t, dt);
  Story.power += (Story.powerTarget - Story.power) * Math.min(1, dt * 1.5);
  if (Story.scene === 'lab') updateLab(t, dt);
  if (percy && window.figPercyMotion) figPercyMotion(t, dt);
  else if (percy) {
    percy.object3D.position.y = 0.88 + Math.sin(t * 1.8) * 0.025; percy.object3D.rotation.y = Math.sin(t * 0.7) * 0.25;
    if (percy.arms && percy.arms.length === 2) { percy.arms[0].rotation.z = -0.5 + Math.sin(t * 3) * 0.15; percy.arms[1].rotation.z = 0.5 + Math.sin(t * 3 + 1) * 0.35; }
  }
  if (UI.zero) {
    var on = t < Anim.zeroUntil;
    UI.zero.object3D.visible = on;
    if (on) UI.zero.object3D.scale.setScalar(1 + Math.sin(t * 20) * 0.04);
  }
  if (Anim.flashRows.length) {
    var lit = t < Anim.flashUntil && Math.floor(t * 2) % 2 === 0;   // กะพริบช้าลง (เดิม 4 ครั้ง/วินาที)
    Anim.flashRows.forEach(function (r) { for (var c = 0; c < 10; c++) { var i = r * 10 + c; if (!S.cells[i]) paintCell(i, lit ? 'flash' : null); } });
    if (t >= Anim.flashUntil) { Anim.flashRows.forEach(function (r) { for (var c = 0; c < 10; c++) paintCell(r * 10 + c); }); Anim.flashRows = []; }
  }
}

// ---------- คริสตัลในประตู ----------
var CELL_MATS = null, cellVis = [], cellScale = [], cellDelay = [];
function cellMaterials() {
  if (CELL_MATS) return CELL_MATS;
  CELL_MATS = {};
  ['off', 'cyan', 'pink', 'flash'].forEach(function (k) {
    CELL_MATS[k] = new THREE.MeshBasicMaterial({ map: cellTexture(k), transparent: true, depthWrite: false });
  });
  return CELL_MATS;
}
function updateCells(dt) {
  for (var i = 0; i < cellVis.length; i++) {
    if (cellDelay[i] > 0) { cellDelay[i] -= dt; continue; }
    var target = S.cells[i] ? 1.04 : 1, s = cellVis[i].scale.x;
    if (Math.abs(s - target) > 0.002) cellVis[i].scale.setScalar(s + (target - s) * Math.min(1, dt * 12));
    var z = S.cells[i] ? 0.012 : 0; cellVis[i].position.z += (z - cellVis[i].position.z) * Math.min(1, dt * 12);
  }
}
function rippleIn() { for (var i = 0; i < cellVis.length; i++) { cellVis[i].scale.setScalar(0.01); cellDelay[i] = ((i % 10) + Math.floor(i / 10)) * 0.02; } }
function popCell(i) { cellVis[i].scale.setScalar(1.28); }

// ---------- UI ในโลก (จัดวาง 3 โซนสมมาตรตามภาพ) ----------
var UI = {};
var cellEls = [];

function buildUI(world) {
  // โซนกลาง: ประตู 10×10
  var portal = ent(world, { position: PORTAL.x + ' ' + PORTAL.y + ' ' + PORTAL.z }); UI.portal = portal;
  var cellGeo = new THREE.PlaneGeometry(CELL * 124 / 100, CELL * 124 / 100);
  for (var r = 0; r < 10; r++) {
    for (var c = 0; c < 10; c++) {
      var x = (c - 4.5) * PITCH, y = (4.5 - r) * PITCH, idx = r * 10 + c;
      var cell = ent(portal, { class: 'cell clickable', position: x + ' ' + y + ' 0' });
      var hit = new THREE.Mesh(new THREE.PlaneGeometry(CELL, CELL), new THREE.MeshBasicMaterial({ visible: false }));
      cell.setObject3D('mesh', hit);
      var vis = new THREE.Mesh(cellGeo, cellMaterials().off); vis.raycast = function () {};
      cell.object3D.add(vis); cellVis.push(vis); cellScale.push(1); cellDelay.push(0);
      cell.dataset.idx = idx;
      cell.addEventListener('click', onCellClick);
      cellEls.push(cell);
    }
  }
  // ปุ่มเติมทั้งแถว (แสดงเฉพาะด่านจุดไฟ)
  UI.rowBtns = [];
  for (var rr = 0; rr < 10; rr++) {
    (function (row) {
      var b = button(portal, (-6.8 * PITCH) + ' ' + ((4.5 - row) * PITCH) + ' 0', 'แถว', 0.14, 0.115, function () { toggleRow(row); }, { size: 0.044 });
      UI.rowBtns.push(b);
    })(rr);
  }
  // แผงโจทย์ด้านบนประตู
  UI.question = textEnt(world, '0 2.26 -2.14', { text: '', width: 1.98, height: 0.44, size: 0.068, border: C.cyan });
  // แถบจุดนำทาง (รายงานแล้ว 6 จุด)
  UI.msg = textEnt(world, '0 2.6 -2.14', { text: '', width: 1.98, height: 0.17, size: 0.056, border: C.pink, weight: '700' });
  UI.msg.object3D.visible = false;

  // โซนซ้าย: เพอร์ซี่ + กล่องคำพูดชมพู + กล่องสถานะฟ้า + ปุ่มแคปซูล 3 ปุ่ม
  var left = ent(world, { position: '-1.38 1.14 -1.68', rotation: '0 32 0' }); UI.left = left;
  buildPercy(left);
  UI.bubble = textEnt(left, '0 0.44 0', { text: 'เพอร์ซี่: ...zzz... (ปิดเครื่องอยู่)', width: 0.84, height: 0.24, size: 0.048, border: C.pink, align: 'left', weight: '600' });
  UI.status = textEnt(left, '0 0.12 0', { text: '', width: 0.84, height: 0.28, size: 0.046, border: C.cyan, align: 'left', weight: '400' });
  UI.btnHint = button(left, '0 -0.14 0', 'ขอคำใบ้', 0.72, 0.12, onHint, { border: C.pink, size: 0.048 });
  UI.btnQuality = button(left, '0 -0.29 0', 'คุณภาพ: สูง', 0.72, 0.11, cycleQuality, { border: C.cyan, size: 0.044 });
  UI.btnSound = button(left, '0 -0.43 0', 'เสียง: เปิด', 0.72, 0.11, toggleSound, { border: C.cyan, size: 0.044 });

  // โซนขวา: ช่องคำตอบขอบมิ้นต์ + แป้นตัวเลขทรงแคปซูล 3×4
  var right = ent(world, { position: '1.38 1.12 -1.68', rotation: '0 -32 0' });
  UI.right = right;
  UI.display = textEnt(right, '0 0.48 0', { text: 'คำตอบ: _ หน่วย', width: 0.66, height: 0.15, size: 0.056, border: C.mint });
  var keys = ['7', '8', '9', '4', '5', '6', '1', '2', '3', 'ลบ', '0', 'ตกลง'];
  UI.keys = keys.map(function (k, i) {
    var col = i % 3, row = Math.floor(i / 3);
    var opts = k === 'ตกลง' ? { border: C.mint, color: '#FFFFFF' }
             : k === 'ลบ'   ? { border: C.orange, color: '#FFFFFF' }
             : { border: C.cyan, color: '#FFFFFF' };
    return button(right, ((col - 1) * 0.22) + ' ' + (0.28 - row * 0.155) + ' 0', k, 0.19, 0.125, function () { onKey(k); },
      Object.assign({ size: k.length > 1 ? 0.044 : 0.06 }, opts));
  });
  UI.btnNext = button(right, '0 -0.36 0', 'ถัดไป ▶', 0.66, 0.135, onNext, { border: C.mint, color: C.mint });

  // บทพูดกลางจอ
  // กล่องบทพูดอยู่ "ใต้" ตาราง 100 ช่องแบบซับหนัง (ขอบบน y 0.53 ที่ระยะนี้ ไม่บังแถวล่างสุดของตาราง ทั้งในแว่น จอคอม และมือถือ)
  // บทพูดแบบซับหนัง (ในแว่น) · บนมือถือ/คอมใช้ #cineSub ล่างจอแทน
  UI.dialog = textEnt(world, '0 0.36 -1.6', { text: '', width: 1.9, height: 0.36, size: 0.06, border: C.cyan, align: 'left', weight: '600' });
  UI.dialogNext = button(world, '0 0.13 -1.58', 'ถัดไป ▶', 0.42, 0.11, onDialogNext, { border: C.mint, color: C.mint });

  // เลข 0 ตอนจบ
  UI.zero = textEnt(world, '0 1.18 -1.7', { text: '0', width: 1, height: 1, size: 0.75, color: C.pink, bg: 'none', border: 'none', glow: true });
  UI.zero.object3D.visible = false;
  // EP07: ป้ายคำตอบขั้นที่ 1 (ทอง ค้างไว้ตอนทำขั้นที่ 2) และตราผู้ก่อตั้งกลางกุญแจ
  UI.step1 = textEnt(world, '0 1.12 -2.02', { text: '', width: 0.86, height: 0.15, size: 0.056, color: '#FFE9A8', border: '#FFC94D', weight: '700' });
  UI.step1.object3D.visible = false;
  UI.sym = textEnt(world, '0 1.12 -2.0', { text: '', width: 1.3, height: 0.5, size: 0.16, color: '#FFD36B', bg: 'none', border: 'none', glow: true, weight: '700' });
  UI.sym.object3D.visible = false;
}

// ---------- เนื้อเรื่อง ----------
// ตาม Story Line EP07: ทีมถูกขังในห้องนิรภัยใต้สภาพ่อค้า ต้องแก้โจทย์ร้อยละ 2 ขั้นตอนเพื่อปลดกุญแจ 2 ชั้น
// พบบัญชีลับของแม็กซ์ (หักพลังงาน 20% ทุกเดือน) และความทรงจำของเพอร์ซี่กลับมา: ดร.โอไรออนวางแผนคืนผลึกแตกเอง
// บทตรงกับไฟล์เสียง assets/voice/dlg (intro/break/ledger/memory/alarm/outro) — ถ้าแก้บท ต้องสร้างไฟล์เสียงบรรทัดนั้นใหม่ด้วย
var INTRO = [
  ['ไค', 'ปล่อยพวกเราออกไปนะ! ...ไม่มีใครได้ยินเลย', 'bang'],
  ['เพอร์ซี่', 'ประตูนี้มีกุญแจ 2 ชั้น ชั้นละ 3 รหัส รวม 6 รหัส', 'lock'],
  ['ไลรา', 'รหัสแรก "ราคา 800 ลด 20%" ...ต้องคิดกี่ขั้นนะ'],
  ['ไค', 'ขั้นเดียวก็พอ 800 ลบ 20 ได้ 780!'],
  ['ไลรา', 'ไม่ใช่นะไค ขั้นแรกต้องหาส่วนลดก่อน 20% ของ 800 คือ 160', 'grid20'],
  ['เพอร์ซี่', 'ถูกต้อง!\nขั้นที่ 1: ส่วนลด = [[20/100]] × 800 = 160\nขั้นที่ 2: ราคาที่จ่าย = 800 − 160 = 640', 'grid20'],
  ['ไค', 'ฉันรีบอีกแล้ว... ขอโทษนะไลรา ครั้งนี้ฉันจะคิดทีละขั้น', 'ungrid'],
  ['ไลรา', 'เราทำด้วยกัน ขั้นต่อขั้น'],
  ['เพอร์ซี่', 'ผู้พิทักษ์ร้อยละ ก่อนไขรหัส ขอเช็กพลังสมองหน่อยนะ!']
];
var BREAK = [
  ['เพอร์ซี่', 'กุญแจชั้นแรกเปิดแล้ว! พักก่อน ถอดแว่นแล้วคุยกับครูและเพื่อน\nคำถาม: โจทย์ 2 ขั้นตอน เรารู้ได้อย่างไรว่าขั้นแรกต้องหาอะไร?'],
  ['เพอร์ซี่', 'คำถาม: ลดราคา 20% แล้วขึ้นราคา 20% ราคากลับมาเท่าเดิมไหม? ลองคิดกับของราคา 100 เหรียญ\nเมื่อครูบอกให้ไปต่อ แตะ "ถัดไป"']
];
var LEDGER = [
  ['ไค', 'ไลรา ดูนี่! หลังกุญแจชั้นแรกมีตู้ซ่อนอยู่', 'ledger'],
  ['เพอร์ซี่', 'ตรวจพบ... บัญชีลับของสภาพ่อค้า', 'scan'],
  ['ไลรา', 'ทุกเมืองถูกหักพลังงาน 20% ทุกเดือน... แล้วโอนเข้าคลังของแม็กซ์', 'grid20'],
  ['ไค', 'แล้วนี่อะไร... กล่องหัวต่อสาย แบบเดียวกับสายที่ฉันเจอในห้องแล็บ!', 'ungrid'],
  ['ไลรา', 'แม็กซ์วางสายนั้นไว้เอง... เพื่อให้เราเชื่อว่าซีโร่เป็นคนขโมย'],
  ['ไค', 'ฉันเชื่อแม็กซ์ทันทีเลย... ต่อไปฉันจะดูหลักฐานก่อนตัดสินใคร']
];
var MEMORY = [
  ['เพอร์ซี่', 'ข้อมูล... กำลังกลับมา...', 'eye0'],
  ['เพอร์ซี่', 'ฉันจำได้แล้ว... ฉันคือผู้ช่วยของซีโร่ ฉันช่วยเขาทำลายผลึก'],
  ['ไค', 'เธอเนี่ยนะ?!'],
  ['เพอร์ซี่', 'เพราะ ดร.โอไรออนเป็นคนสั่ง... ท่านวางแผนให้ผลึกแตก เพื่อตัดท่อดูดพลังงานของแม็กซ์'],
  ['ดร.โอไรออน', '(เสียงบันทึก) เพอร์ซี่ ลืมแผนนี้ไปครึ่งหนึ่งนะ แล้วพาประตูมิติไปหาไลรา... ลูกจะรู้ว่าต้องทำอย่างไร', 'wave'],
  ['ไลรา', 'พ่อ... ไม่ได้ทิ้งหนู พ่อเลือกปกป้องทุกคน', 'unwave'],
  ['เพอร์ซี่', 'สัญลักษณ์ที่เราเถียงกันมาตลอด... P-1 คือฉัน O คือ ดร.โอไรออน และ 0 คือซีโร่', 'sym'],
  ['ไค', 'รวมกันเป็น 100... สามคนนี้คือผู้สร้างผลึกสมดุล!', 'sym100']
];
var ALARM = [
  ['เพอร์ซี่', 'กุญแจชั้นสุดท้ายเปลี่ยนตัวเลขทุกครั้งที่ตอบผิด! ตรวจคำตอบก่อนส่งทุกครั้ง', 'alarm'],
  ['ไลรา', 'ตรวจเร็ว ๆ ก่อนส่ง ราคาหลังลดต้องน้อยกว่าราคาเดิม และส่วนที่เหลือต้องไม่เกินทั้งหมด']
];
var OUTRO = [
  ['เพอร์ซี่', 'กุญแจทั้ง 2 ชั้นเปิดแล้ว!', 'open'],
  ['แม็กซ์', 'ช่างฉลาดนัก... แต่บัญชีนั้นจะไม่มีวันถึงมือใคร', 'gold'],
  ['แม็กซ์', 'เร่งแกนดาวให้ทำงานเกินกำลัง! ทำลายหลักฐานทั้งหมด!', 'overload'],
  ['ไค', 'แผ่นดินสั่น! แกนดาวกำลังจะพัง!', 'shake'],
  ['เพอร์ซี่', 'บันทึกเบาะแส... ตราผู้ก่อตั้ง P-1, O และ 0 รวมกันเป็น 100', 'clue'],
  ['ดร.โอไรออน', '(เสียงสดจากแกนดาว) ไลรา... มาที่แกนดาว', 'live'],
  ['ไลรา', 'พ่อ!? นั่นเสียงพ่อ... ไม่ใช่เสียงบันทึก!'],
  ['ไค', 'ไปกันเถอะไลรา ครั้งนี้ฉันอยู่ข้างเธอ'],
  ['ไลรา', 'ไปที่แกนดาว... ไปพาพ่อกลับบ้าน', 'core']
];
INTRO.vkey = 'intro'; BREAK.vkey = 'break'; LEDGER.vkey = 'ledger'; MEMORY.vkey = 'memory'; ALARM.vkey = 'alarm'; OUTRO.vkey = 'outro';   // ชื่อชุดไฟล์เสียงพากย์ (assets/voice/dlg)
var CHAR_COLOR = { 'ไลรา': C.pink, 'ไค': C.cyan, 'เพอร์ซี่': C.mint, 'แม็กซ์': '#FFC94D', 'ดร.โอไรออน': '#FF7FD0' };

// ---------- ตัวละครในฉาก (ไลรา/ไค): ตำแหน่ง ผู้พูด ท่าทาง ----------
var Cast = { list: [], where: 'stage', speaker: '' };
var CAST_HEIGHT = 1.32;   // ความสูงที่เห็นในฉาก (เมตร) เกมสเกลโมเดลให้สูงเท่านี้เสมอ ไม่ว่าโมเดลจะสร้างมาขนาดใด
var CAST_POS = {
  stage: { lyra: [-1.12, -1.5], kai: [1.12, -1.5] },   // ยืนขนาบตาราง 100 ช่อง (กล่องบทพูดอยู่ใต้ตาราง)
  side:  { lyra: [-3.1, -2.3], kai: [3.1, -2.3] }   // ตอนเล่นด่าน ถอยออกไปยืนเชียร์ด้านข้างนอกแผง ไม่บังข้อความ
};
var CHEER = ['เยี่ยม!', 'เก่งมาก!', 'สุดยอด!', 'ถูกแล้ว!'], CHEER2 = ['ไปต่อเลย!', 'แม่นมาก!', 'เยส!', 'เท่สุด ๆ!'];
function buildCast(world) {
  [['lyra', 'ไลรา', C.pink], ['kai', 'ไค', C.cyan]].forEach(function (d, k) {
    // 2 ชุด: ชุดนักเรียน (ห้องเก็บของ) และชุดผู้พิทักษ์อวกาศ (หลังวาร์ป) แสดงทีละชุด จึงไม่เพิ่ม draw calls
    var rigs = { casual: buildCharacter(d[0], 'casual'), space: buildCharacter(d[0], 'space') }, ch = rigs.casual, el = ent(world, {});
    ['casual', 'space'].forEach(function (o) {
      var r = rigs[o]; r.s = CAST_HEIGHT / (r.height || 1); r.root.scale.setScalar(r.s); el.object3D.add(r.root);
      if (r.lids) r.lids.visible = false;
    });
    var tag = textEnt(el, '0 ' + (CAST_HEIGHT + 0.11) + ' 0', { text: d[1], width: 0.3, height: 0.1, size: 0.05, border: d[2], color: '#9AA3C0' });
    var c = { kind: d[0], name: d[1], color: d[2], ch: ch, rigs: rigs, el: el, tag: tag, pos: new THREE.Vector3(), target: new THREE.Vector3(),
      ph: k * 1.7, walk: 0, blinkAt: 2 + k, jumpT0: -9, msg: '', msgUntil: 0, reach: false, speaking: false };
    Cast[d[0]] = c; Cast.list.push(c);
  });
  castTo('stage', true); castOutfit('space');
}
function castOutfit(o) {
  Cast.outfit = o;
  Cast.list.forEach(function (c) {
    ['casual', 'space'].forEach(function (k) { c.rigs[k].root.visible = k === o; });
    c.ch = c.rigs[o];
  });
}
function castTo(where, snap) {
  Cast.where = where;
  Cast.list.forEach(function (c) {
    var p = CAST_POS[where][c.kind]; c.target.set(p[0], 0, p[1]); c.reach = false;
    if (snap) { c.pos.copy(c.target); c.el.object3D.position.copy(c.pos); }
  });
}
function castTag(c) {
  var msg = c.msg && performance.now() < c.msgUntil, hi = msg || c.speaking;
  setText(c.tag, msg ? c.msg : c.name, { width: msg ? 0.44 : 0.3, color: hi ? '#FFFFFF' : '#9AA3C0', size: msg ? 0.056 : 0.05 });
  c.tag._scaleTo = hi ? 1.18 : 1; Tweens.add(c.tag);
}
function setSpeaker(name) {
  Cast.speaker = name;
  Cast.list.forEach(function (c) { var on = c.name === name; if (on !== c.speaking) { c.speaking = on; castTag(c); } });
}
function castSay(c, text, sec) { c.msg = text; c.msgUntil = performance.now() + (sec || 1.8) * 1000; castTag(c); }
function castCheer() {
  var t = performance.now() / 1000, i = randInt(0, CHEER.length - 1);
  Cast.lyra.jumpT0 = t; Cast.kai.jumpT0 = t + 0.14;
  castSay(Cast.lyra, CHEER[i]); castSay(Cast.kai, CHEER2[i]);
}
function castEncourage() { castSay(Cast.kai, 'สู้ ๆ!'); castSay(Cast.lyra, 'ไม่เป็นไรนะ'); }
var _camV = new THREE.Vector3();
function updateCast(t, dt) {
  if (!Cast.list.length) return;
  $('camera').object3D.getWorldPosition(_camV);
  var k = Math.min(1, dt * 10);
  Cast.list.forEach(function (c) {
    var ch = c.ch, o = c.el.object3D, dx = c.target.x - c.pos.x, dz = c.target.z - c.pos.z, dist = Math.hypot(dx, dz), moving = dist > 0.02;
    if (moving) { var st = Math.min(dist, dt * 1.7); c.pos.x += dx / dist * st; c.pos.z += dz / dist * st; c.walk += dt * 10; }
    o.position.set(c.pos.x, 0, c.pos.z);
    // หันหน้า: เดิน → ทิศที่เดิน, แตะประตู → หันเข้าประตู, ปกติ → หันหาผู้เล่น
    var face = moving ? Math.atan2(dx, dz) : c.reach ? Math.atan2(PORTAL.x - c.pos.x, PORTAL.z - c.pos.z) : Math.atan2(_camV.x - c.pos.x, _camV.z - c.pos.z);
    var df = Math.atan2(Math.sin(face - o.rotation.y), Math.cos(face - o.rotation.y)); o.rotation.y += df * Math.min(1, dt * 7);
    var jp = (t - c.jumpT0) / 0.55, jumping = jp >= 0 && jp < 1;
    ch.root.position.y = jumping ? Math.sin(jp * Math.PI) * 0.2 : moving ? Math.abs(Math.sin(c.walk)) * 0.03 : 0;
    ch.root.scale.y = ch.s * (1 + Math.sin(t * 2.1 + c.ph) * 0.012);
    // ขา (ถ้าโมเดลมี legL/legR): ก้าวเดินสลับ · กระโดดงอเข่าเล็กน้อย
    if (ch.legL && ch.legR) {
      var lg = moving ? Math.sin(c.walk) * 0.5 : jumping ? -0.25 : 0;
      ch.legL.rotation.x += (lg - ch.legL.rotation.x) * k; ch.legR.rotation.x += ((jumping ? -0.25 : -lg) - ch.legR.rotation.x) * k;
    }
    // กะพริบตา (ถ้าโมเดลมี lids): ทุก 2.5–5 วินาที นาน 0.12 วินาที
    if (ch.lids) {
      if (t > c.blinkAt + 0.12) c.blinkAt = t + 2.5 + Math.random() * 2.5;
      ch.lids.visible = t >= c.blinkAt && t < c.blinkAt + 0.12;
    }
    var lz = -0.12, rz = 0.12, lx = 0, rx = 0, hx = 0, hy = Math.sin(t * 0.6 + c.ph) * 0.12;
    if (jumping) { lz = -2.5; rz = 2.5; }
    else if (c.reach) { rx = -1.45; rz = 0.05; }
    else if (moving) { lx = Math.sin(c.walk) * 0.55; rx = -lx; }
    else if (c.speaking) { rz = 0.3 + (0.5 + 0.5 * Math.sin(t * 5 + c.ph)) * 0.55; rx = -0.5; hx = Math.sin(t * 6) * 0.07; hy = 0; }
    else if (Cast.speaker) {
      // หันศีรษะไปทางคนที่กำลังพูด (เพอร์ซี่อยู่ฝั่งซ้าย)
      var other = Cast.speaker === 'ไลรา' ? Cast.lyra : Cast.speaker === 'ไค' ? Cast.kai : null;
      hy = (other ? (other.pos.x > c.pos.x ? 1 : -1) : -1) * 0.4;
    }
    ch.armL.rotation.z += (lz - ch.armL.rotation.z) * k; ch.armR.rotation.z += (rz - ch.armR.rotation.z) * k;
    ch.armL.rotation.x += (lx - ch.armL.rotation.x) * k; ch.armR.rotation.x += (rx - ch.armR.rotation.x) * k;
    // ข้อศอก (ถ้าโมเดลมี foreL/foreR): งอเวลาพูดและเดิน
    if (ch.foreL && ch.foreR) {
      var fr = c.speaking ? -0.9 : moving ? -0.35 : c.reach ? 0 : -0.12, fl = moving ? -0.35 : -0.12;
      ch.foreL.rotation.x += (fl - ch.foreL.rotation.x) * k; ch.foreR.rotation.x += (fr - ch.foreR.rotation.x) * k;
    }
    ch.head.rotation.x += (hx - ch.head.rotation.x) * k; ch.head.rotation.y += (hy - ch.head.rotation.y) * Math.min(1, dt * 4);
    if (c.msg && performance.now() >= c.msgUntil) { c.msg = ''; castTag(c); }
  });
}

// ---------- ฉาก: ห้องแล็บกลาง (ทั้งตอน) ----------
var Story = { scene: 'lab', power: 1, powerTarget: 1, booted: true };
function setScene(name) {
  Story.scene = name; SQ.scene = name;
  if (Lab.group) Lab.group.visible = name === 'lab';
  starsVisible(); castOutfit('space'); applyLayout();
}
function starsVisible() {
  Env.stars.concat(Env.nebula).forEach(function (o) { o.visible = false; });   // ห้องแล็บมีภาพท้องฟ้าในหน้าต่างแล้ว
  if (Env.dust) Env.dust.visible = false;
}
// ประตู "ตื่น" ตามความคืบหน้า: ก่อนบูต 0 → บูต 0.2 → +0.13 ต่อด่านที่ผ่าน → ประตูเปิด 1
function updatePower() {
  var passed = S.results.filter(function (r) { return r && r.correct; }).length;
  Story.powerTarget = Math.max(Story.powerTarget, Story.booted ? 0.2 + passed * 0.13 : 0);
}
var Touch = { timers: [], iv: null, pending: false };
function startTouch() {
  Touch.pending = true;
  Cast.kai.target.set(0.5, 0, -1.88); Cast.kai.reach = true;      // ไคเดินไปแตะประตู
  Sound.sweep(260, 780, 1.0, 'triangle', 0.06);
  var step = 0;
  Touch.iv = setInterval(function () {                              // ช่องคริสตัลสว่างไล่แนวทแยง แล้วค่อยดับ
    for (var i = 0; i < 100; i++) if ((i % 10) + Math.floor(i / 10) === step) { S.cells[i] = 1; paintCell(i); }
    Sound.tone(500 + step * 40, 0.05, 'sine', 0.035);
    if (++step > 18) { clearInterval(Touch.iv); Touch.iv = null; }
  }, 55);
  Story.powerTarget = 0.12;
  Touch.timers.push(setTimeout(finishTouch, 1900));
}
function finishTouch() {
  if (!Touch.pending) return;
  Touch.pending = false;
  Touch.timers.forEach(clearTimeout); Touch.timers = [];
  if (Touch.iv) { clearInterval(Touch.iv); Touch.iv = null; }
  S.cells.fill(0); paintAll();
  castTo('stage');
}

// ---------- ด่าน ----------
// กุญแจห้องนิรภัย 2 ชั้น: ทุกด่านเป็นโจทย์ 2 ขั้นตอน กรอกทีละขั้น (ขั้นที่ 2 เปิดเมื่อขั้นที่ 1 ถูก)
// ชั้นนอก: ด่าน 1 ลดราคา · 2 กำไร · 3 ราคาเพิ่มขึ้น · ชั้นใน: 4 หักแล้วเหลือ · 5 ส่วนที่เหลือคิดเป็นร้อยละ · 6 สุ่มชนิด (ผิดแล้วตัวเลขเปลี่ยน)
// ทุกตัวเลขลงตัวเป็นจำนวนเต็ม · ไม่ซ้ำกับแบบทดสอบก่อน/หลังเรียน และไม่ใช้ 800 ลด 20% ที่อยู่ในบทเปิด
var LEVELS = [
  { type: 'disc', diff: 'ชั้น 1 รหัส 1', item: 'ลดราคา' },
  { type: 'prof', diff: 'ชั้น 1 รหัส 2', item: 'กำไร' },
  { type: 'inc',  diff: 'ชั้น 1 รหัส 3', item: 'ราคาเพิ่มขึ้น' },
  { type: 'ded',  diff: 'ชั้น 2 รหัส 1', item: 'พลังงานที่ถูกหัก' },
  { type: 'rem',  diff: 'ชั้น 2 รหัส 2', item: 'ส่วนที่เหลือ' },
  { type: 'boss', diff: 'ชั้น 2 รหัสสุดท้าย', item: 'กุญแจสุดท้าย' }
];
var POOL = {
  disc: { base: [200, 300, 400, 500, 600, 700, 900], pct: [10, 15, 20, 25, 30, 40], no: ['800-20', '400-25'] },
  prof: { base: [200, 250, 400, 500, 600, 700, 800], pct: [10, 20, 25, 30, 40], no: ['300-20', '400-20'] },
  inc:  { base: [200, 240, 300, 400, 600], pct: [10, 20, 25, 50], no: ['500-10', '300-10'] },
  ded:  { base: [300, 400, 500, 700, 800, 1000], pct: [20, 20, 20, 10, 25, 30], no: ['600-30', '900-30'] },
  remTot: [200, 250, 400, 500, 800], remPct: [40, 60, 70, 75, 80, 90], remNo: ['200-75', '400-75']
};
function pick(a) { return a[randInt(0, a.length - 1)]; }
function fmtN(x) { return String(+(+x).toFixed(6)); }
function pctOf(r, a) { return r * a / 100; }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = randInt(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function pickBP(p, avoid) {
  for (var k = 0; k < 300; k++) { var B = pick(p.base), P = pick(p.pct), g = pctOf(P, B); if (g === Math.round(g) && p.no.indexOf(B + '-' + P) < 0 && (B + '-' + P) !== avoid) return [B, P, g]; }
  return [200, 10, 20];
}
// โจทย์ทุกชนิดมีโครงเดียวกัน: { kind, B (ฐาน), P (ร้อยละ), a1 (คำตอบขั้นที่ 1), a2 (คำตอบขั้นที่ 2), ... }
function genKind(kind, avoid) {
  var s;
  if (kind === 'disc') { s = pickBP(POOL.disc, avoid); return { kind: kind, B: s[0], P: s[1], a1: s[2], a2: s[0] - s[2] }; }
  if (kind === 'prof') { s = pickBP(POOL.prof, avoid); return { kind: kind, B: s[0], P: s[1], a1: s[2], a2: s[0] + s[2] }; }
  if (kind === 'inc')  { s = pickBP(POOL.inc, avoid);  return { kind: kind, B: s[0], P: s[1], a1: s[2], a2: s[0] + s[2] }; }
  if (kind === 'ded')  { s = pickBP(POOL.ded, avoid);  return { kind: kind, B: s[0], P: s[1], a1: s[2], a2: s[0] - s[2] }; }
  if (kind === 'rem') {
    for (var k = 0; k < 300; k++) {
      var T = pick(POOL.remTot), R = pick(POOL.remPct), left = pctOf(R, T);
      if (left !== Math.round(left) || POOL.remNo.indexOf(T + '-' + R) >= 0 || (T + '-' + R) === avoid) continue;
      return { kind: kind, B: T, P: R, used: T - left, a1: left, a2: R };
    }
    return { kind: kind, B: 400, P: 60, used: 160, a1: 240, a2: 60 };
  }
  return null;
}
function keyOf(q) { return q ? q.B + '-' + q.P : ''; }
function genLevel(type, avoid) {
  if (type === 'boss') { var q = genKind(pick(['disc', 'prof', 'inc', 'ded', 'rem']), avoid); q.boss = true; return q; }
  return genKind(type, avoid);
}
function isChoice(type) { return false; }
function choicesOf(type, q) { return { opts: [] }; }
var TANK_N = 6;
var S = {
  sid: 'TRIAL', hs: '', trial: true, mode: 'idle', li: -1, q: null, cells: new Array(100).fill(0),
  input: '', attempts: 0, hints: 0, phase: 1, t0: 0, results: [], exp: 0, dialog: [], di: 0, afterDialog: null, lastAnswer: '',
  cart: [], step: 1, wrong: 0
};
function paintCell(i, override) {
  var k = override || (S.cells[i] === 1 ? 'cyan' : S.cells[i] === 2 ? 'pink' : 'off');
  var mat = cellMaterials()[k];
  if (cellVis[i].material !== mat) { var wasOff = cellVis[i].material === CELL_MATS.off; cellVis[i].material = mat; if (wasOff && !override && k !== 'off') popCell(i); }
  updateArc();
}
function paintAll(ripple) {
  for (var i = 0; i < 100; i++) { var k = S.cells[i] === 1 ? 'cyan' : S.cells[i] === 2 ? 'pink' : 'off'; cellVis[i].material = cellMaterials()[k]; }
  if (ripple) rippleIn();
  updateArc();
}
function updateArc() { setArcTarget(S.mode === 'level' || S.mode === 'explain' ? Math.max(0, S.li) / 6 : litCount() / 100); }
function fillRowMajor(n, val, start) { for (var i = start || 0, k = 0; k < n && i < 100; i++, k++) S.cells[i] = val; }
function litCount() { var n = 0; for (var i = 0; i < 100; i++) if (S.cells[i]) n++; return n; }
// ตาราง 100 ช่อง (ซ่อนไว้ ใช้เฉพาะบทเปิด บัญชีลับ และด่าน "ส่วนที่เหลือ" เป็นแถบพลังงาน) · กุญแจวงแหวนอยู่ตำแหน่งเดียวกัน
function gridShow(on) { if (UI.portal) UI.portal.object3D.visible = on; lockShow(!on); refreshRaycasters(); }

function answerOf(q) { return S.step === 1 ? q.a1 : q.a2; }
function fr(a, b) { return '[[' + a + '/' + b + ']]'; }
// ชื่อของขั้นที่ 1 / ขั้นที่ 2 และหน่วย
var STEP_NAME = {
  disc: ['ส่วนลด', 'ราคาที่จ่าย'], prof: ['กำไร', 'ราคาขาย'], inc: ['ส่วนที่เพิ่ม', 'ราคาใหม่'],
  ded: ['พลังงานที่ถูกหัก', 'พลังงานที่เหลือ'], rem: ['พลังงานที่เหลือ', 'เหลือคิดเป็นร้อยละ']
};
function unitOf(q, step) {
  if (q.kind === 'rem') return step === 2 ? '%' : 'หน่วย';
  return q.kind === 'ded' ? 'หน่วย' : 'เหรียญ';
}
function storyOf(q) {
  if (q.kind === 'disc') return 'ราคา ' + q.B + ' เหรียญ ลด ' + q.P + '% ต้องจ่ายกี่เหรียญ?';
  if (q.kind === 'prof') return 'ทุน ' + q.B + ' เหรียญ กำไร ' + q.P + '% ขายกี่เหรียญ?';
  if (q.kind === 'inc')  return 'ค่าพลังงาน ' + q.B + ' เหรียญ ขึ้น ' + q.P + '% ราคาใหม่เท่าไร?';
  if (q.kind === 'ded')  return 'เมืองมีพลังงาน ' + q.B + ' หน่วย ถูกหัก ' + q.P + '% เหลือกี่หน่วย?';
  if (q.kind === 'rem')  return 'พลังงาน ' + q.B + ' หน่วย ใช้ไป ' + q.used + ' หน่วย เหลือกี่เปอร์เซ็นต์?';
  return '';
}
function stepLine(q, step) {
  var n = STEP_NAME[q.kind][step - 1];
  if (step === 1) return 'ขั้นที่ 1: ' + n + ' = ?';
  return 'ขั้นที่ 2: ' + n + ' = ?';
}
function promptOf(type, q) {
  var lines = [storyOf(q)];
  if (S.step === 2) lines.push('✓ ขั้นที่ 1: ' + STEP_NAME[q.kind][0] + ' = ' + q.a1 + ' ' + unitOf(q, 1));
  lines.push(stepLine(q, S.step));
  return lines.join('\n');
}
function step1Of(q) {
  if (q.kind === 'rem') return STEP_NAME.rem[0] + ' = ' + q.B + ' − ' + q.used + ' = ' + q.a1;
  return STEP_NAME[q.kind][0] + ' = ' + fr(q.P, 100) + ' × ' + q.B + ' = ' + q.a1;
}
function step2Of(q) {
  if (q.kind === 'rem') return 'เหลือคิดเป็นร้อยละ = ' + fr(q.a1, q.B) + ' × 100 = ' + q.a2 + '%';
  var sign = (q.kind === 'disc' || q.kind === 'ded') ? ' − ' : ' + ';
  return STEP_NAME[q.kind][1] + ' = ' + q.B + sign + q.a1 + ' = ' + q.a2;
}
function explainOf(type, q) { return 'ขั้นที่ 1: ' + step1Of(q) + '\nขั้นที่ 2: ' + step2Of(q) + (q.kind === 'rem' ? '' : ' ' + unitOf(q, 2)); }
// คำใบ้ 3 ระดับ ตามขั้นที่กำลังทำ (ระดับ 3 ของขั้นที่ 1 = บัญญัติไตรยางศ์)
function hintOf(level, type, q) {
  var k = q.kind;
  if (S.step === 1) {
    if (k === 'rem') return ['ขั้นที่ 1: หาส่วนที่เหลือก่อน = ทั้งหมด − ที่ใช้ไป', 'เหลือ = ' + q.B + ' − ' + q.used, q.B + ' − ' + q.used + ' = ?'][level - 1];
    var w = STEP_NAME[k][0];
    return ['ขั้นที่ 1: หา' + w + 'ก่อน = ' + q.P + '% ของ ' + q.B, w + ' = ' + fr(q.P, 100) + ' × ' + q.B,
      'คิดแบบบัญญัติไตรยางศ์: 100 ได้ ' + q.P + ' · ' + q.B + ' ได้ ' + fr(q.P, 100) + ' × ' + q.B + ' = ?'][level - 1];
  }
  if (k === 'rem') return ['ขั้นที่ 2: เทียบส่วนที่เหลือ ' + q.a1 + ' กับทั้งหมด ' + q.B + ' เป็นร้อยละ', fr(q.a1, q.B) + ' × 100', fr(q.a1, q.B) + ' × 100 = ?'][level - 1];
  var minus = k === 'disc' || k === 'ded', w2 = STEP_NAME[k][1];
  return ['ขั้นที่ 2: ' + (minus ? 'ลดหรือหักแล้วต้องน้อยลง เอาไปลบ' : 'กำไรหรือเพิ่มขึ้นต้องมากขึ้น เอาไปบวก'),
    w2 + ' = ' + q.B + (minus ? ' − ' : ' + ') + q.a1, q.B + (minus ? ' − ' : ' + ') + q.a1 + ' = ?'][level - 1];
}
// ตัวลวงที่ระบบจับได้ → เพอร์ซี่ชี้ให้เห็นทันที
function wrongMsg(g, q, type) {
  var k = q.kind, minus = k === 'disc' || k === 'ded';
  if (S.step === 1) {
    if (k === 'rem') {
      if (g === q.used) return 'นั่นคือส่วนที่ใช้ไป ขั้นนี้ถามส่วนที่เหลือ';
      if (g === q.a2) return 'นั่นคือคำตอบขั้นที่ 2 ขั้นนี้ถามจำนวนที่เหลือ';
      return '';
    }
    if (g === q.a2) return 'นั่นคือคำตอบขั้นที่ 2 ขั้นนี้ถาม' + STEP_NAME[k][0];
    if (g === q.B - q.P || g === q.B + q.P) return 'ขั้นที่ 1 หา' + STEP_NAME[k][0] + 'ก่อน เอา ' + q.P + ' ไป' + (minus ? 'ลบ' : 'บวก') + 'ตรง ๆ ไม่ได้';
    if (g === q.P) return 'นั่นคือร้อยละ ต้องหา ' + q.P + '% ของ ' + q.B + ' เป็นจำนวน';
    return '';
  }
  if (k === 'rem') {
    if (g === 100 - q.a2) return 'นั่นคือร้อยละที่ใช้ไป โจทย์ถามส่วนที่เหลือ';
    if (g === q.a1) return 'นั่นคือจำนวนที่เหลือ ต้องเทียบกับทั้งหมดเป็นร้อยละ';
    return '';
  }
  if (g === q.a1) return 'นั่นคือ' + STEP_NAME[k][0] + ' ขั้นนี้ต้องนำไป' + (minus ? 'ลบออกจาก ' : 'บวกกับ ') + q.B;
  if (minus && g === q.B + q.a1) return (k === 'disc' ? 'ลดราคาต้องจ่ายน้อยลง' : 'ถูกหักต้องเหลือน้อยลง') + ' ลองตรวจว่าคำตอบน้อยกว่า ' + q.B + ' ไหม';
  if (!minus && g === q.B - q.a1) return (k === 'prof' ? 'กำไรแปลว่าขายแพงกว่าทุน' : 'ราคาเพิ่มขึ้นต้องมากกว่าเดิม') + ' ต้องบวก';
  return '';
}
// ตาราง 100 ช่อง = แถบพลังงาน (ด่าน "ส่วนที่เหลือ"): ส่วนที่ใช้ไปดับ ส่วนที่เหลือเรืองฟ้า
function showRate(r, base) {
  S.cells.fill(0);
  if (base) fillRowMajor(100, 1);
  fillRowMajor(Math.max(0, Math.min(100, Math.round(r))), 2);
  paintAll(true);
}
function showEnergy(leftPct) { S.cells.fill(0); fillRowMajor(Math.round(leftPct), 1, 100 - Math.round(leftPct)); paintAll(true); }

function counterLine() {
  if (S.mode === 'explain') return '';
  var tm = S.timeLeft > 0 && S.mode === 'level' ? '  ·  ⏱ ' + Math.floor(S.timeLeft / 60) + ':' + ('0' + (S.timeLeft % 60)).slice(-2) : '';
  return 'พิมพ์คำตอบขั้นที่ ' + S.step + ' บนแป้น แล้วกด "ตกลง"' + tm;
}
function refreshQuestion(text) {
  S.qText = text || S.qText;
  var head = S.mode === 'tutorial' ? 'กุญแจทดลอง' : (S.li >= 0 ? 'กุญแจ' + LEVELS[S.li].diff + ' · ' + (LEVELS[S.li].type === 'boss' ? 'สุ่มชนิด' : LEVELS[S.li].item) : '');
  var cl = counterLine();
  setText(UI.question, head + '\n' + S.qText + (cl ? '\n' + cl : ''), { border: S.li === 5 && S.mode === 'level' ? C.orange : C.cyan });
}
// แถบสลักกุญแจ 2 ชั้น
function shopsSaved() { var n = 0; for (var i = 0; i < TANK_N; i++) if (S.cart[i]) n++; return n; }
function refreshMsg(extra) {
  var a = '', b = '';
  for (var i = 0; i < 3; i++) { a += S.cart[i] ? '●' : '○'; b += S.cart[i + 3] ? '●' : '○'; }
  setText(UI.msg, extra || ('กุญแจชั้นนอก ' + a + '   ·   ชั้นใน ' + b), { border: C.orange });
}
function refreshDisplay() { var u = S.unit || 'เหรียญ'; setText(UI.display, 'ขั้น ' + S.step + ': ' + (S.input || '_') + ' ' + u); var e = $('disp2d'); if (e) e.textContent = (S.input || '_') + ' ' + u; }
function refreshStatus() {
  var lvl = Math.floor(S.exp / 100) + 1, passed = S.results.filter(function (r) { return r && r.correct; }).length;
  var bal = S.balance || 0, seg = Math.round(bal / 10), bar = '';
  for (var i = 0; i < 10; i++) bar += i < seg || (i === 0 && bal > 0) ? '■' : '□';
  setText(UI.status, 'ผู้พิทักษ์ ' + (S.trial ? '(ทดลอง)' : S.sid) + '\nเลเวล ' + lvl + ' · EXP ' + S.exp + ' · ผ่าน ' + passed + '/6\nสมดุลดาว ' + bar + ' ' + bal + '%');
}
function say(text) { setText(UI.bubble, 'เพอร์ซี่: ' + text); var e = $('percy2d'); if (e) e.innerHTML = fracHTML('เพอร์ซี่: ' + text.replace(/\n/g, ' ')); }

function setAnswerUI(mode) {
  UI.keys.forEach(function (k, i) { show(k, mode === 'keypad' || (mode === 'confirm' && i === 11)); });
  show(UI.display, mode === 'keypad');
  show(UI.btnNext, mode === 'next');
  show(UI.btnHint, mode === 'keypad' || mode === 'confirm' || mode === 'choice');
  if (Assess.opts.length && S.mode !== 'test') Assess.opts.forEach(function (b, n) { show(b, mode === 'choice' && !!S.choice && n < S.choice.opts.length && !S.choice.used[n]); });
  S.answerMode = mode; syncPad2D();
  refreshRaycasters();
}
// แผงควบคุม 2D ด้านล่างจอ สำหรับมือถือแนวตั้ง (แผงซ้าย/ขวาในฉากจะอยู่นอกจอ)
function syncPad2D() {
  var pad = $('pad2d'); if (!pad) return;
  var mode = S.answerMode || 'none', compact = SQ.compact && !SQ.inXR;
  pad.classList.toggle('hidden', !compact || S.mode === 'dialog' || S.mode === 'idle' || S.mode === 'cutscene' || S.mode === 'test');
  pad.querySelectorAll('#keys2d button').forEach(function (b) {
    b.hidden = !(mode === 'keypad' || (mode === 'confirm' && b.dataset.k === 'ตกลง'));
  });
  $('disp2d').hidden = mode !== 'keypad';
  pad.querySelector('[data-k="hint"]').hidden = !UI.btnHint.object3D.visible;
  var nx = pad.querySelector('[data-k="next"]');
  nx.hidden = !UI.btnNext.object3D.visible; nx.textContent = UI.btnNext.getAttribute('sq-text').text;
}
function applyLayout() {
  var portrait = window.innerWidth < window.innerHeight;
  SQ.compact = !SQ.inXR && portrait;
  var side = !SQ.compact && !(window.CS && CS.active);
  if (UI.left) { UI.left.object3D.visible = side; UI.right.object3D.visible = side; }
  if (UI.dialog && S.mode === 'dialog') { show(UI.dialog, SQ.inXR); show(UI.dialogNext, SQ.inXR); subtitleDom(true); refreshRaycasters(); }   // สลับเข้า/ออกแว่นระหว่างบทพูด
  if (!SQ.inXR) {
    var phoneLand = !portrait && window.innerHeight < 560;   // มือถือแนวนอน: กล้องเข้าใกล้ ตัวหนังสือบนแผงใหญ่ขึ้น
    $('camera').setAttribute('position', '0 ' + (phoneLand ? 1.3 : 1.2) + ' ' + (portrait ? 1.75 : phoneLand ? -0.15 : 0.65));
    // แนวตั้ง: ก้มมุมกล้องลงเล็กน้อย ให้ประตูอยู่ครึ่งบนของจอ ไม่ถูกแป้นด้านล่างบัง (ยกเว้นตอนคัตซีน มองตรง)
    // คัตซีน: ล็อกกล้องให้มองหน้าตรง เพราะฉากหลังคัตซีนอยู่ด้านหน้าเท่านั้น หันไปทางอื่นจะเห็นแต่ความมืด
    var lc = $('camera').components['look-controls'], cine = !!(window.CS && CS.active);
    if (lc && lc.pitchObject) { lc.pitchObject.rotation.x = portrait && !cine ? -0.27 : 0; lc.yawObject.rotation.y = 0; }
    $('camera').setAttribute('look-controls', 'enabled', !cine);
  }
  syncPad2D(); refreshRaycasters();
}
function showRowBtns(on) { UI.rowBtns.forEach(function (b) { show(b, on); }); refreshRaycasters(); }
function showDialogUI(on) { show(UI.dialog, on && SQ.inXR); show(UI.dialogNext, on && SQ.inXR); show(UI.question, !on); subtitleDom(on); syncPad2D(); refreshRaycasters(); }
// ซับล่างจอ (มือถือ/คอม) ใช้ร่วมกับคัตซีน: ชื่อผู้พูดสีของตัวละคร + บทพูดตัวขาวขอบดำ
function subtitleDom(on, who, color, text) {
  var box = $('cineSub'); if (!box) return;
  if (who !== undefined) {
    var w = box.querySelector('.who'); w.textContent = who || ''; w.style.display = who ? '' : 'none';
    box.style.setProperty('--who', color || '#00E5FF');
    box.querySelector('span').innerHTML = fracHTML(text || '');
  }
  box.classList.toggle('on', !!on && !SQ.inXR);
  box.classList.toggle('dlg', !!on && S.mode === 'dialog');   // ระหว่างบทพูด แตะซับเพื่อไปต่อได้
  document.body.classList.toggle('cine', !!on);
}
// แตะ/คลิกที่ซับ (หรือปุ่ม "ถัดไป") บนจอมือถือ/คอม = ไปบรรทัดถัดไป
document.addEventListener('DOMContentLoaded', function () {
  var box = $('cineSub'), last = 0; if (!box) return;
  box.addEventListener('click', function () {
    if (S.mode !== 'dialog') return;
    var now = performance.now(); if (now - last < 250) return; last = now;
    Sound.click(); onDialogNext();
  });
});

// ---------- บทพูด ----------
function playDialog(lines, after) {
  S.mode = 'dialog'; S.dialog = lines; S.di = 0; S.afterDialog = after;
  setAnswerUI('none'); showRowBtns(false); showDialogUI(true); castTo('stage'); showLine();
}
function showLine() {
  var ln = S.dialog[S.di];
  var col = CHAR_COLOR[ln[0]] || C.cyan;
  setText(UI.dialog, ln[1], { lead: ln[0], leadColor: col, border: col });
  subtitleDom(true, ln[0], col, ln[1]);
  DlgVoice.say(S.dialog.vkey, ln.vi != null ? ln.vi : S.di, ln[1]); setSpeaker(ln[0]);
  var isMax = ln[0] === 'แม็กซ์';
  labMax(isMax);
  if (ln[2] === 'bang') { Sound.tone(90, 0.25, 'square', 0.08); Sound.tone(90, 0.25, 'square', 0.08, 0.3); haptic(0.6, 150); }
  if (ln[2] === 'lock') { Sound.sweep(300, 900, 0.6, 'triangle', 0.06); lockHalf(0); lockHalf(1); }
  if (ln[2] === 'grid20') { gridShow(true); showRate(20, true); }
  if (ln[2] === 'ungrid') gridShow(false);
  if (ln[2] === 'ledger') { vaultLedger(true); Sound.sweep(120, 60, 0.9, 'sawtooth', 0.06); haptic(0.5, 200); }
  if (ln[2] === 'scan') { Sound.tone(1320, 0.08, 'square', 0.04); Sound.tone(1320, 0.08, 'square', 0.04, 0.14); }
  if (ln[2] === 'eye0') { Anim.zeroUntil = performance.now() / 1000 + 2.2; percyEyeColor(C.pink); Sound.zero(); }
  if (ln[2] === 'wave') { vaultWave(true); percyEyeColor(C.cyan); }
  if (ln[2] === 'unwave') vaultWave(false);
  if (ln[2] === 'sym') symShow('P-1', 0); 
  if (ln[2] === 'sym100') symShow('100', 1);
  if (ln[2] === 'alarm') { labAlarm(true); Sound.sweep(900, 400, 0.5, 'square', 0.05); Sound.sweep(900, 400, 0.5, 'square', 0.05, 0.6); haptic(0.6, 200); }
  if (ln[2] === 'open') { lockOpenRing(1); Sound.open(); flashScreen('#E8FDFF', 0.6); }
  if (ln[2] === 'gold') { symShow(''); flashScreen('#FFE6A0', 0.6); Sound.sweep(200, 600, 0.7, 'triangle', 0.07); }
  if (ln[2] === 'overload') { labAlarm(true); vaultCore(1); Sound.sweep(100, 800, 1.2, 'sawtooth', 0.06); }
  if (ln[2] === 'shake') { vaultShake(2.2); Sound.sweep(80, 40, 1.4, 'sine', 0.15); haptic(0.9, 600); }
  if (ln[2] === 'clue') { symShow('100', 1); Sound.zero(); }
  if (ln[2] === 'live') { symShow(''); vaultWave(true); vaultCore(1.2); }
  if (ln[2] === 'core') { vaultWave(false); labAlarm(false); flashScreen('#FFD98A', 0.9); }
}
function onDialogNext() {
  if (S.mode !== 'dialog') return;
  if (Touch.pending) finishTouch();   // กดข้ามระหว่างไคแตะประตู
  DlgVoice.stop();
  S.di++;
  if (S.di < S.dialog.length) showLine();
  else { labMax(false); showDialogUI(false); setSpeaker(''); var f = S.afterDialog; S.afterDialog = null; if (f) f(); }
}

// ---------- การเล่น ----------
var TUT = { kind: 'disc', B: 100, P: 30, a1: 30, a2: 70 };   // กุญแจทดลอง: ราคา 100 ลด 30% → ส่วนลด 30 → จ่าย 70
function startTutorial() {
  Music.play('m12_vault');
  S.mode = 'tutorial'; S.step = 1; S.q = TUT; S.input = ''; S.unit = 'เหรียญ'; castTo('side');
  gridShow(false); refreshMsg(); show(UI.msg, true);
  showRowBtns(false); setAnswerUI('keypad'); refreshDisplay();
  refreshQuestion('ราคา 100 เหรียญ ลด 30% จ่ายกี่เหรียญ?\nขั้นที่ 1: ส่วนลด 30% ของ 100 = ? (พิมพ์ 30)');
  say(SQ.inXR ? 'ชี้ที่แป้นตัวเลขแล้วกดไกปืน ตอบทีละขั้นนะ' : 'แตะแป้นตัวเลข ตอบทีละขั้นนะ');
}
function startLevel(i, keepTimer) {
  if (i === 0) { S.cart = []; lockReset(); }
  S.li = i; S.mode = 'level'; S.step = 1; S.input = ''; S.attempts = 0; S.wrong = 0; S.hints = 0; S.t0 = performance.now(); S.answers = []; S.hintLevels = []; S.timeouts = 0; S.stepFail = 0; S.rerolls = 0;
  Fps.levelT = 0; Fps.levelN = 0; if (Cast.where !== 'side') castTo('side');
  Music.play('m12_vault'); Music.rate(i === 5 ? 1.12 : 1);
  var L = LEVELS[i]; S.q = genLevel(L.type); S.unit = unitOf(S.q, 1);
  levelVisual();
  showRowBtns(false); stopTimer();
  S.timeLeft = i >= 3 && CFG.TIMER_SEC ? CFG.TIMER_SEC : 0;
  if (S.timeLeft) S.timer = setInterval(tickTimer, 1000);
  labAlarm(i === 5);
  S.choice = null; setAnswerUI('keypad');
  refreshDisplay(); refreshQuestion(promptOf(L.type, S.q)); refreshStatus(); refreshMsg();
  say(['รหัสแรก! ขั้นที่ 1 หาส่วนลดก่อน แล้วค่อยหาราคาที่จ่าย', 'กำไรก็ 2 ขั้น หากำไรก่อน แล้วบวกเข้ากับทุน', 'ราคาเพิ่มขึ้น หาส่วนที่เพิ่มก่อน แล้วบวกเข้ากับราคาเดิม',
    'บัญชีลับหักพลังงานเป็นร้อยละ หาส่วนที่ถูกหักก่อน แล้วลบออก', 'ดูแถบพลังงาน หาส่วนที่เหลือก่อน แล้วเทียบกับทั้งหมด', 'กุญแจสุดท้าย! ตอบผิดแล้วตัวเลขจะเปลี่ยน ตรวจก่อนส่งนะ'][i]);
}
function levelVisual() {
  var q = S.q;
  if (q.kind === 'rem') { gridShow(true); showEnergy(q.a2); }
  else { gridShow(false); S.cells.fill(0); paintAll(); }
}
// เวลาในด่าน 4–6: หมดเวลาไม่แพ้ เพอร์ซี่ให้คำใบ้และเพิ่มเวลา 30 วินาที
function stopTimer() { if (S.timer) { clearInterval(S.timer); S.timer = null; } }
function tickTimer() {
  if (S.mode !== 'level') { stopTimer(); return; }
  S.timeLeft--;
  if (S.timeLeft <= 10 && S.timeLeft > 0) Sound.tone(880, 0.05, 'square', 0.03);
  if (S.timeLeft <= 0) {
    S.timeouts++; S.timeLeft = 30;
    var lv = Math.min(3, S.hints + S.timeouts);
    Sound.sweep(600, 300, 0.4, 'triangle', 0.06);
    say(hintOf(lv, LEVELS[S.li].type, S.q) + '\n(เพิ่มเวลาให้ 30 วินาที)');
  }
  refreshQuestion();
}

function onCellClick(e) {}   // EP07 ไม่แตะช่องตาราง
function cellWorldPos(i) { var v = new THREE.Vector3(); cellEls[i].object3D.getWorldPosition(v); return v; }
function toggleRow(r) {}
function onChoice(n) {}

function onKey(k) {
  if (k === 'ตกลง') return onConfirm();
  if (S.mode !== 'level' && S.mode !== 'tutorial') return;
  if (S.answerMode !== 'keypad') return;
  if (k === 'ลบ') S.input = S.input.slice(0, -1);
  else if (S.input.length < 5) S.input = (S.input + k).replace(/^0+(?=\d)/, '');
  refreshDisplay();
}
// ขั้นที่ 1 ถูก → วงกุญแจหมุนครึ่งทาง คำตอบขั้นที่ 1 ค้างบนกระดาน แล้วเปิดขั้นที่ 2
function goStep2() {
  S.step = 2; S.hints = 0; S.unit = unitOf(S.q, 2); S.input = '';
  lockHalf(S.li >= 3 ? 1 : 0); Sound.sweep(400, 900, 0.35, 'triangle', 0.07); haptic(0.4, 60);
  setText(UI.step1, '✓ ขั้นที่ 1  ' + STEP_NAME[S.q.kind][0] + ' = ' + S.q.a1); show(UI.step1, true);
  refreshDisplay(); refreshQuestion(promptOf(LEVELS[S.li] ? LEVELS[S.li].type : '', S.q));
}
function onConfirm() {
  if (S.mode === 'tutorial') {
    if (S.input === '') { say('พิมพ์ตัวเลขก่อนนะ แล้วค่อยกด "ตกลง"'); return; }
    var g0 = +S.input; S.input = '';
    if (S.step === 1) {
      if (g0 === TUT.a1) { Sound.good(); S.step = 2; S.unit = 'เหรียญ'; setText(UI.step1, '✓ ขั้นที่ 1  ส่วนลด = 30'); show(UI.step1, true); lockHalf(0); refreshDisplay();
        refreshQuestion('ราคา 100 เหรียญ ลด 30% จ่ายกี่เหรียญ?\n✓ ขั้นที่ 1: ส่วนลด = 30\nขั้นที่ 2: ราคาที่จ่าย = 100 − 30 = ?'); say('ขั้นที่ 1 ถูก! ทีนี้เอาส่วนลดไปลบออกจากราคาเดิม'); }
      else { Sound.bad(); refreshDisplay(); say(g0 === 70 ? 'นั่นคือคำตอบขั้นที่ 2 ขั้นนี้ถามส่วนลดก่อน\n30% ของ 100 = 30' : 'ส่วนลด 30% ของ 100 คือ 30 ส่วนจาก 100 ส่วน ลองพิมพ์ 30'); }
      return;
    }
    if (g0 === TUT.a2) {
      Sound.good(); burst(new THREE.Vector3(0, 1.15, -2), 0x3CFFA0); say('เยี่ยม! ส่วนลด 30 แล้วจ่าย 100 − 30 = 70 พร้อมไขกุญแจจริงแล้ว'); castCheer();
      S.mode = 'transition'; setAnswerUI('none'); show(UI.step1, false);
      setTimeout(function () { startLevel(0); }, 1500);
    } else { Sound.bad(); refreshDisplay(); say(g0 === 130 ? 'ลดราคาต้องจ่ายน้อยลง ต้องลบ ไม่ใช่บวก' : 'ราคาที่จ่าย = 100 − 30 ลองคิดอีกครั้ง'); }
    return;
  }
  if (S.mode !== 'level' || S.answerMode !== 'keypad') return;
  if (S.input === '') { say('พิมพ์คำตอบก่อนนะ แล้วค่อยกด "ตกลง"'); return; }
  var L = LEVELS[S.li], given = +S.input, q = S.q;
  S.attempts++; S.lastAnswer = String(given); S.answers.push('s' + S.step + ':' + given);
  S.input = ''; refreshDisplay();
  if (given === answerOf(q)) {
    if (S.step === 1) { say('ขั้นที่ 1 ถูก! ' + STEP_NAME[q.kind][0] + ' = ' + q.a1 + '\nทีนี้ทำขั้นที่ 2'); return goStep2(); }
    return finishLevel(true);
  }
  S.wrong++; if (!S.stepFail) S.stepFail = S.step;
  Sound.bad(); haptic(0.6, 120);
  if (S.wrong >= CFG.MAX_ATTEMPTS) return finishLevel(false);
  var w = wrongMsg(given, q, L.type), lv = Math.max(S.hints, 1);   // คำใบ้อัตโนมัติหลังตอบผิด ไม่นับเป็นการขอคำใบ้
  if (L.type === 'boss') {
    // กุญแจสุดท้าย: ตอบผิด → สุ่มตัวเลขใหม่ทั้งข้อ (ชนิดเดิม) แล้วเริ่มขั้นที่ 1 ใหม่
    var kind = q.kind, old = keyOf(q);
    S.q = genKind(kind, old); S.q.boss = true; S.step = 1; S.unit = unitOf(S.q, 1); S.rerolls++;
    show(UI.step1, false); levelVisual(); refreshDisplay();
    flashScreen('#FF5070', 0.5); Sound.sweep(900, 300, 0.4, 'square', 0.05);
    refreshQuestion(promptOf(L.type, S.q));
    say((w ? w + '\n' : '') + 'กุญแจเปลี่ยนตัวเลขแล้ว! เริ่มขั้นที่ 1 ใหม่ (ผิดได้อีก ' + (CFG.MAX_ATTEMPTS - S.wrong - 1) + ' ครั้ง)');
    return;
  }
  say((w ? w + '\n' : '') + hintOf(lv, L.type, q));
}

function onHint() {
  if (S.mode !== 'level' && S.mode !== 'tutorial') return;
  if (S.mode === 'tutorial') { say(S.step === 1 ? 'ส่วนลด 30% ของ 100 = [[30/100]] × 100 = 30' : 'ราคาที่จ่าย = 100 − 30'); return; }
  S.hints = Math.min(3, S.hints + 1); S.hintLevels.push(S.step + '.' + S.hints); showHint(S.hints);
}
function showHint(level) { say(hintOf(level, LEVELS[S.li].type, S.q)); }

function finishLevel(correct) {
  var L = LEVELS[S.li], gain = 0, q = S.q;
  stopTimer();
  var usedHint = S.hintLevels.length > 0;
  if (correct) gain = usedHint ? 10 : (S.wrong === 0 ? 30 : 20);
  S.exp += gain;
  S.results[S.li] = { correct: correct, attempts: S.attempts, hints: S.hintLevels.length, exp: gain };
  S.mode = 'explain';
  // ตอบถูกหรือไม่ก็ตาม เรื่องเดินต่อ: เพอร์ซี่สแกนไขรหัสให้ สลักเปิด 1 ตัว แกนดาวสว่างขึ้น
  S.cart[S.li] = true; lockBolt(S.li); refreshMsg(); vaultCore(0.15 + shopsSaved() * 0.12);
  if (S.step === 1) lockHalf(S.li >= 3 ? 1 : 0);
  show(UI.step1, false);
  if (q.kind === 'rem') showEnergy(q.a2);
  if (correct) {
    Sound.good(); haptic(0.7, 100); burst(new THREE.Vector3(0, 1.15, -1.95), 0x3CFFA0); shockwave(0x3CFFA0);
    say('ถูกต้อง! สลักกุญแจเปิดแล้ว +' + gain + ' EXP'); castCheer();
  } else { percyEyeColor(C.cyan); say('เพอร์ซี่สแกนไขรหัสให้ ดูวิธีคิดทีละขั้นนะ'); castEncourage(); }
  refreshQuestion((correct ? 'ถูกต้อง! ' : 'เฉลย (เพอร์ซี่ไขให้): ') + storyOf(q) + '\n' + explainOf(L.type, q));
  refreshStatus(); setAnswerUI('next'); showRowBtns(false); updatePower();
  var qs = 'type=' + q.kind + (q.boss ? ';boss=1' : '') + ';B=' + q.B + ';P=' + q.P + (q.used !== undefined ? ';used=' + q.used : '') +
    ';a1=' + q.a1 + ';a2=' + q.a2 + ';fail_step=' + (S.stepFail || 0) + (S.rerolls ? ';rerolls=' + S.rerolls : '') + (S.timeouts ? ';timeouts=' + S.timeouts : '');
  Logger.add({
    ep: CFG.EP, level: S.li + 1, goal_code: CFG.GOAL_CODE, question: qs,
    answer: S.lastAnswer, correct: correct, attempts: S.attempts, hints_used: S.hintLevels.length, answers: S.answers.join('|'),
    time_sec: Math.round((performance.now() - S.t0) / 1000), exp: gain
  });
}

function hideChoices() { S.choice = null; refreshRaycasters(); }
function onNext() {
  if (S.mode !== 'explain') return;
  hideChoices(); gridShow(false); Music.rate(1);
  if (S.li === 2) {
    // ครบ 3 สลัก → วงนอกหมุนออก → พักคุยกับครู → บัญชีลับ → ด่าน 4
    lockOpenRing(0); Sound.open(); flashScreen('#CDEBFF', 0.5);
    Music.play('m3_break');
    return playDialog(BREAK, function () {
      Music.play('m12_vault'); playDialog(LEDGER, function () { startLevel(3); });
    });
  }
  if (S.li === 3) return playDialog(MEMORY, function () { symShow(''); vaultWave(false); startLevel(4); });
  if (S.li === 4) return playDialog(ALARM, function () { startLevel(5); });
  if (S.li < LEVELS.length - 1) return startLevel(S.li + 1);
  var passed = S.results.filter(function (r) { return r && r.correct; }).length;
  labAlarm(false);
  if (passed >= CFG.PASS_LEVELS) decodeDone(function () { playDialog(OUTRO, showResult); });
  else showResult();
}
// ครบ 6 รหัส: สลักทั้งหมดเรืองเขียว วงในหมุน แสงทองจากแกนดาวพุ่งขึ้น
function decodeDone(then) {
  S.mode = 'opening'; setAnswerUI('none'); showRowBtns(false); show(UI.btnHint, false); refreshRaycasters();
  setText(UI.question, 'ไขรหัสครบทั้ง 6 รหัสแล้ว!\nกุญแจทั้ง 2 ชั้นกำลังเปิด...', { border: C.mint });
  var n = 0;
  var iv = setInterval(function () {
    lockHalf(1); Sound.tone(392 + n * 90, 0.12, 'triangle', 0.08); haptic(0.25, 25);
    if (++n >= 4) {
      clearInterval(iv);
      shockwave(hexOf(C.cyan)); setTimeout(function () { shockwave(0xFFC94D); }, 250);
      haptic(0.7, 300); vaultCore(0.9);
      setTimeout(function () { castTo('stage'); then(); }, 900);
    }
  }, 260);
}

function showResult() {
  S.mode = 'result';
  var passed = S.results.filter(function (r) { return r && r.correct; }).length, ok = passed >= CFG.PASS_LEVELS;
  gridShow(false); symShow(ok ? '100' : '', 1);
  setAnswerUI('none'); showRowBtns(false); labAlarm(false); labDark(false); hideChoices(); vaultWave(false); Music.rate(1);
  Music.play(ok ? 'm6_result' : 'm3_break');
  var msg = ok
    ? 'ผ่าน EP07! (' + passed + '/6 รหัส)\nได้การ์ดเบาะแส 7: "' + CFG.CLUE + '%"\nมาตรวัดสมดุลดาว ' + (S.balance || 0) + '% → ' + Math.max(S.balance || 0, CFG.BALANCE) + '%'
    : 'ผ่าน ' + passed + '/6 รหัส (ต้องผ่าน ' + CFG.PASS_LEVELS + ' รหัส)\nลองอีกครั้งนะ ผู้พิทักษ์!';
  setText(UI.question, msg, { border: ok ? C.mint : C.orange });
  say(ok ? 'เก่งมาก! ไปที่แกนดาวกันใน EP08' : 'ฝึกอีกรอบ คิดทีละขั้น เดี๋ยวก็ผ่าน!');
  if (ok) { castCheer(); Sound.good(); burst(new THREE.Vector3(0, 1.15, -1.95), hexOf(C.cyan)); shockwave(hexOf(C.cyan)); setTimeout(function () { shockwave(hexOf(C.pink)); }, 350); }
  Progress.save(passed, ok);
  if (ok) countBalanceTo(CFG.BALANCE);
  Logger.add({ ep: CFG.EP, level: 'END', goal_code: CFG.GOAL_CODE, question: 'passed=' + passed + '/6',
    answer: ok ? 'CLUE7=' + CFG.CLUE : '', correct: ok, attempts: '', hints_used: '', time_sec: '', exp: S.exp });
  if (Assess.postPending()) {
    UI.btnNext._onClick = function () { symShow(''); Assess.after(function () { showReplay(ok); }); };
    setText(UI.btnNext, 'ไปต่อ ▶'); show(UI.btnNext, true); syncPad2D(); refreshRaycasters();
  } else showReplay(ok);
}
function showReplay(ok) {
  S.mode = 'result';
  UI.btnNext._onClick = function () { setText(UI.question, '', { border: C.cyan }); percyEyeColor(C.cyan); restart(); };
  setText(UI.btnNext, ok ? 'เล่นอีกครั้ง ↻' : 'ลองอีกครั้ง ↻'); show(UI.btnNext, true); syncPad2D(); refreshRaycasters();
}
function countBalanceTo(target) {
  var iv = setInterval(function () {
    if ((S.balance || 0) >= target) { clearInterval(iv); return; }
    S.balance = (S.balance || 0) + 1; refreshStatus(); Sound.tone(660 + S.balance * 60, 0.08, 'triangle', 0.06);
  }, 260);
}
function restart() {
  Assess.hidePanel(); stopTimer(); labAlarm(false); labDark(false); symShow(''); vaultWave(false); vaultCore(0.15);
  UI.btnNext._onClick = onNext; setText(UI.btnNext, 'ถัดไป ▶');
  S.results = []; S.cart = []; lockReset(); S.exp = Progress.baseExp(); S.li = -1; refreshStatus(); startLevel(0);
}
// ตราผู้ก่อตั้ง: "P-1" → "P-1 · O" → "P-1 · O · 0" แล้วรวมเป็น "100" กลางกุญแจ
function symShow(text, mode) {
  if (!UI.sym) return;
  (Anim.symTimers || []).forEach(clearTimeout); Anim.symTimers = [];
  if (!text) { show(UI.sym, false); return; }
  var big = mode === 1;
  var put = function (t, col) { setText(UI.sym, t, { color: col, size: big ? 0.3 : 0.16 }); show(UI.sym, true); Sound.tone(880, 0.1, 'triangle', 0.06); };
  if (text === 'P-1') {
    put('P-1', C.mint);
    Anim.symTimers.push(setTimeout(function () { put('P-1 · O', C.pink); }, 1600));
    Anim.symTimers.push(setTimeout(function () { put('P-1 · O · 0', C.cyan); }, 3600));
  } else put(text, '#FFD36B');
}

// วนสามแบบ: เปิดทั้งหมด → ปิดเฉพาะเพลง → ปิดเสียงทั้งหมด
function toggleSound() {
  if (SQ.sound && SQ.music) SQ.music = false;
  else if (SQ.sound) SQ.sound = false;
  else { SQ.sound = true; SQ.music = true; }
  var label = 'เสียง: ' + (!SQ.sound ? 'ปิด' : SQ.music ? 'เปิด' : 'ปิดเพลง');
  setText(UI.btnSound, label);
  $('btnSound2d').textContent = label;
  if (!SQ.sound) DlgVoice.stop();
  Music.refresh();
}

SQ.debug = { S: S, answerOf: answerOf, LEVELS: LEVELS, choicesOf: choicesOf };   // ใช้ในชุดทดสอบอัตโนมัติ

// ---------- เริ่มต้น ----------
function onSceneReady(fn) { var sc = $('scene'); if (sc.hasLoaded) fn(); else sc.addEventListener('loaded', fn); }

function setupWorld() {
  var world = $('world'); SQ.world = world;
  $('scene').setAttribute('background', 'color', C.bg);
  buildLab(world.object3D); buildSpacePortal(world.object3D);
  buildStars(); buildUI(world); buildCast(world);
  buildCinematic(world.object3D); csBuildUI(world); Assess.buildUI(world);
  paintAll(); setAnswerUI('none'); showRowBtns(false); showDialogUI(false);
  percyEyeColor(C.cyan);
  Env.fade = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false }));
  Env.fade.renderOrder = 999; Env.fade.visible = false; $('camera').object3D.add(Env.fade);
  setText(UI.question, 'ภารกิจกู้จักรวาลร้อยละ\nEP07 ปฏิบัติการสองขั้นพิชิตรหัส'); gridShow(false);
  setScene('lab');
}

function readLogin() {
  var room = $('room').value.trim(), no = $('no').value.trim(), hs = $('hs').value.trim();
  if (!/^\d{3,4}$/.test(room) || !/^\d{1,2}$/.test(no)) return null;
  return { sid: room + '-' + ('0' + no).slice(-2), hs: hs ? ('0' + hs).slice(-2) : '' };
}

function begin(mode, trial) {
  Sound.init(); Voice.init(); csUnlockAudio(); csPreload(); DlgVoice.preload();
  if (!trial) {
    var who = readLogin();
    if (!who) { toast('ใส่ห้อง (เช่น 501) และเลขที่ (เช่น 01) ก่อนนะ'); return; }
    S.sid = who.sid; S.hs = who.hs; S.trial = false;
    try { localStorage.setItem('sq_login', JSON.stringify({ room: $('room').value, no: $('no').value, hs: $('hs').value })); } catch (e) {}
  } else { S.sid = 'TRIAL'; S.trial = true; }
  var qsel = $('quality').value;
  SQ.autoQuality = qsel === 'AUTO';
  applyQuality(SQ.autoQuality ? pickAutoQuality() : qsel);
  $('overlay').classList.add('hidden');
  onSceneReady(function () {
    if (mode === 'vr') {
      var p = $('scene').enterVR();
      if (p && p.catch) p.catch(function () { toast('เข้า VR ไม่สำเร็จ เล่นบนจอแทน'); start2D(); });
    } else start2D();
    if (!S.started) {
      S.started = true; S.exp = Progress.baseExp(); S.balance = S.trial ? 0 : (Progress.load().balance || 0); refreshStatus();
      playCutscene(function () {
        Music.play('m12_vault', 3);
        // บทเปิด → แบบทดสอบก่อนเรียน → บรีฟภารกิจ → ด่านฝึก
        playDialog(INTRO, function () { Assess.pre(function () { Assess.brief(startTutorial); }); });
      });   // คัตซีนเปิด → บทเปิดในห้องนำร่อง
      Logger.schedule(2000);
    }
  });
}
function start2D() {
  $('hud2d').style.display = 'flex';
  applyLayout();
}

document.addEventListener('DOMContentLoaded', function () {
  var rs = document.documentElement.style;
  rs.setProperty('--bg', C.bg); rs.setProperty('--cyan', C.cyan); rs.setProperty('--pink', C.pink);
  SQ.quality = pickAutoQuality();
  try {
    var saved = JSON.parse(localStorage.getItem('sq_login') || 'null');
    if (saved) { $('room').value = saved.room || ''; $('no').value = saved.no || ''; $('hs').value = saved.hs || ''; }
  } catch (e) {}
  var params = new URLSearchParams(location.search);
  if (params.get('hs')) $('hs').value = params.get('hs');

  $('btn2D').onclick = function () { begin('2d', false); };
  $('btnTrial').onclick = function () { begin('2d', true); };
  $('btnTeacher').onclick = function () { $('teacher').classList.remove('hidden'); };
  $('btnTeacherClose').onclick = function () { $('teacher').classList.add('hidden'); };
  $('btnVR').onclick = function () { begin('vr', false); };
  $('btnQuality2d').onclick = cycleQuality;
  $('btnSound2d').onclick = toggleSound;
  $('pad2d').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    Sound.click(); var k = b.dataset.k;
    if (k === 'hint') onHint();
    else if (k === 'next') { if (UI.btnNext._onClick) UI.btnNext._onClick(); }
    else onKey(k);
  });
  window.addEventListener('resize', function () { if (S.started && !SQ.inXR) applyLayout(); });

  var note = $('deviceNote');
  if (navigator.xr && navigator.xr.isSessionSupported) {
    navigator.xr.isSessionSupported('immersive-vr').then(function (ok) {
      if (ok) { $('btnVR').style.display = 'block'; note.textContent = 'พบแว่น VR: แนะนำกด "เข้าสู่ VR" แล้วนั่งเล่น'; }
      else note.textContent = 'อุปกรณ์นี้ไม่รองรับ VR เล่นบนจอได้ครบทุกด่าน';
    }).catch(function () { note.textContent = 'เล่นบนจอได้ครบทุกด่าน'; });
  } else note.textContent = 'อุปกรณ์นี้ไม่รองรับ VR เล่นบนจอได้ครบทุกด่าน';
  if (!CFG.APPS_SCRIPT_URL) note.textContent += ' · ยังไม่ได้ตั้ง URL ส่งคะแนน (คะแนนเก็บในเครื่อง)';

  if (document.fonts && document.fonts.load) {
    document.fonts.load('600 40px Prompt').then(function () { SQ.fontsReady = true; redrawAllTexts(); if (Room.redraw) Room.redraw(); }).catch(function () {});
  }
  onSceneReady(function () {
    setupWorld();
    applyQuality(SQ.quality);
    var sc = $('scene');
    sc.addEventListener('enter-vr', function () { SQ.inXR = sc.renderer.xr.isPresenting; if (SQ.inXR) { $('hud2d').style.display = 'none'; applyLayout(); } });
    sc.addEventListener('exit-vr', function () {
      SQ.inXR = false; applyQuality(SQ.quality); $('pad2d').classList.add('hidden'); applyLayout();
      if (S.started) { $('overlay').classList.remove('hidden'); $('btnVR').textContent = 'กลับเข้า VR'; $('btn2D').textContent = 'เล่นต่อบนจอนี้'; }
    });
  });

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
});
