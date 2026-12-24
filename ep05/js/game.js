/* STEAM QUEST EP05 · game.js — ตลาดไซเบอร์ลดกระหน่ำ: ด่าน โจทย์ คำใบ้ EXP บทพูด และการควบคุม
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
}

// ---------- เนื้อเรื่อง ----------
// ตาม Story Line EP05: ยานเสียหายจากแนวดาวเคราะห์น้อย แวะตลาดไซเบอร์ ซื้ออะไหล่และเสบียงด้วยงบจำกัด (โจทย์ปัญหาร้อยละเรื่องการลดราคา)
// บทตรงกับไฟล์เสียง assets/voice/dlg (intro/break/money/after4/alarm/outro) — ถ้าแก้บท ต้องสร้างไฟล์เสียงบรรทัดนั้นใหม่ด้วย
var INTRO = [
  ['เพอร์ซี่', 'ตรวจความเสียหายแล้ว... ใบพัดร้าว แผงพลังงานไหม้ อาหาร น้ำ และเชื้อเพลิงเหลือไม่พอ'],
  ['ไลรา', 'เรามีเงินแค่ 1,000 เหรียญดาว ต้องซื้อให้ครบทุกอย่าง'],
  ['แม็กซ์', 'ยินดีต้อนรับสู่ตลาดไซเบอร์! ผมแม็กซ์ ประธานสภาพ่อค้า... หนูคือลูกสาวของ ดร.โอไรออนใช่ไหม?'],
  ['แม็กซ์', 'นี่คูปองพิเศษ เก็บไว้นะไค ยื่นให้ร้านไหน ร้านนั้นลดให้ทันที', 'coupon'],
  ['ไค', 'ใจดีจัง! ดูป้ายนี้สิ ใบพัดราคา 400 ลด 25% ก็ลด 25 เหรียญไง'],
  ['ไลรา', 'ไม่ใช่นะไค ลด 25% คือลด 25 ส่วน จากราคา 100 ส่วน ไม่ใช่ลด 25 เหรียญ', 'grid25'],
  ['เพอร์ซี่', 'ถูกต้อง! ส่วนลด = [[25/100]] × 400 = 100 เหรียญ\nจึงเหลือจ่าย 400 − 100 = 300 เหรียญ'],
  ['ไค', 'อ๋อ... ลดตั้ง 100 เหรียญ! คุ้มกว่าที่คิดอีก'],
  ['เพอร์ซี่', 'ผู้พิทักษ์ร้อยละ ก่อนช้อป ขอเช็กพลังสมองหน่อยนะ!']
];
var BREAK = [
  ['เพอร์ซี่', 'พักก่อน! ถอดแว่นแล้วคุยกับครูและเพื่อน\nคำถาม: ลด 25% กับลด 25 เหรียญ ต่างกันอย่างไร?'],
  ['เพอร์ซี่', 'คำถาม: ซื้อของ 300 เหรียญ ลด 10% กับลดทันที 30 เหรียญ แบบไหนคุ้มกว่า? ถ้าซื้อ 500 เหรียญล่ะ?\nเมื่อครูบอกให้ไปต่อ แตะ "ถัดไป"']
];
var MONEY = [
  ['เพอร์ซี่', 'งบเหลือไม่พอแล้ว! ยังขาดน้ำและเชื้อเพลิงอยู่อีก', 'short'],
  ['ไค', 'ง่ายนิดเดียว ใช้คูปองของคุณแม็กซ์สิ ร้านไหนก็ลดให้!'],
  ['ไลรา', 'อย่าเพิ่งเลยไค... ของฟรีจากคนที่เพิ่งเจอกัน ฉันไม่ค่อยไว้ใจ เราหาเงินเองดีกว่า'],
  ['ป้าเวก้า', 'หนู ๆ ช่วยป้าคิดเงินหน่อยสิ ลูกค้าเยอะจนป้าคิดไม่ทัน ป้าให้ค่าจ้างเป็นร้อยละของยอดขายเลย']
];
var AFTER4 = [
  ['ป้าเวก้า', 'เก่งจริง ๆ คิดเงินไม่ผิดสักเหรียญ... หนูระวังป้ายราคาในตลาดนี้ไว้นะ บางป้ายไม่ได้แก้โดยเจ้าของร้านหรอก'],
  ['ไค', 'หมายความว่ายังไงครับป้า?']
];
var ALARM = [
  ['เพอร์ซี่', 'ตรวจพบความผิดปกติ! ป้ายราคาบางป้ายถูกแก้ ราคาหลังลดสูงกว่าที่ควรเป็น!', 'alarm'],
  ['ไลรา', 'คำนวณราคาที่ถูกต้องก่อนจ่ายนะ อย่าเชื่อป้ายจนกว่าจะตรวจเอง!']
];
var OUTRO = [
  ['เพอร์ซี่', 'ตรวจครบแล้ว! ป้ายโกงทุกป้าย มีตราของสภาพ่อค้า'],
  ['แม็กซ์', 'ตราสภา? ...ซีโร่ขโมยตราของเราไปตั้งแต่คืนผลึกแตก เขาต้องเป็นคนแก้ป้ายแน่!'],
  ['ไค', 'เห็นไหม! ซีโร่อีกแล้ว!'],
  ['ไลรา', 'แต่ทำไมป้ายโกงทุกป้าย ขึ้นราคาเท่ากันพอดี 20%... เหมือนมีคนตั้งระบบไว้', 'twenty'],
  ['แม็กซ์', 'ไฟดับ! ยาม! จับมันไว้!', 'dark'],
  ['ไค', 'เฮ้ย! มีคนแย่งคูปองไปจากมือฉัน!', 'hood'],
  ['เพอร์ซี่', 'ตรวจพบ... ชิปติดตาม... ซ่อนอยู่ในคูปอง...', 'chip'],
  ['เพอร์ซี่', 'ขอบคุณ... ซีโร่', 'zero'],
  ['ไลรา', 'เพอร์ซี่... เมื่อกี้เธอขอบคุณใคร?']
];
INTRO.vkey = 'intro'; BREAK.vkey = 'break'; MONEY.vkey = 'money'; AFTER4.vkey = 'after4'; ALARM.vkey = 'alarm'; OUTRO.vkey = 'outro';   // ชื่อชุดไฟล์เสียงพากย์ (assets/voice/dlg)
var CHAR_COLOR = { 'ไลรา': C.pink, 'ไค': C.cyan, 'เพอร์ซี่': C.mint, 'แม็กซ์': '#FFC94D', 'ป้าเวก้า': C.orange };

// ---------- ตัวละครในฉาก (ไลรา/ไค): ตำแหน่ง ผู้พูด ท่าทาง ----------
var Cast = { list: [], where: 'stage', speaker: '' };
var CAST_HEIGHT = 1.32;   // ความสูงที่เห็นในฉาก (เมตร) เกมสเกลโมเดลให้สูงเท่านี้เสมอ ไม่ว่าโมเดลจะสร้างมาขนาดใด
var CAST_POS = {
  stage: { lyra: [-1.12, -1.5], kai: [1.12, -1.5] },   // ยืนขนาบตาราง 100 ช่อง (กล่องบทพูดอยู่ใต้ตาราง)
  side:  { lyra: [-1.55, -1.5], kai: [3.1, -2.3] }   // ตอนเล่นด่าน ไลรายืนหน้าป้าเวก้า (ไม่ถูกบัง) ไคยืนเชียร์ด้านขวานอกแผง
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
// ตลาดไซเบอร์: งบเริ่มต้น 1,000 เหรียญดาว ซื้อของ 5 อย่าง + หาเงินเพิ่ม 1 ครั้ง (ด่าน 4)
// ตารางกลาง = "ราคา 100 ส่วน" (ส่วนลด/ค่าจ้าง r% = r ช่อง) · ทุกตัวเลขลงตัวเป็นจำนวนเต็ม · ไม่ซ้ำกับแบบทดสอบและใบงาน
// แผนตัวเลขทั้ง 6 ด่านสุ่มพร้อมกันตอนเริ่ม (makePlan) ให้จบด่าน 3 เงินไม่พอเสมอ และค่าจ้างด่าน 4 พอจ่ายของที่เหลือเสมอ
var BUDGET0 = 1000;
var LEVELS = [
  { type: 'disc',   diff: 'ง่าย', item: 'ใบพัด' },
  { type: 'after',  diff: 'ง่าย', item: 'แผงพลังงาน' },
  { type: 'cmp',    diff: 'กลาง', item: 'อาหาร' },
  { type: 'earn',   diff: 'กลาง', item: 'ค่าจ้าง' },
  { type: 'bargain', diff: 'ยาก', item: 'น้ำและเชื้อเพลิง' },
  { type: 'cheat',  diff: 'ยาก', item: 'ชุดซ่อมฉุกเฉิน' }
];
var POOL = {
  disc:  [[200, 10], [240, 25], [300, 20], [400, 25], [400, 50], [300, 50], [250, 20]],
  after: [[360, 10], [250, 20], [320, 25], [180, 5], [300, 15], [400, 15], [240, 25]],
  cmp:   [[[400, 25], [360, 10]], [[300, 10], [320, 25]], [[300, 20], [250, 4]], [[500, 40], [350, 10]], [[200, 10], [250, 40]], [[400, 25], [375, 20]], [[240, 25], [200, 10]]],
  pct:   [[250, 200], [800, 600], [500, 400], [400, 300], [300, 270], [200, 100], [500, 300]],
  offer: [[300, 10, 30], [400, 10, 30], [200, 10, 30], [500, 20, 50], [250, 20, 50], [200, 20, 50]],
  tags:  [[200, 20], [250, 20], [300, 50], [400, 25], [150, 40], [500, 10], [350, 20]],
  earnSales: [400, 500, 600, 800, 1000, 1200], earnRate: [10, 15, 20, 25]
};
function pick(a) { return a[randInt(0, a.length - 1)]; }
function fmtN(x) { return String(+(+x).toFixed(6)); }
function gcd(a, b) { return b ? gcd(b, a % b) : a; }
function pctOf(r, a) { return r * a / 100; }
function thb(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = randInt(0, i), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function genLevel(type) {
  var s, q;
  if (type === 'disc')  { s = pick(POOL.disc);  q = { A: s[0], r: s[1] }; q.D = pctOf(q.r, q.A); q.ans = q.D; q.cost = q.A - q.D; return q; }
  if (type === 'after') { s = pick(POOL.after); q = { A: s[0], r: s[1] }; q.D = pctOf(q.r, q.A); q.ans = q.A - q.D; q.cost = q.ans; return q; }
  if (type === 'cmp') {
    s = pick(POOL.cmp); if (Math.random() < 0.5) s = [s[1], s[0]];
    q = { pA: s[0][0], rA: s[0][1], pB: s[1][0], rB: s[1][1] };
    q.dA = pctOf(q.rA, q.pA); q.dB = pctOf(q.rB, q.pB); q.payA = q.pA - q.dA; q.payB = q.pB - q.dB;
    q.ans = q.payA < q.payB ? 0 : q.payB < q.payA ? 1 : 2; q.cost = Math.min(q.payA, q.payB); return q;
  }
  if (type === 'bargain') {
    if (Math.random() < 0.5) { s = pick(POOL.pct); q = { sub: 'pct', A: s[0], N: s[1] }; q.d = q.A - q.N; q.P = q.d * 100 / q.A; q.ans = q.P; q.cost = q.N; return q; }
    s = pick(POOL.offer); q = { sub: 'offer', X: s[0], r: s[1], c: s[2] };
    q.dx = pctOf(q.r, q.X); q.p1 = q.X - q.dx; q.p2 = q.X - q.c; q.ans = q.p1 < q.p2 ? 0 : q.p2 < q.p1 ? 1 : 2; q.cost = Math.min(q.p1, q.p2); return q;
  }
  if (type === 'cheat') {
    var t = shuffle(POOL.tags.slice()).slice(0, 3);
    q = { tags: t.map(function (x) { var right = x[0] - pctOf(x[1], x[0]); return { A: x[0], r: x[1], right: right, shown: right }; }), ans: randInt(0, 2) };
    var ct = q.tags[q.ans]; ct.shown = ct.right * 1.2; q.cost = ct.right; return q;
  }
  return null;
}
// สุ่มแผนทั้งตอน: จบด่าน 3 เงินเหลือ R3 ไม่พอจ่ายด่าน 5–6 · ค่าจ้างด่าน 4 = W ทำให้จบตอนเหลือ 50–400 เหรียญ
function makePlan() {
  for (var tries = 0; tries < 400; tries++) {
    var P = [genLevel('disc'), genLevel('after'), genLevel('cmp'), null, genLevel('bargain'), genLevel('cheat')];
    var R3 = BUDGET0 - P[0].cost - P[1].cost - P[2].cost, need = P[4].cost + P[5].cost;
    if (R3 >= need || R3 < 0) continue;
    var opts = [];
    POOL.earnSales.forEach(function (sl) { POOL.earnRate.forEach(function (r) {
      var w = sl * r / 100, left = R3 + w - need;
      if (w === Math.round(w) && left >= 50 && left <= 400) opts.push([sl, r, w]);
    }); });
    if (!opts.length) continue;
    var o = pick(opts); P[3] = { S: o[0], r: o[1], W: o[2], ans: o[2], cost: -o[2] };
    P.R3 = R3; P.need = need; return P;
  }
  return null;
}
function isChoice(type, q) { return type === 'cmp' || type === 'cheat' || (type === 'bargain' && q && q.sub === 'offer'); }
function choicesOf(type, q) {
  if (type === 'cmp') return { opts: ['ร้าน A ถูกกว่า', 'ร้าน B ถูกกว่า', 'ถูกเท่ากัน'] };
  if (type === 'bargain') return { opts: ['แบบลด ' + q.r + '%', 'แบบลดทันที ' + q.c + ' เหรียญ', 'คุ้มเท่ากัน'] };
  if (type === 'cheat') return { opts: q.tags.map(function (t, k) { return 'ป้าย ' + (k + 1) + ': ' + t.A + ' ลด ' + t.r + '% เหลือ ' + fmtN(t.shown); }) };
  return { opts: [] };
}
var TANK_N = 6;
var S = {
  sid: 'TRIAL', hs: '', trial: true, mode: 'idle', li: -1, q: null, cells: new Array(100).fill(0),
  input: '', attempts: 0, hints: 0, phase: 1, t0: 0, results: [], exp: 0, dialog: [], di: 0, afterDialog: null, lastAnswer: '',
  budget: BUDGET0, plan: null, cart: []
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
function updateArc() { setArcTarget(litCount() / 100); }
function fillRowMajor(n, val, start) { for (var i = start || 0, k = 0; k < n && i < 100; i++, k++) S.cells[i] = val; }
function litCount() { var n = 0; for (var i = 0; i < 100; i++) if (S.cells[i]) n++; return n; }

function answerOf(q) { return q.ans; }
function fr(a, b) { return '[[' + a + '/' + b + ']]'; }
// กระดานใหญ่สำหรับด่านเลือกคำตอบ (ข้อมูลครบ ตัวใหญ่ อ่านง่ายในแว่น)
function boardOf(type, q) {
  if (type === 'cmp') return 'อาหารชุดเดียวกัน\nร้าน A: ราคา ' + q.pA + ' เหรียญ ลด ' + q.rA + '%\nร้าน B: ราคา ' + q.pB + ' เหรียญ ลด ' + q.rB + '%\nร้านไหนต้องจ่ายน้อยกว่า?';
  if (type === 'bargain') return 'น้ำและเชื้อเพลิง ราคา ' + q.X + ' เหรียญ\nข้อเสนอ 1: ลด ' + q.r + '%\nข้อเสนอ 2: ลดทันที ' + q.c + ' เหรียญ\nแบบไหนคุ้มกว่า?';
  if (type === 'cheat') return 'ป้ายลดราคาชุดซ่อมฉุกเฉิน\n' + q.tags.map(function (t, k) { return 'ป้าย ' + (k + 1) + ': ราคา ' + t.A + ' ลด ' + t.r + '% เหลือ ' + fmtN(t.shown); }).join('\n') + '\nป้ายไหนคำนวณผิด?';
  return '';
}
function unitOf(type, q) { return (type === 'bargain' && q.sub === 'pct') ? '%' : 'เหรียญ'; }
function promptOf(type, q) {
  if (type === 'disc') return 'ใบพัดราคา ' + q.A + ' เหรียญ ลด ' + q.r + '%\nลดกี่เหรียญ?';
  if (type === 'after') return 'แผงพลังงานราคา ' + q.A + ' เหรียญ ลด ' + q.r + '%\nต้องจ่ายกี่เหรียญ?';
  if (type === 'cmp') return 'อาหารชุดเดียวกัน 2 ร้าน\nร้าน A ราคา ' + q.pA + ' ลด ' + q.rA + '%   ร้าน B ราคา ' + q.pB + ' ลด ' + q.rB + '%\nร้านไหนถูกกว่า?';
  if (type === 'earn') return 'ป้าเวก้าขายได้ ' + thb(q.S) + ' เหรียญ ให้ค่าจ้าง ' + q.r + '% ของยอดขาย\nได้ค่าจ้างกี่เหรียญ?';
  if (type === 'bargain' && q.sub === 'pct') return 'ต่อรองน้ำและเชื้อเพลิงได้ จาก ' + q.A + ' เหลือ ' + q.N + ' เหรียญ\nลดไปกี่เปอร์เซ็นต์?';
  if (type === 'bargain') return 'น้ำและเชื้อเพลิงราคา ' + q.X + ' เหรียญ แม่ค้าให้เลือก 1 ข้อเสนอ\nลด ' + q.r + '% หรือ ลดทันที ' + q.c + ' เหรียญ แบบไหนคุ้มกว่า?';
  if (type === 'cheat') return 'ชุดซ่อมฉุกเฉิน มีป้ายลดราคา 3 ป้าย\nป้ายไหนคำนวณราคาหลังลดผิด?';
  return '';
}
function explainOf(type, q) {
  if (type === 'disc') return 'ส่วนลด = ' + fr(q.r, 100) + ' × ' + q.A + ' = ' + q.D + '\nตอบ ลด ' + q.D + ' เหรียญ';
  if (type === 'after') return 'ขั้นที่ 1: ส่วนลด = ' + fr(q.r, 100) + ' × ' + q.A + ' = ' + q.D + '\nขั้นที่ 2: ราคาที่ต้องจ่าย = ' + q.A + ' − ' + q.D + ' = ' + q.ans + ' เหรียญ';
  if (type === 'cmp') return 'ร้าน A: ' + fr(q.rA, 100) + ' × ' + q.pA + ' = ' + q.dA + ' จ่าย ' + q.pA + ' − ' + q.dA + ' = ' + q.payA +
    '\nร้าน B: ' + fr(q.rB, 100) + ' × ' + q.pB + ' = ' + q.dB + ' จ่าย ' + q.pB + ' − ' + q.dB + ' = ' + q.payB +
    '\n' + (q.ans === 2 ? 'จ่ายเท่ากันทั้งสองร้าน' : (q.ans === 0 ? 'ร้าน A' : 'ร้าน B') + ' ถูกกว่า');
  if (type === 'earn') return 'ค่าจ้าง = ' + fr(q.r, 100) + ' × ' + thb(q.S) + ' = ' + q.W + '\nตอบ ' + q.W + ' เหรียญ';
  if (type === 'bargain' && q.sub === 'pct') return 'ขั้นที่ 1: ลดไป ' + q.A + ' − ' + q.N + ' = ' + q.d + '\nขั้นที่ 2: ' + fr(q.d, q.A) + ' × 100 = ' + fmtN(q.P) + ' ตอบ ' + fmtN(q.P) + '%';
  if (type === 'bargain') return 'ลด ' + q.r + '%: ' + fr(q.r, 100) + ' × ' + q.X + ' = ' + q.dx + ' จ่าย ' + q.X + ' − ' + q.dx + ' = ' + q.p1 +
    '\nลดทันที: จ่าย ' + q.X + ' − ' + q.c + ' = ' + q.p2 + '\n' + (q.ans === 2 ? 'คุ้มเท่ากัน' : (q.ans === 0 ? 'แบบลด ' + q.r + '%' : 'แบบลดทันที') + ' คุ้มกว่า');
  if (type === 'cheat') { var t = q.tags[q.ans], d = pctOf(t.r, t.A);
    return 'ป้าย ' + (q.ans + 1) + ': ส่วนลด = ' + fr(t.r, 100) + ' × ' + t.A + ' = ' + d + '\nควรเหลือ ' + t.A + ' − ' + d + ' = ' + t.right + '\nแต่ป้ายเขียน ' + fmtN(t.shown) + ' แพงเกินไป ' + fmtN(t.shown - t.right) + ' เหรียญ'; }
  return '';
}
function hintOf(level, type, q) {
  if (type === 'disc') return ['ลด ' + q.r + '% คือลด ' + q.r + ' ส่วน จากราคา 100 ส่วน', 'ส่วนลด = ' + fr(q.r, 100) + ' × ' + q.A, fr(q.r + ' × ' + q.A, 100) + ' = ?'][level - 1];
  if (type === 'after') return ['ขั้นที่ 1: หาส่วนลดก่อน', 'ส่วนลด = ' + fr(q.r, 100) + ' × ' + q.A + ' = ' + q.D, 'ขั้นที่ 2: ' + q.A + ' − ' + q.D + ' = ?'][level - 1];
  if (type === 'cmp') return ['คิดราคาที่ต้องจ่ายของทั้งสองร้าน แล้วค่อยเทียบ', 'ร้าน A จ่าย ' + q.pA + ' − ' + fr(q.rA, 100) + ' × ' + q.pA, 'ร้าน A จ่าย ' + q.payA + ' ร้าน B จ่าย ' + q.pB + ' − ' + fr(q.rB, 100) + ' × ' + q.pB + ' = ?'][level - 1];
  if (type === 'earn') return ['ค่าจ้าง ' + q.r + '% ของยอดขาย', 'ค่าจ้าง = ' + fr(q.r, 100) + ' × ' + thb(q.S), fr(q.r + ' × ' + q.S, 100) + ' = ?'][level - 1];
  if (type === 'bargain' && q.sub === 'pct') return ['ขั้นที่ 1: ลดไปกี่เหรียญ? ' + q.A + ' − ' + q.N + ' = ?', 'ลดไป ' + q.d + ' เหรียญ จากราคาเดิม ' + q.A, fr(q.d, q.A) + ' × 100 = ?'][level - 1];
  if (type === 'bargain') return ['คิดราคาที่ต้องจ่ายทั้งสองแบบ แล้วค่อยเทียบ', 'ลด ' + q.r + '%: ลดไป ' + fr(q.r, 100) + ' × ' + q.X + ' = ' + q.dx, 'ลดทันที: จ่าย ' + q.X + ' − ' + q.c + ' = ?'][level - 1];
  if (type === 'cheat') { var t = q.tags[(q.ans + 1) % 3], d = pctOf(t.r, t.A);
    return ['คำนวณราคาหลังลดของทุกป้าย แล้วเทียบกับที่ป้ายเขียน', 'ราคาหลังลด = ราคา − ส่วนลด', 'ตัวอย่าง: ' + t.A + ' ลด ' + t.r + '% ลดไป ' + d + ' เหลือ ' + t.right + ' ป้ายนี้ถูก'][level - 1]; }
  return '';
}
// คำตอบผิดแบบที่พบบ่อย → เพอร์ซี่ชี้ให้เห็นทันที (เฉพาะด่านพิมพ์ตัวเลข)
function wrongMsg(g, q, type) {
  if (type === 'disc' && g === q.r) return 'นั่นคือเปอร์เซ็นต์ที่ลด ยังไม่ใช่จำนวนเหรียญ';
  if (type === 'disc' && g === q.A - q.D) return 'นั่นคือราคาที่ต้องจ่าย โจทย์ถามว่าลดกี่เหรียญ';
  if ((type === 'disc' || type === 'after') && g === q.A - q.r) return 'เอา ' + q.r + ' ไปลบราคาตรง ๆ ไม่ได้ ต้องหา ' + q.r + '% ของราคาก่อน';
  if (type === 'after' && g === q.D) return 'นั่นคือส่วนลด ยังต้องนำไปลบออกจากราคาเดิม';
  if (type === 'after' && g === q.A) return 'ยังไม่ได้หักส่วนลดเลยนะ';
  if (type === 'earn' && g === q.r) return 'นั่นคือเปอร์เซ็นต์ ยังไม่ใช่จำนวนเหรียญ';
  if (type === 'earn' && g === q.S - q.W) return 'นั่นคือยอดที่เหลือ โจทย์ถามค่าจ้าง';
  if (type === 'bargain' && g === q.d) return 'นั่นคือจำนวนเหรียญที่ลด ต้องเทียบกับราคาเดิมเป็นร้อยละ';
  if (type === 'bargain' && q.N && g === Math.round(q.d * 100 / q.N)) return 'ต้องเทียบกับราคาเดิม ไม่ใช่ราคาใหม่';
  if (type === 'bargain' && g === 100 - q.P) return 'นั่นคือร้อยละของราคาที่เหลือ โจทย์ถามว่าลดไปกี่เปอร์เซ็นต์';
  return '';
}
// ตาราง 100 ช่อง = ราคา 100 ส่วน: ส่วนลด/ค่าจ้าง r% ระบายชมพู r ช่อง ส่วนที่จ่ายเป็นฟ้า
function showRate(r, pay) {
  S.cells.fill(0);
  if (pay) fillRowMajor(100, 1);
  fillRowMajor(Math.max(0, Math.min(100, Math.round(r))), 2);
  paintAll(true);
}
function pourTank(g) {
  var n = Math.round(g);
  S.cells.fill(0);
  if (n > 100) S.cells.fill(2); else fillRowMajor(Math.max(0, n), 2);
  paintAll(true);
  return n;
}

function counterLine() {
  if (S.mode === 'explain') return '';
  var tm = S.timeLeft > 0 && S.mode === 'level' ? '  ·  ⏱ ' + Math.floor(S.timeLeft / 60) + ':' + ('0' + (S.timeLeft % 60)).slice(-2) : '';
  var how = S.answerMode === 'choice' ? 'เลือกคำตอบด้านล่าง' : 'พิมพ์คำตอบบนแป้น แล้วกด "ตกลง"';
  return how + tm;
}
function refreshQuestion(text) {
  S.qText = text || S.qText;
  var head = S.mode === 'tutorial' ? 'ฝึกใช้แป้นคิดเงิน' : (S.li >= 0 ? 'ร้านที่ ' + (S.li + 1) + '/6 · ' + LEVELS[S.li].diff : '');
  var cl = counterLine();
  setText(UI.question, head + '\n' + S.qText + (cl ? '\n' + cl : ''));
}
// แถบงบประมาณ + ตะกร้า 6 ช่อง
function refreshMsg(extra) {
  var bar = '';
  for (var i = 0; i < TANK_N; i++) bar += S.cart[i] ? '■' : '□';
  setText(UI.msg, extra || ('งบ ' + thb(S.budget) + ' เหรียญ  ·  ตะกร้า ' + bar), { border: S.budget < 0 ? C.orange : C.pink });
}
function refreshDisplay() { var u = S.unit || 'เหรียญ'; setText(UI.display, 'คำตอบ: ' + (S.input || '_') + ' ' + u); var e = $('disp2d'); if (e) e.textContent = (S.input || '_') + ' ' + u; }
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
  labMax(isMax); if (UI.portal) UI.portal.object3D.visible = !isMax;
  if (ln[2] === 'coupon') { burst(new THREE.Vector3(0.9, 1.1, -1.5), hexOf('#FFC94D')); Sound.tone(988, 0.15, 'triangle', 0.08); Sound.tone(1318, 0.2, 'triangle', 0.08, 0.12); }
  if (ln[2] === 'grid25') showRate(25, true);
  if (ln[2] === 'alarm') { labAlarm(true); Sound.sweep(900, 400, 0.5, 'square', 0.05); Sound.sweep(900, 400, 0.5, 'square', 0.05, 0.6); haptic(0.6, 200); }
  if (ln[2] === 'twenty') { S.cells.fill(0); fillRowMajor(20, 2); paintAll(true); }
  if (ln[2] === 'dark') { labDark(true); Sound.sweep(400, 60, 0.6, 'sawtooth', 0.08); haptic(0.6, 200); }
  if (ln[2] === 'hood') { labHood(); Sound.sweep(300, 1400, 0.5, 'triangle', 0.06); }
  if (ln[2] === 'chip') { burst(new THREE.Vector3(0.9, 0.9, -1.5), hexOf(C.pink)); Sound.tone(1760, 0.08, 'square', 0.05); Sound.tone(1760, 0.08, 'square', 0.05, 0.15); }
  if (ln[2] === 'zero') { Anim.zeroUntil = performance.now() / 1000 + 1.6; percyEyeColor(C.pink); Sound.zero(); haptic(0.8, 300); }
}
function onDialogNext() {
  if (S.mode !== 'dialog') return;
  if (Touch.pending) finishTouch();   // กดข้ามระหว่างไคแตะประตู
  DlgVoice.stop();
  S.di++;
  if (S.di < S.dialog.length) showLine();
  else { labMax(false); if (UI.portal) UI.portal.object3D.visible = true; showDialogUI(false); setSpeaker(''); var f = S.afterDialog; S.afterDialog = null; if (f) f(); }
}

// ---------- การเล่น ----------
var TUT = { A: 200, r: 10, ans: 20 };   // ด่านฝึก: ใบพัด 200 ลด 10% → ลด 20 เหรียญ
function startTutorial() {
  Music.play('m10_market');
  S.mode = 'tutorial'; S.input = ''; S.unit = 'เหรียญ'; castTo('side');
  showRate(TUT.r, true); refreshMsg(); show(UI.msg, true);
  showRowBtns(false); setAnswerUI('keypad'); refreshDisplay();
  refreshQuestion('ใบพัดราคา 200 เหรียญ ลด 10%\nลด 10 ส่วน จาก 100 ส่วน · พิมพ์ 20 แล้วกด "ตกลง"');
  say(SQ.inXR ? 'ชี้ที่แป้นตัวเลขแล้วกดไกปืน พิมพ์จำนวนเหรียญ' : 'แตะแป้นตัวเลข พิมพ์จำนวนเหรียญ');
}
function startLevel(i) {
  if (i === 0 || !S.plan) { S.plan = makePlan(); S.budget = BUDGET0; S.cart = []; }
  S.li = i; S.mode = 'level'; S.phase = 1; S.input = ''; S.attempts = 0; S.hints = 0; S.t0 = performance.now(); S.answers = []; S.hintLevels = []; S.timeouts = 0;
  Fps.levelT = 0; Fps.levelN = 0; if (Cast.where !== 'side') castTo('side');
  Music.play(i >= 3 ? 'm4_puzzle_b' : 'm10_market');
  labAlarm(i === 5);
  var L = LEVELS[i]; S.q = S.plan[i]; S.unit = unitOf(L.type, S.q);
  if (L.type === 'disc' || L.type === 'after') showRate(S.q.r, true);
  else if (L.type === 'earn') showRate(S.q.r, false);
  else { S.cells.fill(0); paintAll(true); }
  showRowBtns(false);
  stopTimer();
  S.timeLeft = i >= 3 && CFG.TIMER_SEC ? CFG.TIMER_SEC : 0;
  if (S.timeLeft) S.timer = setInterval(tickTimer, 1000);
  if (isChoice(L.type, S.q)) {
    var ch = choicesOf(L.type, S.q);
    S.choice = { opts: ch.opts, used: {} };
    Assess.opts.forEach(function (b, n) { if (n < ch.opts.length) setText(b, ch.opts[n], { border: C.cyan }); });
    UI.portal.object3D.visible = false; Assess.showPanel(boardOf(L.type, S.q), C.cyan);   // ด่านเลือกคำตอบ: ใช้กระดานใหญ่แทนตาราง 100 ช่อง
    setAnswerUI('choice');
  } else { S.choice = null; setAnswerUI('keypad'); }
  refreshDisplay(); refreshQuestion(S.choice ? 'ดูข้อมูลบนกระดาน แล้วเลือกคำตอบ' : promptOf(L.type, S.q)); refreshStatus(); refreshMsg();
  say(['ร้านแรก! ลด r% คือลด r ส่วนจาก 100 ส่วน', 'คิด 2 ขั้น: หาส่วนลดก่อน แล้วลบออกจากราคา', 'อย่าดูแค่ป้าย คิดราคาที่ต้องจ่ายจริงของทั้งสองร้าน', 'ช่วยป้าเวก้าคิดค่าจ้างให้ถูก เราจะได้มีเงินพอ', 'ต่อรองเก่ง ๆ แต่ต้องคิดก่อนตอบรับนะ', 'ตรวจทุกป้าย ป้ายไหนคำนวณผิด?'][i]);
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
    showHint(lv); Sound.sweep(600, 300, 0.4, 'triangle', 0.06);
    setTimeout(function () { if (S.mode === 'level') say(hintOf(lv, LEVELS[S.li].type, S.q) + '\n(เพิ่มเวลาให้ 30 วินาที)'); }, 10);
  }
  refreshQuestion();
}

function onCellClick(e) {}   // EP05 ไม่แตะช่องตาราง (ตาราง = ราคา 100 ส่วน)
function cellWorldPos(i) { var v = new THREE.Vector3(); cellEls[i].object3D.getWorldPosition(v); return v; }
function toggleRow(r) {}

function onKey(k) {
  if (k === 'ตกลง') return onConfirm();
  if (S.mode !== 'level' && S.mode !== 'tutorial') return;
  if (S.answerMode !== 'keypad') return;
  if (k === 'ลบ') S.input = S.input.slice(0, -1);
  else if (S.input.length < 4) S.input = (S.input + k).replace(/^0+(?=\d)/, '');
  Sound.click && Sound.click();
  refreshDisplay();
}

function onConfirm() {
  if (S.mode === 'tutorial') {
    if (S.input === '') { say('พิมพ์ตัวเลขก่อนนะ แล้วค่อยกด "ตกลง"'); return; }
    var g0 = +S.input;
    if (g0 === TUT.ans) {
      Sound.good(); burst(new THREE.Vector3(0, 1.15, -2), 0x3CFFA0); say('เยี่ยม! ' + fr(10, 100) + ' × 200 = 20 ลด 20 เหรียญ พร้อมช้อปจริงแล้ว'); castCheer();
      S.mode = 'transition'; setAnswerUI('none');
      setTimeout(function () { startLevel(0); }, 1400);
    } else { Sound.bad(); S.input = ''; refreshDisplay(); say('ลด ' + g0 + ' เหรียญ ยังไม่ใช่ 10% ของ 200\n10% คือ 10 ส่วนจาก 100 ส่วน ลองพิมพ์ 20'); }
    return;
  }
  if (S.mode !== 'level' || S.answerMode !== 'keypad') return;
  if (S.input === '') { say('พิมพ์คำตอบก่อนนะ แล้วค่อยกด "ตกลง"'); return; }
  var L = LEVELS[S.li], given = +S.input;
  S.attempts++; S.lastAnswer = String(given); S.answers.push(String(given));
  S.input = ''; refreshDisplay();
  if (given === S.q.ans) return finishLevel(true);
  if (S.unit === '%') pourTank(given);
  Sound.bad(); haptic(0.6, 120);
  if (S.attempts >= CFG.MAX_ATTEMPTS) return finishLevel(false);
  var w = wrongMsg(given, S.q, L.type), lv = Math.max(S.hints, 1);   // คำใบ้อัตโนมัติหลังตอบผิด ไม่นับเป็นการขอคำใบ้
  showHint(lv);
  if (w) say(w + '\n' + hintOf(lv, L.type, S.q));
}
function onChoice(n) {
  if (S.mode !== 'level' || !S.choice) return;
  var ch = S.choice, text = ch.opts[n];
  if (ch.used[n] || n >= ch.opts.length) return;
  S.lastAnswer = text; S.answers.push(text);
  S.attempts++;
  if (n === S.q.ans) return finishLevel(true);
  ch.used[n] = true; setText(Assess.opts[n], text, { border: C.orange }); show(Assess.opts[n], false); refreshRaycasters();
  Sound.bad(); haptic(0.6, 120);
  if (S.attempts >= CFG.MAX_ATTEMPTS) return finishLevel(false);
  showHint(Math.max(S.hints, 1));
}

function onHint() {
  if (S.mode !== 'level' && S.mode !== 'tutorial') return;
  if (S.mode === 'tutorial') { say('ลด 10% คือ 10 ส่วนจาก 100 ส่วน\n' + fr(10, 100) + ' × 200 = 20'); return; }
  S.hints = Math.min(3, S.hints + 1); S.hintLevels.push(S.hints); showHint(S.hints);
}
function showHint(level) {
  var L = LEVELS[S.li];
  say(hintOf(level, L.type, S.q));
}

function finishLevel(correct) {
  var L = LEVELS[S.li], gain = 0, q = S.q;
  stopTimer();
  if (correct) gain = S.hints > 0 ? 10 : (S.attempts === 1 ? 30 : 20);
  S.exp += gain;
  S.results[S.li] = { correct: correct, attempts: S.attempts, hints: S.hints, exp: gain };
  S.mode = 'explain';
  // ตอบถูกหรือไม่ก็ตาม เรื่องเดินต่อ: เพอร์ซี่จ่าย/รับเงินตามราคาที่ถูกต้อง
  S.budget -= q.cost; S.cart[S.li] = true; refreshMsg();
  if (L.type === 'bargain' && q.sub === 'pct') showRate(q.P, false);
  else if (L.type === 'earn') showRate(q.r, false);
  if (S.choice) Assess.opts.forEach(function (b, n) { if (n < S.choice.opts.length) { setText(b, S.choice.opts[n], { border: n === q.ans ? C.mint : C.cyan }); show(b, n === q.ans); } });
  var money = L.type === 'earn' ? 'ได้ค่าจ้าง +' + q.W + ' เหรียญ' : 'ซื้อ' + L.item + ' จ่าย ' + q.cost + ' เหรียญ';
  if (correct) {
    Sound.good(); haptic(0.7, 100); burst(new THREE.Vector3(0, 1.15, -1.95), 0x3CFFA0); shockwave(0x3CFFA0);
    say('ถูกต้อง! ' + money + ' +' + gain + ' EXP'); castCheer();
  } else { say('ไม่เป็นไร ดูวิธีคิด\n' + money); castEncourage(); }
  if (S.choice) { Assess.showPanel((correct ? 'ถูกต้อง!\n' : 'เฉลย\n') + explainOf(L.type, q), correct ? C.mint : C.orange); refreshQuestion(correct ? 'ถูกต้อง! ดูวิธีคิดบนกระดาน' : 'ดูวิธีคิดบนกระดาน'); }
  else refreshQuestion((correct ? 'ถูกต้อง! ' : 'เฉลย: ') + explainOf(L.type, q));
  refreshStatus(); setAnswerUI('next'); if (S.choice) { Assess.opts.forEach(function (b, n) { show(b, n === q.ans && n < S.choice.opts.length); }); refreshRaycasters(); }
  showRowBtns(false); updatePower();
  var qs = 'type=' + L.type + (q.sub ? '-' + q.sub : '');
  ['A', 'r', 'N', 'X', 'c', 'pA', 'rA', 'pB', 'rB', 'S'].forEach(function (k) { if (q[k] !== undefined) qs += ';' + k + '=' + q[k]; });
  if (q.tags) qs += ';tags=' + q.tags.map(function (t) { return t.A + '-' + t.r + '-' + fmtN(t.shown); }).join(',');
  qs += ';ans=' + q.ans + ';budget=' + S.budget + (S.timeouts ? ';timeouts=' + S.timeouts : '');
  Logger.add({
    ep: CFG.EP, level: S.li + 1, goal_code: CFG.GOAL_CODE, question: qs,
    answer: S.lastAnswer, correct: correct, attempts: S.attempts, hints_used: S.hints, answers: S.answers.join('|'),
    time_sec: Math.round((performance.now() - S.t0) / 1000), exp: gain
  });
}

function hideChoices() { Assess.opts.forEach(function (b) { show(b, false); }); if (S.choice) { Assess.hidePanel(); UI.portal.object3D.visible = true; } S.choice = null; refreshRaycasters(); }
function onNext() {
  if (S.mode !== 'explain') return;
  hideChoices();
  if (S.li === 2) {
    Music.play('m3_break');
    return playDialog(BREAK, function () {
      refreshMsg('งบเหลือ ' + thb(S.budget) + ' เหรียญ · ยังต้องจ่ายอีก ' + thb(S.plan.need) + ' เหรียญ');
      Music.play('m10_market'); playDialog(MONEY, function () { startLevel(3); });
    });
  }
  if (S.li === 3) return playDialog(AFTER4, function () { startLevel(4); });
  if (S.li === 4) { Music.play('m4_puzzle_b'); labAlarm(true); return playDialog(ALARM, function () { startLevel(5); }); }
  if (S.li < LEVELS.length - 1) return startLevel(S.li + 1);
  var passed = S.results.filter(function (r) { return r && r.correct; }).length;
  labAlarm(false);
  if (passed >= CFG.PASS_LEVELS) decodeDone(function () { playDialog(OUTRO, showResult); });
  else showResult();
}
// ซื้อครบ: ตารางเรืองแสงไล่จากล่างขึ้นบน
function decodeDone(then) {
  S.mode = 'opening'; setAnswerUI('none'); showRowBtns(false); show(UI.btnHint, false); refreshRaycasters();
  setText(UI.question, 'ซื้อของครบทุกอย่างแล้ว!\nเหลือเงิน ' + thb(S.budget) + ' เหรียญ' + (S.budget % 10 === 0 ? ' คิดเป็น ' + (S.budget / 10) + '% ของงบเริ่มต้น' : ''), { border: C.mint });
  S.cells.fill(0); paintAll();
  var r = 9;
  var iv = setInterval(function () {
    for (var c = 0; c < 10; c++) { S.cells[r * 10 + c] = 1; paintCell(r * 10 + c); popCell(r * 10 + c); }
    Sound.tone(392 + (9 - r) * 70, 0.12, 'triangle', 0.08); haptic(0.25, 25);
    r--;
    if (r < 0) {
      clearInterval(iv);
      shockwave(hexOf(C.cyan)); setTimeout(function () { shockwave(hexOf(C.pink)); }, 250);
      Sound.open(); haptic(0.7, 300); flashScreen('#E8FDFF', 0.9);
      labAlarm(false); refreshMsg();
      setTimeout(function () { castTo('stage'); then(); }, 1300);
    }
  }, 110);
}

function showResult() {
  S.mode = 'result';
  var passed = S.results.filter(function (r) { return r && r.correct; }).length, ok = passed >= CFG.PASS_LEVELS;
  S.cells.fill(ok ? 1 : 0); paintAll(true);
  setAnswerUI('none'); showRowBtns(false); labAlarm(false); labDark(false); hideChoices();
  Music.play(ok ? 'm6_result' : 'm3_break');
  var msg = ok
    ? 'ผ่าน EP05! (' + passed + '/6 ร้าน)\nได้การ์ดเบาะแส 5: "' + CFG.CLUE + '%"\nมาตรวัดสมดุลดาว ' + (S.balance || 0) + '% → ' + Math.max(S.balance || 0, CFG.BALANCE) + '%'
    : 'ผ่าน ' + passed + '/6 ร้าน (ต้องผ่าน ' + CFG.PASS_LEVELS + ' ร้าน)\nลองอีกครั้งนะ นักช้อป!';
  setText(UI.question, msg, { border: ok ? C.mint : C.orange });
  say(ok ? 'เก่งมาก! เจอกันใน EP06' : 'ฝึกอีกรอบ เดี๋ยวก็ผ่าน!');
  if (ok) { castCheer(); Sound.good(); burst(new THREE.Vector3(0, 1.15, -1.95), hexOf(C.cyan)); shockwave(hexOf(C.cyan)); setTimeout(function () { shockwave(hexOf(C.pink)); }, 350); }
  Progress.save(passed, ok);
  if (ok) countBalanceTo(CFG.BALANCE);
  Logger.add({ ep: CFG.EP, level: 'END', goal_code: CFG.GOAL_CODE, question: 'passed=' + passed + '/6',
    answer: ok ? 'CLUE5=' + CFG.CLUE : '', correct: ok, attempts: '', hints_used: '', time_sec: '', exp: S.exp });
  if (Assess.postPending()) {
    // ครั้งแรกที่เล่นจบ: ติ๊กภารกิจ → แบบทดสอบหลังเรียน → บรีฟผล แล้วค่อยมีปุ่มเล่นอีกครั้ง
    UI.btnNext._onClick = function () { Assess.after(function () { showReplay(ok); }); };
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
  Assess.hidePanel(); stopTimer(); labAlarm(false); labDark(false);
  UI.btnNext._onClick = onNext; setText(UI.btnNext, 'ถัดไป ▶');
  S.results = []; S.plan = null; S.exp = Progress.baseExp(); S.li = -1; refreshStatus(); startLevel(0);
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
  setText(UI.question, 'ภารกิจกู้จักรวาลร้อยละ\nEP05 ตลาดไซเบอร์ลดกระหน่ำ');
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
        Music.play('m10_market', 3);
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
