/* STEAM QUEST EP01 · game.js — ด่าน โจทย์ คำใบ้ EXP บทพูด และการควบคุม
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
  if (Story.scene === 'room') updateRoom(t, dt, Story.power); else updatePlanet(t, dt);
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
  var portal = ent(world, { position: PORTAL.x + ' ' + PORTAL.y + ' ' + PORTAL.z });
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
  UI.display = textEnt(right, '0 0.48 0', { text: 'คำตอบ: _ %', width: 0.66, height: 0.15, size: 0.056, border: C.mint });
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
// ตาม Story Line: ไลราและไคพบประตูโบราณในห้องเก็บของโรงเรียน เพอร์ซี่ตื่นจากการปิดเครื่อง → ไขประตูที่นี่ → ทะลุไปดาวร้อยละ
var INTRO = [
  ['ไลรา', 'ห้องเก็บของโรงเรียน... มีประตูเก่าที่เราไม่เคยเห็นมาก่อนด้วย'],
  ['ไค', 'มีช่องคริสตัลเต็มเลย นับได้ 10 แถว แถวละ 10 ช่อง ร้อยช่องพอดี!'],
  ['ไค', 'ลองแตะดูสิ... เฮ้ย! มันสว่างขึ้นแล้ว!', 'touch'],
  ['เพอร์ซี่', 'ระบบ... เริ่มทำงาน... ปิ๊บ!', 'boot'],
  ['ไลรา', 'หุ่นยนต์ตัวนี้... ตื่นขึ้นมาพร้อมกับประตูเลย!'],
  ['เพอร์ซี่', 'ฉันชื่อเพอร์ซี่ นี่คือประตูมิติ ทางไปดาวร้อยละ! จะเปิดได้เมื่อจุดไฟคริสตัลให้ตรงรหัสเท่านั้น'],
  ['ไค', 'กดมั่ว ๆ ไปเลยได้ไหมเนี่ย?'],
  ['ไลรา', 'ไม่ได้หรอกไค ประตูนี้ต้องการตัวเลขที่พอดี'],
  ['เพอร์ซี่', 'ผู้พิทักษ์ร้อยละ ช่วยเราด้วยนะ! ฝึกใช้มือกันก่อน']
];
var OUTRO = [
  ['เพอร์ซี่', 'รหัสหลัก 35% ยืนยันแล้ว! ประตูเปิด... ต้อนรับสู่ดาวร้อยละ...'],
  ['ไค', 'เฮ้ย! ชุดเราเปลี่ยนเป็นชุดอวกาศด้วย มีตรา % ที่หน้าอกด้วยนะ!'],
  ['ไลรา', 'ดาวทั้งดวงมืดสลัว... ผลึกแตกกระจายไปทั่วเลย'],
  ['เพอร์ซี่', '...ซีโร่...', 'zero'],
  ['ไค', 'เพอร์ซี่ เมื่อกี้พูดว่าอะไรนะ?'],
  ['เพอร์ซี่', 'เอ๊ะ ฉันเมื่อกี้พูดอะไรนะ?'],
  ['ไลรา', 'ทำไมดวงตาของเพอร์ซี่เป็นเลข 0 ล่ะ...']
];
var BREAK = [
  ['เพอร์ซี่', 'พักก่อน! ถอดแว่นแล้วคุยกับครูและเพื่อน\nคำถาม: ทำไม 1 แถวจึงเท่ากับ 10%?'],
  ['เพอร์ซี่', 'คำถาม: ช่องที่ "ไม่ติดไฟ" หาได้กี่วิธี?\nเมื่อครูบอกให้ไปต่อ แตะ "ถัดไป"']
];
INTRO.vkey = 'intro'; BREAK.vkey = 'break'; OUTRO.vkey = 'outro';   // ชื่อชุดไฟล์เสียงพากย์ (assets/voice/dlg)
var CHAR_COLOR = { 'ไลรา': C.pink, 'ไค': C.cyan, 'เพอร์ซี่': C.mint };

// ---------- ตัวละครในฉาก (ไลรา/ไค): ตำแหน่ง ผู้พูด ท่าทาง ----------
var Cast = { list: [], where: 'stage', speaker: '' };
var CAST_HEIGHT = 1.32;   // ความสูงที่เห็นในฉาก (เมตร) เกมสเกลโมเดลให้สูงเท่านี้เสมอ ไม่ว่าโมเดลจะสร้างมาขนาดใด
var CAST_POS = {
  stage: { lyra: [-1.12, -1.5], kai: [1.12, -1.5] },   // ยืนขนาบตาราง 100 ช่อง (กล่องบทพูดอยู่ใต้ตาราง)
  side:  { lyra: [-2.2, -1.6], kai: [2.2, -1.6] }   // ตอนเล่นด่าน ยืนเชียร์ด้านข้างหน้าลัง (ไม่ถูกลังบัง) นอกแผง ไม่บังข้อความ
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
  castTo('stage', true); castOutfit('casual');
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

// ---------- ฉาก: ห้องเก็บของ (ทั้งตอน) ↔ ดาวร้อยละ (หลังประตูเปิด) ----------
var Story = { scene: 'room', power: 0, powerTarget: 0 };
function setScene(name) {
  Story.scene = name; SQ.scene = name;
  if (Room.group) Room.group.visible = name === 'room';
  if (Planet.group) Planet.group.visible = name === 'planet';
  starsVisible();
  castOutfit(name === 'planet' ? 'space' : 'casual');   // ทะลุประตูมิติแล้ว ชุดเปลี่ยนเป็นชุดผู้พิทักษ์อวกาศ
  applyLayout();
}
function starsVisible() {
  var on = Story.scene === 'planet';
  Env.stars.concat(Env.nebula).forEach(function (o) { o.visible = on; });
  if (Env.dust) Env.dust.visible = on;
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
var LEVELS = [
  // ชุดใหม่ (ธ.ค. 2569): ช่วงตัวเลขใหม่ และด่าน 2 สุ่มทุกครั้ง (เดิมเป็น 35 คงที่) · รหัสหลัก 35% ยังเป็นเนื้อเรื่องตอนจบเหมือนเดิม
  { type: 'read', diff: 'ง่าย', gen: function () { var k = randInt(6, 9); return { N: k * 10 }; } },
  { type: 'light', diff: 'ง่าย', gen: function () { var n; do { n = randInt(21, 89); } while (n % 10 === 0 || n === 35 || Math.floor(n / 10) === n % 10); return { N: n }; } },
  { type: 'read', diff: 'กลาง', gen: function () { var n; do { n = randInt(12, 98); } while (n % 10 === 0 || n === 35 || Math.floor(n / 10) === n % 10); return { N: n }; } },
  { type: 'complement', diff: 'กลาง', gen: function () { var n; do { n = randInt(13, 88); } while (n % 10 === 0 || n === 50); return { N: n }; } },
  { type: 'two', diff: 'ยาก', gen: function () { var a, b; do { a = randInt(11, 45); b = randInt(12, 48); } while (a + b > 92 || a + b < 40 || a === b || a % 10 === 0 || b % 10 === 0); return { a: a, b: b }; } },
  { type: 'boss', diff: 'ยาก', gen: function () { return { hole: randInt(0, 99) }; } }
];

var S = {
  sid: 'TRIAL', hs: '', trial: true, mode: 'idle', li: -1, q: null, cells: new Array(100).fill(0),
  input: '', attempts: 0, hints: 0, phase: 1, t0: 0, results: [], exp: 0, dialog: [], di: 0, afterDialog: null, lastAnswer: ''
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

function answerOf(q, type) {
  if (type === 'read') return q.N;
  if (type === 'light') return q.N;
  if (type === 'complement') return 100 - q.N;
  if (type === 'two') return 100 - q.a - q.b;
  return 1;
}
function promptOf(type, q) {
  if (type === 'read') return 'ประตูมี 100 ช่อง\nช่องที่ติดไฟคิดเป็นร้อยละเท่าไร?';
  if (type === 'light') return 'ชาร์จพลังประตู: จุดไฟให้ได้ ร้อยละ ' + q.N + '\nแล้วกด "ตกลง" (แตะ "แถว" เปิดทั้งแถวได้)';
  if (type === 'complement') return 'ช่องที่ "ไม่ติดไฟ" คิดเป็นร้อยละเท่าไร?';
  if (type === 'two') return COLOR1 + ' ' + q.a + ' ช่อง  ' + COLOR2 + ' ' + q.b + ' ช่อง\nช่องว่างคิดเป็นร้อยละเท่าไร?';
  return S.phase === 1 ? 'บอส! ประตูเปิดได้ 99% แล้วติด\nหาช่องที่ยังดับอยู่ แล้วแตะมัน' : 'ช่องสุดท้ายนี้คิดเป็นร้อยละเท่าไรของประตู?';
}
function explainOf(type, q) {
  var a = answerOf(q, type);
  if (type === 'read') return 'ติดไฟ ' + q.N + ' ช่องจาก 100 ช่อง จึงเป็น ' + q.N + '%';
  if (type === 'light') return 'ร้อยละ ' + q.N + ' คือ ' + q.N + ' ช่องจาก 100 ช่อง\n(' + Math.floor(q.N / 10) + ' แถวเต็ม กับอีก ' + (q.N % 10) + ' ช่อง)';
  if (type === 'complement') return 'ช่องที่ไม่ติดไฟ: 100 − ' + q.N + ' = ' + a + ' ช่อง\nจึงคิดเป็น ' + a + '%';
  if (type === 'two') return 'ช่องว่าง: 100 − ' + q.a + ' − ' + q.b + ' = ' + a + ' ช่อง\nจึงคิดเป็น ' + a + '%';
  return '1 ช่องจาก 100 ช่อง คือ 1%';
}
function hintOf(level, type, q) {
  if (level === 1) return 'ประตูนี้มีทั้งหมด 100 ช่องนะ';
  if (level === 2) return '1 แถวมี 10 ช่อง คิดเป็น 10%\nลองนับทีละแถวดู';
  if (type === 'read') return Math.floor(q.N / 10) + ' แถวเต็ม มี ' + Math.floor(q.N / 10) * 10 + ' ช่อง\nแล้วนับช่องที่เหลือ';
  if (type === 'light') return Math.floor(q.N / 10) + ' แถวเต็ม กับอีก ' + (q.N % 10) + ' ช่อง';
  if (type === 'complement') return 'คิดแบบนี้: 100 − (จำนวนช่องที่ติดไฟ) = ?';
  if (type === 'two') return '100 − ' + q.a + ' − ' + q.b + ' = ?';
  return S.phase === 1 ? 'มองหาช่องสีเข้มเพียงช่องเดียว' : '1 ช่องจาก 100 ช่อง เขียนเป็นร้อยละได้อย่างไร?';
}

function counterLine() {
  var type = S.mode === 'tutorial' ? 'tutorial' : LEVELS[S.li] && LEVELS[S.li].type;
  if (type === 'light' || type === 'tutorial') { var n = litCount(); return 'ติดไฟ ' + n + ' ช่อง จาก 100 ช่อง คิดเป็น ' + n + '%'; }
  if (S.mode === 'explain' && S.q) { var a = answerOf(S.q, LEVELS[S.li].type); return a + ' ช่อง จาก 100 ช่อง คิดเป็น ' + a + '%'; }
  return '? ช่อง จาก 100 ช่อง คิดเป็น ?%';
}
function refreshQuestion(text) {
  S.qText = text || S.qText;
  var head = S.mode === 'tutorial' ? 'ฝึกก่อน' : (S.li >= 0 ? 'ด่าน ' + (S.li + 1) + '/6 · ' + LEVELS[S.li].diff : '');
  setText(UI.question, head + '\n' + S.qText + '\n' + counterLine());
}
function refreshDisplay() { setText(UI.display, 'คำตอบ: ' + (S.input || '_') + ' %'); var e = $('disp2d'); if (e) e.textContent = (S.input || '_') + ' %'; }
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
  show(UI.btnHint, mode === 'keypad' || mode === 'confirm');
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
  if (ln[2] === 'touch') startTouch();
  if (ln[2] === 'boot') { percyBoot(); Story.booted = true; updatePower(); }
  if (ln[2] === 'zero') { Anim.zeroUntil = performance.now() / 1000 + 1.6; percyEyeColor(C.pink); Sound.zero(); haptic(0.8, 300); }
}
function onDialogNext() {
  if (S.mode !== 'dialog') return;
  if (Touch.pending) finishTouch();   // กดข้ามระหว่างไคแตะประตู
  DlgVoice.stop();
  S.di++;
  if (S.di < S.dialog.length) showLine();
  else { showDialogUI(false); setSpeaker(''); var f = S.afterDialog; S.afterDialog = null; if (f) f(); }
}

// ---------- การเล่น ----------
function startTutorial() {
  Music.play('m2_puzzle_a');
  S.mode = 'tutorial'; S.cells.fill(0); paintAll(); castTo('side');
  showRowBtns(true); setAnswerUI('confirm');
  refreshQuestion('แตะคริสตัลช่องไหนก็ได้ 3 ช่อง แล้วกด "ตกลง"');
  say(SQ.inXR ? 'ชี้แล้วกดไกปืนเพื่อแตะ หรือแตะ "แถว" เพื่อเปิดทั้งแถว' : 'แตะ/คลิกช่องคริสตัล หรือแตะ "แถว" เพื่อเปิดทั้งแถว');
}
function startLevel(i) {
  S.li = i; S.mode = 'level'; S.phase = 1; S.input = ''; S.attempts = 0; S.hints = 0; S.t0 = performance.now(); S.answers = []; S.hintLevels = [];
  Fps.levelT = 0; Fps.levelN = 0; if (Cast.where !== 'side') castTo('side');
  Music.play(i >= 4 ? 'm4_puzzle_b' : 'm2_puzzle_a');   // ครึ่งหลัง (หลังพัก) เพลงสว่างขึ้น
  var L = LEVELS[i]; S.q = L.gen(); S.cells.fill(0);
  if (L.type === 'read' || L.type === 'complement') fillRowMajor(S.q.N, 1);
  if (L.type === 'two') { fillRowMajor(S.q.a, 1); fillRowMajor(S.q.b, 2, S.q.a); }
  if (L.type === 'boss') { S.cells.fill(1); S.cells[S.q.hole] = 0; }
  paintAll(true);
  showRowBtns(L.type === 'light');
  if (L.type === 'light') setAnswerUI('confirm');
  else if (L.type === 'boss') { setAnswerUI('none'); show(UI.btnHint, true); refreshRaycasters(); }
  else setAnswerUI('keypad');
  refreshDisplay(); refreshQuestion(promptOf(L.type, S.q)); refreshStatus();
  say(['เริ่มกันเลย!', 'ทำได้แน่นอน!', 'ค่อย ๆ นับนะ', 'ระวังคำว่า "ไม่ติดไฟ"', 'สองสีเลย คิดดี ๆ', 'บอสแล้ว! สู้ ๆ'][i]);
}

function onCellClick(e) {
  var i = +e.currentTarget.dataset.idx;
  if (S.mode === 'tutorial' || (S.mode === 'level' && LEVELS[S.li].type === 'light')) {
    S.cells[i] = S.cells[i] ? 0 : 1; paintCell(i); Sound.cell(); haptic(0.2, 20); refreshQuestion(); return;
  }
  if (S.mode === 'level' && LEVELS[S.li].type === 'boss' && S.phase === 1) {
    if (i === S.q.hole) {
      S.phase = 2; S.cells[i] = 2; paintCell(i); Sound.good(); haptic(0.6, 80);
      burst(cellWorldPos(i), hexOf(C.pink)); shockwave(hexOf(C.pink));
      setAnswerUI('keypad'); refreshQuestion(promptOf('boss', S.q)); say('เจอแล้ว! ตอนนี้บอกว่าเป็นกี่เปอร์เซ็นต์');
    } else { Sound.bad(); haptic(0.5, 60); }
  }
}
function cellWorldPos(i) { var v = new THREE.Vector3(); cellEls[i].object3D.getWorldPosition(v); return v; }
function toggleRow(r) {
  if (!(S.mode === 'tutorial' || (S.mode === 'level' && LEVELS[S.li].type === 'light'))) return;
  var full = true; for (var c = 0; c < 10; c++) if (!S.cells[r * 10 + c]) full = false;
  for (c = 0; c < 10; c++) { S.cells[r * 10 + c] = full ? 0 : 1; paintCell(r * 10 + c); }
  refreshQuestion();
}

function onKey(k) {
  if (k === 'ตกลง') return onConfirm();
  if (S.mode !== 'level') return;
  if (k === 'ลบ') S.input = S.input.slice(0, -1);
  else if (S.input.length < 3) { var v = (S.input + k).replace(/^0+(?=\d)/, ''); if (+v <= 100) S.input = v; }
  refreshDisplay();
}

function onConfirm() {
  if (S.mode === 'tutorial') {
    if (litCount() >= 3) {
      Sound.good(); burst(new THREE.Vector3(0, 1.15, -2), 0x3CFFA0); say('เยี่ยม! พร้อมแล้ว'); castCheer();
      S.mode = 'transition'; S.cells.fill(0); paintAll(); setTimeout(function () { startLevel(0); }, 900);
    } else { Sound.bad(); say('แตะเพิ่มอีกนิด ให้ครบ 3 ช่อง'); }
    return;
  }
  if (S.mode !== 'level') return;
  var L = LEVELS[S.li], ans = answerOf(S.q, L.type), given;
  if (L.type === 'light') given = litCount();
  else { if (S.input === '') { say('ใส่ตัวเลขก่อนนะ'); return; } given = +S.input; }
  S.attempts++; S.lastAnswer = String(given); S.answers.push(String(given));
  if (given === ans) return finishLevel(true);
  Sound.bad(); haptic(0.6, 120);
  if (S.attempts >= CFG.MAX_ATTEMPTS) return finishLevel(false);
  showHint(Math.max(S.hints, 1)); S.input = ''; refreshDisplay();
}

function onHint() {
  if (S.mode !== 'level' && S.mode !== 'tutorial') return;
  if (S.mode === 'tutorial') { say('แตะช่องคริสตัลตรงประตู 3 ช่อง'); return; }
  S.hints = Math.min(3, S.hints + 1); S.hintLevels.push(S.hints); showHint(S.hints);
}
function showHint(level) {
  var L = LEVELS[S.li];
  say(hintOf(level, L.type, S.q));
  if (level >= 2 && L.type !== 'boss') {
    Anim.flashRows = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]; Anim.flashUntil = performance.now() / 1000 + 2;
  }
}

function finishLevel(correct) {
  var L = LEVELS[S.li], gain = 0;
  if (correct) gain = S.hints > 0 ? 10 : (S.attempts === 1 ? 30 : 20);
  S.exp += gain;
  S.results[S.li] = { correct: correct, attempts: S.attempts, hints: S.hints, exp: gain };
  S.mode = 'explain';
  if (correct) {
    Sound.good(); haptic(0.7, 100); burst(new THREE.Vector3(0, 1.15, -1.95), 0x3CFFA0); shockwave(0x3CFFA0);
    say('ถูกต้อง! +' + gain + ' EXP'); castCheer();
  } else { say('ไม่เป็นไร ดูคำอธิบายแล้วไปต่อกัน'); castEncourage(); }
  refreshQuestion((correct ? 'ถูกต้อง! ' : 'เฉลย: ') + explainOf(L.type, S.q));
  refreshStatus(); setAnswerUI('next'); showRowBtns(false); updatePower();
  Logger.add({
    ep: CFG.EP, level: S.li + 1, goal_code: CFG.GOAL_CODE,
    question: 'type=' + L.type + ';' + Object.keys(S.q).map(function (k) { return k + '=' + S.q[k]; }).join(';'),
    answer: S.lastAnswer, correct: correct, attempts: S.attempts, hints_used: S.hints, answers: S.answers.join('|'),
    time_sec: Math.round((performance.now() - S.t0) / 1000), exp: gain
  });
}

function onNext() {
  if (S.mode !== 'explain') return;
  if (S.li === 3) { Music.play('m3_break'); return playDialog(BREAK, function () { startLevel(4); }); }
  if (S.li < LEVELS.length - 1) return startLevel(S.li + 1);
  var passed = S.results.filter(function (r) { return r && r.correct; }).length;
  if (passed >= CFG.PASS_LEVELS) gateOpen(function () { playDialog(OUTRO, showResult); });
  else showResult();
}
// ฉากประตูเปิด: ไล่จุดไฟทีละแถว คลื่นแสง แล้วแสงวาบเต็มสายตา
function gateOpen(then) {
  S.mode = 'opening'; setAnswerUI('none'); showRowBtns(false); show(UI.btnHint, false); refreshRaycasters();
  setText(UI.question, 'กำลังยืนยันรหัสหลัก 35%...\nประตูกำลังเปิด', { border: C.mint });
  var r = 9;
  var iv = setInterval(function () {
    for (var c = 0; c < 10; c++) { S.cells[r * 10 + c] = 1; paintCell(r * 10 + c); popCell(r * 10 + c); }
    Sound.tone(392 + (9 - r) * 70, 0.12, 'triangle', 0.08); haptic(0.25, 25);
    r--;
    if (r < 0) {
      clearInterval(iv);
      shockwave(hexOf(C.cyan)); setTimeout(function () { shockwave(hexOf(C.pink)); }, 250);
      burst(new THREE.Vector3(PORTAL.x, PORTAL.y, PORTAL.z + 0.1), hexOf(C.cyan));
      Sound.open(); haptic(0.9, 500);
      setTimeout(function () { flashScreen('#FFFFFF', 1.3); }, 500);
      Story.powerTarget = 1;
      // แสงวาบสว่างที่สุด → ทะลุประตูไปดาวร้อยละ
      setTimeout(function () { setScene('planet'); Music.play('m5_planet', 3); castTo('stage', true); Sound.warp(); say('ถึงแล้ว... ดาวร้อยละ'); setText(UI.question, 'ดาวร้อยละ\nมาตรวัดสมดุลดาว 0%', { border: C.mint }); then(); }, 1150);
    }
  }, 110);
}

function showResult() {
  S.mode = 'result';
  var passed = S.results.filter(function (r) { return r && r.correct; }).length, ok = passed >= CFG.PASS_LEVELS;
  S.cells.fill(ok ? 1 : 0); paintAll(true);
  setAnswerUI('none'); showRowBtns(false);
  Music.play(ok ? 'm6_result' : 'm3_break');
  var msg = ok
    ? 'ผ่าน EP01! (' + passed + '/6 ด่าน)\nได้การ์ดเบาะแส 1: "รหัสหลักประตู 35%"\nมาตรวัดสมดุลดาว ' + (S.balance || 0) + '% → 5%'
    : 'ผ่าน ' + passed + '/6 ด่าน (ต้องผ่าน ' + CFG.PASS_LEVELS + ' ด่าน)\nลองอีกครั้งนะ ผู้พิทักษ์!';
  setText(UI.question, msg, { border: ok ? C.mint : C.orange });
  say(ok ? 'เก่งมาก! เจอกันใน EP02' : 'ฝึกอีกรอบ เดี๋ยวก็ผ่าน!');
  if (ok) { castCheer(); Sound.good(); burst(new THREE.Vector3(0, 1.15, -1.95), hexOf(C.cyan)); shockwave(hexOf(C.cyan)); setTimeout(function () { shockwave(hexOf(C.pink)); }, 350); }
  Progress.save(passed, ok);
  if (ok) countBalanceTo(5);
  Logger.add({ ep: CFG.EP, level: 'END', goal_code: CFG.GOAL_CODE, question: 'passed=' + passed + '/6',
    answer: ok ? 'CLUE1=35' : '', correct: ok, attempts: '', hints_used: '', time_sec: '', exp: S.exp });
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
  Assess.hidePanel();
  UI.btnNext._onClick = onNext; setText(UI.btnNext, 'ถัดไป ▶');
  if (Story.scene !== 'room') { flashScreen('#E8FDFF', 0.8); setScene('room'); }
  S.results = []; S.exp = Progress.baseExp(); S.li = -1; Story.powerTarget = 0.2; Story.power = 0.2; refreshStatus(); startLevel(0);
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

SQ.debug = { S: S, answerOf: answerOf, LEVELS: LEVELS };   // ใช้ในชุดทดสอบอัตโนมัติ

// ---------- เริ่มต้น ----------
function onSceneReady(fn) { var sc = $('scene'); if (sc.hasLoaded) fn(); else sc.addEventListener('loaded', fn); }

function setupWorld() {
  var world = $('world'); SQ.world = world;
  $('scene').setAttribute('background', 'color', C.bg);
  buildRoom(world.object3D); buildPlanet(world.object3D); buildSpacePortal(world.object3D);
  buildStars(); buildUI(world); buildCast(world);
  buildCinematic(world.object3D); csBuildUI(world); Assess.buildUI(world);
  paintAll(); setAnswerUI('none'); showRowBtns(false); showDialogUI(false);
  percyEyeColor('#141C44');
  Env.fade = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, side: THREE.BackSide, depthTest: false, depthWrite: false }));
  Env.fade.renderOrder = 999; Env.fade.visible = false; $('camera').object3D.add(Env.fade);
  setText(UI.question, 'ภารกิจกู้จักรวาลร้อยละ\nEP01 ประตูมิติร้อยช่อง');
  setScene('room');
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
        Music.play('m1_room', 3);
        // บทเปิด → แบบทดสอบก่อนเรียน → บรีฟภารกิจ → ด่านฝึก
        playDialog(INTRO, function () { Assess.pre(function () { Assess.brief(startTutorial); }); });
      });   // คัตซีนเปิด "คืนผลึกแตก" → บทเปิดในห้องเก็บของ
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
