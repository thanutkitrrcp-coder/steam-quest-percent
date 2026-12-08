/* STEAM QUEST EP01 · core.js — ค่ากลาง สี ขนาดประตู และเครื่องมือวาดภาพที่ทุกไฟล์ใช้ร่วม
 * ผู้ดูแล: Claude (โครงสร้าง) · ห้ามเปลี่ยนชื่อฟังก์ชันหรือค่าคงที่ที่ไฟล์อื่นใช้
 */
'use strict';

var THREE = AFRAME.THREE;
var CFG = window.SQ_CONFIG;

// ---------- สีและค่าคงที่ ----------
var C = { bg: '#070C1F', panel: 'rgba(12,24,62,0.58)', cyan: '#00E5FF', pink: '#FF4BB4', mint: '#3CFFA0',
  orange: '#FF6B4A', text: '#F0FAFF', off: '#142048', dim: '#9FB3E8' };
var FONT = "'Prompt','Noto Sans Thai',sans-serif";
var THEME = CFG.THEME || 'deck';
if (THEME === 'workshop') THEME = 'deck';   // v1.4.0: ธีม workshop ถูกรวมเข้ากับ deck
var COLOR1 = 'สีฟ้า', COLOR2 = 'สีชมพู';
function hexOf(c) { return parseInt(c.replace('#', ''), 16); }

var QUALITY_ORDER = ['LOW', 'MEDIUM', 'HIGH', 'ULTRA'];
var QP = {
  LOW:    { pr: 1.0,  xr: 0.8, fov: 1,   stars: 180,  particles: 8,  ppm: 400 },
  MEDIUM: { pr: 2.0,  xr: 1.0, fov: 1,   stars: 420,  particles: 18, ppm: 560 },
  HIGH:   { pr: 2.0,  xr: 1.2, fov: 0.5, stars: 650,  particles: 24, ppm: 640 },
  ULTRA:  { pr: 2.5,  xr: 1.4, fov: 0,   stars: 1200, particles: 40, ppm: 768 }
};
var QNAME = { LOW: 'ต่ำ', MEDIUM: 'กลาง', HIGH: 'สูง', ULTRA: 'สูงสุด' };

var SQ = window.SQ = {
  quality: 'MEDIUM', autoQuality: true, inXR: false, sound: true, music: true, fontsReady: false,
  texts: new Set(), particles: [], world: null
};

function randInt(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function $(id) { return document.getElementById(id); }
function toast(msg) {
  var t = $('toast'); t.textContent = msg; t.style.display = 'block';
  clearTimeout(toast._t); toast._t = setTimeout(function () { t.style.display = 'none'; }, 2500);
}

// ---------- ตัวอักษรไทยบน canvas ----------
var segmenter = (window.Intl && Intl.Segmenter) ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
function splitWords(s) {
  if (segmenter) return Array.from(segmenter.segment(s), function (x) { return x.segment; });
  return Array.from(s);
}
function wrapLines(ctx, text, maxW) {
  var out = [];
  String(text).split('\n').forEach(function (para) {
    var words = splitWords(para), line = '';
    words.forEach(function (w) {
      var test = line + w;
      if (ctx.measureText(test).width > maxW && line) { out.push(line.replace(/\s+$/, '')); line = w.replace(/^\s+/, ''); }
      else line = test;
    });
    out.push(line);
  });
  return out;
}
function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}


function rgba(hex, a) {
  var n = parseInt(hex.replace('#', ''), 16);
  return 'rgba(' + (n >> 16 & 255) + ',' + (n >> 8 & 255) + ',' + (n & 255) + ',' + a + ')';
}

function ent(parent, attrs) {
  var e = document.createElement('a-entity');
  Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
  parent.appendChild(e); return e;
}

// วัดเฟรมเรต
var Fps = { t: 0, n: 0, lastCheck: 0, levelT: 0, levelN: 0, warm: 8000 };
function levelFps() { return Fps.levelT ? Math.round(Fps.levelN / (Fps.levelT / 1000)) : 0; }

// ---------- ฉาก ----------
var Env = { stars: [], nebula: [], dust: null, pulse: null, beacons: [], ringA: null, ringB: null,
  arc: null, arcPct: 0, arcTarget: 0, shocks: [], glow: null, glowColor: new THREE.Color(0x00E5FF) };
var texCache = {};
function qi() { return QUALITY_ORDER.indexOf(SQ.quality); }
function canvasTex(key, w, h, draw) {
  if (key && texCache[key]) return texCache[key];
  var cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
  var t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace;
  if (key) texCache[key] = t; return t;
}
function dotTex() {
  return canvasTex('dot', 64, 64, function (c) {
    var g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
  });
}
function glowTex(color, key) {
  return canvasTex('glow' + key, 256, 256, function (c) {
    var g = c.createRadialGradient(128, 128, 4, 128, 128, 128);
    g.addColorStop(0, color); g.addColorStop(0.45, color.replace(/[\d.]+\)$/, '0.14)')); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
  });
}
function matcap(base, rim, key) {
  return canvasTex('mc' + key, 128, 128, function (c) {
    c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128);
    var g = c.createRadialGradient(46, 40, 4, 64, 64, 64);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, base); g.addColorStop(0.8, '#0A1030'); g.addColorStop(1, rim);
    c.fillStyle = g; c.beginPath(); c.arc(64, 64, 64, 0, Math.PI * 2); c.fill();
  });
}
function nebulaTex(r, g2, b, key) {
  return canvasTex('neb' + key, 256, 256, function (c) {
    for (var i = 0; i < 28; i++) {
      var x = 128 + (Math.random() - 0.5) * 140, y = 128 + (Math.random() - 0.5) * 90, rad = 32 + Math.random() * 72;
      var g = c.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(' + r + ',' + g2 + ',' + b + ',0.12)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    }
  });
}
function disposeObj(o) { if (!o) return; SQ.world.object3D.remove(o); if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); }

// ---------- เครื่องมือวาดรูปทรงและรวมเรขาคณิต ----------
function chamfer(ctx, x, y, w, h, c) {
  ctx.beginPath();
  ctx.moveTo(x + c, y); ctx.lineTo(x + w - c, y); ctx.lineTo(x + w, y + c); ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h); ctx.lineTo(x + c, y + h); ctx.lineTo(x, y + h - c); ctx.lineTo(x, y + c); ctx.closePath();
}

// ================= ธีม Observation Deck (ห้องสังเกตการณ์บนยานอวกาศ) =================
function mergeGeos(items) {
  var pos = [], nor = [], uv = [];
  items.forEach(function (it) {
    var g = it.geo.index ? it.geo.toNonIndexed() : it.geo;
    g.applyMatrix4(it.m);
    pos.push.apply(pos, g.attributes.position.array); nor.push.apply(nor, g.attributes.normal.array);
    if (g.attributes.uv) uv.push.apply(uv, g.attributes.uv.array);
  });
  var out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (uv.length) out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}
function mtx(x, y, z, ry, rx) {
  var m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, 0));
  return m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
}
function boxAt(list, w, h, d, lx, ly, lz, base) {
  var g = new THREE.BoxGeometry(w, h, d), m = new THREE.Matrix4().makeTranslation(lx, ly, lz);
  list.push({ geo: g, m: base.clone().multiply(m) });
}


var CELL = 0.128, PITCH = 0.142, PORTAL = { x: 0, y: 1.12, z: -2.18 };

// รวมเรขาคณิตหลายชิ้นพร้อม "สีต่อจุด" เป็นเมชเดียว (1 draw call) ใช้กับตัวละครและของประกอบฉาก
// items: [{ geo, m: Matrix4, color: '#RRGGBB' }]
function mergeColored(items) {
  var pos = [], nor = [], col = [], c = new THREE.Color();
  items.forEach(function (it) {
    var g = it.geo.index ? it.geo.toNonIndexed() : it.geo.clone();
    g.applyMatrix4(it.m); c.set(it.color);
    var p = g.attributes.position.array, n = g.attributes.normal.array;
    for (var i = 0; i < p.length; i += 3) { pos.push(p[i], p[i + 1], p[i + 2]); nor.push(n[i], n[i + 1], n[i + 2]); col.push(c.r, c.g, c.b); }
    g.dispose(); it.geo.dispose();
  });
  var out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return out;
}
// ตัวช่วยใส่ชิ้นส่วนลงรายการ: part(list, geo, '#สี', x,y,z, rx,ry,rz, sx,sy,sz)
function part(list, geo, color, x, y, z, rx, ry, rz, sx, sy, sz) {
  var m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
  m.compose(new THREE.Vector3(x || 0, y || 0, z || 0), q, new THREE.Vector3(sx || 1, sy || 1, sz || 1));
  list.push({ geo: geo, m: m, color: color });
}
// วัสดุกลางสำหรับเมชสีต่อจุด: matcap สีเทาอ่อน + ขอบฟ้าเรือง (ใช้ร่วมกันทั้งตัวละครและของในห้อง)
var _toonMat = null;
function toonMat() {
  if (_toonMat) return _toonMat;
  var tex = canvasTex('mcToon', 128, 128, function (c) {
    c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128);
    var g = c.createRadialGradient(50, 44, 4, 64, 64, 64);
    g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.35, '#F2F4FA'); g.addColorStop(0.7, '#C4CAD8'); g.addColorStop(0.92, '#8A93AE'); g.addColorStop(1, '#9FEFFF');
    c.fillStyle = g; c.beginPath(); c.arc(64, 64, 64, 0, Math.PI * 2); c.fill();
  });
  _toonMat = new THREE.MeshMatcapMaterial({ matcap: tex, vertexColors: true });
  return _toonMat;
}
