/* STEAM QUEST · figure.js — ตัวละครแบบ "ฟิกเกอร์งานปั้น" v2.0 (ต้นแบบมาตรฐาน: ไลรา)
 * โหลดต่อจาก characters.js แล้วแทนที่ buildCharacter() สำหรับตัวที่ปั้นใหม่ โดยคงสัญญาเดิมกับเกม:
 *   buildCharacter(kind, outfit) → { root, armL, armR, foreL, foreR, legL, legR, head, lids, height, ... }
 * โครงสร้าง:
 *   - Skinned Mesh 1 ชิ้นต่อชุด + กระดูก 9 ท่อน (root, spine, head, armL/R, foreL/R, legL/R)
 *     ข้อต่อไหล่ ศอก สะโพก คอ ผสมน้ำหนัก 2 กระดูก → ไม่มีรอยต่อขาด · 1 วัสดุ = 1 draw call
 *   - วัสดุรับแสงจริง (MeshStandardMaterial) + Normal Map สร้างจากโค้ด (ไหมพรม ยีนส์ ผม หนัง ผ้าชุด)
 *   - หน้า: ตา (โดมมี UV) + คิ้ว/ปาก แบบ Morph Target 9 สีหน้า + เปลือกตาปิดสำหรับกะพริบ
 *   - LOD 5 ระดับ: ultra / high / medium / vr / low (เลือกตามคุณภาพกราฟิกและอุปกรณ์)
 *   - เงาสัมผัสใต้เท้า (แผ่นเงานุ่ม 1 draw call)
 *   - ชั้นแอนิเมชัน: หายใจ ถ่ายน้ำหนัก กะพริบตา และ 13 สถานะผ่าน rig.setState(name)
 * พิกัด: หน้า +z · เท้าแตะพื้น y = 0 · สูง 1.32 m · หัวต่อตัวราว 1:4.4
 * ตั้งค่าที่แก้ได้: FIG_CFG (สี) · FIG_LOD (งบเหลี่ยม) · MAT_DEF (วัสดุ) · FIG_POSES / FIG_EXPR (ท่าทาง สีหน้า)
 */
'use strict';

var FIG_CFG = {
  height: 1.32,
  lyra: {
    skin: '#F5D2BE', blush: '#F2A3A0', lip: '#C46C68', iris: '#7A4A2A', irisLight: '#B98250',
    hair: ['#3A231B', '#4E3024', '#6A4332'], hairHi: '#8A5C44', brow: '#3A231B',
    knit: '#D66F7C', knitDark: '#B9586A', tee: '#F7F2EE', star: '#EE7C9A',
    denim: '#56688A', denimLight: '#7D8EAD', belt: '#6E4429', buckle: '#C9A25A', leather: '#87532F', leatherDark: '#6A3F23',
    brass: '#B08A45', lens: '#3E3632', sock: '#F4F1EE', shoe: '#F3EEEA', shoeTrim: '#E77A97', sole: '#E7E1DC',
    accent: '#EE6F96', accentGlow: '#FF7FB0', scrunchie: '#E07A90', mouth: '#9A4644', mouthIn: '#6E2A30'
  },
  kai: null,   // กำหนดด้านล่าง (สืบจากไลรา เปลี่ยนสี)
  suit: { pearl: '#EDE6DF', pearlShade: '#DDD3CB', navy: '#2C3354', gray: '#9097A3', grayDark: '#6C7280', sole: '#3A3F55' }
};

FIG_CFG.kai = Object.assign({}, FIG_CFG.lyra, {
  skin: '#D9A47E', blush: '#D9907C', lip: '#B5685E', hair: ['#2E1D16', '#3E281E', '#56382A'], hairHi: '#76503C', brow: '#2E1D16',
  knit: '#5D6C8C', knitDark: '#4A5873', tee: '#F4F2EE', star: '#29B6D8', denim: '#48484D', denimLight: '#5C5C62',
  shoe: '#2E3A5C', shoeTrim: '#2EC4E6', sole: '#E8E4DE', accent: '#2EC4E6', accentGlow: '#7FE8FF'
});
// งบเหลี่ยมต่อระดับ (ปรับจากผลวัดจริงในรายงาน)
var FIG_LOD = {
  ultra:  { det: 0.9,  head: [52, 40], hairS: 22, hairR: 9,  bangs: 13, tail: 14, back: 7, side: 2, extras: 3, maps: true,  split: true },
  high:   { det: 0.62, head: [40, 30], hairS: 16, hairR: 7,  bangs: 11, tail: 12, back: 5, side: 2, extras: 2, maps: true,  split: true },
  medium: { det: 0.42, head: [28, 22], hairS: 11, hairR: 6,  bangs: 9,  tail: 9,  back: 3, side: 2, extras: 1, maps: true,  split: true },
  vr:     { det: 0.3,  head: [22, 16], hairS: 8,  hairR: 5,  bangs: 8,  tail: 7,  back: 2, side: 1, extras: 1, maps: false, split: false },
  low:    { det: 0.16, head: [14, 10], hairS: 5,  hairR: 3,  bangs: 6,  tail: 4,  back: 0, side: 1, extras: 0, maps: false, split: false }
};

var FIG = (function () {
  var T = THREE, V3 = T.Vector3, LOD = FIG_LOD.ultra, PI2 = Math.PI * 2;
  function setLod(l) { LOD = l; }
  function lod() { return LOD; }
  var D = function (n) { return Math.max(3, Math.round(n * LOD.det)); };

  // ---------- Normal Map สร้างจากโค้ด (ภาพความสูง → normal) ----------
  var nmCache = {};
  function hash(x, y) { var h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return h - Math.floor(h); }
  function vnoise(x, y, p) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, s = function (t) { return t * t * (3 - 2 * t); };
    var a = hash(xi % p, yi % p), b = hash((xi + 1) % p, yi % p), c = hash(xi % p, (yi + 1) % p), d = hash((xi + 1) % p, (yi + 1) % p);
    return a + (b - a) * s(xf) + (c - a) * s(yf) + (a - b - c + d) * s(xf) * s(yf);
  }
  function normalMap(key, N, hfn, strength) {
    if (nmCache[key]) return nmCache[key];
    var h = new Float32Array(N * N), x, y;
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) h[y * N + x] = hfn(x / N, y / N);
    var cv = document.createElement('canvas'); cv.width = cv.height = N;
    var c = cv.getContext('2d'), img = c.createImageData(N, N);
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var l = h[y * N + (x + N - 1) % N], r = h[y * N + (x + 1) % N], u = h[((y + N - 1) % N) * N + x], dd = h[((y + 1) % N) * N + x];
      var nx = (l - r) * strength, ny = (dd - u) * strength, L = Math.sqrt(nx * nx + ny * ny + 1), i = (y * N + x) * 4;
      img.data[i] = (nx / L * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / L * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / L * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
    var t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.NoColorSpace !== undefined) t.colorSpace = T.NoColorSpace;
    nmCache[key] = t; return t;
  }
  var HF = {
    knit: function (x, y) {
      var cx = x * 8, col = cx - Math.floor(cx), off = Math.abs(col - 0.5) * 0.9, v = y * 10 + off; v -= Math.floor(v);
      return Math.sin(Math.PI * Math.min(1, v * 1.25)) * (0.55 + 0.45 * Math.cos(PI2 * cx)) * 0.9 + vnoise(x * 32, y * 32, 32) * 0.1;
    },
    denim: function (x, y) { return 0.5 + 0.35 * Math.sin(PI2 * (x * 24 + y * 24)) + 0.15 * vnoise(x * 64, y * 16, 64); },
    hair: function (x, y) { return 0.5 + 0.22 * Math.sin(PI2 * y * 7 + 1.3) + 0.14 * Math.sin(PI2 * y * 19) + 0.1 * vnoise(x * 4, y * 48, 48) + 0.04 * Math.sin(PI2 * x * 3); },
    leather: function (x, y) { return vnoise(x * 24, y * 24, 24) * 0.7 + vnoise(x * 64, y * 64, 64) * 0.3; },
    weave: function (x, y) { return 0.5 + 0.25 * Math.sin(PI2 * x * 32) * Math.sin(PI2 * y * 32) + 0.1 * vnoise(x * 32, y * 32, 32); },
    skin: function (x, y) { return vnoise(x * 48, y * 48, 48) * 0.6 + vnoise(x * 96, y * 96, 96) * 0.4; }
  };

  // ---------- วัสดุ ----------
  var MAT_DEF = {
    skin:    { rough: 0.58, emissive: '#6A3426', ei: 0.42 },   // emissive อุ่น = แสงลอดผิว (กันหน้าหมองในเงา)
    hair:    { rough: 0.42, nm: 'hair', ns: 0.9, rep: [1, 2] },
    knit:    { rough: 0.97, nm: 'knit', ns: 1.2, rep: [14, 6] },
    denim:   { rough: 0.88, nm: 'denim', ns: 0.7, rep: [6, 4] },
    cloth:   { rough: 0.9, nm: 'weave', ns: 0.25, rep: [8, 8] },
    leather: { rough: 0.5, nm: 'leather', ns: 0.6, rep: [2, 2] },
    metal:   { rough: 0.3, metal: 0.55 },
    suit:    { rough: 0.7, nm: 'weave', ns: 0.35, rep: [10, 10] },
    armor:   { rough: 0.32, metal: 0.05 },
    hard:    { rough: 0.38, metal: 0.15 }
  };
  var LITE = { skin: 'skin', hair: 'hair', knit: 'cloth', denim: 'cloth', cloth: 'cloth', suit: 'cloth', leather: 'hard', metal: 'hard', armor: 'hard' };
  var matCache = {};
  function material(key) {
    var k = LOD.split ? key : LITE[key], ck = k + (LOD.maps ? '+' : '-');
    if (matCache[ck]) return matCache[ck];
    var d = MAT_DEF[k];
    var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: d.rough + (!LOD.maps && k === 'hair' ? 0.14 : 0), metalness: d.metal || 0 });   // ไม่มี normal map → ผมด้านขึ้นเล็กน้อย ไม่ให้ดูเป็นพลาสติก
    if (d.emissive) { m.emissive = new T.Color(d.emissive); m.emissiveIntensity = d.ei; }
    if (LOD.maps && d.nm) {
      var nm = normalMap('fig_nm_' + d.nm, 128, HF[d.nm], d.nm === 'knit' ? 3.2 : 2.2).clone(); nm.needsUpdate = true;
      nm.repeat.set(d.rep[0], d.rep[1]); m.normalMap = nm; m.normalScale = new T.Vector2(d.ns, d.ns);
    }
    m.name = 'fig_' + k + (LOD.maps ? '' : '_lite');
    matCache[ck] = m; return m;
  }

  // ---------- ตัวช่วยเรขาคณิต ----------
  function M(x, y, z, rx, ry, rz, sx, sy, sz) {
    return new T.Matrix4().compose(new V3(x || 0, y || 0, z || 0),
      new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)),
      new V3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
  }
  function add(L, geo, color, mat, m) { if (m) geo.applyMatrix4(m); L.push({ geo: geo, color: color, mat: mat || 'cloth' }); return geo; }
  function lath(prof, segs, phi0, phiLen) {
    var full = phiLen === undefined || phiLen >= PI2 - 1e-6, n = Math.max(full ? 8 : Math.max(3, Math.ceil((phiLen || 1) / PI2 * 8)), D(segs || 28));   // ทรงกลมต้องไม่ต่ำกว่า 8 เหลี่ยม (กันแขนขาเป็นสามเหลี่ยม)
    return new T.LatheGeometry(prof.map(function (p) { return new T.Vector2(Math.max(p[0], 0.0001), p[1]); }), n, phi0 || 0, full ? PI2 : phiLen);
  }
  function ell(rx, ry, rz, w, h) { var g = new T.SphereGeometry(1, D(w || 20), Math.max(3, D(h || 14))); g.scale(rx, ry, rz); return g; }
  function capsule(r, len, w) { return new T.CapsuleGeometry(r, len, Math.max(2, D(4)), D(w || 10)); }
  function deform(g, fn) {
    var p = g.attributes.position, v = new V3();
    for (var i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v, i); p.setXYZ(i, v.x, v.y, v.z); }
    p.needsUpdate = true; g.computeVertexNormals(); return g;
  }
  function vcolor(g, fn) {
    var p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), c = new T.Color(), v = new V3();
    for (var i = 0; i < n; i++) { v.fromBufferAttribute(p, i); fn(v, c, i); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g;
  }
  // กวาดหน้าตัดวงรีไปตามเส้นโค้ง · rad(t) → [กว้าง, หนา] · opt.out = ด้านหนาหันออกจากจุดนี้ · UV: u ตามยาว v รอบหน้าตัด
  function sweep(pts, rad, opt) {
    opt = opt || {};
    var curve = new T.CatmullRomCurve3(pts, false, 'centripetal'), S = opt.fixed ? opt.segs : D(opt.segs || 18), R = opt.fixed ? opt.radial : Math.max(3, D(opt.radial || 8));
    var pos = [], uv = [], idx = [], P = new V3(), Tg = new V3(), N = new V3(), B = new V3(), up = new V3(0, 1, 0), tmp = new V3(), prevN = null;
    for (var i = 0; i <= S; i++) {
      var t = i / S; curve.getPointAt(t, P); curve.getTangentAt(t, Tg).normalize();
      if (opt.out) { B.copy(P).sub(opt.out); B.addScaledVector(Tg, -B.dot(Tg)); if (B.lengthSq() < 1e-8) B.set(0, 0, 1); B.normalize(); N.crossVectors(Tg, B).normalize(); }
      else {
        var ref = opt.up || up; if (Math.abs(Tg.dot(ref)) > 0.95) ref = new V3(1, 0, 0);
        N.crossVectors(ref, Tg).normalize(); if (prevN && N.dot(prevN) < 0) N.negate(); prevN = N.clone(); B.crossVectors(Tg, N).normalize();
      }
      var rr = rad(t);
      for (var j = 0; j <= R; j++) {
        var a = j / R * PI2;
        tmp.copy(P).addScaledVector(N, Math.cos(a) * rr[0]).addScaledVector(B, Math.sin(a) * rr[1]);
        pos.push(tmp.x, tmp.y, tmp.z); uv.push(t, j / R);
      }
    }
    var W = R + 1;
    for (i = 0; i < S; i++) for (var j2 = 0; j2 < R; j2++) { var a0 = i * W + j2, a1 = a0 + 1, b0 = a0 + W, b1 = a1 + W; idx.push(a0, b0, a1, a1, b0, b1); }
    [0, S].forEach(function (ii, k) {
      curve.getPointAt(ii / S, P); var c = pos.length / 3; pos.push(P.x, P.y, P.z); uv.push(ii / S, 0.5);
      for (var j = 0; j < R; j++) { var q0 = ii * W + j, q1 = q0 + 1; if (k === 0) idx.push(c, q0, q1); else idx.push(c, q1, q0); }
    });
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function roundBox(w, h, d, r, seg) {
    var s = Math.max(2, D(seg || 6)), g = new T.BoxGeometry(1, 1, 1, s, s, s), hw = w / 2 - r, hh = h / 2 - r, hd = d / 2 - r;
    return deform(g, function (v) {
      var cx = Math.max(-hw, Math.min(hw, v.x * w)), cy = Math.max(-hh, Math.min(hh, v.y * h)), cz = Math.max(-hd, Math.min(hd, v.z * d));
      var dx = v.x * w - cx, dy = v.y * h - cy, dz = v.z * d - cz, L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      v.set(cx + dx / L * r, cy + dy / L * r, cz + dz / L * r);
    });
  }
  function star(rO, rI, depth) {
    var s = new T.Shape();
    for (var i = 0; i < 10; i++) { var a = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? rI : rO; if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    return new T.ExtrudeGeometry(s, { depth: depth, bevelEnabled: true, bevelThickness: depth * 0.5, bevelSize: depth * 0.6, bevelSegments: 1 });
  }
  function ovalSlab(rx, rz, h, bevel) {
    var s = new T.Shape(); s.absellipse(0, 0, rx, rz, 0, PI2, false, 0);
    var g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: Math.max(1, Math.round(3 * LOD.det)), curveSegments: D(24) });
    g.rotateX(Math.PI / 2); return g;
  }
  function flip(g) { g.setIndex(Array.prototype.slice.call(g.index.array).reverse()); g.computeVertexNormals(); return g; }

  return { M: M, add: add, lath: lath, ell: ell, capsule: capsule, deform: deform, vcolor: vcolor, sweep: sweep, PI2: PI2,
    roundBox: roundBox, star: star, ovalSlab: ovalSlab, flip: flip, material: material, D: D, setLod: setLod, lod: lod, normalMap: normalMap, HF: HF, MAT_DEF: MAT_DEF };
})();

// =====================================================================
//  โครงกระดูกและการรวมเป็น Skinned Mesh
// =====================================================================
var FIG_BONES = ['root', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'legR'];
var FIG_BODY = { spineY: 0.60, headY: 0.985, shoulderX: 0.118, shoulderY: 0.905, elbowDY: -0.178, hipX: 0.052, hipY: 0.60 };
function figBindOffset(part) {
  var B = FIG_BODY;
  switch (part) {
    case 'head': return [0, B.headY, 0];
    case 'armL': return [-B.shoulderX, B.shoulderY, 0];
    case 'armR': return [B.shoulderX, B.shoulderY, 0];
    case 'foreL': return [-B.shoulderX, B.shoulderY + B.elbowDY, 0];
    case 'foreR': return [B.shoulderX, B.shoulderY + B.elbowDY, 0];
    case 'legL': return [-B.hipX, B.hipY, 0];
    case 'legR': return [B.hipX, B.hipY, 0];
    default: return [0, 0, 0];
  }
}
function figSmooth(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
// น้ำหนักกระดูกต่อจุด (พิกัดเฉพาะส่วน) → [[boneIndex, w], ...] · ข้อต่อผสม 2 กระดูกให้โค้งต่อเนื่อง
function figWeights(part, x, y, z) {
  var I = function (n) { return FIG_BONES.indexOf(n); };
  if (part === 'body') {
    if (y > 0.955) { var wh = figSmooth(0.955, 1.0, y); return [[I('head'), wh], [I('spine'), 1 - wh]]; }
    var ws = figSmooth(0.575, 0.66, y); return [[I('spine'), ws], [I('root'), 1 - ws]];
  }
  if (part === 'head') return [[I('head'), 1]];
  var side = part.slice(-1);
  if (part.indexOf('arm') === 0) {
    var top = 0.45 * figSmooth(-0.025, 0.03, y), low = 0.5 * figSmooth(-0.15, -0.19, y);
    return [[I('arm' + side), 1 - top - low], [I('spine'), top], [I('fore' + side), low]];
  }
  if (part.indexOf('fore') === 0) { var wa = 0.5 * figSmooth(-0.02, 0.015, y); return [[I('fore' + side), 1 - wa], [I('arm' + side), wa]]; }
  if (part.indexOf('leg') === 0) { var wr = 0.4 * figSmooth(-0.03, 0.02, y); return [[I('leg' + side), 1 - wr], [I('root'), wr]]; }
  return [[0, 1]];
}
function figSkin(parts) {
  var T = THREE, groups = {}, order = [], c = new T.Color();
  Object.keys(parts).forEach(function (part) {
    var off = figBindOffset(part);
    parts[part].forEach(function (it) {
      var g = it.geo.index ? it.geo.toNonIndexed() : it.geo;
      var p = g.attributes.position.array, n = g.attributes.normal.array, uv = g.attributes.uv ? g.attributes.uv.array : null, vc = g.attributes.color ? g.attributes.color.array : null;
      var mat = FIG.material(it.mat), key = mat.name;
      if (!groups[key]) { groups[key] = { mat: mat, pos: [], nor: [], uv: [], col: [], si: [], sw: [] }; order.push(key); }
      var G = groups[key];
      if (!vc) c.set(it.color);
      for (var i = 0, k = 0; i < p.length; i += 3, k += 2) {
        G.pos.push(p[i] + off[0], p[i + 1] + off[1], p[i + 2] + off[2]); G.nor.push(n[i], n[i + 1], n[i + 2]);
        G.uv.push(uv ? uv[k] : 0, uv ? uv[k + 1] : 0);
        if (vc) G.col.push(vc[i], vc[i + 1], vc[i + 2]); else G.col.push(c.r, c.g, c.b);
        var w = figWeights(part, p[i], p[i + 1], p[i + 2]).filter(function (q) { return q[1] > 0.001; });
        for (var q = 0; q < 4; q++) { G.si.push(w[q] ? w[q][0] : 0); G.sw.push(w[q] ? w[q][1] : 0); }
      }
      if (g !== it.geo) g.dispose(); it.geo.dispose();
    });
  });
  // รวมจุดซ้ำ (ตำแหน่ง+normal+uv+สี+น้ำหนักเท่ากัน) → เรขาคณิตแบบ index: ลดจุดราว 3 เท่า ลดหน่วยความจำและงาน vertex shader
  var uniq = { pos: [], nor: [], uv: [], col: [], si: [], sw: [] }, index = [], geo = new T.BufferGeometry(), mats = [], start = 0;
  var R = function (v, q) { return Math.round(v * q); };
  order.forEach(function (k, gi) {
    var G = groups[k], cnt = G.pos.length / 3, map = {};
    for (var i = 0; i < cnt; i++) {
      var key = R(G.pos[i * 3], 1e5) + ',' + R(G.pos[i * 3 + 1], 1e5) + ',' + R(G.pos[i * 3 + 2], 1e5) + '|' + R(G.nor[i * 3], 100) + ',' + R(G.nor[i * 3 + 1], 100) + ',' + R(G.nor[i * 3 + 2], 100) +
        '|' + R(G.uv[i * 2], 1e3) + ',' + R(G.uv[i * 2 + 1], 1e3) + '|' + R(G.col[i * 3], 255) + ',' + R(G.col[i * 3 + 1], 255) + ',' + R(G.col[i * 3 + 2], 255);
      var id = map[key];
      if (id === undefined) {
        id = map[key] = uniq.pos.length / 3;
        uniq.pos.push(G.pos[i * 3], G.pos[i * 3 + 1], G.pos[i * 3 + 2]); uniq.nor.push(G.nor[i * 3], G.nor[i * 3 + 1], G.nor[i * 3 + 2]);
        uniq.uv.push(G.uv[i * 2], G.uv[i * 2 + 1]); uniq.col.push(G.col[i * 3], G.col[i * 3 + 1], G.col[i * 3 + 2]);
        for (var q = 0; q < 4; q++) { uniq.si.push(G.si[i * 4 + q]); uniq.sw.push(G.sw[i * 4 + q]); }
      }
      index.push(id);
    }
    geo.addGroup(start, cnt, gi); start += cnt; mats.push(G.mat);
  });
  var tot = uniq.pos.length / 3;
  var pos = new Float32Array(uniq.pos), nor = new Float32Array(uniq.nor), uvs = new Float32Array(uniq.uv), col = new Float32Array(uniq.col), si = new Uint16Array(uniq.si), sw = new Float32Array(uniq.sw);
  geo.setIndex(tot > 65535 ? new T.Uint32BufferAttribute(index, 1) : new T.Uint16BufferAttribute(index, 1));
  geo.setAttribute('position', new T.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
  geo.setAttribute('uv', new T.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new T.BufferAttribute(col, 3));
  geo.setAttribute('skinIndex', new T.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new T.BufferAttribute(sw, 4));
  var B = FIG_BODY, bones = {};
  FIG_BONES.forEach(function (n) { bones[n] = new T.Bone(); bones[n].name = 'fig_' + n; });
  bones.spine.position.set(0, B.spineY, 0); bones.root.add(bones.spine);
  bones.head.position.set(0, B.headY - B.spineY, 0); bones.spine.add(bones.head);
  ['L', 'R'].forEach(function (s) {
    var sx = s === 'L' ? -1 : 1;
    bones['arm' + s].position.set(sx * B.shoulderX, B.shoulderY - B.spineY, 0); bones.spine.add(bones['arm' + s]);
    bones['fore' + s].position.set(0, B.elbowDY, 0); bones['arm' + s].add(bones['fore' + s]);
    bones['leg' + s].position.set(sx * B.hipX, B.hipY, 0); bones.root.add(bones['leg' + s]);
  });
  var mesh = new T.SkinnedMesh(geo, mats);
  mesh.add(bones.root); mesh.updateMatrixWorld(true);
  mesh.bind(new T.Skeleton(FIG_BONES.map(function (n) { return bones[n]; })));
  mesh.frustumCulled = false; mesh.name = 'fig_body';
  return { mesh: mesh, bones: bones, verts: tot, mats: mats.length };
}

// =====================================================================
//  ศีรษะ (ปั้นหน้า 3 มิติ) · พิกัดเทียบจุดหมุนคอ
// =====================================================================
var FIG_HEAD = { cy: 0.135, rx: 0.118, ry: 0.128, rz: 0.122 };

function figEyeTex(kind, P) {
  return canvasTex('figEye2_' + kind, 128, 160, function (c) {
    var TAU = Math.PI * 2;
    c.clearRect(0, 0, 128, 160);
    c.save(); c.beginPath(); c.moveTo(6, 64); c.bezierCurveTo(10, 14, 118, 10, 122, 58); c.bezierCurveTo(124, 120, 98, 152, 64, 152);
    c.bezierCurveTo(28, 152, 4, 122, 6, 64); c.closePath(); c.clip();
    var sc = c.createLinearGradient(0, 0, 0, 160); sc.addColorStop(0, '#DCCCCA'); sc.addColorStop(0.35, '#FFFFFF'); sc.addColorStop(1, '#F6F1F0');
    c.fillStyle = sc; c.fillRect(0, 0, 128, 160);
    var cx = 64, cy = 84, r = 56;
    var ig = c.createRadialGradient(cx, cy + 16, 4, cx, cy, r);
    ig.addColorStop(0, P.irisLight); ig.addColorStop(0.55, P.iris); ig.addColorStop(0.9, '#2A1810'); ig.addColorStop(1, '#1E120C');
    c.fillStyle = ig; c.beginPath(); c.ellipse(cx, cy, r * 0.92, r, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,220,170,0.18)'; c.lineWidth = 1.5;
    for (var a = 0; a < 24; a++) { var an = a / 24 * TAU; c.beginPath(); c.moveTo(cx + Math.cos(an) * 20, cy + Math.sin(an) * 22); c.lineTo(cx + Math.cos(an) * 46, cy + Math.sin(an) * 50); c.stroke(); }
    c.fillStyle = 'rgba(40,20,12,0.55)'; c.beginPath(); c.ellipse(cx, cy - 24, r * 0.95, 30, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#140A07'; c.beginPath(); c.ellipse(cx, cy + 2, 19, 22, 0, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.96)'; c.beginPath(); c.ellipse(cx - 18, cy - 18, 13, 15, -0.3, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.beginPath(); c.arc(cx + 20, cy + 22, 6, 0, TAU); c.fill();
    c.restore();
  });
}
// รูปทรงกะโหลก+ใบหน้า จากจุดบนทรงกลมหนึ่งหน่วย (ใช้ร่วมกันระหว่างผิวหน้าและฐานผม → ผมแนบหัวพอดี ไม่ลอย ไม่จม)
function figSkullShape(x, y, z, girl, face) {
  var H = FIG_HEAD, X = x * H.rx, Y = y * H.ry, Z = z * H.rz;
  if (y < 0) { var k = -y; X *= 1 - (girl ? 0.22 : 0.2) * k * k * k; Z *= 1 - (z > 0 ? 0.05 : 0.16) * k * k; Y *= 0.9; }
  if (face && z > 0.2) {
    var gauss = function (dx, dy, s) { return Math.exp(-(dx * dx + dy * dy) / s); };
    var cheek = gauss(Math.abs(x) - 0.52, y + 0.36, 0.05) * (z - 0.2);
    X += x * 0.012 * cheek; Y += y * 0.012 * cheek; Z += 0.012 * cheek;
    Z += 0.0035 * gauss(x * 2.4, y + 0.34, 0.003) * Math.max(0, z - 0.85) * 6;   // จมูก
    Z -= 0.005 * gauss(Math.abs(x) - 0.36, y + 0.10, 0.02);                       // เบ้าตา
    Z += 0.003 * gauss(Math.abs(x) - 0.33, y - 0.10, 0.03);                       // สันคิ้ว
    Z += 0.004 * gauss(x, y + 0.80, 0.03);                                        // คาง
  }
  return new THREE.Vector3(X, Y + H.cy, Z);
}
function figSkullPt(az, pol, grow) {   // จุดเหนือผิวกะโหลก (เทียบจุดศูนย์กลางศีรษะ) · grow = ระยะยื่นออกเป็นสัดส่วน
  var p = figSkullShape(Math.sin(az) * Math.sin(pol), Math.cos(pol), Math.cos(az) * Math.sin(pol), true, false);
  p.y -= FIG_HEAD.cy; return p.multiplyScalar(1 + (grow || 0));
}
function figFaceZ(x, y) {   // ความลึกผิวหน้าโดยประมาณ (วางคิ้ว ปาก ตา ให้แนบผิว)
  var H = FIG_HEAD, yy = (y - H.cy) / H.ry; if (yy < 0) yy /= 0.9;
  var xx = x / H.rx; return H.rz * Math.sqrt(Math.max(0, 1 - xx * xx - yy * yy)) * (yy < 0 ? 1 - 0.05 * yy * yy : 1);
}

function figBuildHead(kind, P, L) {
  var F = FIG, H = FIG_HEAD, lod = F.lod(), cy = H.cy, skin = new THREE.Color(P.skin), blush = new THREE.Color(P.blush), lip = new THREE.Color(P.lip);
  var girl = kind === 'lyra';
  var g = new THREE.SphereGeometry(1, lod.head[0], lod.head[1]);
  F.deform(g, function (v) { v.copy(figSkullShape(v.x, v.y, v.z, girl, true)); });
  F.vcolor(g, function (v, c) {
    var x = v.x / H.rx, y = (v.y - cy) / H.ry, z = v.z / H.rz;
    c.copy(skin);
    if (z > 0.3) {
      c.lerp(blush, 0.42 * Math.exp(-((Math.abs(x) - 0.48) * (Math.abs(x) - 0.48) + (y + 0.34) * (y + 0.34)) / 0.018));
      c.lerp(lip, 0.18 * Math.exp(-(x * x * 3 + (y + 0.53) * (y + 0.53)) / 0.004));
    }
    if (z < -0.2 || y > 0.55) c.multiplyScalar(0.9);   // ใต้ผม: หรี่ลง ไม่ให้แสงลอดช่องผมเป็นจุดสว่าง
  });
  F.add(L, g, null, 'skin');
  if (!girl) [-1, 1].forEach(function (s) { F.add(L, F.ell(0.013, 0.027, 0.019, 12, 10), P.skin, 'skin', F.M(s * (H.rx - 0.004), cy - 0.012, -0.006, 0, s * 0.35, 0)); });
  if (girl) figHairLyra(L, P); else figHairKai(L, P);
}

// สีหน้า (ค่าควบคุมเรขาคณิตของคิ้ว ปาก ความเปิดของตา)
var FIG_EXPR = {
  neutral:    { browUp: 0, browIn: 0, browAsym: 0, smile: 1, open: 0, round: 0, mouthW: 1, mouthShift: 0, eyeOpen: 1 },
  happy:      { browUp: 0.6, browIn: 0, browAsym: 0, smile: 2.2, open: 0.6, round: 0, mouthW: 1.35, mouthShift: 0, eyeOpen: 1 },
  talkA:      { browUp: 0.2, browIn: 0, browAsym: 0, smile: 1, open: 0.9, round: 0, mouthW: 1.05, mouthShift: 0, eyeOpen: 1 },
  talkO:      { browUp: 0.2, browIn: 0, browAsym: 0, smile: 0.2, open: 0.3, round: 0.7, mouthW: 0.6, mouthShift: 0, eyeOpen: 1 },
  surprised:  { browUp: 1.7, browIn: 0, browAsym: 0, smile: 0, open: 0.4, round: 1.0, mouthW: 0.7, mouthShift: 0, eyeOpen: 1.12 },
  concerned:  { browUp: 0.3, browIn: 1.3, browAsym: 0, smile: -0.4, open: 0, round: 0, mouthW: 0.8, mouthShift: 0, eyeOpen: 1 },
  sad:        { browUp: 0.2, browIn: 1.9, browAsym: 0, smile: -1.5, open: 0, round: 0, mouthW: 0.85, mouthShift: 0, eyeOpen: 0.95 },
  determined: { browUp: -0.5, browIn: -1.5, browAsym: 0, smile: 0.2, open: 0, round: 0, mouthW: 0.95, mouthShift: 0, eyeOpen: 1 },
  thinking:   { browUp: 0.3, browIn: 0.2, browAsym: 1.0, smile: 0.1, open: 0, round: 0, mouthW: 0.8, mouthShift: 0.8, eyeOpen: 1 }
};
var FIG_FACE = { eyeX: 0.046, eyeYo: -0.022, ew: 0.027, eh: 0.033 };

function figBuildFace(kind, P, headBone) {
  var F = FIG, H = FIG_HEAD, cy = H.cy, Fc = FIG_FACE, girl = kind === 'lyra';
  var EW = Fc.ew, EH = Fc.eh, eyeY = cy + Fc.eyeYo, eyeX = Fc.eyeX, out = { eyes: [] };
  var tex = figEyeTex(kind, P);
  var eyeMat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.4, roughness: 0.18, emissive: '#FFFFFF', emissiveMap: tex, emissiveIntensity: 0.35 });
  var eyeGeo = new THREE.SphereGeometry(1, 20, 12, 0, F.PI2, 0, Math.PI * 0.42);   // ตาคงความละเอียดทุก LOD (ใบหน้าต้องไม่เปลี่ยน)
  eyeGeo.rotateX(Math.PI / 2);
  var uv = eyeGeo.attributes.uv, p = eyeGeo.attributes.position;
  for (var i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 0.5 + 0.5, p.getY(i) * 0.5 + 0.5);
  eyeGeo.scale(EW, EH, 0.0075);
  var z0 = figFaceZ(eyeX, eyeY) - 0.0045;
  [-1, 1].forEach(function (s) {
    var m = new THREE.Mesh(eyeGeo, eyeMat); m.position.set(s * eyeX, eyeY, z0); m.rotation.y = s * 0.34; m.name = 'fig_eye';
    headBone.add(m); out.eyes.push(m);
  });

  // ขนตา คิ้ว ปาก: เมชเดียว + morph target ต่อสีหน้า (โทโพโลยีเท่ากันทุกแบบ)
  function faceGeo(ex) {
    var L = [], k;
    [-1, 1].forEach(function (s) {
      var pts = [];
      for (k = 0; k <= 8; k++) { var tt = k / 8, ang = Math.PI * 0.95 - tt * Math.PI * 0.9, lx = Math.cos(ang) * EW * 1.1, ly = Math.sin(ang) * EH * 0.56 + EH * 0.3;
        pts.push(new THREE.Vector3(s * eyeX + lx, eyeY + ly * ex.eyeOpen, z0 + 0.0095 - Math.abs(lx) * 0.34)); }
      var tip = pts[s > 0 ? 8 : 0].clone(); tip.x += s * 0.007; tip.y += 0.004 * ex.eyeOpen; tip.z -= 0.003; if (s > 0) pts.push(tip); else pts.unshift(tip);
      F.add(L, F.sweep(pts, function (t) { var w = Math.sin(Math.PI * Math.min(1, t * 1.1)) * 0.0034 + 0.001; return [w, w * 0.7]; }, { segs: 16, radial: 5, fixed: true }), P.hair[0], 'hair');
      var lid = pts.map(function (q) { return new THREE.Vector3(q.x, q.y + 0.0045, q.z - 0.0015); });
      F.add(L, F.sweep(lid, function (t) { var w = Math.sin(Math.PI * t) * 0.0032 + 0.0006; return [w, w * 0.6]; }, { segs: 12, radial: 5, fixed: true }), P.skin, 'skin');
      var bw = [];
      for (k = 0; k <= 4; k++) { var u = k / 4, inner = 1 - u;
        var y = eyeY + 0.052 + Math.sin(u * Math.PI) * 0.005 + ex.browUp * 0.008 + inner * ex.browIn * 0.006 + (s > 0 ? ex.browAsym : -ex.browAsym) * 0.005;
        var x = s * (eyeX - 0.019 + u * 0.040); bw.push(new THREE.Vector3(x, y, figFaceZ(x, y) + 0.002)); }
      F.add(L, F.sweep(bw, function (t) { var w = (girl ? 0.0022 : 0.0032) * (1 - t * 0.6); return [w, w * 0.5]; }, { segs: 8, radial: 5, fixed: true }), P.brow, 'hair');
    });
    // ปาก: แผ่นระหว่างริมบน-ริมล่าง (ปิด = เส้นยิ้ม · เปิด = เห็นด้านในสีเข้ม)
    var MU = 12, MV = 3, mw = (girl ? 0.0145 : 0.016) * ex.mouthW, pos = [], col = [], idx = [], cIn = new THREE.Color(P.mouthIn), cLip = new THREE.Color(P.mouth);
    for (var a = 0; a <= MU; a++) {
      var uu = a / MU * 2 - 1, x2 = uu * mw + ex.mouthShift * 0.006, bell = 1 - uu * uu;
      var base = cy - 0.068 + uu * uu * 0.014 * ex.smile;
      var upper = base + bell * ex.open * 0.004 + Math.sqrt(bell) * ex.round * 0.004;
      var lower = base - bell * ex.open * 0.012 - 0.0016 * Math.sqrt(bell) - 0.0004 - Math.sqrt(bell) * ex.round * 0.008;
      for (var b = 0; b <= MV; b++) {
        var y3 = upper + (lower - upper) * b / MV, z3 = figFaceZ(x2, y3) + 0.0016;
        pos.push(x2, y3, z3); var cc = (b === 0 || b === MV) ? cLip : cIn; col.push(cc.r, cc.g, cc.b);
      }
    }
    for (a = 0; a < MU; a++) for (b = 0; b < MV; b++) { var q0 = a * (MV + 1) + b, q1 = q0 + MV + 1; idx.push(q0, q0 + 1, q1, q1, q0 + 1, q1 + 1); }
    var mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); mg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    mg.setIndex(idx); mg.computeVertexNormals(); mg = mg.toNonIndexed();
    L.push({ geo: mg, color: null });
    var P2 = [], N2 = [], C2 = [], c = new THREE.Color();
    L.forEach(function (it) {
      var gg = it.geo.index ? it.geo.toNonIndexed() : it.geo, pp = gg.attributes.position.array, nn = gg.attributes.normal.array, vc = gg.attributes.color ? gg.attributes.color.array : null;
      if (!vc) c.set(it.color);
      for (var i2 = 0; i2 < pp.length; i2 += 3) { P2.push(pp[i2], pp[i2 + 1], pp[i2 + 2]); N2.push(nn[i2], nn[i2 + 1], nn[i2 + 2]); if (vc) C2.push(vc[i2], vc[i2 + 1], vc[i2 + 2]); else C2.push(c.r, c.g, c.b); }
    });
    return { p: P2, n: N2, c: C2 };
  }
  var names = Object.keys(FIG_EXPR), base = faceGeo(FIG_EXPR.neutral);
  var fg = new THREE.BufferGeometry();
  fg.setAttribute('position', new THREE.Float32BufferAttribute(base.p, 3));
  fg.setAttribute('normal', new THREE.Float32BufferAttribute(base.n, 3));
  fg.setAttribute('color', new THREE.Float32BufferAttribute(base.c, 3));
  fg.morphAttributes.position = []; fg.morphAttributes.normal = [];
  names.forEach(function (nm) {
    var e = faceGeo(FIG_EXPR[nm]), dp = new Float32Array(e.p.length), dn = new Float32Array(e.n.length);
    for (var i3 = 0; i3 < e.p.length; i3++) { dp[i3] = e.p[i3] - base.p[i3]; dn[i3] = e.n[i3] - base.n[i3]; }
    var a = new THREE.Float32BufferAttribute(dp, 3); a.name = nm; fg.morphAttributes.position.push(a);
    fg.morphAttributes.normal.push(new THREE.Float32BufferAttribute(dn, 3));
  });
  fg.morphTargetsRelative = true;
  var face = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
  face.name = 'fig_face'; face.updateMorphTargets();
  headBone.add(face); out.face = face;

  var lids = new THREE.Group(), lidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, emissive: '#6A3426', emissiveIntensity: 0.42 });
  out.eyes.forEach(function (e, i5) {
    var s = i5 ? 1 : -1, cg = new THREE.SphereGeometry(1, 14, 10); cg.scale(EW * 1.12, EH * 1.05, 0.009);
    F.vcolor(cg, function (v, c) { c.set(P.skin); });
    var m = new THREE.Mesh(cg, lidMat); m.position.copy(e.position); m.position.z += 0.001; m.rotation.y = s * 0.34; lids.add(m);
    var cl = [];
    for (var j = 0; j <= 6; j++) { var a = Math.PI * (1.1 + j / 6 * 0.8); cl.push(new THREE.Vector3(Math.cos(a) * EW * 1.05, -0.004 + (Math.sin(a) + 0.8) * EH * 0.35, 0.0095 - Math.abs(Math.cos(a)) * EW * 0.3)); }
    var lg = F.sweep(cl, function (t) { var w = Math.sin(Math.PI * t) * 0.0018 + 0.0006; return [w, w]; }, { segs: 10, radial: 4, fixed: true });
    F.vcolor(lg, function (v, c) { c.set(P.hair[0]); });
    var lm = new THREE.Mesh(lg, lidMat); lm.position.copy(e.position); lids.add(lm);
  });
  lids.visible = false; headBone.add(lids); out.lids = lids;
  return out;
}

// ผมไลรา: ฐานผม + หน้าม้า 2 ชั้น + ปอยข้างแก้ม + ปอยหลังรวบ + ยางมัด + หางม้าฟูเป็นลอน
// สีต่อจุดตามแนวปอย (โคนเข้ม → ไฮไลต์ช่วงบน → ปลาย) ร่วมกับ normal map เส้นผม
function figHairLyra(L, P) {
  var F = FIG, H = FIG_HEAD, lod = F.lod(), cy = H.cy, C = new THREE.Vector3(0, cy, 0);
  var hc = P.hair.map(function (h) { return new THREE.Color(h); }), hi = new THREE.Color(P.hairHi);
  var AZ = F.D(64), PO = Math.max(6, F.D(26)), pos = [], idx = [], cols = [], uvs = [];
  for (var i = 0; i <= AZ; i++) {
    var az = i / AZ * F.PI2 - Math.PI, fr = (1 + Math.cos(az)) / 2;
    var vmax = 0.86 * fr + 2.5 * (1 - fr) + 0.66 * Math.pow(Math.sin(az), 2);
    for (var j = 0; j <= PO; j++) {
      var pol = j / PO * vmax, edge = j / PO;
      var bump = 1 + (0.018 * Math.sin(az * 9 + pol * 1.5) * Math.sin(pol * 2.2) + 0.012 * Math.sin(az * 17 - pol * 3)) * (1 - edge * edge);
      var grow = 0.07 + 0.025 * Math.cos(pol) * (1 - edge) - 0.035 * Math.pow(edge, 4);   // บางลงที่ขอบไรผม (ไม่เป็นขั้น)
      var p = figSkullPt(az, pol, grow).multiplyScalar(bump);
      pos.push(p.x, p.y + cy, p.z); uvs.push(pol / 2.5, i / AZ * 9);
      var cc = hc[0].clone().lerp(hc[1], 0.5 + 0.5 * Math.sin(az * 9 + pol * 1.5)).lerp(hi, Math.max(0, Math.sin(pol * 2.2 - 0.3)) * 0.3);
      cols.push(cc.r, cc.g, cc.b);
    }
  }
  for (i = 0; i < AZ; i++) for (j = 0; j < PO; j++) { var a = i * (PO + 1) + j, b = a + PO + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  var cap = new THREE.BufferGeometry(); cap.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cap.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  cap.setIndex(idx); cap.computeVertexNormals(); cap.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  F.add(L, cap, null, 'hair');

  function sp(az, pol, grow) { return figSkullPt(az, pol, grow).add(new THREE.Vector3(0, cy, 0)); }
  function clump(pts, w, th, ci, opt) {
    opt = opt || {};
    var g = F.sweep(pts, function (t) {
      var taper = Math.pow(1 - t, opt.pow || 0.8), bul = 0.75 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.1));
      var ww = w * taper * bul + 0.0012; return [ww, ww * th];
    }, { segs: lod.hairS, radial: lod.hairR, out: opt.out || C, fixed: true });
    var base = hc[ci % 3], dark = hc[0], uvA = g.attributes.uv;
    F.vcolor(g, function (v, c, vi) {
      var t = uvA.getX(vi), ring = uvA.getY(vi);
      c.copy(dark).lerp(base, Math.min(1, t * 3)).lerp(hi, 0.4 * Math.exp(-Math.pow((t - (opt.hiAt || 0.3)) / 0.12, 2)) * (0.6 + 0.4 * Math.sin(ring * F.PI2)));
    });
    F.add(L, g, null, 'hair');
  }
  var n, u, az0, inner, NB = lod.bangs;
  for (n = 0; n < NB; n++) {   // หน้าม้า
    u = NB > 1 ? n / (NB - 1) - 0.5 : 0; az0 = u * 1.75 + 0.06 * Math.sin(n * 2.1); inner = n % 2;
    var len = 1.24 + 0.07 * Math.cos(n * 2.3) + Math.abs(u) * 0.38 - (inner ? 0.06 : 0), side = 0.08 + u * 0.1;
    clump([sp(az0 * 0.35, 0.18, 0.10), sp(az0 * 0.75 + side * 0.5, 0.62, 0.125 - inner * 0.01), sp(az0 + side, 0.98, 0.11 - inner * 0.01),
      sp(az0 + side * 1.4, len - 0.08, 0.085), sp(az0 + side * 1.6, len + 0.06, 0.045)], 0.023 + 0.004 * Math.sin(n * 1.7) + (NB < 10 ? 0.005 : 0), 0.5, n * 2, { pow: 0.9, hiAt: 0.35 });
  }
  [-1, 1].forEach(function (s) {   // ปอยข้างแก้ม
    for (var q = 0; q < lod.side; q++) {
      var az = s * (1.0 + q * 0.22);
      clump([sp(az * 0.7, 0.5, 0.10), sp(az, 1.05, 0.11), sp(az + s * 0.05, 1.55, 0.10), sp(az + s * 0.02, 1.95, 0.08 + q * 0.02), sp(az - s * 0.12, 2.25 + q * 0.05, 0.10)],
        0.017 - q * 0.003 + (lod.side < 2 ? 0.003 : 0), 0.6, q, { hiAt: 0.25 });
    }
  });
  var tieC = sp(Math.PI, 0.62, 0.11);
  for (var b2 = 0; b2 < lod.back; b2++) {   // ปอยหลังรวบขึ้นจุดมัด
    var az2 = Math.PI + (b2 - (lod.back - 1) / 2) * (2.2 / Math.max(1, lod.back));
    clump([tieC.clone(), sp(Math.PI + (az2 - Math.PI) * 0.45, 1.0, 0.11), sp(az2 * 0.97 + Math.PI * 0.03, 1.5, 0.09), sp(az2, 2.05, 0.05), sp(az2, 2.3, 0.02)], 0.026, 0.4, b2, { pow: 0.6, hiAt: 0.3 });   // จากจุดมัดลงไปท้ายทอย ปลายบางแนบผิว
  }
  F.add(L, new THREE.TorusGeometry(0.024, 0.011, Math.max(4, F.D(10)), F.D(20)), P.scrunchie, 'cloth', F.M(tieC.x, tieC.y + 0.004, tieC.z - 0.006, -0.9, 0, 0));
  var root = new THREE.Vector3(tieC.x, tieC.y + 0.004, tieC.z - 0.016), NT = lod.tail;
  // แกนหางม้า: ก้อนผมหลักที่ทำให้หางม้ามีปริมาตรต่อเนื่อง (ปอยด้านล่างเป็นร่องและลอนบนผิว)
  F.add(L, F.vcolor(F.sweep([root.clone(), new THREE.Vector3(root.x, root.y + 0.02, root.z - 0.05), new THREE.Vector3(root.x, root.y - 0.0, root.z - 0.105),
    new THREE.Vector3(root.x, root.y - 0.09, root.z - 0.13), new THREE.Vector3(root.x, root.y - 0.18, root.z - 0.12), new THREE.Vector3(root.x, root.y - 0.25, root.z - 0.1)],
    function (t) { var w = 0.038 * Math.pow(1 - t, 0.6) * (0.8 + 0.4 * Math.sin(Math.PI * Math.min(1, t * 2 + 0.2))) + 0.002; return [w * 1.25, w]; },
    { segs: lod.hairS, radial: lod.hairR + 2, fixed: true, up: new THREE.Vector3(1, 0, 0) }), function (v, c) { c.copy(hc[1]); }), null, 'hair');
  for (var t2 = 0; t2 < NT; t2++) {   // หางม้า
    var ring = t2 / NT * F.PI2 + 0.3, rr = 0.012 + 0.016 * ((t2 * 3) % 4) / 3, ox = Math.sin(ring) * rr * 1.5, oz = Math.cos(ring) * rr;
    var drop = 0.26 + 0.09 * ((t2 * 5) % 7) / 7, ph = t2 * 1.37, w2 = 0.009;
    clump([root.clone(),
      new THREE.Vector3(root.x + ox * 0.4, root.y + 0.022, root.z - 0.04 + oz * 0.2),
      new THREE.Vector3(root.x + ox * 1.0, root.y + 0.0, root.z - 0.095 + oz * 0.6),
      new THREE.Vector3(root.x + ox * 1.6 + w2 * Math.sin(ph), root.y - drop * 0.3, root.z - 0.13 + oz),
      new THREE.Vector3(root.x + ox * 1.8 - w2 * Math.sin(ph), root.y - drop * 0.55, root.z - 0.13 + oz * 0.9),
      new THREE.Vector3(root.x + ox * 1.9 + w2 * Math.sin(ph), root.y - drop * 0.8, root.z - 0.115 + oz * 0.8),
      new THREE.Vector3(root.x + ox * 2.1 - w2 * 1.3 * Math.sin(ph) + 0.01 * Math.cos(ph), root.y - drop, root.z - 0.09 + oz * 0.6 + 0.015 * Math.sin(ph))],
      (0.03 + 0.007 * Math.sin(t2 * 1.3)) * (NT < 10 ? 1.25 : 1), 0.82, t2, { out: new THREE.Vector3(root.x + ox, root.y - drop * 0.5, root.z - 0.08), pow: 0.7, hiAt: 0.22 });
  }
}

// ผมไค (ตัวสำรองแบบโค้ด): ฐานผมสั้น + ปอยยุ่งชี้ขึ้นด้านบน
function figHairKai(L, P) {
  var F = FIG, H = FIG_HEAD, lod = F.lod(), cy = H.cy, C = new THREE.Vector3(0, cy, 0), hc = P.hair.map(function (h) { return new THREE.Color(h); });
  var AZ = F.D(48), PO = Math.max(6, F.D(20)), pos = [], idx = [], cols = [];
  for (var i = 0; i <= AZ; i++) {
    var az = i / AZ * F.PI2 - Math.PI, fr = (1 + Math.cos(az)) / 2, vmax = 0.8 * fr + 2.0 * (1 - fr) + 0.3 * Math.pow(Math.sin(az), 2);
    for (var j = 0; j <= PO; j++) {
      var pol = j / PO * vmax, e = j / PO, p = figSkullPt(az, pol, 0.06 + 0.03 * Math.cos(pol) * (1 - e) - 0.03 * Math.pow(e, 4)).multiplyScalar(1 + 0.03 * Math.sin(az * 11 + pol * 4) * (1 - e));
      pos.push(p.x, p.y + cy, p.z); var c = hc[0].clone().lerp(hc[1], 0.5 + 0.5 * Math.sin(az * 11 + pol * 4)); cols.push(c.r, c.g, c.b);
    }
  }
  for (i = 0; i < AZ; i++) for (j = 0; j < PO; j++) { var a = i * (PO + 1) + j, b = a + PO + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  var cap = new THREE.BufferGeometry(); cap.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cap.setIndex(idx); cap.computeVertexNormals(); cap.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  F.add(L, cap, null, 'hair');
  for (var n = 0; n < Math.max(6, lod.bangs + 4); n++) {
    var az0 = (n / 12 - 0.5) * 3.4 + 0.2 * Math.sin(n * 3.1), pol0 = 0.35 + 0.35 * ((n * 7) % 5) / 5;
    var r0 = figSkullPt(az0, pol0, 0.05).add(C), tip = figSkullPt(az0 + 0.25 * Math.sin(n), pol0 + 0.55, 0.16).add(C); tip.y += 0.02;
    F.add(L, F.vcolor(F.sweep([r0, figSkullPt(az0 + 0.1, pol0 + 0.3, 0.12).add(C), tip], function (t) { var w = 0.022 * Math.pow(1 - t, 0.8) + 0.001; return [w, w * 0.6]; },
      { segs: lod.hairS, radial: lod.hairR, out: C, fixed: true }), function (v, c) { c.copy(hc[n % 3]); }), null, 'hair');
  }
}

// =====================================================================
//  ลำตัว แขน ขา (แยกรายการตามส่วนของกระดูก)
// =====================================================================
function figHand(L, skin, s) {   // มือปั้น: ฝ่ามือนุ่ม นิ้วชิดงอเล็กน้อย นิ้วโป้งพับหน้า (ฝ่ามือหันเข้าหาขา)
  var F = FIG, y0 = -0.2, lod = F.lod(), L0 = L.length;
  var palm = F.ell(0.016, 0.03, 0.027, 16, 12);
  F.deform(palm, function (v) { if (v.y < 0) { v.x -= s * 0.004 * Math.pow(-v.y / 0.03, 2); v.z *= 1 - 0.15 * (-v.y / 0.03); } });
  F.add(L, palm, skin, 'skin', F.M(0, y0 - 0.03, 0.002));
  if (lod.extras >= 1) {
    for (var i = 0; i < 4; i++) { var z = 0.0135 - i * 0.009, len = [0.014, 0.017, 0.016, 0.012][i]; F.add(L, F.capsule(0.0058, len, 8), skin, 'skin', F.M(-s * 0.0035, y0 - 0.062 - len * 0.3, z, 0, 0, -s * 0.22)); }
  } else F.add(L, F.ell(0.012, 0.016, 0.025, 10, 8), skin, 'skin', F.M(-s * 0.003, y0 - 0.064, 0.0));
  F.add(L, F.capsule(0.0068, 0.014, 8), skin, 'skin', F.M(-s * 0.006, y0 - 0.034, 0.024, 0.35, 0, -s * 0.35));
  var sc = new THREE.Matrix4().makeTranslation(0, y0, 0).multiply(new THREE.Matrix4().makeScale(1.15, 1.12, 1.15)).multiply(new THREE.Matrix4().makeTranslation(0, -y0, 0));
  for (var k = L0; k < L.length; k++) L[k].geo.applyMatrix4(sc);
}

function figSneaker(L, P, s, y, boot) {
  var F = FIG, L0 = L.length, lod = F.lod();
  F.add(L, F.ovalSlab(0.040, 0.074, 0.012, 0.006), P.sole, 'armor', F.M(0, y + 0.018, 0.022));
  var up = F.ell(0.039, 0.036, 0.072, 18, 12);
  F.deform(up, function (v) { if (v.y < 0) v.y *= 0.3; if (v.z < -0.03) v.y += (-(v.z) - 0.03) * 0.5; });
  F.add(L, up, P.shoe, 'armor', F.M(0, y + 0.032, 0.024));
  F.add(L, F.lath([[0.034, 0.0], [0.036, 0.03], [0.033, 0.05]], 18), P.shoe, 'armor', F.M(0, y + 0.03, -0.005));
  if (lod.extras >= 1) [-1, 1].forEach(function (k) {
    F.add(L, F.sweep([new THREE.Vector3(k * 0.038, y + 0.034, -0.03), new THREE.Vector3(k * 0.041, y + 0.04, 0.01), new THREE.Vector3(k * 0.036, y + 0.03, 0.06)],
      function () { return [0.006, 0.0025]; }, { segs: 10, radial: 6 }), P.shoeTrim, 'armor');
  });
  F.add(L, F.ovalSlab(0.0405, 0.075, 0.003, 0.002), P.shoeTrim, 'armor', F.M(0, y + 0.026, 0.022));
  if (lod.extras >= 2 && !boot) for (var i = 0; i < 3; i++) F.add(L, F.capsule(0.0028, 0.03, 6), '#FFFFFF', 'cloth', F.M(0, y + 0.062 - i * 0.004, 0.028 + i * 0.014, 0, 0, Math.PI / 2));
  var sc = new THREE.Matrix4().makeTranslation(0, y, 0.01).multiply(new THREE.Matrix4().makeScale(1.18, 1.15, 1.15)).multiply(new THREE.Matrix4().makeTranslation(0, -y, -0.01));
  for (var k2 = L0; k2 < L.length; k2++) L[k2].geo.applyMatrix4(sc);
}

function figBuildBody(kind, P, outfit, parts) {
  var F = FIG, S = FIG_CFG.suit, space = outfit === 'space', lod = F.lod(), X = lod.extras;
  var body = parts.body, TWO = F.PI2;
  var neck = F.lath([[0.044, 0.93], [0.041, 0.97], [0.04, 1.01]], 18), sk = new THREE.Color(P.skin), shd = new THREE.Color(P.skin).multiplyScalar(0.8);
  F.vcolor(neck, function (v, c) { c.copy(sk).lerp(shd, figSmooth(0.95, 1.0, v.y)); });
  F.add(body, neck, null, 'skin');

  if (!space) {
    var torso = [[0.0, 0.57], [0.088, 0.575], [0.099, 0.62], [0.094, 0.70], [0.091, 0.76], [0.098, 0.82], [0.106, 0.87], [0.104, 0.9], [0.09, 0.93], [0.06, 0.955], [0.038, 0.963], [0.0, 0.965]];
    // เสื้อยืด: ทำเฉพาะช่วงหน้าที่มองเห็นระหว่างสาบเสื้อคลุม (ส่วนที่ถูกคลุมตัดทิ้ง)
    F.add(body, F.lath(torso, 32, -0.75, 1.5), P.tee, 'cloth', F.M(0, 0, 0, 0, 0, 0, 1, 1, 0.74));
    F.add(body, F.star(0.026, 0.011, 0.002), P.star, 'cloth', F.M(0, 0.80, 0.0705, -0.08));
    var phi0 = 0.55, cardi = [[0.115, 0.545], [0.116, 0.58], [0.108, 0.66], [0.104, 0.74], [0.111, 0.82], [0.12, 0.865], [0.119, 0.895], [0.104, 0.928], [0.075, 0.955], [0.052, 0.966]];
    var cg = F.lath(cardi, 40, phi0, TWO - phi0 * 2);
    if (X >= 2) F.deform(cg, function (v) { if (v.y < 0.575) { var a = Math.atan2(v.x, v.z), k = 1 + 0.012 * Math.sin(a * 90); v.x *= k; v.z *= k; } });
    F.add(body, cg, P.knit, 'knit', F.M(0, 0, 0, 0, 0, 0, 1, 1, 0.78));
    // ด้านในเสื้อคลุม: มองเห็นเฉพาะช่วงหน้าเมื่อมองเฉียง → ทำแค่สองแผงด้านหน้า
    var inProf = cardi.map(function (p) { return [p[0] - 0.004, p[1]]; });
    F.add(body, F.flip(F.lath(inProf, 16, phi0, 1.0)), P.knitDark, 'knit', F.M(0, 0, 0, 0, 0, 0, 1, 1, 0.78));
    F.add(body, F.flip(F.lath(inProf, 16, TWO - phi0 - 1.0, 1.0)), P.knitDark, 'knit', F.M(0, 0, 0, 0, 0, 0, 1, 1, 0.78));
    var band = [];
    cardi.forEach(function (p) { band.push(new THREE.Vector3(Math.sin(phi0) * (p[0] + 0.002), p[1], Math.cos(phi0) * (p[0] + 0.002) * 0.78)); });
    var collar = [];
    for (var k = 0; k <= 8; k++) { var a = phi0 + k / 8 * (TWO - phi0 * 2); collar.push(new THREE.Vector3(Math.sin(a) * 0.064, 0.962 + Math.sin(k / 8 * Math.PI) * 0.012, Math.cos(a) * 0.064 * 0.95)); }
    var bandR = band.slice(1, band.length - 1), bandL = bandR.map(function (q) { return new THREE.Vector3(-q.x, q.y, q.z); });
    F.add(body, F.sweep(bandR.concat(collar.slice(1, 8)).concat(bandL.reverse()), function () { return [0.009, 0.0065]; }, { segs: 70, radial: 8 }), P.knitDark, 'knit');
    if (X >= 1) for (var bt = 0; bt < 3; bt++) F.add(body, F.ell(0.0055, 0.0055, 0.003, 10, 8), '#F1E3D6', 'armor', F.M(Math.sin(phi0) * 0.112 + 0.004, 0.86 - bt * 0.075, 0.094 - bt * 0.006));
    [-1, 1].forEach(function (s2) {
      F.add(body, F.roundBox(0.045, 0.05, 0.012, 0.005, 4), P.knit, 'knit', F.M(s2 * 0.072, 0.625, 0.077, -0.06, s2 * 0.55, 0));
      F.add(body, F.roundBox(0.047, 0.011, 0.014, 0.004, 3), P.knitDark, 'knit', F.M(s2 * 0.072, 0.652, 0.078, -0.06, s2 * 0.55, 0));
    });
    if (X >= 3) [-0.045, 0, 0.045].forEach(function (x0) {   // ลายถักเปียด้านหลัง (ระดับต่ำกว่าใช้ normal map แทน)
      [0, Math.PI].forEach(function (ph) {
        var pts = []; for (var q = 0; q <= 12; q++) { var y = 0.58 + q / 12 * 0.33, x = x0 + Math.sin(q * 1.6 + ph) * 0.007; pts.push(new THREE.Vector3(x, y, -Math.sqrt(Math.max(0, 0.112 * 0.112 - x * x)) * 0.78 - 0.006)); }
        F.add(body, F.sweep(pts, function () { return [0.0042, 0.0032]; }, { segs: 30, radial: 6 }), P.knit, 'knit');
      });
    });
    F.add(body, F.lath([[0.094, 0.52], [0.100, 0.56], [0.098, 0.61], [0.094, 0.64]], 32), P.denim, 'denim', F.M(0, 0, 0, 0, 0, 0, 1, 1, 0.8));
    F.add(body, F.lath([[0.0985, 0.612], [0.100, 0.618], [0.100, 0.636], [0.0975, 0.642]], 36), P.belt, 'leather', F.M(0, 0, 0, 0, 0, 0, 1, 1, 0.8));
    F.add(body, F.roundBox(0.03, 0.024, 0.008, 0.003, 3), P.buckle, 'metal', F.M(0, 0.627, 0.081));
    F.add(body, F.roundBox(0.018, 0.012, 0.004, 0.002, 2), P.belt, 'leather', F.M(0, 0.627, 0.0855));
    F.add(body, F.roundBox(0.046, 0.054, 0.028, 0.008, 5), P.leather, 'leather', F.M(0.096, 0.585, 0.035, 0, 1.0, 0));
    F.add(body, F.roundBox(0.048, 0.022, 0.03, 0.006, 4), P.leatherDark, 'leather', F.M(0.097, 0.606, 0.036, 0, 1.0, 0));
    if (X >= 1) {
      F.add(body, F.ell(0.004, 0.004, 0.003), P.buckle, 'metal', F.M(0.112, 0.597, 0.05));
      F.add(body, F.roundBox(0.007, 0.05, 0.004, 0.002, 2), '#9EA4AE', 'metal', F.M(0.104, 0.625, 0.03, 0, 1.0, 0.12));
      F.add(body, new THREE.TorusGeometry(0.008, 0.003, 6, 12, Math.PI * 1.5), '#9EA4AE', 'metal', F.M(0.106, 0.652, 0.03, 0, 1.0, 0.12));
      F.add(body, F.capsule(0.0045, 0.018, 8), '#E08A3C', 'armor', F.M(0.092, 0.628, 0.046, 0, 0, -0.1));
    }
    F.add(body, new THREE.TorusGeometry(0.066, 0.0055, Math.max(4, F.D(8)), F.D(32)), P.belt, 'leather', F.M(0, 0.947, 0.012, Math.PI / 2 + 0.28, 0, 0, 1, 1, 0.9));
    [-1, 1].forEach(function (s3) {
      F.add(body, F.lath([[0.019, 0], [0.022, 0.004], [0.022, 0.012], [0.018, 0.016]], 18), P.brass, 'metal', F.M(s3 * 0.026, 0.928, 0.072, Math.PI / 2 - 0.5, 0, 0));
      F.add(body, F.ell(0.017, 0.017, 0.005, 16, 10), P.lens, 'metal', F.M(s3 * 0.026, 0.935, 0.083, -0.5, 0, 0));
    });
    F.add(body, F.capsule(0.004, 0.014, 6), P.brass, 'metal', F.M(0, 0.932, 0.078, 0, 0, Math.PI / 2));
  } else figSuitTorso(body, P, S);

  [['L', -1], ['R', 1]].forEach(function (d) {
    var A = parts['arm' + d[0]], Fo = parts['fore' + d[0]], s = d[1];
    var cloth = space ? S.pearl : P.knit, cm = space ? 'suit' : 'knit';
    F.add(A, F.lath([[0.0, 0.022], [0.026, 0.019], [0.043, 0.006], [0.049, -0.02], [0.048, -0.06], [0.045, -0.12], [0.042, -0.175], [0.041, -0.19]], 20), cloth, cm);
    F.add(Fo, F.lath([[0.043, 0.01], [0.042, -0.06], [0.043, -0.11], [0.045, -0.135]], 20), cloth, cm);
    var ph = s > 0 ? Math.PI / 2 - 0.45 : -Math.PI / 2 - 0.45;
    if (space) {
      F.add(A, F.lath([[0.0522, -0.02], [0.0492, -0.11], [0.0452, -0.17]], 12, ph + 0.1, 0.7), S.navy, 'suit');
      F.add(Fo, F.lath([[0.0452, 0.0], [0.0442, -0.06], [0.0452, -0.11]], 12, ph + 0.1, 0.7), S.navy, 'suit');
      F.add(Fo, F.lath([[0.047, -0.12], [0.048, -0.155], [0.044, -0.168]], 20), S.navy, 'suit');
      F.add(Fo, F.lath([[0.0485, -0.128], [0.0485, -0.136]], 20), P.accent, 'armor');
      F.add(Fo, F.lath([[0.0485, -0.141], [0.0485, -0.147]], 20), S.pearl, 'armor');
      F.add(A, F.ell(0.046, 0.024, 0.037, 16, 10), P.accent, 'armor', F.M(s * 0.006, 0.014, 0, 0, 0, s * -0.35));
    } else {
      var cuff = F.lath([[0.047, -0.13], [0.048, -0.15], [0.044, -0.17]], 32);
      if (X >= 2) F.deform(cuff, function (v) { var a = Math.atan2(v.x, v.z), k = 1 + 0.035 * Math.sin(a * 22); v.x *= k; v.z *= k; });
      F.add(Fo, cuff, P.knitDark, 'knit');
    }
    F.add(Fo, F.lath([[0.027, -0.16], [0.026, -0.185], [0.024, -0.2]], 14), P.skin, 'skin');
    figHand(Fo, P.skin, s);
  });

  [['L', -1], ['R', 1]].forEach(function (d) {
    var Lg = parts['leg' + d[0]], s = d[1], ph = s > 0 ? Math.PI / 2 - 0.42 : -Math.PI / 2 - 0.42;
    if (space) {
      var pant = [[0.066, 0.02], [0.068, -0.08], [0.063, -0.2], [0.057, -0.28], [0.06, -0.35], [0.055, -0.42], [0.052, -0.47]];
      F.add(Lg, F.lath(pant, 24), S.pearl, 'suit');
      var panel = pant.slice(1, 6).map(function (q) { return [q[0] + 0.0022, q[1]]; });   // แผงข้างลอยเหนือผ้า 2 มม. (กัน z-fighting)
      F.add(Lg, F.lath(panel, 12, ph + 0.1, 0.64), S.navy, 'suit');
      if (X >= 2) F.add(Lg, F.lath(panel.map(function (q) { return [q[0] + 0.0012, q[1]]; }), 4, ph + 0.06, 0.05), P.accent, 'armor');
      F.add(Lg, F.ell(0.04, 0.042, 0.02, 18, 12), P.accent, 'armor', F.M(0, -0.30, 0.052, -0.12));
      F.add(Lg, F.lath([[0.057, -0.44], [0.059, -0.48], [0.057, -0.55], [0.053, -0.585]], 22), S.pearl, 'armor');
      F.add(Lg, F.lath([[0.0595, -0.445], [0.0605, -0.47]], 22), S.navy, 'armor');
      F.add(Lg, F.lath([[0.0605, -0.473], [0.0605, -0.48]], 22), P.accent, 'armor');
      F.add(Lg, F.lath([[0.058, -0.5], [0.056, -0.56]], 10, s > 0 ? Math.PI / 2 - 0.5 : -Math.PI / 2 - 0.5, 1.0), S.navy, 'armor');
      figSneaker(Lg, { shoe: S.pearl, sole: S.sole, shoeTrim: P.accent }, s, -0.6, true);
    } else {
      F.add(Lg, F.lath([[0.064, 0.02], [0.067, -0.06], [0.066, -0.14], [0.064, -0.155]], 24), P.denim, 'denim');
      var roll = new THREE.TorusGeometry(0.064, 0.012, Math.max(4, F.D(10)), F.D(28)); roll.rotateX(Math.PI / 2);
      F.add(Lg, roll, P.denimLight, 'denim', F.M(0, -0.162, 0));
      F.add(Lg, F.lath([[0.06, -0.14], [0.057, -0.2], [0.05, -0.26], [0.045, -0.29], [0.047, -0.315], [0.053, -0.36], [0.05, -0.41], [0.041, -0.47], [0.034, -0.52], [0.034, -0.56]], 22), P.skin, 'skin');
      F.add(Lg, F.lath([[0.037, -0.515], [0.039, -0.545], [0.038, -0.57]], 18), P.sock, 'cloth');
      figSneaker(Lg, P, s, -0.6);
    }
  });
}

function figSuitTorso(body, P, S) {
  var F = FIG, X = F.lod().extras;
  var torso = [[0.0, 0.53], [0.096, 0.535], [0.104, 0.58], [0.1, 0.66], [0.096, 0.74], [0.103, 0.81], [0.112, 0.865], [0.11, 0.895], [0.096, 0.928], [0.062, 0.955], [0.0, 0.96]];
  F.add(body, F.lath(torso, 36), S.pearl, 'suit', F.M(0, 0, 0, 0, 0, 0, 1, 1, 0.76));
  [-1, 1].forEach(function (s) {
    var c = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    F.add(body, F.lath(torso.slice(1, 9).map(function (p) { return [p[0] + 0.0018, p[1]]; }), 8, c - 0.36, 0.72), S.navy, 'suit', F.M(0, 0, 0, 0, 0, 0, 1, 1, 0.76));
    if (X >= 1) [c - 0.39, c + 0.36].forEach(function (a0) {
      F.add(body, F.lath(torso.slice(1, 9).map(function (p) { return [p[0] + 0.0025, p[1]]; }), 3, a0, 0.03), P.accent, 'armor', F.M(0, 0, 0, 0, 0, 0, 1, 1, 0.76));
    });
  });
  F.add(body, F.roundBox(0.006, 0.26, 0.004, 0.002, 2), S.gray, 'metal', F.M(0, 0.79, 0.0765));
  F.add(body, F.lath([[0.05, 0.935], [0.052, 0.97], [0.049, 0.99]], 28), S.pearl, 'suit');
  F.add(body, F.lath([[0.0525, 0.982], [0.0505, 0.992]], 28), P.accent, 'armor');
  F.add(body, F.lath([[0.1015, 0.6], [0.1025, 0.606], [0.1025, 0.628], [0.1005, 0.634]], 36), S.gray, 'armor', F.M(0, 0, 0, 0, 0, 0, 1, 1, 0.8));
  F.add(body, F.roundBox(0.034, 0.026, 0.01, 0.004, 3), S.grayDark, 'metal', F.M(0, 0.617, 0.083));
  [-1, 1].forEach(function (s) {
    var pts = [new THREE.Vector3(s * 0.062, 0.79, 0.086), new THREE.Vector3(s * 0.064, 0.86, 0.083), new THREE.Vector3(s * 0.066, 0.92, 0.06),
      new THREE.Vector3(s * 0.068, 0.955, 0.0), new THREE.Vector3(s * 0.064, 0.93, -0.06), new THREE.Vector3(s * 0.06, 0.86, -0.088)];
    F.add(body, F.sweep(pts, function () { return [0.011, 0.0035]; }, { segs: 30, radial: 8, up: new THREE.Vector3(0, 0, 1) }), S.gray, 'armor');
    F.add(body, F.roundBox(0.02, 0.014, 0.006, 0.002, 2), S.grayDark, 'metal', F.M(s * 0.062, 0.79, 0.088));
  });
  F.add(body, F.roundBox(0.15, 0.15, 0.065, 0.026, 6), S.pearl, 'armor', F.M(0, 0.80, -0.118));
  F.add(body, F.roundBox(0.12, 0.12, 0.02, 0.014, 4), S.pearlShade, 'armor', F.M(0, 0.80, -0.152));
  [-1, 1].forEach(function (s) { F.add(body, F.roundBox(0.022, 0.05, 0.03, 0.006, 3), P.accent, 'armor', F.M(s * 0.082, 0.82, -0.118)); });
  F.add(body, F.lath([[0.016, -0.05], [0.0185, -0.045], [0.0185, 0.045], [0.016, 0.05]], 18), S.gray, 'metal', F.M(0, 0.80, -0.17));
}

function figGlowTex(P) {
  return canvasTex('figPct_' + P.accent, 128, 128, function (c) {
    c.clearRect(0, 0, 128, 128);
    var g = c.createRadialGradient(64, 64, 6, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.4, P.accentGlow); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.globalAlpha = 0.5; c.fillRect(0, 0, 128, 128); c.globalAlpha = 1;
    c.font = 'bold 74px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = P.accentGlow; c.shadowBlur = 12; c.fillStyle = '#FFFFFF'; c.fillText('%', 64, 68);
    c.shadowBlur = 0; c.fillStyle = P.accent; c.globalAlpha = 0.85; c.fillText('%', 64, 68);
  });
}
function figAddGlow(spine, P) {   // ตรา % + หลอดพลังงานเรืองแสง แนบกระดูกลำตัว
  var B = FIG_BODY, m = new THREE.MeshBasicMaterial({ map: figGlowTex(P), transparent: true, depthWrite: false });
  var badge = new THREE.Mesh(new THREE.PlaneGeometry(0.085, 0.085), m); badge.position.set(0, 0.84 - B.spineY, 0.093); badge.rotation.x = -0.12; badge.name = 'fig_badge'; spine.add(badge);
  var tube = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0145, 0.085, 12), new THREE.MeshBasicMaterial({ color: P.accentGlow }));
  tube.position.set(0, 0.80 - B.spineY, -0.17); tube.name = 'fig_tube'; spine.add(tube);
}
function figContactShadow() {   // เงาสัมผัสใต้เท้า: แผ่นไล่ความเข้มนุ่ม 1 แผ่น
  var tex = canvasTex('figShadow', 128, 128, function (c) {
    var g = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    g.addColorStop(0, 'rgba(20,10,25,0.55)'); g.addColorStop(0.45, 'rgba(20,10,25,0.32)'); g.addColorStop(1, 'rgba(20,10,25,0)');
    c.clearRect(0, 0, 128, 128); c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  var m = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.34), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, 0.003, 0.01); m.renderOrder = -1; m.name = 'fig_shadow';
  return m;
}

// ชุดไฟ: ไฟหลักอุ่นบนซ้ายหน้า · ไฟเติมท้องฟ้า/พื้น · ไฟขอบเย็นด้านหลัง (A-Frame ปิดไฟอัตโนมัติของตัวเองเมื่อมีไฟเหล่านี้)
var FIG_LIGHTS = { hemi: ['#FFF2E6', '#A8909C', 1.35], key: ['#FFF0E0', 1.9, [-1.3, 2.0, 3.0]], rim: ['#C8DCFF', 0.9, [1.6, 1.8, -2.2]] };
function figLights(target) {
  var L = FIG_LIGHTS, hemi = new THREE.HemisphereLight(L.hemi[0], L.hemi[1], L.hemi[2]);
  var key = new THREE.DirectionalLight(L.key[0], L.key[1]); key.position.fromArray(L.key[2]);
  var rim = new THREE.DirectionalLight(L.rim[0], L.rim[1]); rim.position.fromArray(L.rim[2]);
  [hemi, key, rim].forEach(function (l) { l.name = 'fig_light'; target.add(l); });
}
var _figLightsOn = false;
function figEnsureSceneLights() {
  if (_figLightsOn) return; var sc = document.querySelector('a-scene'); if (!sc) return;
  _figLightsOn = true;
  var L = FIG_LIGHTS, add = function () {
    var e1 = document.createElement('a-entity'); e1.setAttribute('light', 'type: hemisphere; color: ' + L.hemi[0] + '; groundColor: ' + L.hemi[1] + '; intensity: ' + L.hemi[2]);
    var e2 = document.createElement('a-entity'); e2.setAttribute('light', 'type: directional; color: ' + L.key[0] + '; intensity: ' + L.key[1]); e2.setAttribute('position', L.key[2].join(' '));
    var e3 = document.createElement('a-entity'); e3.setAttribute('light', 'type: directional; color: ' + L.rim[0] + '; intensity: ' + L.rim[1]); e3.setAttribute('position', L.rim[2].join(' '));
    [e1, e2, e3].forEach(function (e) { e.classList.add('fig-light'); sc.appendChild(e); });
  };
  if (sc.hasLoaded) add(); else sc.addEventListener('loaded', add);
}

// =====================================================================
//  ท่าทาง 11 ท่า + ชั้นอัตโนมัติ 2 ชั้น (หายใจ / กะพริบตา) = 13 สถานะ
//  ค่า [x, y, z] เรเดียน · arm x ลบ = ยกแขนไปหน้า · armL z ลบ / armR z บวก = กางออก
// =====================================================================
var FIG_POSES = {
  idle:       { expr: 'neutral',    spine: [0, 0, 0],        head: [0, 0, 0],          armL: [0.05, 0, -0.10], armR: [0.05, 0, 0.10], foreL: [-0.12, 0, 0], foreR: [-0.12, 0, 0] },
  listening:  { expr: 'neutral',    spine: [0.03, 0, 0],     head: [0.06, 0.1, 0.12],  armL: [0.12, 0, -0.08], armR: [0.12, 0, 0.08], foreL: [-0.35, 0, 0], foreR: [-0.35, 0, 0] },
  speaking:   { expr: 'neutral',    spine: [0.02, 0, 0],     head: [-0.03, 0, 0],      armL: [-0.1, 0, -0.14], armR: [-0.55, 0.1, 0.22], foreL: [-0.2, 0, 0], foreR: [-0.9, 0, 0], talk: true },
  thinking:   { expr: 'thinking',   spine: [0.04, 0, 0.03],  head: [0.08, 0.18, 0.12], armL: [-0.3, 0, 0.36],  armR: [-1.15, 0, -0.32], foreL: [-1.45, 0, 0], foreR: [-2.05, 0, 0] },
  pointing:   { expr: 'happy',      spine: [0, -0.18, 0],    head: [0, -0.35, 0],      armL: [0.05, 0, -0.12], armR: [-0.75, 0, 1.15], foreL: [-0.15, 0, 0], foreR: [-0.15, 0, 0] },
  explaining: { expr: 'neutral',    spine: [0.02, 0, 0],     head: [0, 0, 0],          armL: [-0.7, 0, -0.35], armR: [-0.7, 0, 0.35], foreL: [-0.85, 0, 0], foreR: [-0.85, 0, 0], talk: true, gesture: true },
  happy:      { expr: 'happy',      spine: [-0.06, 0, 0],    head: [-0.12, 0, 0.06],   armL: [-0.5, 0, -0.75], armR: [-0.5, 0, 0.75], foreL: [-1.5, 0, 0], foreR: [-1.5, 0, 0], bounce: true },
  surprised:  { expr: 'surprised',  spine: [-0.08, 0, 0],    head: [-0.1, 0, 0],       armL: [-0.45, 0, -0.35], armR: [-0.45, 0, 0.35], foreL: [-1.6, 0, 0], foreR: [-1.6, 0, 0] },
  concerned:  { expr: 'concerned',  spine: [0.05, 0, 0],     head: [0.1, 0.08, -0.06], armL: [-0.55, 0, 0.12], armR: [-0.55, 0, -0.12], foreL: [-1.5, 0, 0], foreR: [-1.5, 0, 0] },
  sad:        { expr: 'sad',        spine: [0.12, 0, 0],     head: [0.32, 0, 0],       armL: [0.1, 0, -0.04],  armR: [0.1, 0, 0.04], foreL: [-0.05, 0, 0], foreR: [-0.05, 0, 0], slow: true },
  determined: { expr: 'determined', spine: [-0.04, 0, 0],    head: [-0.04, 0, 0],      armL: [-0.4, 0, -0.18], armR: [-0.4, 0, 0.18], foreL: [-1.75, 0, 0], foreR: [-1.75, 0, 0] }
};

// ท่าเฉพาะโมเดล GLB (หัวใหญ่ แขนสั้นกว่า · ยกแขนไม่สูงเกิน เพื่อลดการยืดของแขนเสื้อที่ติดลำตัว)
var FIG_POSES_GLB = {
  pointing:   { armR: [-0.85, 0, 0.75], foreR: [-0.35, 0, 0] },
  thinking:   { armL: [-0.35, 0, 0.18], foreL: [-1.4, 0, 0], armR: [-0.95, 0, 0.12], foreR: [-2.0, 0, 0], head: [0.1, 0.15, 0.14] },
  happy:      { armL: [-0.55, 0, -0.45], armR: [-0.55, 0, 0.45], foreL: [-1.7, 0, 0], foreR: [-1.7, 0, 0] },
  explaining: { armL: [-0.65, 0, -0.2], armR: [-0.65, 0, 0.2], foreL: [-0.9, 0, 0], foreR: [-0.9, 0, 0] },
  surprised:  { armL: [-0.5, 0, -0.25], armR: [-0.5, 0, 0.25], foreL: [-1.9, 0, 0], foreR: [-1.9, 0, 0] },
  concerned:  { armL: [-0.6, 0, 0.18], armR: [-0.6, 0, -0.18], foreL: [-1.6, 0, 0], foreR: [-1.6, 0, 0] },
  determined: { armL: [-0.45, 0, -0.1], armR: [-0.45, 0, 0.1], foreL: [-1.9, 0, 0], foreR: [-1.9, 0, 0] }
};
function figApplyPose(rig, t, dt) {
  var P = FIG_POSES[rig.state] || FIG_POSES.idle;
  if (rig.glb && FIG_POSES_GLB[rig.state]) P = Object.assign({}, P, FIG_POSES_GLB[rig.state]);
  var k = Math.min(1, dt * (P.slow ? 2.5 : 5)), B = rig.bones;
  var cur = rig._pose = rig._pose || {};
  function lerpRot(name, target, extra) {
    var c = cur[name] = cur[name] || [B[name].rotation.x, B[name].rotation.y, B[name].rotation.z];
    for (var i = 0; i < 3; i++) c[i] += (target[i] + extra[i] - c[i]) * k;
    B[name].rotation.set(c[0], c[1], c[2]);
  }
  var br = Math.sin(t * 1.6), sway = Math.sin(t * 0.55 + rig.phase), gest = P.gesture ? Math.sin(t * 2.4) : 0, talk = P.talk ? Math.sin(t * 3.1) : 0;
  var bounce = P.bounce ? Math.abs(Math.sin(t * 4.2)) : 0;
  lerpRot('spine', P.spine, [br * 0.012 - bounce * 0.03, sway * 0.03, sway * 0.018]);   // หายใจ + ถ่ายน้ำหนัก (เฉพาะลำตัว → เท้าไม่ไถล)
  lerpRot('head', P.head, [-br * 0.008 + talk * 0.025, -sway * 0.04 + Math.sin(t * 0.37) * 0.05, -sway * 0.012]);
  lerpRot('armL', P.armL, [gest * 0.12 + br * 0.01, 0, -br * 0.008]);
  lerpRot('armR', P.armR, [-gest * 0.12 + br * 0.01 + talk * 0.06, 0, br * 0.008]);
  lerpRot('foreL', P.foreL, [gest * 0.15, 0, 0]);
  lerpRot('foreR', P.foreR, [-gest * 0.15 + talk * 0.08, 0, 0]);
  B.spine.scale.set(1 + br * 0.006, 1 + br * 0.004, 1 + br * 0.01);
  var want = {}; want[P.expr] = 1;
  if (P.talk) { var m = (Math.sin(t * 13) * 0.5 + 0.5) * (Math.sin(t * 5.3) * 0.3 + 0.7); want.talkA = m * 0.9; want.talkO = (1 - m) * 0.25; }
  figFaceBlend(rig, want, dt);
  var es = P.expr === 'surprised' ? 1.1 : P.expr === 'happy' ? 0.9 : 1;
  rig.eyes.forEach(function (e) { e.scale.y += (es - e.scale.y) * k; });
}
function figFaceBlend(rig, want, dt) {
  var f = rig.face; if (!f) return;
  var inf = f.morphTargetInfluences, d = f.morphTargetDictionary;
  Object.keys(d).forEach(function (nm) { if (nm === 'neutral') return; var i = d[nm]; inf[i] += ((want[nm] || 0) - inf[i]) * Math.min(1, dt * 10); });
}
function figUpdate(rig, t, dt) {
  if (!rig.gameBlink) {   // กะพริบตาอัตโนมัติ (ช่วงสุ่ม 2.5–5 วินาที) · ในเกม game.js คุม lids เอง
    if (t > rig.nextBlink) { rig.blinkT = t; rig.nextBlink = t + 2.5 + Math.random() * 2.5; }
    rig.lids.visible = t - rig.blinkT < 0.12;
  }
  var EW = null;
  if (rig.glb && !rig.posing) {                                         // อารมณ์ตามบทพูด (ในเกม)
    var cc0 = window.Cast && Cast[rig.kind];
    EW = figEmoBlend(rig, cc0 ? cc0.name : '', dt);
    if (cc0 && cc0.msg && performance.now() < cc0.msgUntil) { EW.happy = Math.max(EW.happy || 0, 0.8); }   // เชียร์
  }
  if (rig.faceDecal) {                                                 // GLB: ปากขยับตอนพูด (ในเกม = ตัวละครเป็นผู้พูด · โหมดจัดท่า = ท่าที่มี talk)
    var cc = window.Cast && Cast[rig.kind];
    var PW = rig.posing && rig.state && FIG_EMOS[{ happy: 'happy', surprised: 'surprised', concerned: 'worried', sad: 'sad', determined: 'determined', thinking: 'thinking' }[rig.state]] ? (function () { var o = {}; o[{ happy: 'happy', surprised: 'surprised', concerned: 'worried', sad: 'sad', determined: 'determined', thinking: 'thinking' }[rig.state]] = 1; return o; })() : null;
    figMouthTick(rig, t, rig.posing ? !!(FIG_POSES[rig.state] || {}).talk : !!(cc && cc.speaking), dt, EW || PW || {});
  }
  if (rig.posing) return figApplyPose(rig, t, dt);
  // โหมดในเกม: เกมคุมแขน ขา ศีรษะ · ชั้นนี้เพิ่มลมหายใจ ถ่ายน้ำหนัก ปากขยับตอนพูด และยิ้มตอนเชียร์
  var br = Math.sin(t * 1.6), sway = Math.sin(t * 0.55 + rig.phase);
  rig.bones.spine.rotation.set(br * 0.012, sway * 0.03, sway * 0.018); rig.bones.spine.scale.set(1 + br * 0.006, 1 + br * 0.004, 1 + br * 0.01);
  var c = window.Cast && Cast[rig.kind], speaking = !!(c && c.speaking), cheer = !!(c && c.msg && performance.now() < c.msgUntil);
  var m = speaking ? (Math.sin(t * 13) * 0.5 + 0.5) * (Math.sin(t * 5.3) * 0.3 + 0.7) : 0;
  figFaceBlend(rig, { talkA: m * 0.85, talkO: speaking ? (1 - m) * 0.2 : 0, happy: cheer ? 1 : 0 }, dt);
  if (EW) figEmoBodyApply(rig, EW, t);                                 // ท่าทางตามอารมณ์ (บวกทับท่าที่เกมสั่ง แล้วคืนค่าหลังวาด)
}

// =====================================================================
//  ตัวสร้างหลัก
// =====================================================================
function figPickLod() {
  if (window.FIG_FORCE_LOD) return window.FIG_FORCE_LOD;
  var q = window.SQ && SQ.quality;
  if (/OculusBrowser|Quest|Pico/i.test(navigator.userAgent)) return 'vr';
  return q === 'LOW' ? 'low' : q === 'MEDIUM' ? 'medium' : q === 'ULTRA' ? 'ultra' : 'high';
}
function figBuild(kind, outfit, lodName) {
  lodName = lodName || figPickLod();
  FIG.setLod(FIG_LOD[lodName] || FIG_LOD.high);
  var P = FIG_CFG[kind], parts = { body: [], head: [], armL: [], foreL: [], armR: [], foreR: [], legL: [], legR: [] };
  figBuildBody(kind, P, outfit, parts);
  figBuildHead(kind, P, parts.head);
  var sk = figSkin(parts), b = sk.bones;
  var root = new THREE.Group(); root.name = 'fig_' + kind + '_' + outfit; root.add(sk.mesh);
  var face = figBuildFace(kind, P, b.head);
  if (outfit === 'space') figAddGlow(b.spine, P);
  var shadow = figContactShadow(); root.add(shadow);
  var rig = {
    root: root, mesh: sk.mesh, bones: b, spine: b.spine, head: b.head, armL: b.armL, armR: b.armR, foreL: b.foreL, foreR: b.foreR, legL: b.legL, legR: b.legR,
    lids: face.lids, face: face.face, eyes: face.eyes, shadow: shadow, height: FIG_CFG.height, kind: kind, outfit: outfit, lod: lodName,
    state: 'idle', posing: false, gameBlink: true, phase: kind === 'lyra' ? 0 : 1.7, nextBlink: 2, blinkT: -9,
    stats: { verts: sk.verts, materials: sk.mats },
    setState: function (s) { this.state = FIG_POSES[s] ? s : 'idle'; this.posing = true; this.gameBlink = false; }
  };
  rig.armL.rotation.z = -0.10; rig.armR.rotation.z = 0.10;
  var last = -1;   // ชั้นแอนิเมชันทำงานก่อนวาดทุกเฟรม (ไม่ต้องแก้ game.js)
  sk.mesh.onBeforeRender = function () {
    var t = (rig.clock ? rig.clock() : performance.now() / 1000); if (t === last) return;
    var dt = last < 0 ? 0.016 : Math.max(0, Math.min(0.1, t - last)); last = t; figUpdate(rig, t, dt);
  };
  return rig;
}

var _figOldBuild = typeof window.buildCharacter === 'function' ? window.buildCharacter : null;   // ของเดิม (ตัวที่ยังไม่ปั้นใหม่)
window.FIG_READY = { lyra: true, kai: true };
window.buildCharacter = function (kind, outfit) {
  outfit = outfit === 'space' ? 'space' : 'casual';
  if (!FIG_READY[kind] && _figOldBuild) return _figOldBuild(kind, outfit);
  figEnsureSceneLights();
  return figBuild(kind, outfit);
};

// =====================================================================
//  โมเดล GLB (ปั้นจริง) + โครงกระดูกอัตโนมัติ
//  - สร้างตัวโค้ดก่อนทันที (เกมเริ่มได้เลย) แล้วสลับเป็น GLB เมื่อโหลดเสร็จ · โหลดไม่ได้ = ใช้ตัวโค้ดต่อ
//  - น้ำหนักกระดูกคำนวณตอนโหลดจากตำแหน่งข้อต่อใน FIG_GLB (ข้อต่อวัดจากการตัดภาคตัดของโมเดล)
//  - ใช้กระดูกชุดเดียวกับตัวโค้ด → เกม ท่าทาง สถานะ ใช้ได้เหมือนเดิม
// =====================================================================
var FIG_GLB = {
  base: '../hub/char/',
  lyra: {
    casual: {
      // ไฟล์ท่า A-pose (แขนกางราว 31°) → แยกแขนจากลำตัวได้สะอาด
      file: { ultra: 'lyra_home_hi.glb', high: 'lyra_home_hi.glb', medium: 'lyra_home_md.glb', vr: 'lyra_home_vr.glb', low: 'lyra_home_low.glb' },
      height: 1.32, lift: 0.2,
      face: { mouth: [0, 1.006, 0.042, 0.03], eyes: [0.044, 1.0625, 0.038, 0.032], clean: true },   // ปากขยับตอนพูด + เปลือกตากะพริบ (ตำแหน่งวัดจากภาพหน้าตรง)
      // พิกัดตัวละคร (เมตร) หลังปรับสูง 1.32 · หน้า +z · วัดจากการตัดภาคตัดของโมเดล (ด้านขวา +x · ซ้ายสะท้อน)
      // วางเทียบบนภาพโมเดลจริง (หมุดตรวจสอบ): ไหล่ = รอยต่อแขนเสื้อ · ศอก = กลางแขนเสื้อที่ย่น · ข้อมือ = รอยต่อมือ
      joints: { spine: [0, 0.50, 0.02], head: [0, 0.925, -0.03], shoulder: [0.098, 0.877, 0.013], elbow: [0.186, 0.756, 0.02], wrist: [0.274, 0.624, 0.029], tip: [0.351, 0.525, 0.03], hip: [0.065, 0.45, 0.027] },
      arm: { mode: 'axis', r0: 0.066, r1: 0.096, torsoW: [[0.60, 0.150], [0.70, 0.150], [0.76, 0.116], [0.86, 0.10]] },   // ความกว้างครึ่งลำตัวตามความสูง (ห้ามดึงตัวเสื้อไปกับแขน)
      leg: { top: 0.445, blend: 0.04 }
    },
    space: {
      // ชุดผู้พิทักษ์ (แขนกางราว 20°) · ตรา % ในไฟล์ AI เพี้ยน → วางตราเรืองแสงทับที่หน้าอก
      file: { ultra: 'lyra_guardian_hi.glb', high: 'lyra_guardian_hi.glb', medium: 'lyra_guardian_md.glb', vr: 'lyra_guardian_vr.glb', low: 'lyra_guardian_low.glb' },
      height: 1.32, lift: 0.2,
      face: { mouth: [0, 1.014, 0.052, 0.03], eyes: [0.042, 1.07, 0.04, 0.034], clean: true },
      joints: { spine: [0, 0.52, 0.035], head: [0, 0.925, -0.03], shoulder: [0.122, 0.872, 0.047], elbow: [0.163, 0.74, 0.05], wrist: [0.20, 0.60, 0.05], tip: [0.236, 0.488, 0.05], hip: [0.065, 0.45, 0.054] },
      arm: { mode: 'axis', r0: 0.045, r1: 0.066, soft: [0.003, 0.004], useNormal: true, torsoW: [[0.55, 0.15], [0.60, 0.138], [0.66, 0.131], [0.72, 0.132], [0.78, 0.125], [0.87, 0.10]] },   // แขนชิดตัว: เส้นแบ่งคม
      leg: { top: 0.445, blend: 0.04 },
      badge: { y: 0.847, z: 0.163, size: 0.088, tilt: -0.12 }
    }
  },
  kai: {
    casual: {
      // ไคชุดอยู่บ้าน (A-pose แขนสั้น) · ข้อต่อวางเทียบหมุดบนโมเดลจริง
      file: { ultra: 'kai_home_hi.glb', high: 'kai_home_hi.glb', medium: 'kai_home_md.glb', vr: 'kai_home_vr.glb', low: 'kai_home_low.glb' },
      height: 1.32, lift: 0.18,
      face: { mouth: [0, 1.045, 0.085, 0.032], eyes: [0.049, 1.099, 0.046, 0.04], clean: true, smile: 1.4 },
      joints: { spine: [0, 0.50, -0.01], head: [0, 0.93, -0.02], shoulder: [0.131, 0.90, -0.02], elbow: [0.183, 0.762, 0.0], wrist: [0.256, 0.658, 0.02], tip: [0.357, 0.553, 0.02], hip: [0.065, 0.45, -0.01] },
      arm: { mode: 'axis', r0: 0.05, r1: 0.072, useNormal: true, torsoW: [[0.55, 0.152], [0.72, 0.15], [0.76, 0.142], [0.82, 0.128], [0.90, 0.11]] }, palmTwist: 1.3,
      leg: { top: 0.445, blend: 0.04 }
    },
    space: {
      // ไคชุดผู้พิทักษ์ (A-pose แขนพอง ชิดตัว ~2 ซม.) · ตราในไฟล์ไม่ใช่ % → วางตราเรืองแสงทับ
      file: { ultra: 'kai_guardian_hi.glb', high: 'kai_guardian_hi.glb', medium: 'kai_guardian_md.glb', vr: 'kai_guardian_vr.glb', low: 'kai_guardian_low.glb' },
      height: 1.32, lift: 0.18,
      face: { mouth: [0, 1.047, 0.058, 0.03], eyes: [0.043, 1.101, 0.042, 0.037], clean: true },
      joints: { spine: [0, 0.50, -0.02], head: [0, 0.925, -0.04], shoulder: [0.125, 0.885, -0.006], elbow: [0.185, 0.752, 0.005], wrist: [0.24, 0.648, 0.023], tip: [0.292, 0.531, 0.025], hip: [0.065, 0.45, 0.0] },
      arm: { mode: 'axis', r0: 0.055, r1: 0.08, soft: [0.003, 0.004], useNormal: true, torsoW: [[0.55, 0.15], [0.60, 0.148], [0.66, 0.138], [0.70, 0.134], [0.73, 0.134], [0.75, 0.122], [0.78, 0.106], [0.81, 0.098], [0.87, 0.10]] },
      leg: { top: 0.445, blend: 0.04 },
      badge: { y: 0.887, z: 0.092, size: 0.072, tilt: -0.1 }
    }
  }
};
function figSegDist(px, py, ax, ay, bx, by) {   // ระยะจากจุดถึงส่วนของเส้น + ตำแหน่งตามเส้น (0..1)
  var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, t = L2 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0, tc = Math.max(0, Math.min(1, t));
  var qx = ax + dx * tc - px, qy = ay + dy * tc - py; return [Math.sqrt(qx * qx + qy * qy), t];
}
function figGlbWeights(cfg, x, y, z, nx) {
  var I = function (n) { return FIG_BONES.indexOf(n); }, J = cfg.joints, A = cfg.arm, ax = Math.abs(x), side = x < 0 ? 'L' : 'R';
  var W = {};
  var add = function (n, w) { if (w > 0) W[n] = (W[n] || 0) + w; };
  var head = figSmooth(J.head[1] - 0.02, J.head[1] + 0.03, y);
  var rest = 1 - head; add('head', head);
  if (A.mode === 'axis') {   // ท่า A-pose: แขนคือจุดที่อยู่ใกล้แกนแขน (ไหล่→ศอก→ข้อมือ→ปลายนิ้ว)
    var S = J.shoulder, E = J.elbow, Wr = J.wrist, Tp = J.tip;
    var up = figSegDist(ax, y, S[0], S[1], E[0], E[1]), lo1 = figSegDist(ax, y, E[0], E[1], Wr[0], Wr[1]), lo2 = figSegDist(ax, y, Wr[0], Wr[1], Tp[0], Tp[1]);
    var dLo = Math.min(lo1[0], lo2[0]), d = Math.min(up[0], dLo);
    var tw = A.torsoW, tx = tw[0][1];
    for (var ti = 0; ti < tw.length - 1; ti++) if (y >= tw[ti][0] && y <= tw[ti + 1][0]) tx = tw[ti][1] + (tw[ti + 1][1] - tw[ti][1]) * (y - tw[ti][0]) / (tw[ti + 1][0] - tw[ti][0]);
    if (y > tw[tw.length - 1][0]) tx = tw[tw.length - 1][1];
    // ทิศผิวช่วยแยกช่วงที่แขนชิดลำตัว: ผิวหันเข้าหาลำตัว = ด้านในแขน · ผิวหันออก = ข้างลำตัว
    var nxs = (nx || 0) * (x < 0 ? -1 : 1);
    if (A.useNormal) tx += nxs > 0.25 ? 0.012 : nxs < -0.25 ? -0.022 : 0;
    var sf = A.soft || [0.006, 0.01], armA = (1 - figSmooth(A.r0, A.r1, d)) * figSmooth(tx - sf[0], tx + sf[1], ax) * rest;
    if (ax > S[0] + 0.12 && y < S[1]) armA = rest;   // ไกลจากลำตัวมาก = แขนแน่นอน
    if (armA > 0) {
      // ขอบแขนเสื้อที่พับไว้ตรงศอกให้ติดต้นแขนทั้งวง (ไม่ฉีกตอนงอ) · ผิวปลายแขนใต้ขอบเสื้อตามปลายแขน
      var fore = figSmooth(0.88, 1.1, up[1]);                                   // ผ้าแขนเสื้อรอบศอกโค้งตามการงอ (ผสม 2 กระดูก)
      if (dLo < up[0]) fore = Math.max(fore, figSmooth(-0.06, 0.1, lo1[1]));    // ปลายแขน มือ นิ้ว = กระดูกปลายแขนทั้งหมด
      var sh = 0.5 * (1 - figSmooth(0.02, 0.3, up[1]));          // โคนไหล่ผสมลำตัว
      add('fore' + side, armA * fore); add('arm' + side, armA * (1 - fore) * (1 - sh)); add('spine', armA * (1 - fore) * sh);
    }
    var bodyA = rest - armA;
    if (bodyA > 0) {
      var legA = 1 - figSmooth(cfg.leg.top - cfg.leg.blend, cfg.leg.top + 0.02, y);
      if (legA > 0) { var cA = figSmooth(0.0, 0.02, ax); add('legL', bodyA * legA * (x < 0 ? 0.5 + 0.5 * cA : 0.5 - 0.5 * cA)); add('legR', bodyA * legA * (x < 0 ? 0.5 - 0.5 * cA : 0.5 + 0.5 * cA)); }
      var torA = bodyA * (1 - legA), spA = figSmooth(J.spine[1] - 0.02, J.spine[1] + 0.08, y);
      add('spine', torA * spA); add('root', torA * (1 - spA));
    }
    var oA = Object.keys(W).map(function (n) { return [I(n), W[n]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4), sA = 0;
    oA.forEach(function (q) { sA += q[1]; }); oA.forEach(function (q) { q[1] /= sA || 1; });
    return oA;
  }
  // แขน: อยู่นอกแนวลำตัว และต่ำกว่าไหล่ · มือห้อยต่ำกว่าเอว
  // เกณฑ์แยกแขนจากลำตัวตามความสูง: ชายเสื้อคลุมบานถึง ±0.146 ช่วงสะโพก · ช่วงแขนเสื้อติดลำตัวใช้ช่วงผสมกว้าง · ไหล่แคบลง
  var arm = 0, inner, outer;
  if (y > cfg.leg.top - 0.03 && y < A.top) {
    if (y < 0.655) { inner = 0.150; outer = 0.163; }
    else if (y < 0.80) { var k = figSmooth(0.655, 0.80, y); inner = 0.150 - 0.012 * k; outer = inner + (cfg.armHard ? 0.004 : 0.013 + 0.0 * k); }
    else { var k2 = figSmooth(0.80, A.top, y); inner = 0.138 - 0.02 * k2; outer = 0.155 - 0.01 * k2; }
    arm = figSmooth(inner, outer, ax) * (1 - figSmooth(A.top - 0.04, A.top, y));
  }
  arm *= rest;
  if (arm > 0) {
    var fore = 1 - figSmooth(A.elbowY - 0.025, A.elbowY + 0.02, y);
    var shoulderBlend = 0.45 * figSmooth(J.shoulder[1] - 0.03, J.shoulder[1] + 0.03, y);
    add('fore' + side, arm * fore); add('arm' + side, arm * (1 - fore) * (1 - shoulderBlend)); add('spine', arm * (1 - fore) * shoulderBlend);
  }
  var body = rest - arm;
  if (body > 0) {
    var leg = 1 - figSmooth(cfg.leg.top - cfg.leg.blend, cfg.leg.top + 0.02, y);
    if (leg > 0) {
      var c = figSmooth(0.0, 0.02, ax);   // กลางเป้า: แบ่งครึ่งซ้ายขวา
      add('legL', body * leg * (x < 0 ? 0.5 + 0.5 * c : 0.5 - 0.5 * c)); add('legR', body * leg * (x < 0 ? 0.5 - 0.5 * c : 0.5 + 0.5 * c));
    }
    var torso = body * (1 - leg), sp = figSmooth(J.spine[1] - 0.02, J.spine[1] + 0.08, y);
    add('spine', torso * sp); add('root', torso * (1 - sp));
  }
  var out = Object.keys(W).map(function (n) { return [I(n), W[n]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 4);
  var s = 0; out.forEach(function (q) { s += q[1]; }); out.forEach(function (q) { q[1] /= s || 1; });
  return out;
}
// มุมแขนในไฟล์ (จากแนวดิ่ง) → ใช้ bind กระดูกในท่าเดียวกับไฟล์ แล้วเกมหมุนจาก "แขนห้อยตรง" ตามปกติ
function figArmAngles(cfg) {
  var J = cfg.joints, S = J.shoulder, E = J.elbow, Wr = J.wrist || J.elbow;
  var aUp = Math.atan2(E[0] - S[0], S[1] - E[1]), aLo = Math.atan2(Wr[0] - E[0], E[1] - Wr[1]) - aUp;
  return { up: aUp, lo: J.wrist ? aLo : 0, lenUp: Math.hypot(E[0] - S[0], E[1] - S[1]) };
}
function figPlaceBonesGLB(b, cfg) {
  var J = cfg.joints;
  if (cfg.arm && cfg.arm.mode === 'axis') {
    var ang = figArmAngles(cfg);
    b.spine.position.set(J.spine[0], J.spine[1], J.spine[2]);
    b.head.position.set(J.head[0] - J.spine[0], J.head[1] - J.spine[1], J.head[2] - J.spine[2]);
    [['L', -1], ['R', 1]].forEach(function (d) {
      var s = d[1];
      b['arm' + d[0]].position.set(s * J.shoulder[0] - J.spine[0], J.shoulder[1] - J.spine[1], J.shoulder[2] - J.spine[2]);
      b['fore' + d[0]].position.set(0, -ang.lenUp, J.elbow[2] - J.shoulder[2]);
      b['arm' + d[0]].rotation.set(0, 0, s * ang.up); b['fore' + d[0]].rotation.set(0, -s * (cfg.palmTwist || 0), s * ang.lo);   // ท่า bind = ท่าในไฟล์ (palmTwist: ไฟล์หงายฝ่ามือ → บิดกลับให้ฝ่ามือหันเข้าหาขา)
      b['leg' + d[0]].position.set(s * J.hip[0], J.hip[1], J.hip[2]);
    });
    return;
  }
  b.spine.position.set(J.spine[0], J.spine[1], J.spine[2]);
  b.head.position.set(J.head[0] - J.spine[0], J.head[1] - J.spine[1], J.head[2] - J.spine[2]);
  [['L', -1], ['R', 1]].forEach(function (d) {
    var s = d[1];
    b['arm' + d[0]].position.set(s * J.shoulder[0] - J.spine[0], J.shoulder[1] - J.spine[1], J.shoulder[2] - J.spine[2]);
    b['fore' + d[0]].position.set(s * (J.elbow[0] - J.shoulder[0]), J.elbow[1] - J.shoulder[1], J.elbow[2] - J.shoulder[2]);
    b['leg' + d[0]].position.set(s * J.hip[0], J.hip[1], J.hip[2]);
  });
}
var _figGlbCache = {};
function figLoadGLB(url, cb) {
  if (!THREE.GLTFLoader) return cb(null);
  var c = _figGlbCache[url];
  if (c && c.data) return cb(c.data);
  if (c) return c.wait.push(cb);
  c = _figGlbCache[url] = { wait: [cb] };
  new THREE.GLTFLoader().load(url, function (g) { c.data = g; c.wait.forEach(function (f) { f(g); }); c.wait = []; },
    undefined, function () { c.wait.forEach(function (f) { f(null); }); delete _figGlbCache[url]; });
}
// สลับเรขาคณิตของ rig เป็น GLB (กระดูกเดิม · เกมไม่ต้องรู้)

// =====================================================================
// ใบหน้าของโมเดล GLB: ปากขยับตอนพูด + เปลือกตากะพริบ
// หน้าในไฟล์เป็นภาพวาดนิ่ง → วางแผ่นบาง ๆ แนบผิวหน้าจริง (ผูกกระดูกหัวเดียวกับตัว) วาดปาก/เปลือกตาสด ๆ บนผืนผ้าใบ
// ตอนไม่พูด/ไม่กะพริบ ซ่อนแผ่นไว้ → เห็นหน้าเดิมจากไฟล์ทุกอย่าง
// =====================================================================
function figSkinSampler(map) {                                       // อ่านสีผิวจากภาพสีของโมเดล (ย่อเหลือ 256 พิกเซลครั้งเดียว)
  var img = map && map.image; if (!img) return null;
  try {
    var c = document.createElement('canvas'); c.width = c.height = 256; var x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, 256, 256); var d = x.getImageData(0, 0, 256, 256).data, flip = map.flipY;
    return function (u, v) { var px = Math.max(0, Math.min(255, u * 256 | 0)), py = Math.max(0, Math.min(255, (flip ? 1 - v : v) * 256 | 0)), i = (py * 256 + px) * 4; return [d[i], d[i + 1], d[i + 2]]; };
  } catch (e) { return null; }
}
function figDecal(mesh, geo, mat, cx, cy, w, h, cvW, cvH, sample, ringFrom, ztol) {
  ztol = ztol || 0.03;
  var pos = geo.attributes.position, nor = geo.attributes.normal, uv = geo.attributes.uv, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  var idx = geo.index ? geo.index.array : null, tc = idx ? idx.length : pos.count, zMax = -9;
  var inR = function (k) { var dx = (pos.getX(k) - cx) / (w / 2), dy = (pos.getY(k) - cy) / (h / 2); return dx * dx + dy * dy; };
  for (var k = 0; k < pos.count; k++) if (inR(k) < 0.45 && nor.getZ(k) > 0.2) zMax = Math.max(zMax, pos.getZ(k));   // ความลึกวัดจากกลางแผ่น (ไม่เอาผมหน้าม้าที่ขอบ)
  if (zMax < -8) return null;
  var P = [], N = [], U = [], SI = [], SW = [], ring = [0, 0, 0, 0];
  for (var f = 0; f < tc; f += 3) {
    var t3 = idx ? [idx[f], idx[f + 1], idx[f + 2]] : [f, f + 1, f + 2], ok = true;
    for (var q = 0; q < 3; q++) { var kk = t3[q]; if (inR(kk) > 1.4 || pos.getZ(kk) < zMax - ztol || nor.getZ(kk) < 0.05) { ok = false; break; } }
    if (!ok) continue;
    t3.forEach(function (kk) {
      var o = 0.0007;
      P.push(pos.getX(kk) + nor.getX(kk) * o, pos.getY(kk) + nor.getY(kk) * o, pos.getZ(kk) + nor.getZ(kk) * o);
      N.push(nor.getX(kk), nor.getY(kk), nor.getZ(kk));
      U.push((pos.getX(kk) - cx) / w + 0.5, (pos.getY(kk) - cy) / h + 0.5);
      for (var j = 0; j < 4; j++) { SI.push(si.getComponent(kk, j)); SW.push(sw.getComponent(kk, j)); }
      var r = inR(kk);
      if (sample && uv && r > ringFrom && r < 1.35) { var c = sample(uv.getX(kk), uv.getY(kk)); ring[0] += c[0]; ring[1] += c[1]; ring[2] += c[2]; ring[3]++; }
    });
  }
  if (!P.length) return null;
  var g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4));
  var cv = document.createElement('canvas'); cv.width = cvW; cv.height = cvH;
  var tex = new THREE.CanvasTexture(cv); if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  var m = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: mat.roughness, metalness: 0,
    emissive: new THREE.Color(0xFFFFFF), emissiveMap: tex, emissiveIntensity: mat.emissiveIntensity || 0.2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.color.copy(mat.color); m.emissive.copy(mat.emissive);
  var d = new THREE.SkinnedMesh(g, m); d.frustumCulled = false; d.renderOrder = 3;
  d.bind(mesh.skeleton, mesh.bindMatrix);
  var skin = ring[3] ? 'rgb(' + (ring[0] / ring[3] | 0) + ',' + (ring[1] / ring[3] | 0) + ',' + (ring[2] / ring[3] | 0) + ')' : '#E8B9A2';
  return { mesh: d, cv: cv, ctx: cv.getContext('2d'), tex: tex, skin: skin, ring: ring };
}
function figFaceDecals(rig, mesh, geo, mat, F) {
  var sample = figSkinSampler(mat.map), out = {};
  var M = F.mouth, E = F.eyes;
  // ปาก: แผ่นกว้างกว่าปากที่วาดไว้ 1.7 เท่า (ปิดปากเดิมให้มิดตอนอ้าปาก)
  out.mouth = figDecal(mesh, geo, mat, M[0], M[1], M[2] * 1.7, M[3] * 1.9, 256, 160, sample, 0.55, F.ztol);
  if (out.mouth) {
    var mm = out.mouth; mm.w = M[2]; mm.mesh.visible = false; mm.mesh.name = 'fig_mouth'; rig.root.add(mm.mesh);
    // สีริมฝีปาก: เข้มกว่าผิวไปทางชมพูอมแดง
    var sc = mm.ring[3] ? [mm.ring[0] / mm.ring[3], mm.ring[1] / mm.ring[3], mm.ring[2] / mm.ring[3]] : [232, 185, 162];
    mm.lip = 'rgb(' + (sc[0] * 0.8 | 0) + ',' + (sc[1] * 0.52 | 0) + ',' + (sc[2] * 0.52 | 0) + ')';
    mm.lipSoft = 'rgba(' + (sc[0] * 0.92 | 0) + ',' + (sc[1] * 0.66 | 0) + ',' + (sc[2] * 0.66 | 0) + ',0.75)';
    if (F.lip) { mm.lip = F.lip; mm.lipSoft = 'rgba(150,80,66,0.55)'; }
    mm.clean = !!F.clean; mm.smile = F.smile || 1; mm.hideIdle = !!F.hideIdle;
    if (mm.clean && !mm.hideIdle) { mm.mesh.visible = true; figMouthDraw(mm, 0, 0); }
  }
  // เปลือกตา: แผ่นละข้าง แนบผิวตาจริง · ซ่อนไว้ แล้วแสดงตามจังหวะกะพริบของ rig.lids
  out.lids = [];
  if (E) [-1, 1].forEach(function (sg) {
    var L = figDecal(mesh, geo, mat, sg * E[0], E[1], E[2] * 1.45, E[3] * 1.55, 128, 96, sample, 0.85);
    if (!L) return;
    var lidCol = L.skin;
    if (out.mouth && out.mouth.ring[3]) { var rr = out.mouth.ring; lidCol = 'rgb(' + (rr[0] / rr[3] * 0.9 | 0) + ',' + (rr[1] / rr[3] * 0.86 | 0) + ',' + (rr[2] / rr[3] * 0.86 | 0) + ')'; }   // ผิวรอบตาเข้มกว่ารอบปากเล็กน้อย
    L.lidCol = lidCol; L.sg = sg; figLidDraw(L, 1);
    L.tex.needsUpdate = true; L.mesh.name = 'fig_lid'; L.mesh.visible = false; rig.root.add(L.mesh); out.lids.push(L);
  });
  rig.faceDecal = out;
}
// อ้าปาก 0..1 + รูปปาก (ow = ปากกลม 0..1)

// เปลือกตาบนลดลงสัดส่วน f (1 = หลับตา) · ขอบล่างของเปลือกตามีเส้นขนตา
function figLidDraw(L, f) {
  f = Math.round(f * 10) / 10; if (L.f === f) return; L.f = f;
  var c = L.ctx, W = 128, H = 96, ew = W / 1.45 * 0.5, eh = H / 1.55 * 0.5, rx = ew * 1.22, ry = eh * 1.25;
  c.clearRect(0, 0, W, H);
  var lg = c.createRadialGradient(0, 0, 0, 0, 0, 1); lg.addColorStop(0, L.lidCol); lg.addColorStop(0.9, L.lidCol); lg.addColorStop(1, 'rgba(0,0,0,0)');
  var top = H / 2 - ry, edge = top + ry * 2 * Math.min(1, f * 0.55 + (f >= 1 ? 0.45 : 0));   // ขอบล่างเปลือกตา
  c.save(); c.beginPath(); c.rect(0, 0, W, f >= 1 ? H : edge); c.clip();
  c.translate(W / 2, H / 2); c.scale(rx, ry); c.fillStyle = lg; c.beginPath(); c.arc(0, 0, 1, 0, Math.PI * 2); c.fill(); c.restore();
  c.strokeStyle = '#2A1B17'; c.lineWidth = 5; c.lineCap = 'round';
  if (f >= 1) { c.beginPath(); c.ellipse(W / 2, H / 2 + eh * 0.05, ew * 0.95, eh * 0.42, 0, Math.PI * 0.08, Math.PI * 0.92); c.stroke(); }
  else { c.beginPath(); c.moveTo(W / 2 - ew * 0.95, edge + 2); c.quadraticCurveTo(W / 2, edge - 4, W / 2 + ew * 0.95, edge + 2); c.stroke(); }
  L.tex.needsUpdate = true;
}
function figMouthDraw(mm, open, ow, fe) {
  fe = fe || FIG_EMO_FACE.neutral;
  var key = (open * 12 | 0) + ':' + (ow * 4 | 0) + ':' + (fe.smile * 10 | 0) + ':' + (fe.wide * 10 | 0) + ':' + (fe.skew ? 1 : 0) + ':' + ((fe.rest || 0) * 10 | 0); if (key === mm.key) return; mm.key = key;
  var c = mm.ctx, W = 256, H = 160; c.clearRect(0, 0, W, H);
  if (!mm.clean) {                                                                    // ไฟล์ที่ยังมีปากวาดไว้: ปิดด้วยผิวขอบนุ่มก่อน
    var g = c.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, W / 2);
    g.addColorStop(0, mm.skin); g.addColorStop(0.62, mm.skin); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.scale(1, H / W); c.fillStyle = g; c.fillRect(0, 0, W, W); c.restore();
  }
  open = Math.max(open, fe.rest || 0);                                               // ตกใจ: อ้าปากค้างเล็กน้อยแม้ไม่ได้พูด
  var mw = W / 1.7 * 0.5 * (1 - ow * 0.45) * fe.wide, cy = H * 0.5, oh = H * (0.07 + open * 0.36);
  var smile = fe.smile > 0 ? fe.smile * (mm.smile || 1) : fe.smile, sk = fe.skew ? 7 : 0;
  var cL = cy - 3 - Math.max(0, smile - 1) * 4 + Math.max(0, -smile) * 9 - sk, cR = cy - 3 - Math.max(0, smile - 1) * 4 + Math.max(0, -smile) * 9 + sk;   // มุมปากซ้าย/ขวา
  if (fe.round && open < 0.08) open = 0.12;
  if (open < 0.08) {                                                                  // ปิดปาก: ยิ้ม / เส้นตรง / มุมปากตก ตามอารมณ์
    var mid = cy + 10 * smile;
    c.fillStyle = mm.lipSoft; c.beginPath();
    c.moveTo(W / 2 - mw, cL); c.quadraticCurveTo(W / 2, mid, W / 2 + mw, cR);
    c.quadraticCurveTo(W / 2, mid + 12, W / 2 - mw, cL); c.fill();
    c.strokeStyle = mm.lip; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(W / 2 - mw, cL); c.quadraticCurveTo(W / 2, mid, W / 2 + mw, cR); c.stroke();
  } else {
    var happyD = smile > 1.2, topY = happyD ? cy - oh * 0.3 : cy - oh * 0.55, botY = cy + oh * (1.25 + (happyD ? 0.25 : 0) - Math.max(0, -smile) * 0.35);
    var cdl = cL - cy - oh * 0.25 + 3, cdr = cR - cy - oh * 0.25 + 3;
    var path = function () {
      c.beginPath(); c.moveTo(W / 2 - mw, cy + cdl); c.quadraticCurveTo(W / 2, topY, W / 2 + mw, cy + cdr);
      c.quadraticCurveTo(W / 2, botY, W / 2 - mw, cy + cdl);
    };
    c.fillStyle = '#5B2328'; path(); c.fill();                                       // ช่องปาก
    c.save(); path(); c.clip();
    c.fillStyle = '#F4EEE8'; c.fillRect(W / 2 - mw, topY - 4, mw * 2, oh * (happyD ? 0.42 : 0.32));   // ฟันบน
    c.fillStyle = '#D9727A'; c.beginPath(); c.ellipse(W / 2, cy + oh * 0.75, mw * 0.55, oh * 0.4, 0, 0, Math.PI * 2); c.fill();   // ลิ้น
    c.restore();
    c.strokeStyle = mm.lip; c.lineWidth = 5; c.lineJoin = 'round'; path(); c.stroke();
  }
  mm.tex.needsUpdate = true;
}
function figMouthTick(rig, t, talking, dt, W) {
  W = W || {};
  var fe = { smile: figEmoMix(W, FIG_EMO_FACE, 'smile', 1), wide: figEmoMix(W, FIG_EMO_FACE, 'wide', 1), skew: (W.thinking || 0) > 0.4,
    round: (W.surprised || 0) > 0.4, rest: figEmoMix(W, FIG_EMO_FACE, 'rest', 0), openMul: figEmoMix(W, FIG_EMO_FACE, 'openMul', 1) };
  var lidAmt = figEmoMix(W, FIG_EMO_FACE, 'lid', 0);
  var fd = rig.faceDecal, blink = !!(rig.lids && rig.lids.visible);
  if (fd && fd.lids) fd.lids.forEach(function (L) { var f = blink ? 1 : lidAmt; L.mesh.visible = f > 0.06; if (L.mesh.visible) figLidDraw(L, f); });
  var mm = fd && fd.mouth; if (!mm) return;
  rig._talkK = (rig._talkK || 0) + ((talking ? 1 : 0) - (rig._talkK || 0)) * Math.min(1, (dt || 0.016) * 10);
  if (rig._talkK < 0.03) { rig._mouthOpen = 0; mm.mesh.visible = (!!mm.clean && !mm.hideIdle) || fe.rest > 0.05; if (mm.mesh.visible) figMouthDraw(mm, 0, 0, fe); return; }   // ไฟล์ที่ลบปากเดิมแล้ว: แสดงปากปิดตลอด
  // จังหวะพยางค์: เปิด-ปิดไม่สม่ำเสมอแบบคนพูดจริง + บางพยางค์ปากกลม
  var a = Math.sin(t * 10.7) * 0.55 + Math.sin(t * 16.3 + 1.3) * 0.3 + Math.sin(t * 4.1) * 0.25;
  var open = Math.max(0, Math.min(1, (a + 0.15))) * rig._talkK, ow = Math.max(0, Math.sin(t * 2.3 + 0.7)) * 0.8;
  open = Math.min(1, open * fe.openMul); if (fe.round) ow = Math.max(ow, 0.75);
  rig._mouthOpen = open; mm.mesh.visible = true; figMouthDraw(mm, open, ow, fe);
}


// =====================================================================
// อารมณ์ตามบทพูด: อ่านบทที่กำลังแสดง → อารมณ์ของผู้พูด (คนฟังตอบสนองตาม) → สีหน้า ปาก เปลือกตา ท่าทาง
// บทใดอยากกำหนดเอง ใส่ช่องที่ 4 ของบท เช่น ['ไค', 'เฮ้ย!', null, 'surprised'] (หรือ ln.emo)
// =====================================================================
// ตัวจำแนกอารมณ์จากบทพูดภาษาไทย (คำสำคัญ + เครื่องหมาย) · คืนค่า: happy surprised worried sad determined thinking angry neutral
function figEmotion(text, who) {
  var t = String(text || '').replace(/\[\[[^\]]*\]\]/g, ' ').replace(/\\n/g, ' ');
  var has = function (re) { return re.test(t); };
  var sc = { happy: 0, surprised: 0, worried: 0, sad: 0, determined: 0, thinking: 0, angry: 0 };
  if (has(/เย้|เยี่ยม|สุดยอด|เก่งมาก|เก่งจัง|ดีใจ|สำเร็จ|ถูกต้อง|ใช่แล้ว|ขอบคุณ|ขอบใจ|สนุก|ฮ่า|555|ยินดี|เจ๋ง|ว้าว|สวยจัง|สว่างแล้ว|ได้แล้ว|ทำได้|เปิดแล้ว|กลับมาแล้ว|ปลอดภัยแล้ว|แม่นมาก|ไม่เลว|ชนะ|เท่|ต้อนรับ|ประตูเปิด|เย่/)) sc.happy += 2;
  if (has(/เฮ้ย|ห๊ะ|หา\?|อะไรนะ|จริงเหรอ|จริงหรอ|ไม่น่าเชื่อ|โอ้|เอ๊ะ|อ้าว|ตกใจ|ทันใดนั้น|ตื่นขึ้น|!\?|\?!|หายไป|แย่งไป|ขโมย/)) sc.surprised += 2;
  if (has(/ระวัง|เตือนภัย|อันตราย|แย่แล้ว|เสียหาย|พัง|แตก|ดับ|มืด|เพี้ยน|ไม่ได้หรอก|ไม่พอ|หมด|กลัว|ช่วยด้วย|ด่วน|ผิด|ไม่ถูก|ติดอยู่|ถูกตัดขาด|เสี่ยง|ยังไม่/)) sc.worried += 2;
  if (has(/เสียใจ|เศร้า|ร้องไห้|น่าสงสาร|ขอโทษ|ผิดหวัง|โดดเดี่ยว|คิดถึง/)) sc.sad += 3;
  if (has(/ลุย|สู้|ไปกันเลย|ไปต่อกัน|พร้อม|ต้องช่วย|จะช่วย|ช่วยกัน|มาเถอะ|ภารกิจ|เราทำได้|ไม่ยอม|ต้องหยุด|จัดการ|เริ่มกันเลย/)) sc.determined += 2;
  if (has(/\?|ยังไง|เท่าไร|เท่าไหร่|กี่|หรือเปล่า|ไหมนะ|สงสัย|อืม|ลองคิด|ลองดู|น่าจะ|คิดว่า|แปลว่า|หมายความว่า|ทำไม/)) sc.thinking += 1.5;
  if (has(/ฮึ|หึ|ไม่มีทาง|โง่|เสียเวลา|อย่ามายุ่ง|ขวาง|หลอก|ของฉันคนเดียว|ฮ่าฮ่าฮ่า/)) sc.angry += 3;
  if (has(/!/)) { sc.surprised += 0.4; sc.happy += 0.4; sc.determined += 0.3; }
  if (has(/\.\.\.|…/)) { sc.thinking += 0.5; sc.worried += 0.4; }
  if (has(/พักก่อน|คำถาม:/)) { sc.thinking += 2; sc.happy += 0.5; }
  var best = 'neutral', bv = 1.2;
  Object.keys(sc).forEach(function (k) { if (sc[k] > bv) { bv = sc[k]; best = k; } });
  return best;
}

var FIG_EMOS = { happy: 1, surprised: 1, worried: 1, sad: 1, determined: 1, thinking: 1, angry: 1, neutral: 1 };
var _figEmoCache = { key: '', who: '', emo: 'neutral' };
function figDialogEmotion() {                                         // { who, emo } ของบทที่กำลังแสดง
  try {
    if (!window.S || S.mode !== 'dialog' || !S.dialog) return null;
    var ln = S.dialog[S.di]; if (!ln) return null;
    var key = (S.dialog.vkey || '') + ':' + S.di + ':' + ln[1];
    if (key !== _figEmoCache.key) {
      var tag = ln.emo || (FIG_EMOS[ln[3]] ? ln[3] : FIG_EMOS[ln[2]] ? ln[2] : null);
      _figEmoCache = { key: key, who: ln[0], emo: tag || figEmotion(ln[1], ln[0]) };
    }
    return _figEmoCache;
  } catch (e) { return null; }
}
function figEmoFor(name) {                                            // อารมณ์ของตัวละครชื่อนี้ (ผู้พูดเต็มที่ · คนฟังตอบสนองครึ่งหนึ่ง)
  var d = figDialogEmotion(); if (!d) return { emo: 'neutral', k: 0, speaking: false };
  if (d.who === name) return { emo: d.emo, k: 1, speaking: true };
  var react = { happy: 'happy', surprised: 'surprised', worried: 'worried', sad: 'worried', angry: 'worried', determined: 'determined' }[d.emo];
  return react ? { emo: react, k: 0.5, speaking: false } : { emo: 'neutral', k: 0, speaking: false };
}
// ท่าทางเสริมตามอารมณ์ (มุมเรเดียน บวกเพิ่มบนท่าที่เกมสั่ง)
var FIG_EMO_BODY = {
  happy:      { spine: [-0.03, 0, 0], head: [-0.04, 0, 0.06], armL: [0, 0, -0.18], armR: [0, 0, 0.12], bounce: 1 },
  surprised:  { spine: [-0.05, 0, 0], head: [-0.13, 0, 0], armL: [-0.15, 0, -0.38], armR: [-0.15, 0, 0.3], foreL: [-0.45, 0, 0], foreR: [-0.2, 0, 0] },
  worried:    { spine: [0.04, 0, 0], head: [0.09, 0, 0.1], armL: [-0.1, 0, 0.06], armR: [0, 0, -0.05], foreL: [-0.4, 0, 0] },
  sad:        { spine: [0.07, 0, 0], head: [0.2, 0, 0.04], armL: [0, 0, 0.08], armR: [0, 0, -0.08] },
  determined: { spine: [0.04, 0, 0], head: [0.04, 0, 0], armL: [-0.3, 0, -0.06], armR: [-0.1, 0, 0.04], foreL: [-0.9, 0, 0], foreR: [-0.3, 0, 0] },
  thinking:   { spine: [0.01, 0, 0], head: [0.03, 0.1, 0.13], armL: [-0.55, 0, 0.12], foreL: [-1.7, 0, 0] },
  angry:      { spine: [0.05, 0, 0], head: [0.06, 0, 0], armL: [-0.1, 0, -0.12], armR: [0, 0, 0.05], foreL: [-0.7, 0, 0], foreR: [-0.3, 0, 0] },
  neutral:    {}
};
// ปาก/เปลือกตาตามอารมณ์: smile = ยิ้ม (+) หรือมุมปากตก (−) · wide = ความกว้าง · lid = เปลือกตาบนลดลง (0..1)
var FIG_EMO_FACE = {
  happy:      { smile: 1.7, wide: 1.15, lid: 0.18, openMul: 1.1 },
  surprised:  { smile: 0, wide: 0.75, lid: 0, round: 1, openMul: 1.35, rest: 0.35 },
  worried:    { smile: -0.8, wide: 0.85, lid: 0.12, openMul: 0.75 },
  sad:        { smile: -1.3, wide: 0.8, lid: 0.32, openMul: 0.6 },
  determined: { smile: 0.25, wide: 1.0, lid: 0.22, openMul: 0.95 },
  thinking:   { smile: 0.4, wide: 0.85, lid: 0.12, skew: 1, openMul: 0.8 },
  angry:      { smile: -0.9, wide: 0.95, lid: 0.3, openMul: 0.9 },
  neutral:    { smile: 1, wide: 1, lid: 0, openMul: 1 }
};
function figEmoBlend(rig, name, dt) {                                 // ค่าอารมณ์แบบนุ่มนวล (ไม่กระตุกตอนเปลี่ยนบท)
  var cur = rig._emoW = rig._emoW || {}, e = figEmoFor(name), k = Math.min(1, (dt || 0.016) * 4);
  Object.keys(FIG_EMOS).forEach(function (m) { cur[m] = (cur[m] || 0) + (((m === e.emo ? e.k : 0)) - (cur[m] || 0)) * k; });
  rig._emo = e; return cur;
}
function figEmoMix(W, table, field, def) {                            // ผสมค่าตามน้ำหนักอารมณ์
  var v = def, tot = 0; Object.keys(W).forEach(function (m) { var x = table[m] && table[m][field]; if (x !== undefined && W[m] > 0.001) { v += (x - def) * W[m]; tot += W[m]; } });
  return v;
}
function figEmoBodyApply(rig, W, t) {                                 // บวกท่าทาง แล้วคืนค่าหลังวาด (ไม่ไปรบกวนค่าที่เกมคุม)
  var B = rig.bones, off = rig._emoOff = [];
  var add = function (bone, v) {
    if (!B[bone] || !v) return; var r = B[bone].rotation; r.x += v[0]; r.y += v[1]; r.z += v[2]; off.push([B[bone], v]);
  };
  ['spine', 'head', 'armL', 'armR', 'foreL', 'foreR'].forEach(function (bn) {
    var v = [0, 0, 0], any = false;
    Object.keys(W).forEach(function (m) { var o = FIG_EMO_BODY[m] && FIG_EMO_BODY[m][bn]; if (o && W[m] > 0.001) { any = true; v[0] += o[0] * W[m]; v[1] += o[1] * W[m]; v[2] += o[2] * W[m]; } });
    if (bn === 'head' && W.happy > 0.01) v[2] += Math.sin(t * 2.6) * 0.04 * W.happy;      // ดีใจ: เอียงหัวโยกเบา ๆ
    if (bn === 'head' && rig._mouthOpen) v[0] += rig._mouthOpen * 0.035;                  // พยักตามพยางค์
    if (any || v[0] || v[2]) add(bn, v);
  });
  if (off.length) { rig.root.updateMatrixWorld(true); if (rig.mesh.skeleton) rig.mesh.skeleton.update(); }
  if (!rig.mesh._emoAfter) {
    rig.mesh._emoAfter = true;
    rig.mesh.onAfterRender = function () { (rig._emoOff || []).forEach(function (p) { var r = p[0].rotation; r.x -= p[1][0]; r.y -= p[1][1]; r.z -= p[1][2]; }); rig._emoOff = []; };
  }
}


// ศีรษะตามอารมณ์ (ตัวละครที่ผูกแค่กระดูกหัว: ลุงโนวา ป้าเวก้า)
function figEmoHead(st, name, dt, t) {
  var W = figEmoBlend(st, name, dt), v = [0, 0, 0];
  Object.keys(W).forEach(function (m) { var o = FIG_EMO_BODY[m] && FIG_EMO_BODY[m].head; if (o && W[m] > 0.001) { v[0] += o[0] * W[m]; v[1] += o[1] * W[m]; v[2] += o[2] * W[m]; } });
  if (W.happy > 0.01) v[2] += Math.sin(t * 2.6) * 0.04 * W.happy;
  return v;
}

// แสงตามบรรยากาศฉาก: ฉากอวกาศ/นีออนแต่ละ EP มีสีแวดล้อมต่างกัน → ย้อมสีแสงรอบตัว + แสงขอบ (rim) สีเดียวกับฉาก
// ให้ตัวละครกลืนกับฉาก ไม่ดูเหมือนภาพแปะ (ห้องเก็บของ EP01 ใช้แสงแดดอุ่นเดิม)
var FIG_MOOD = {
  room: { tint: '#FFFFFF', rim: '#FFE2B8', rk: 0.10, lift: 1.0 },
  ep01: { tint: '#E9E6FF', rim: '#7FA8FF', rk: 0.30, lift: 0.8 },
  ep02: { tint: '#E8E0FF', rim: '#B27CFF', rk: 0.34, lift: 0.75 },
  ep03: { tint: '#E3E6FF', rim: '#66C8FF', rk: 0.32, lift: 0.75 },
  ep04: { tint: '#E2E8FF', rim: '#5AB8FF', rk: 0.32, lift: 0.75 },
  ep05: { tint: '#FFE6EE', rim: '#FF6EC4', rk: 0.32, lift: 0.8 },
  ep06: { tint: '#FFE5D0', rim: '#FF9A4C', rk: 0.30, lift: 0.8 },
  ep07: { tint: '#E0EBFF', rim: '#4FD8FF', rk: 0.32, lift: 0.75 }
};
function figMoodKey(room) {
  if (room) return 'room';
  var m = /ep0(\d)/.exec(location.pathname); return m ? 'ep0' + m[1] : 'room';
}
function figMood(mat, room) {
  var U = { uRim: { value: new THREE.Color() }, uRimK: { value: 0 } };
  mat.userData.moodEI = mat.emissiveIntensity || 0; mat.userData.moodU = U;
  mat.onBeforeCompile = function (sh) {
    sh.uniforms.uRim = U.uRim; sh.uniforms.uRimK = U.uRimK;
    sh.fragmentShader = 'uniform vec3 uRim;\nuniform float uRimK;\n' + sh.fragmentShader.replace('#include <dithering_fragment>',
      'float rimF = 1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0);\n gl_FragColor.rgb += uRim * pow(rimF, 2.6) * uRimK;\n#include <dithering_fragment>');
  };
  mat.customProgramCacheKey = function () { return 'figmood'; };
  mat.needsUpdate = true;
  figMoodSet(mat, figMoodKey(room));
}
function figMoodSet(mat, key) {
  if (!mat.userData.moodU || mat.userData.mood === key) return;
  var M = FIG_MOOD[key] || FIG_MOOD.room; mat.userData.mood = key;
  mat.color.set(M.tint);
  if (mat.emissive) { mat.emissive.set(M.tint); mat.emissiveIntensity = mat.userData.moodEI * M.lift; }
  mat.userData.moodU.uRim.value.set(M.rim); mat.userData.moodU.uRimK.value = M.rk;
}
function figAttachGLB(rig, cfg, gltf) {
  var src = null; gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(function (o) { if (o.isMesh && !src) src = o; });
  if (!src) return false;
  var geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld);
  geo.computeBoundingBox(); var bb = geo.boundingBox, s = cfg.height / (bb.max.y - bb.min.y);
  geo.translate(-(bb.max.x + bb.min.x) / 2, -bb.min.y, -(bb.max.z + bb.min.z) / 2 * 0); geo.scale(s, s, s);
  var p = geo.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), NB = FIG_BONES.length;
  // 1) น้ำหนักตั้งต้นต่อจุด (หนาแน่น: ทุกกระดูก)
  var Wd = new Float32Array(n * NB), nor = geo.attributes.normal;
  for (var i = 0; i < n; i++) {
    var w = figGlbWeights(cfg, p.getX(i), p.getY(i), p.getZ(i), nor ? nor.getX(i) : 0);
    for (var q = 0; q < w.length; q++) Wd[i * NB + w[q][0]] = w[q][1];
  }
  // 2) เกลี่ยน้ำหนักกับจุดเพื่อนบ้านบนผิว (เชื่อมจุดตำแหน่งเดียวกันข้ามตะเข็บ UV) → ขอบไม่หยัก ไม่ฉีกตรงตะเข็บ
  var iters = cfg.smooth === undefined ? 4 : cfg.smooth;
  if (iters > 0 && geo.index) {
    var key = {}, canon = new Int32Array(n), cn = 0;
    for (i = 0; i < n; i++) { var k = Math.round(p.getX(i) * 2e4) + ',' + Math.round(p.getY(i) * 2e4) + ',' + Math.round(p.getZ(i) * 2e4); canon[i] = key[k] === undefined ? (key[k] = cn++) : key[k]; }
    var adj = []; for (i = 0; i < cn; i++) adj.push([]);
    var ix = geo.index.array;
    for (i = 0; i < ix.length; i += 3) {
      var a0 = canon[ix[i]], a1 = canon[ix[i + 1]], a2 = canon[ix[i + 2]];
      adj[a0].push(a1, a2); adj[a1].push(a0, a2); adj[a2].push(a0, a1);
    }
    var C = new Float32Array(cn * NB), cnt = new Float32Array(cn);
    for (i = 0; i < n; i++) { cnt[canon[i]]++; for (q = 0; q < NB; q++) C[canon[i] * NB + q] += Wd[i * NB + q]; }
    for (i = 0; i < cn; i++) for (q = 0; q < NB; q++) C[i * NB + q] /= cnt[i];
    for (var it = 0; it < iters; it++) {
      var Nw = new Float32Array(cn * NB);
      for (i = 0; i < cn; i++) {
        var nb = adj[i], m = nb.length;
        for (q = 0; q < NB; q++) { var acc = C[i * NB + q] * 2; for (var e = 0; e < m; e++) acc += C[nb[e] * NB + q]; Nw[i * NB + q] = acc / (m + 2); }
      }
      C = Nw;
    }
    for (i = 0; i < n; i++) for (q = 0; q < NB; q++) Wd[i * NB + q] = C[canon[i] * NB + q];
  }
  // 3) เลือก 4 กระดูกที่มีน้ำหนักมากสุด แล้วปรับรวมเป็น 1
  for (i = 0; i < n; i++) {
    var top = [];
    for (q = 0; q < NB; q++) { var v = Wd[i * NB + q]; if (v > 0.002) top.push([q, v]); }
    top.sort(function (a, b) { return b[1] - a[1]; }); top = top.slice(0, 4);
    var sum = 0; top.forEach(function (t) { sum += t[1]; });
    for (q = 0; q < 4; q++) { si[i * 4 + q] = top[q] ? top[q][0] : 0; sw[i * 4 + q] = top[q] ? top[q][1] / (sum || 1) : (q === 0 && !top.length ? 1 : 0); }
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  var mat = src.material.clone();
  mat.metalness = 0; mat.roughness = Math.max(0.45, mat.roughness); if ('specularIntensity' in mat) mat.specularIntensity = 0.45;
  mat.side = THREE.DoubleSide;
  // ภาพสีของโมเดล AI มักอบเงาไว้ในตัว → ยกความสว่างเล็กน้อยด้วยแสงในตัวจากภาพสีเดียวกัน (ไม่ให้ดูหมองในฉาก)
  if (mat.map) { mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0xFFFFFF); mat.emissiveIntensity = cfg.lift || 0.22; }
  figMood(mat, rig.outfit !== 'space');
  // ท่าตั้งต้น: คืนกระดูกเป็นศูนย์ชั่วคราว → bind → คืนค่ามุม
  var b = rig.bones, saved = {};
  FIG_BONES.forEach(function (k) { saved[k] = [b[k].rotation.clone(), b[k].scale.clone()]; b[k].rotation.set(0, 0, 0); b[k].scale.set(1, 1, 1); });
  figPlaceBonesGLB(b, cfg);
  var old = rig.mesh, mesh = new THREE.SkinnedMesh(geo, mat); mesh.name = 'fig_glb'; mesh.frustumCulled = false;
  mesh.add(b.root); rig.root.add(mesh);
  var rootPos = rig.root.position.clone(), rootRot = rig.root.rotation.clone(), rootScale = rig.root.scale.clone();
  var parent = rig.root.parent; if (parent) parent.remove(rig.root);
  rig.root.position.set(0, 0, 0); rig.root.rotation.set(0, 0, 0); rig.root.scale.set(1, 1, 1); rig.root.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(FIG_BONES.map(function (k) { return b[k]; })));
  rig.root.position.copy(rootPos); rig.root.rotation.copy(rootRot); rig.root.scale.copy(rootScale); if (parent) parent.add(rig.root);
  FIG_BONES.forEach(function (k) { b[k].rotation.copy(saved[k][0]); b[k].scale.copy(saved[k][1]); });
  // เอาเรขาคณิตโค้ดเดิมออก (ตา คิ้ว ปาก ที่ติดกระดูกหัวด้วย)
  mesh.onBeforeRender = old.onBeforeRender;
  rig.root.remove(old); old.geometry.dispose();
  [].concat(rig.eyes, [rig.face]).forEach(function (m) { if (m && m.parent) m.parent.remove(m); });
  b.spine.children.slice().forEach(function (c) { if (c.name === 'fig_badge' || c.name === 'fig_tube') b.spine.remove(c); });
  rig.lids.children.slice().forEach(function (c) { rig.lids.remove(c); });   // ยังไม่มีเปลือกตาสำหรับ GLB
  rig.face = null; rig.eyes = []; rig.mesh = mesh; rig.glb = true;
  if (cfg.face) { try { figFaceDecals(rig, mesh, geo, mat, cfg.face); } catch (e) { console.warn('[figure] face decals', e); } }
  if (cfg.badge) {   // ตรา % เรืองแสงที่ถูกต้อง แนบกระดูกลำตัว (ตามการหายใจ/เอนตัว)
    var P = FIG_CFG[rig.kind], S = FIG_CFG.suit;
    var back = canvasTex('figBadgeBack_' + P.accent, 128, 128, function (c) {   // แผ่นผ้าสีชุดขอบนุ่ม ปิดตราเดิมที่เพี้ยน
      c.clearRect(0, 0, 128, 128); var g = c.createRadialGradient(64, 64, 30, 64, 64, 62); g.addColorStop(0, S.pearl); g.addColorStop(0.8, S.pearl); g.addColorStop(1, 'rgba(237,230,223,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
    });
    var bk = new THREE.Mesh(new THREE.PlaneGeometry(cfg.badge.size * 1.05, cfg.badge.size * 1.05), new THREE.MeshStandardMaterial({ map: back, transparent: true, depthWrite: false, roughness: 0.75 }));
    bk.position.set(0, cfg.badge.y - cfg.joints.spine[1], cfg.badge.z - cfg.joints.spine[2] + 0.002); bk.rotation.x = cfg.badge.tilt || 0; bk.renderOrder = 1; b.spine.add(bk);
    var bd = new THREE.Mesh(new THREE.PlaneGeometry(cfg.badge.size, cfg.badge.size), new THREE.MeshBasicMaterial({ map: figGlowTex(P), transparent: true, depthWrite: false }));
    bd.position.set(0, cfg.badge.y - cfg.joints.spine[1], cfg.badge.z - cfg.joints.spine[2] + 0.003); bd.rotation.x = cfg.badge.tilt || 0; bd.name = 'fig_badge'; bd.renderOrder = 2; b.spine.add(bd);
  }
  return true;
}
(function () {
  var procBuild = figBuild;
  figBuild = function (kind, outfit, lodName) {
    var rig = procBuild(kind, outfit, lodName), cfg = FIG_GLB[kind] && FIG_GLB[kind][outfit];
    if (!cfg || window.FIG_NO_GLB) return rig;
    var file = cfg.file[rig.lod] || cfg.file.high;
    rig.glbPending = true;
    figLoadGLB((window.FIG_GLB_BASE || FIG_GLB.base) + file, function (g) {
      rig.glbPending = false;
      if (g) { try { figAttachGLB(rig, cfg, g); } catch (e) { console.warn('[figure] GLB attach failed', e); } }
      if (rig.onGlb) rig.onGlb(!!g);
    });
    return rig;
  };
})();

// =====================================================================
// เพอร์ซี่ (หุ่นยนต์คู่หู) แบบโมเดล GLB · เกมเดิมไม่ต้องรู้: percy.arms / percyEyes / percyEyeColor ใช้ได้เหมือนเดิม
// หน้าจอใบหน้าเป็นภาพวาดสด (ลบหน้าที่ติดมากับไฟล์ออกแล้ว) → กะพริบตา ขยับปาก เปลี่ยนสีหน้าได้
// =====================================================================
var FIG_PERCY = {
  base: '../hub/char/',
  file: { ultra: 'percy_hi.glb', high: 'percy_hi.glb', medium: 'percy_hi.glb', vr: 'percy_vr.glb', low: 'percy_low.glb' },
  H: 0.966, height: 0.375, bottom: -0.215, zc: -0.08, lift: 0.16,          // พิกัดในไฟล์ → พิกัดเดิมของเพอร์ซี่ (หัวที่ y≈0, ไอพ่นที่ -0.215)
  arm: { x0: 0.18, x1: 0.205, y0: 0.29, y1: 0.32, pivot: [0.205, 0.262, 0.09] },
  screen: { cy: 0.594, a: 0.235, b: 0.16, zmin: 0.1 },
  antenna: [[0.244, 0.966, 0.062], [-0.238, 0.966, 0.063]]
};
var _figPercyOld = window.buildPercy;
function figPercyXf(p) { var F = FIG_PERCY, s = F.height / F.H; return [p[0] * s, p[1] * s + F.bottom, (p[2] - F.zc) * s]; }
function figPercyFace() {
  var cv = document.createElement('canvas'); cv.width = 512; cv.height = 352;
  var tex = new THREE.CanvasTexture(cv); if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
  var F = { cv: cv, ctx: cv.getContext('2d'), tex: tex, col: '#00E5FF', expr: 'normal', key: '', blinkAt: 1.5, talk: 0, lineKey: '', lineT: -9 };
  F.draw = function (open, mouth, t) {
    var c = F.ctx, W = 512, H = 352, ex = F.show || F.expr, col = F.col;
    var key = ex + col + (open * 10 | 0) + (mouth * 6 | 0) + (ex === 'glitch' ? (t * 14 | 0) : '');
    if (key === F.key) return; F.key = key;
    c.clearRect(0, 0, W, H);
    var sx = 13, sy = 9, sw = 486, sh = 334;                         // จอใบหน้า (ปิดลายเดิมของไฟล์ให้เรียบ)
    c.save(); c.beginPath(); if (c.roundRect) c.roundRect(sx, sy, sw, sh, 150); else c.ellipse(W / 2, H / 2, sw / 2, sh / 2, 0, 0, Math.PI * 2);
    var gr = c.createLinearGradient(0, sy, 0, sy + sh); gr.addColorStop(0, '#16203F'); gr.addColorStop(0.55, '#0B1230'); gr.addColorStop(1, '#070C22');
    c.fillStyle = gr; c.fill(); c.clip();
    var hl = c.createRadialGradient(W * 0.36, H * 0.2, 4, W * 0.36, H * 0.2, 120); hl.addColorStop(0, 'rgba(190,210,255,0.22)'); hl.addColorStop(1, 'rgba(190,210,255,0)');
    c.fillStyle = hl; c.fillRect(0, 0, W, H);
    if (ex === 'off') { c.restore(); tex.needsUpdate = true; return; }
    c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.shadowColor = col; c.shadowBlur = 16;
    var ey = sy + 0.47 * sh, L = sx + 0.3 * sw, R = sx + 0.7 * sw, rx = 31, ry = 60;
    if (ex === 'glitch') { var j = Math.sin(t * 37) * 6; L += j; R += j; }
    function oval(x, s) { c.beginPath(); c.ellipse(x, ey, rx, Math.max(5, ry * s), 0, 0, Math.PI * 2); c.fill(); }
    function arc(x, y, r, a0, a1, w) { c.lineWidth = w; c.beginPath(); c.arc(x, y, r, a0, a1); c.stroke(); }
    if (ex === 'happy') { arc(L, ey + 22, 34, Math.PI * 1.12, Math.PI * 1.88, 14); arc(R, ey + 22, 34, Math.PI * 1.12, Math.PI * 1.88, 14); }
    else if (ex === 'surprised') { c.beginPath(); c.ellipse(L, ey, 36 * open + 4, 64 * open + 4, 0, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(R, ey, 36 * open + 4, 64 * open + 4, 0, 0, Math.PI * 2); c.fill(); }
    else if (ex === 'worried') {                                      // ตาเล็กลง + คิ้วเอียงขึ้นตรงกลาง
      oval(L, open * 0.85); oval(R, open * 0.85); c.lineWidth = 10;
      c.beginPath(); c.moveTo(L - 36, ey - 62); c.lineTo(L + 30, ey - 78); c.stroke(); c.beginPath(); c.moveTo(R + 36, ey - 62); c.lineTo(R - 30, ey - 78); c.stroke();
    } else if (ex === 'determined') {                                 // ตาครึ่งบนแบน + คิ้วเฉียงลง มุ่งมั่น
      c.save(); c.beginPath(); c.rect(0, ey - ry * 0.45, W, H); c.clip(); oval(L, open); oval(R, open); c.restore();
      c.lineWidth = 10; c.beginPath(); c.moveTo(L - 34, ey - 66); c.lineTo(L + 32, ey - 54); c.stroke(); c.beginPath(); c.moveTo(R + 34, ey - 66); c.lineTo(R - 32, ey - 54); c.stroke();
    }
    else if (ex === 'thinking') {
      c.lineWidth = 14; c.beginPath(); c.moveTo(L - 34, ey - 8); c.lineTo(L + 32, ey + 10); c.stroke();
      arc(R, ey + 26, 32, Math.PI * 1.15, Math.PI * 1.85, 13); arc(R + 44, ey - 48, 13, Math.PI * 1.0, Math.PI * 1.7, 8);
    } else if (ex === 'glitch') {
      c.lineWidth = 13; c.beginPath(); c.ellipse(L, ey, 27, 46, 0, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.ellipse(R, ey, 27, 46, 0, 0, Math.PI * 2); c.stroke();
    } else { oval(L, open); oval(R, open); }
    var my = sy + 0.72 * sh, mx = W / 2;
    if (mouth > 0.05) { c.beginPath(); c.ellipse(mx, my, 26 + mouth * 6, 5 + mouth * 20, 0, 0, Math.PI * 2); c.fill(); }
    else if (ex === 'thinking') arc(mx, my + 28, 30, Math.PI * 1.22, Math.PI * 1.78, 12);
    else if (ex === 'worried') arc(mx, my + 34, 30, Math.PI * 1.25, Math.PI * 1.75, 12);
    else if (ex === 'surprised') { c.lineWidth = 12; c.beginPath(); c.ellipse(mx, my - 4, 18, 22, 0, 0, Math.PI * 2); c.stroke(); }
    else if (ex === 'determined') { c.lineWidth = 12; c.beginPath(); c.moveTo(mx - 30, my - 6); c.quadraticCurveTo(mx, my + 4, mx + 30, my - 6); c.stroke(); }
    else if (ex === 'glitch') { c.lineWidth = 12; c.beginPath(); c.moveTo(mx - 30, my); c.lineTo(mx + 30, my); c.stroke(); }
    else arc(mx, my - 26, ex === 'happy' ? 46 : 40, Math.PI * 0.22, Math.PI * 0.78, 13);
    if (ex === 'glitch') {
      c.shadowBlur = 0; c.globalAlpha = 0.3;
      for (var k = 0; k < 4; k++) { var yy = ((t * 97 + k * 71) % 1) * H; c.fillRect(0, yy, W, 3); }
    }
    c.restore(); tex.needsUpdate = true;
  };
  F.update = function (t) {
    if (t > F.blinkAt + 0.14) F.blinkAt = t + 2.2 + Math.random() * 3;
    var bl = t > F.blinkAt ? Math.sin(Math.min(1, (t - F.blinkAt) / 0.14) * Math.PI) : 0;
    var talking = false;
    try {
      if (typeof Cast !== 'undefined' && Cast.speaker === 'เพอร์ซี่') {
        var lk = (window.S && S.dialog ? (S.dialog.vkey || '') + ':' + S.di : '') + (window.UI && UI.dialog ? '' : '');
        if (lk !== F.lineKey) { F.lineKey = lk; F.lineT = t; }
        talking = (typeof DlgVoice !== 'undefined' && DlgVoice.playing) || t - F.lineT < 1.6;
      } else F.lineKey = '';
    } catch (e) {}
    var mouth = talking ? Math.max(0, Math.sin(t * 13) * 0.6 + Math.sin(t * 7.3) * 0.4) : 0;
    // สีหน้าตามบทพูด (ไม่ทับจอดับ/สัญญาณรบกวน หรือสีหน้าที่เกมสั่งเอง)
    F.show = null;
    if (F.expr === 'normal' && typeof figEmoFor === 'function') {
      var e = figEmoFor('เพอร์ซี่'), map = { happy: 'happy', thinking: 'thinking', worried: 'worried', sad: 'worried', angry: 'worried', surprised: 'surprised', determined: 'determined' };
      if (e.k >= 0.5 && map[e.emo]) F.show = map[e.emo];
    }
    F.draw(1 - bl, mouth, t);
  };
  return F;
}
function figPercyAttach(o, gltf) {
  var P = FIG_PERCY, A = P.arm, SC = P.screen, src = null; gltf.scene.updateMatrixWorld(true);
  gltf.scene.traverse(function (m) { if (m.isMesh && !src) src = m; });
  if (!src) return false;
  var geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld);       // พิกัดไฟล์ (เมตรของไฟล์, y ขึ้น, z หน้า)
  var pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count, idx = geo.index;
  var ss = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  // ---- น้ำหนักแขน (ตัวแข็ง: ลำตัว / แขนซ้าย / แขนขวา) ----
  var si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (var i = 0; i < n; i++) {
    var x = pos.getX(i), y = pos.getY(i), w = ss(A.x0, A.x1, Math.abs(x)) * (1 - ss(A.y0, A.y1, y));
    si[i * 4] = 0; si[i * 4 + 1] = x < 0 ? 1 : 2; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w;
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  // ---- ผิวจอหน้า (ตามความโค้งจริงของจอ) สำหรับวาดใบหน้า ----
  var fp = [], fu = [], ia = idx ? idx.array : null, tc = idx ? idx.count : n;
  var inScr = function (k) { var ex = pos.getX(k) / SC.a, ey = (pos.getY(k) - SC.cy) / SC.b; return ex * ex + ey * ey < 1.04 && pos.getZ(k) > SC.zmin && nor.getZ(k) > 0.15; };
  for (var f = 0; f < tc; f += 3) {
    var a = ia ? ia[f] : f, b = ia ? ia[f + 1] : f + 1, c = ia ? ia[f + 2] : f + 2;
    if (!(inScr(a) && inScr(b) && inScr(c))) continue;
    [a, b, c].forEach(function (k) {
      var px = pos.getX(k) + nor.getX(k) * 0.004, py = pos.getY(k) + nor.getY(k) * 0.004, pz = pos.getZ(k) + nor.getZ(k) * 0.004;
      fp.push(px, py, pz); fu.push((px / SC.a + 1) / 2, ((py - SC.cy) / SC.b + 1) / 2);
    });
  }
  var s = P.height / P.H, M = new THREE.Matrix4().makeTranslation(0, P.bottom, -P.zc * s).multiply(new THREE.Matrix4().makeScale(s, s, s));
  geo.applyMatrix4(M);
  // ---- วัสดุ ----
  var mat = src.material.clone(); mat.metalness = 0; mat.roughness = Math.max(0.35, mat.roughness);
  if ('specularIntensity' in mat) mat.specularIntensity = 0.5;
  if (mat.map) { mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0xFFFFFF); mat.emissiveIntensity = P.lift; }
  figMood(mat, false);
  // ---- โครงกระดูก ----
  var root = new THREE.Bone(), bL = new THREE.Bone(), bR = new THREE.Bone(), pv = figPercyXf(A.pivot);
  bL.position.set(-pv[0], pv[1], pv[2]); bR.position.set(pv[0], pv[1], pv[2]); root.add(bL); root.add(bR);
  var body = new THREE.SkinnedMesh(geo, mat); body.add(root); body.updateMatrixWorld(true); body.bind(new THREE.Skeleton([root, bL, bR])); body.frustumCulled = false;
  body.name = 'percyGLB';
  // ---- ล้างของเดิม แล้วใส่ของใหม่ ----
  var oldCol = '#00E5FF';
  try { if (percyEyes[0] && percyEyes[0].material) oldCol = '#' + percyEyes[0].material.color.getHexString(); } catch (e) {}
  for (var k = o.children.length - 1; k >= 0; k--) { var ch = o.children[k]; o.remove(ch); }
  o.add(body);
  var face = figPercyFace(); face.col = oldCol; face.expr = oldCol.toLowerCase() === '#141c44' ? 'off' : 'normal';
  if (fp.length) {
    var fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(fu, 2));
    fg.applyMatrix4(M);
    var fm = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ map: face.tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 }));
    fm.renderOrder = 2; o.add(fm);
  }
  if (typeof dotTex === 'function') {                                 // แสงไอพ่นและหลอดเสาอากาศ
    var glow = function (col, op) { return new THREE.SpriteMaterial({ map: dotTex(), color: col, transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }); };
    var thr = new THREE.Sprite(glow('#7FF4FF', 0.8)); thr.position.set(0, P.bottom - 0.012, 0); thr.scale.set(0.12, 0.09, 1); o.add(thr);
    P.antenna.forEach(function (q) { var a2 = figPercyXf(q), g2 = new THREE.Sprite(glow('#FF7A90', 0.75)); g2.position.set(a2[0], a2[1] - 0.008, a2[2]); g2.scale.setScalar(0.045); o.add(g2); });
  }
  // ---- เกมยังสั่ง percy.arms[i].rotation.z และ percyEyeColor(...) ได้เหมือนเดิม ----
  var drv = [new THREE.Object3D(), new THREE.Object3D()]; drv[0].rotation.z = -0.5; drv[1].rotation.z = 0.5;
  percy.arms = drv;
  percyEyes.length = 0;
  percyEyes.push({ material: { color: { set: function (hex) {
    var h = String(hex).toLowerCase(); face.col = hex;
    face.expr = h === '#141c44' ? 'off' : h === '#ff4bb4' ? 'glitch' : (face.expr === 'off' || face.expr === 'glitch') ? 'normal' : face.expr;
  } } } });
  window.percyFace = function (expr, col) { face.expr = expr || 'normal'; if (col) face.col = col; };   // normal · happy · thinking · glitch · off
  window.__percyFaceObj = face;
  body.onBeforeRender = function () {
    bL.rotation.z = drv[0].rotation.z + 0.5; bR.rotation.z = drv[1].rotation.z - 0.5;
    figMoodSet(mat, figMoodKey(typeof Cast !== 'undefined' && Cast.outfit === 'casual'));   // ห้องเก็บของ = แสงอุ่น, หลังวาร์ป = แสงฉากนั้น
    face.update(performance.now() / 1000);
  };
  return true;
}
window.buildPercy = function (parent) {
  _figPercyOld(parent);                                               // ตัวเดิมขึ้นก่อน (ระหว่างโหลด / ถ้าโหลดไม่ได้)
  if (window.FIG_PERCY_OFF || !THREE.GLTFLoader) return;
  try { if (typeof figEnsureSceneLights === 'function') figEnsureSceneLights(); } catch (e) {}
  var me = percy, lod = figPickLod();
  figLoadGLB(FIG_PERCY.base + FIG_PERCY.file[lod], function (g) {
    if (!g || percy !== me || !me.object3D) return;
    try { figPercyAttach(me.object3D, g); } catch (e) { console.warn('percy glb', e); }
  });
};
// จังหวะลอยของเพอร์ซี่: ลอยช้า นิ่งขึ้น · ตอนพูดหันหน้าหาผู้ชมและขยับแขนประกอบเบา ๆ (ค่อย ๆ เปลี่ยน ไม่สะดุด)
var _figPM = { sp: 0, yaw: 0 };
window.figPercyMotion = function (t, dt) {
  if (!percy || !percy.object3D) return;
  var o = percy.object3D, M = _figPM, k = 1 - Math.exp(-(dt || 0.016) * 3.5), talk = false;
  try { talk = window.S && S.mode === 'dialog' && typeof Cast !== 'undefined' && Cast.speaker === 'เพอร์ซี่'; } catch (e) {}
  M.sp += ((talk ? 1 : 0) - M.sp) * k;
  var sp = M.sp, idleYaw = Math.sin(t * 0.45) * 0.14 + Math.sin(t * 0.23) * 0.05;
  M.yaw += (idleYaw * (1 - sp) - M.yaw) * k;
  o.position.y = 0.88 + Math.sin(t * 1.5) * 0.013 * (1 - 0.35 * sp);
  o.rotation.set(Math.sin(t * 4.2) * 0.025 * sp, M.yaw, Math.sin(t * 0.8) * 0.03 * (1 - sp));
  if (percy.arms && percy.arms.length === 2) {
    percy.arms[0].rotation.z = -0.5 + Math.sin(t * 1.5) * 0.06 - sp * (0.1 + Math.sin(t * 2.6) * 0.08);
    percy.arms[1].rotation.z = 0.5 + Math.sin(t * 1.5 + 0.8) * 0.06 + sp * (0.35 + Math.sin(t * 2.2 + 1) * 0.12);
  }
};

// =====================================================================
// แม็กซ์ = โฮโลแกรม 3 มิติ (แทนภาพ 2 มิติเดิม) · ฉาก EP05–07 ไม่ต้องแก้: วงรอบเดิมยังสั่ง opacity / visible / position.y ได้
// =====================================================================
var FIG_MAX = {
  base: '../hub/char/',
  file: { ultra: 'max_hi.glb', high: 'max_hi.glb', medium: 'max_hi.glb', vr: 'max_vr.glb', low: 'max_low.glb' },
  height: 1.78, foot: 0.125                                           // ยืนบนแท่นฉาย (ผิวบนแท่นสูง 0.12 ม.)
};
function figHoloMat(tex, tint) {
  return new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, tint: { value: new THREE.Color(tint) }, opacity: { value: 0 }, time: { value: 0 } },
    vertexShader: [
      'varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vY;',
      'void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vV = mv.xyz; vN = normalMatrix * normal;',
      '  vY = (modelMatrix * vec4(position,1.0)).y; gl_Position = projectionMatrix * mv; }'].join('\n'),
    fragmentShader: [
      'uniform sampler2D map; uniform vec3 tint; uniform float opacity; uniform float time;',
      'varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vY;',
      'void main(){',
      '  vec3 c = texture2D(map, vUv).rgb;',
      '  float fres = pow(1.0 - abs(dot(normalize(vN), normalize(-vV))), 2.2);',
      '  float scan = 0.84 + 0.16 * sin(vY * 380.0 - time * 5.0);',
      '  float band = exp(-pow((fract(vY * 0.45 - time * 0.22) - 0.5) * 16.0, 2.0));',
      '  vec3 col = mix(c * 1.35 + 0.02, tint, 0.12) * scan + tint * (fres * 1.1 + band * 0.25);',
      '  gl_FragColor = vec4(col, opacity * (0.86 + 0.14 * fres));',
      '  #include <colorspace_fragment>',
      '}'].join('\n'),
    transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, toneMapped: false
  });
}
function figMaxAttach(M, gltf) {
  var holo = M.mesh, par = holo.parent, src = null; if (!par) return false;
  gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(function (m) { if (m.isMesh && !src) src = m; });
  if (!src) return false;
  var geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld); geo.computeBoundingBox();
  var bb = geo.boundingBox, s = FIG_MAX.height / (bb.max.y - bb.min.y);
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); geo.scale(s, s, s);
  var tint = M.beam && M.beam.material ? '#' + M.beam.material.color.getHexString() : '#6FD8FF';
  var mat = figHoloMat(src.material.map, tint), ro = holo.renderOrder || 6;
  var g = new THREE.Group(); g.position.copy(holo.position); g.rotation.copy(holo.rotation); g.visible = false;
  g.material = { opacity: 0 };                                       // วงรอบเดิมเขียนค่า opacity ที่นี่
  var inner = new THREE.Group(); inner.position.y = FIG_MAX.foot - holo.position.y; g.add(inner);
  var pre = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ colorWrite: false }));   // เขียนความลึกก่อน → ไม่เห็นด้านในตัวเอง
  pre.renderOrder = ro; var body = new THREE.Mesh(geo, mat); body.renderOrder = ro + 1;
  inner.add(pre); inner.add(body);
  body.onBeforeRender = function () {
    var t = performance.now() / 1000; mat.uniforms.opacity.value = Math.min(1, g.material.opacity * 1.05); mat.uniforms.time.value = t;
    inner.scale.set(1, 1 + Math.sin(t * 1.4) * 0.004, 1); inner.rotation.y = Math.sin(t * 0.35) * 0.05;
  };
  par.remove(holo); par.add(g); M.mesh = g; M._fig = true;
  return true;
}
(function () {
  var busy = false;
  setInterval(function () {
    if (busy || window.FIG_MAX_OFF || !window.THREE || !THREE.GLTFLoader) return;
    var L = window.Lab; if (!L || !L.max || L.max._fig || !L.max.mesh || !L.max.mesh.parent) return;
    var M = L.max; busy = true;
    figLoadGLB(FIG_MAX.base + FIG_MAX.file[figPickLod()], function (g) {
      busy = false; if (!g) { M._fig = 'fail'; return; }
      try { figMaxAttach(M, g); } catch (e) { M._fig = 'fail'; console.warn('max glb', e); }
    });
  }, 500);
})();

// =====================================================================
// ซีโร่ (EP05 · เงาที่พุ่งผ่านตอนไฟดับ) แบบโมเดล 3 มิติ แทนภาพ 2 มิติ · วงรอบเดิมยังสั่ง position.x / opacity / visible
// =====================================================================
var FIG_ZERO = {
  base: '../hub/char/',
  file: { ultra: 'zero_hi.glb', high: 'zero_hi.glb', medium: 'zero_hi.glb', vr: 'zero_low.glb', low: 'zero_low.glb' },
  height: 1.36, lean: 0.22, trail: [[0.22, 0.32], [0.44, 0.16], [0.66, 0.07]]   // [ระยะตามหลัง, ความทึบ] ของภาพติดตา
};
// น้ำหนักกระดูกวิ่ง: ขา 2 ท่อน (ต้นขา/หน้าแข้ง) · แขน · ชายผ้าคลุม (ปลิวไปข้างหลัง)
function figZeroWeights(geo) {
  var pos = geo.attributes.position, n = pos.count, V = THREE.Vector3;
  var ss = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  var seg = function (p, a, b) { var ab = b.clone().sub(a), t = Math.max(0, Math.min(1, p.clone().sub(a).dot(ab) / ab.lengthSq())); return { d: p.distanceTo(a.clone().add(ab.multiplyScalar(t))), t: t }; };
  var legJ = function (sg) { return [new V(sg * 0.075, 0.60, 0.05), new V(sg * 0.085, 0.36, 0.08), new V(sg * 0.10, 0.12, 0.09), new V(sg * 0.10, 0.04, 0.17)]; };
  var LJ = { '-1': legJ(-1), '1': legJ(1) }, LR = [0.075, 0.07, 0.13];
  // กระดูก: 0 root · 1 ต้นขาซ้าย 2 แข้งซ้าย · 3 ต้นขาขวา 4 แข้งขวา · 5 แขนซ้าย 6 แขนขวา · 7 ผ้าคลุม
  var si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), p = new V();
  for (var i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i); var sg = p.x < 0 ? -1 : 1, J = LJ[sg], best = 9, bs = 0, bt = 0;
    for (var k = 0; k < 3; k++) { var r = seg(p, J[k], J[k + 1]), d = r.d / LR[k]; if (d < best) { best = d; bs = k; bt = r.t; } }
    var wl = Math.max(1 - ss(0.8, 1.35, best), (1 - ss(0.15, 0.19, p.y)) * (1 - ss(1.3, 1.6, best))), shin = bs === 0 ? ss(0.8, 1.0, bt) : 1;   // ใต้ชายผ้า = รองเท้าทั้งหมด
    var ar = seg(p, new V(sg * 0.165, 0.90, 0.07), new V(sg * 0.185, 0.55, 0.125));   // แกนแขนเสื้อจริง (วัดจากภาพตัดขวาง)
    var wa = (1 - ss(0.068, 0.092, ar.d)) * ss(0.148, 0.162, p.x * sg) * (1 - ss(0.92, 0.97, p.y));
    var tot = wl + wa; if (tot > 1) { wl /= tot; wa /= tot; tot = 1; }
    var wc = (1 - tot) * ss(0.85, 0.3, p.y) * (1 - 0.8 * ss(-0.04, 0.18, p.z)) * (1 - wl), wr = 1 - tot - wc;   // แผงหน้าเสื้อคลุมไม่ปลิว · ใกล้ขาไม่ปลิว
    var th = sg < 0 ? 1 : 3, o = i * 4;
    si[o] = 0; sw[o] = wr; si[o + 1] = th; sw[o + 1] = wl * (1 - shin); si[o + 2] = th + 1; sw[o + 2] = wl * shin; si[o + 3] = wa > wc ? (sg < 0 ? 5 : 6) : 7; sw[o + 3] = Math.max(wa, wc);
    if (wa > 0 && wc > 0) sw[o] += Math.min(wa, wc);                  // ส่วนที่ไม่ได้ใช้คืนให้ลำตัว
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
}
function figZeroRunner(geo, mat) {
  var B = function (x, y, z, par) { var b = new THREE.Bone(); b.position.set(x, y, z); if (par) par.add(b); return b; };
  var root = B(0, 0, 0);
  var thL = B(-0.075, 0.60, 0.05, root), shL = B(-0.01, -0.24, 0.03, thL), thR = B(0.075, 0.60, 0.05, root), shR = B(0.01, -0.24, 0.03, thR);
  var arL = B(-0.165, 0.90, 0.07, root), arR = B(0.165, 0.90, 0.07, root), cape = B(0, 0.95, -0.02, root);
  var mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(root); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton([root, thL, shL, thR, shR, arL, arR, cape])); mesh.frustumCulled = false;
  mesh.pose = function (ph) {                                         // ph = เฟสการวิ่ง (เรเดียน)
    var s = Math.sin(ph), c = Math.cos(ph);
    thL.rotation.x = -0.6 * s; thR.rotation.x = 0.6 * s;
    shL.rotation.x = 0.2 + 0.8 * Math.max(0, Math.sin(ph + 1.9)); shR.rotation.x = 0.2 + 0.8 * Math.max(0, Math.sin(ph + 1.9 + Math.PI));
    arL.rotation.x = 0.45 * s; arR.rotation.x = -0.45 * s; arL.rotation.z = -0.12; arR.rotation.z = 0.12;
    cape.rotation.x = 0.3 + Math.sin(ph * 2) * 0.05 + c * 0.025;
  };
  return mesh;
}
function figZeroAttach(H, gltf) {
  var plane = H.mesh, par = plane.parent, src = null; if (!par) return false;
  gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(function (m) { if (m.isMesh && !src) src = m; });
  if (!src) return false;
  var Z = FIG_ZERO, geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld); geo.computeBoundingBox();
  var bb = geo.boundingBox, s = Z.height / (bb.max.y - bb.min.y);
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); geo.scale(s, s, s);
  figZeroWeights(geo);
  var base = src.material.clone(); base.metalness = 0; base.roughness = Math.max(0.5, base.roughness);
  if (base.map) { base.emissiveMap = base.map; base.emissive = new THREE.Color(0xFFFFFF); base.emissiveIntensity = 0.3; }
  base.transparent = true;
  var g = new THREE.Group(); g.position.copy(plane.position); g.visible = false; g.material = { opacity: 0 };
  var ro = plane.renderOrder || 7, figs = [];
  [[0, 1]].concat(Z.trail).forEach(function (tr, i) {
    var m = base.clone(); if (i) { m.depthWrite = false; m.color = new THREE.Color(0x6A7CFF); m.emissive = new THREE.Color(0x3FE0FF); }
    var mesh = figZeroRunner(geo, m); mesh.renderOrder = ro + (i ? 0 : 1);
    var holder = new THREE.Group(); holder.position.set(-tr[0], -plane.position.y, 0); holder.rotation.set(0, Math.PI / 2, 0);
    var lean = new THREE.Group(); lean.rotation.x = Z.lean; lean.add(mesh); holder.add(lean); g.add(holder);
    figs.push({ m: m, k: tr[1], h: holder, r: mesh });
  });
  figs[0].r.onBeforeRender = function () {
    var t = performance.now() / 1000, op = Math.min(1, g.material.opacity * 1.05);
    figs.forEach(function (f, i) {
      var ph = t * 15 - i * 0.55; f.r.pose(ph); f.m.opacity = op * f.k;
      f.h.position.y = -plane.position.y + Math.abs(Math.cos(ph)) * 0.04;   // ลอยขึ้นตอนสลับเท้า
    });
  };
  par.remove(plane); par.add(g); H.mesh = g; H._fig = true;
  return true;
}
(function () {
  var busy = false;
  setInterval(function () {
    if (busy || window.FIG_ZERO_OFF || !window.THREE || !THREE.GLTFLoader) return;
    var L = window.Lab; if (!L || !L.hood || L.hood._fig || !L.hood.mesh || !L.hood.mesh.parent) return;
    var H = L.hood; busy = true;
    figLoadGLB(FIG_ZERO.base + FIG_ZERO.file[figPickLod()], function (g) {
      busy = false; if (!g) { H._fig = 'fail'; return; }
      try { figZeroAttach(H, g); } catch (e) { H._fig = 'fail'; console.warn('zero glb', e); }
    });
  }, 500);
})();

// =====================================================================
// ลุงโนวา (EP06) แบบโมเดล GLB · ไฟล์ปั้นมาในท่าถือเฟืองแล้ว → ผูกกระดูกแค่ ศีรษะ + แขนขวา (ถือเฟือง)
// updateNova3D เดิมยังสั่ง r.head / r.armR / r.foreR / r.root ได้ → ส่งต่อไปที่กระดูก
// =====================================================================
var FIG_NOVA = {
  base: '../hub/char/',
  file: { ultra: 'nova_hi.glb', high: 'nova_hi.glb', medium: 'nova_hi.glb', vr: 'nova_vr.glb', low: 'nova_low.glb' },
  height: 1.66,
  // พิกัดเป็นสัดส่วนของความสูง (x: + = ซ้ายของภาพหน้าตรง)
  arm: [[-0.10, 0.69], [-0.185, 0.585], [-0.16, 0.70], [-0.15, 0.80]], armR: [0.045, 0.065], shoulder: [-0.11, 0.69, 0.0],
  neck: [0, 0.745, -0.01],
  flat: [-0.006, 1.402, 0.085, 0.04, 1.408, 0.042],                                   // วงรีลบร่องปากที่ปั้นไว้ (เมตร)
  face: { mouth: [-0.009, 1.404, 0.121, 0.034], clean: true, smile: 4.2, ztol: 0.07, lip: '#7A3B30' }   // ปากที่วาดในภาพสี+ร่องปากถูกลบแล้ว → วาดปากใหม่ยาวเท่าปากเดิม ขยับตามเสียง   // ปากที่วาดไว้ในภาพสีถูกลบแล้ว → วาดปากขยับตามเสียงแทน (หน่วยเมตร ความสูง 1.66)
};

// ปรับผิวหน้าให้เรียบในวงรี (ลบร่องปากที่ปั้นไว้ในโมเดล) · ปรับเฉพาะความลึก z ด้วยการเฉลี่ยเพื่อนบ้านซ้ำ ๆ แล้วคำนวณแนวตั้งฉากใหม่
function figFlattenFace(geo, cx, cy, ax, ay, noseY, noseX) {
  var pos = geo.attributes.position, nor = geo.attributes.normal, n = pos.count, idx = geo.index ? geo.index.array : null;
  var key = {}, grp = new Int32Array(n), G = [], i, k;
  for (i = 0; i < n; i++) {
    var kk = Math.round(pos.getX(i) * 1e4) + ',' + Math.round(pos.getY(i) * 1e4) + ',' + Math.round(pos.getZ(i) * 1e4);
    if (key[kk] === undefined) { key[kk] = G.length; G.push([]); } grp[i] = key[kk]; G[key[kk]].push(i);
  }
  var NG = G.length, w = new Float32Array(NG), z = new Float32Array(NG), any = false;
  for (k = 0; k < NG; k++) {
    var v = G[k][0], dx = (pos.getX(v) - cx) / ax, dy = (pos.getY(v) - cy) / ay, r = Math.sqrt(dx * dx + dy * dy);
    var t = Math.max(0, Math.min(1, (1.25 - r) / 0.4)); if (noseY && Math.abs(pos.getX(v) - cx) < noseX) t *= Math.max(0, Math.min(1, (noseY - pos.getY(v)) / 0.006));   // ไม่แตะจมูก
    w[k] = (nor.getZ(v) > 0.1 ? t * t * (3 - 2 * t) : 0); z[k] = pos.getZ(v); if (w[k] > 0) any = true;
  }
  if (!any) return;
  var nb = []; for (k = 0; k < NG; k++) nb.push(w[k] > 0 ? [] : null);
  var tc = idx ? idx.length : n;
  for (i = 0; i < tc; i += 3) {
    var a = grp[idx ? idx[i] : i], b = grp[idx ? idx[i + 1] : i + 1], c = grp[idx ? idx[i + 2] : i + 2];
    [[a, b], [b, c], [c, a]].forEach(function (e) { if (nb[e[0]]) nb[e[0]].push(e[1]); if (nb[e[1]]) nb[e[1]].push(e[0]); });
  }
  for (var it = 0; it < 60; it++) {
    var z2 = z.slice();
    for (k = 0; k < NG; k++) if (nb[k] && nb[k].length) { var sm = 0; nb[k].forEach(function (q) { sm += z[q]; }); z2[k] = z[k] + (sm / nb[k].length - z[k]) * 0.7 * w[k]; }
    z = z2;
  }
  for (k = 0; k < NG; k++) if (w[k] > 0) G[k].forEach(function (v) { pos.setZ(v, z[k]); });
  // แนวตั้งฉากใหม่ (รวมตามกลุ่มจุดที่ซ้อนกัน) ผสมกับของเดิมตามน้ำหนัก
  var fn = new Float32Array(NG * 3), A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
  for (i = 0; i < tc; i += 3) {
    var ia = idx ? idx[i] : i, ib = idx ? idx[i + 1] : i + 1, ic = idx ? idx[i + 2] : i + 2;
    A.fromBufferAttribute(pos, ia); B.fromBufferAttribute(pos, ib); C.fromBufferAttribute(pos, ic);
    var f = B.clone().sub(A).cross(C.clone().sub(A));
    [ia, ib, ic].forEach(function (v) { var g = grp[v]; if (w[g] > 0) { fn[g * 3] += f.x; fn[g * 3 + 1] += f.y; fn[g * 3 + 2] += f.z; } });
  }
  for (k = 0; k < NG; k++) if (w[k] > 0) {
    var L = Math.hypot(fn[k * 3], fn[k * 3 + 1], fn[k * 3 + 2]) || 1;
    G[k].forEach(function (v) {
      var m = w[k], x = nor.getX(v) * (1 - m) + fn[k * 3] / L * m, y = nor.getY(v) * (1 - m) + fn[k * 3 + 1] / L * m, zz = nor.getZ(v) * (1 - m) + fn[k * 3 + 2] / L * m, l2 = Math.hypot(x, y, zz) || 1;
      nor.setXYZ(v, x / l2, y / l2, zz / l2);
    });
  }
  pos.needsUpdate = true; nor.needsUpdate = true;
}
function figNovaAttach(r, gltf) {
  var root = r.root, src = null;
  gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(function (m) { if (m.isMesh && !src) src = m; });
  if (!src) return false;
  var F = FIG_NOVA, geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld); geo.computeBoundingBox();
  var bb = geo.boundingBox, hh = bb.max.y - bb.min.y;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); geo.scale(1 / hh, 1 / hh, 1 / hh);   // สัดส่วน 0..1
  var pos = geo.attributes.position, n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  var ss = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  var seg2 = function (px, py, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(px - (a[0] + t * dx), py - (a[1] + t * dy)); };
  for (var i = 0; i < n; i++) {
    var x = pos.getX(i), y = pos.getY(i), d = 9;
    for (var k = 0; k < F.arm.length - 1; k++) d = Math.min(d, seg2(x, y, F.arm[k], F.arm[k + 1]));
    var wa = (1 - ss(F.armR[0], F.armR[1], d)) * (1 - ss(-0.10, -0.08, x));
    var wh = ss(0.74, 0.77, y) * (y < 0.80 ? 1 - ss(0.10, 0.13, Math.abs(x)) : 1) * (1 - wa);
    si[i * 4] = 0; si[i * 4 + 1] = 1; si[i * 4 + 2] = 2; sw[i * 4] = 1 - wa - wh; sw[i * 4 + 1] = wh; sw[i * 4 + 2] = wa;
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.scale(F.height, F.height, F.height);
  if (F.flat) figFlattenFace(geo, F.flat[0], F.flat[1], F.flat[2], F.flat[3], F.flat[4], F.flat[5]);   // ลบร่องปากเดิม
  var mat = src.material.clone(); mat.metalness = 0; mat.roughness = Math.max(0.45, mat.roughness);
  if ('specularIntensity' in mat) mat.specularIntensity = 0.45;
  if (mat.map) { mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0xFFFFFF); mat.emissiveIntensity = 0.2; }
  figMood(mat, false);
  var H = F.height, b0 = new THREE.Bone(), bH = new THREE.Bone(), bA = new THREE.Bone();
  bH.position.set(F.neck[0] * H, F.neck[1] * H, F.neck[2] * H); bA.position.set(F.shoulder[0] * H, F.shoulder[1] * H, F.shoulder[2] * H);
  b0.add(bH); b0.add(bA);
  var mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(b0); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton([b0, bH, bA])); mesh.frustumCulled = false;
  for (var c = root.children.length - 1; c >= 0; c--) root.remove(root.children[c]);
  root.add(mesh);
  if (F.face) { try { figFaceDecals(r, mesh, geo, mat, F.face); } catch (e) { console.warn('nova face', e); } }
  // ตัวรับคำสั่งจาก updateNova3D (ไม่ได้อยู่ในฉาก)
  var dH = new THREE.Object3D(), dA = new THREE.Object3D(), dF = new THREE.Object3D(), dL = new THREE.Object3D(), dG = new THREE.Object3D();
  dA.rotation.x = -0.2; dF.rotation.x = -1.75;
  r.head = dH; r.armR = dA; r.foreR = dF; r.armL = dL; r.gear = dG;
  r.faceMat = { map: null, needsUpdate: false }; r.shut = false;
  var emoN = {};
  mesh.onBeforeRender = function () {
    var now = performance.now() / 1000, dtn = Math.min(0.1, now - (emoN.t || now)), eh = figEmoHead(emoN, 'ลุงโนวา', dtn, now); emoN.t = now;
    var Ln = window.Lab && Lab.nova, talkN = !!((Ln && Ln.talk) || (typeof Cast !== 'undefined' && Cast.speaker === 'ลุงโนวา'));
    if (r.faceDecal) figMouthTick(r, now, talkN, dtn, emoN._emoW || {});
    bH.rotation.set(dH.rotation.x + eh[0], dH.rotation.y + eh[1], dH.rotation.z + eh[2]);
    bA.rotation.x = (dA.rotation.x + 0.2) * 0.9 + (dF.rotation.x + 1.75) * 0.35 - (emoN._emoW && emoN._emoW.happy || 0) * 0.15;   // ยกเฟืองขึ้นตอนพูด (ดีใจ = ชูสูงขึ้น)
    mesh.skeleton.bones.forEach(function (b) { b.updateMatrixWorld(true); }); mesh.skeleton.update();
  };
  return true;
}
(function () {
  var busy = false;
  setInterval(function () {
    if (busy || window.FIG_NOVA_OFF || !window.THREE || !THREE.GLTFLoader) return;
    var L = window.Lab; if (!L || !L.nova || L.nova._fig || !L.nova.rig || !L.nova.rig.root) return;
    var N = L.nova; busy = true;
    figLoadGLB(FIG_NOVA.base + FIG_NOVA.file[figPickLod()], function (g) {
      busy = false; if (!g) { N._fig = 'fail'; return; }
      try { if (figNovaAttach(N.rig, g)) N._fig = true; else N._fig = 'fail'; } catch (e) { N._fig = 'fail'; console.warn('nova glb', e); }
    });
  }, 500);
})();

// =====================================================================
// ป้าเวก้า (EP05 · แม่ค้าที่จ้างให้ช่วยคิดเงิน) · เดิมมีแค่เสียงพูด → ยืนหน้าแผงร้านด้านซ้าย ถือเครื่องคิดเลข
// ตอนป้าพูด: พยักหน้า เอียงศีรษะ ตัวโยกเล็กน้อย
// =====================================================================
var FIG_VEGA = {
  base: '../hub/char/',
  file: { ultra: 'vega_hi.glb', high: 'vega_hi.glb', medium: 'vega_hi.glb', vr: 'vega_vr.glb', low: 'vega_low.glb' },
  height: 1.55, pos: [-2.4, 0, -2.0], neck: [0, 0.785, -0.01]
};
function figVegaAttach(G, gltf) {
  var src = null; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(function (m) { if (m.isMesh && !src) src = m; });
  if (!src) return null;
  var F = FIG_VEGA, geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld); geo.computeBoundingBox();
  var bb = geo.boundingBox, hh = bb.max.y - bb.min.y;
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); geo.scale(1 / hh, 1 / hh, 1 / hh);
  var pos = geo.attributes.position, n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  var ss = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (var i = 0; i < n; i++) {
    var x = pos.getX(i), y = pos.getY(i), wh = ss(0.775, 0.805, y) * (y < 0.83 ? 1 - ss(0.11, 0.14, Math.abs(x)) : 1);
    si[i * 4] = 0; si[i * 4 + 1] = 1; sw[i * 4] = 1 - wh; sw[i * 4 + 1] = wh;
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  geo.scale(F.height, F.height, F.height);
  var mat = src.material.clone(); mat.metalness = 0; mat.roughness = Math.max(0.45, mat.roughness);
  if ('specularIntensity' in mat) mat.specularIntensity = 0.45;
  if (mat.map) { mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0xFFFFFF); mat.emissiveIntensity = 0.2; }
  figMood(mat, false);
  var b0 = new THREE.Bone(), bH = new THREE.Bone(); bH.position.set(F.neck[0] * F.height, F.neck[1] * F.height, F.neck[2] * F.height); b0.add(bH);
  var mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(b0); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton([b0, bH])); mesh.frustumCulled = false;
  var root = new THREE.Group(); root.position.set(F.pos[0], F.pos[1], F.pos[2]); root.rotation.y = Math.atan2(-F.pos[0], -F.pos[2]) - 0.15;
  root.add(mesh); G.add(root);
  var tv = 0, last = performance.now(), emoV = {};
  mesh.onBeforeRender = function () {
    var now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), t = now / 1000; last = now;
    var talk = false; try { talk = window.S && S.mode === 'dialog' && Cast.speaker === 'ป้าเวก้า'; } catch (e) {}
    tv += ((talk ? 1 : 0) - tv) * Math.min(1, dt * 5);
    var br = Math.sin(t * 1.5);
    mesh.scale.y = 1 + br * 0.004; mesh.rotation.z = tv * Math.sin(t * 2.1) * 0.025;
    var eh = figEmoHead(emoV, 'ป้าเวก้า', dt, t);
    bH.rotation.set(Math.sin(t * 0.7) * 0.03 + tv * (Math.sin(t * 7.2) * 0.05 - 0.03) + eh[0], Math.sin(t * 0.45) * 0.09 + tv * Math.sin(t * 2.4) * 0.07 + eh[1], tv * Math.sin(t * 3.0) * 0.04 + eh[2]);
    b0.updateMatrixWorld(true); mesh.skeleton.update();
  };
  return root;
}
(function () {
  var busy = false;
  setInterval(function () {
    if (busy || window.FIG_VEGA_OFF || !window.THREE || !THREE.GLTFLoader) return;
    if (typeof CHAR_COLOR === 'undefined' || !CHAR_COLOR['ป้าเวก้า']) return;          // มีเฉพาะตอนที่ป้าเวก้าอยู่ในบท (EP05)
    var L = window.Lab; if (!L || !L.group || L._vega) return;
    busy = true; L._vega = 'loading';
    figLoadGLB(FIG_VEGA.base + FIG_VEGA.file[figPickLod()], function (g) {
      busy = false; if (!g) { L._vega = 'fail'; return; }
      try { L._vega = figVegaAttach(L.group, g) || 'fail'; } catch (e) { L._vega = 'fail'; console.warn('vega glb', e); }
    });
  }, 500);
})();

// =====================================================================
// ดร.โอไรออน (ฉากเปิด EP01 · ช็อตห้องแล็บ ยืนหันหลังเอื้อมมือแตะจอโฮโลแกรม) แบบโมเดล GLB
// cutscene เดิมยังสั่ง Cine.orionArmR / orionForeR / orionArmL / orionGroup ได้ → ส่งต่อไปที่กระดูก
// =====================================================================
var FIG_ORION = {
  base: '../hub/char/',
  file: { ultra: 'orion_hi.glb', high: 'orion_hi.glb', medium: 'orion_hi.glb', vr: 'orion_low.glb', low: 'orion_low.glb' },
  height: 1.78, reach: 0,
  arm: [[0.19, 1.43, -0.01], [0.25, 1.12, -0.02], [0.27, 0.90, 0.03], [0.27, 0.76, 0.06]]   // ไหล่ ศอก ข้อมือ ปลายนิ้ว (ด้าน +x)
};
function figOrionAttach(grp, gltf) {
  var src = null; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(function (m) { if (m.isMesh && !src) src = m; });
  if (!src) return null;
  var F = FIG_ORION, V = THREE.Vector3, geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld); geo.computeBoundingBox();
  var bb = geo.boundingBox, s = F.height / (bb.max.y - bb.min.y);
  geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); geo.scale(s, s, s);
  var ss = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  var J = F.arm.map(function (q) { return new V(q[0], q[1], q[2]); }), p = new V(), q = new V();
  var pos = geo.attributes.position, n = pos.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  // กระดูก: 0 ลำตัว · 1 แขนบนซ้าย 2 แขนล่างซ้าย · 3 แขนบนขวา 4 แขนล่างขวา
  for (var i = 0; i < n; i++) {
    p.fromBufferAttribute(pos, i); var sg = p.x < 0 ? -1 : 1; q.set(Math.abs(p.x), p.y, p.z);
    var best = 9, bs = 0, bt = 0;
    for (var k = 0; k < 3; k++) {
      var ab = J[k + 1].clone().sub(J[k]), t = Math.max(0, Math.min(1, q.clone().sub(J[k]).dot(ab) / ab.lengthSq()));
      var d = q.distanceTo(J[k].clone().add(ab.multiplyScalar(t))); if (d < best) { best = d; bs = k; bt = t; }
    }
    var gx = p.y > 1.33 ? ss(0.15, 0.18, q.x) : p.y > 1.06 ? ss(0.175, 0.195, q.x) : ss(0.217, 0.232, q.x);   // แขนแนบตัว → แยกด้วยแนวแกนแขน + ขอบด้านใน
    var w = (1 - ss(0.05, 0.068, best)) * gx * (1 - ss(1.44, 1.48, p.y)), fo = bs === 0 ? ss(0.85, 1.0, bt) : 1;
    var up = sg < 0 ? 1 : 3, o = i * 4;
    si[o] = 0; sw[o] = 1 - w; si[o + 1] = up; sw[o + 1] = w * (1 - fo); si[o + 2] = up + 1; sw[o + 2] = w * fo;
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  var mat = src.material.clone(); mat.metalness = 0; mat.roughness = Math.max(0.45, mat.roughness);
  if ('specularIntensity' in mat) mat.specularIntensity = 0.45;
  if (mat.map) { mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0xFFFFFF); mat.emissiveIntensity = 0.2; }
  figMood(mat, false);
  var B = function (x, y, z, par) { var b = new THREE.Bone(); b.position.set(x, y, z); if (par) par.add(b); return b; };
  var root = B(0, 0, 0), aL = B(-J[0].x, J[0].y, J[0].z, root), fL = B(-(J[1].x - J[0].x), J[1].y - J[0].y, J[1].z - J[0].z, aL);
  var aR = B(J[0].x, J[0].y, J[0].z, root), fR = B(J[1].x - J[0].x, J[1].y - J[0].y, J[1].z - J[0].z, aR);
  var mesh = new THREE.SkinnedMesh(geo, mat); mesh.add(root); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton([root, aL, fL, aR, fR])); mesh.frustumCulled = false;
  for (var c = grp.children.length - 1; c >= 0; c--) grp.remove(grp.children[c]);
  grp.add(mesh);
  var dAL = new THREE.Object3D(), dAR = new THREE.Object3D(), dFR = new THREE.Object3D(); dAR.rotation.z = 0.09;
  Cine.orionArmL = dAL; Cine.orionArmR = dAR; Cine.orionForeR = dFR;
  mesh.onBeforeRender = function () {
    var k = FIG_ORION.reach;                                          // ไฟล์นี้แขนแนบเสื้อโค้ต → ขยับแขนแล้วผ้าฉีก จึงปิดไว้ (0) จนกว่าจะได้ไฟล์ท่า A-pose
    aL.rotation.x = dAL.rotation.x * k; aR.rotation.x = dAR.rotation.x * k; aR.rotation.z = (dAR.rotation.z - 0.09) * k;
    fR.rotation.x = dFR.rotation.x * k;
    root.updateMatrixWorld(true); mesh.skeleton.update();               // ใช้ท่าใหม่ในเฟรมนี้เลย
  };
  return mesh;
}
(function () {
  var busy = false;
  setInterval(function () {
    if (busy || window.FIG_ORION_OFF || !window.THREE || !THREE.GLTFLoader) return;
    var C = window.Cine; if (!C || !C.orionGroup || C._orionFig) return;
    busy = true; C._orionFig = 'loading';
    figLoadGLB(FIG_ORION.base + FIG_ORION.file[figPickLod()], function (g) {
      busy = false; if (!g) { C._orionFig = 'fail'; return; }
      try { C._orionFig = figOrionAttach(C.orionGroup, g) ? true : 'fail'; } catch (e) { C._orionFig = 'fail'; console.warn('orion glb', e); }
    });
  }, 400);
})();

// =====================================================================
// คัตซีนเปิด EP01: เงาลึกลับ (ช็อต shadow) และหุ่นยนต์ตาดับ (ช็อต vortex) ใช้โมเดลใหม่
// เงาลึกลับ = รูปร่างแม็กซ์ทั้งตัวเป็นเงาดำล้วน (ไม่เห็นหน้า/สัญลักษณ์) · หุ่นยนต์ = เพอร์ซี่จอดับ ไม่มีไฟ
// =====================================================================
function figCineGeo(gltf) {
  var src = null; gltf.scene.updateMatrixWorld(true); gltf.scene.traverse(function (m) { if (m.isMesh && !src) src = m; });
  if (!src) return null;
  var geo = src.geometry.clone(); geo.applyMatrix4(src.matrixWorld); geo.computeBoundingBox();
  return { geo: geo, mat: src.material, bb: geo.boundingBox };
}
function figCineShadow(grp, gltf) {
  var g = figCineGeo(gltf); if (!g) return false;
  var bb = g.bb, s = 1.8 / (bb.max.y - bb.min.y);
  g.geo.translate(-(bb.min.x + bb.max.x) / 2, -bb.min.y, -(bb.min.z + bb.max.z) / 2); g.geo.scale(s, s, s);
  var mesh = new THREE.Mesh(g.geo, new THREE.MeshBasicMaterial({ color: 0x05050A }));
  for (var c = grp.children.length - 1; c >= 0; c--) grp.remove(grp.children[c]);
  grp.add(mesh);
  Cine.shadowCape = new THREE.Object3D();                             // วงรอบเดิมยังเขียนค่าได้ (เสื้อโค้ตอยู่ในตัวโมเดลแล้ว)
  return true;
}
function figCineBot(piv, gltf) {
  var g = figCineGeo(gltf); if (!g) return false;
  var P = FIG_PERCY, s = P.height / P.H;                               // ใช้สัดส่วนเดียวกับเพอร์ซี่ในเกม (หัวอยู่ราว y = 0)
  g.geo.applyMatrix4(new THREE.Matrix4().makeTranslation(0, P.bottom, -P.zc * s).multiply(new THREE.Matrix4().makeScale(s, s, s)));
  g.geo.translate(0, 0.08, 0);
  var mat = g.mat.clone(); mat.metalness = 0; mat.roughness = Math.max(0.45, mat.roughness);
  if (mat.map) { mat.emissiveMap = mat.map; mat.emissive = new THREE.Color(0xFFFFFF); mat.emissiveIntensity = 0.12; }
  var mesh = new THREE.Mesh(g.geo, mat);
  for (var c = piv.children.length - 1; c >= 0; c--) piv.remove(piv.children[c]);
  piv.add(mesh);
  return true;
}
(function () {
  var busy = 0;
  setInterval(function () {
    if (busy || !window.THREE || !THREE.GLTFLoader) return;
    var C = window.Cine; if (!C || !C.group) return;
    var lod = figPickLod();
    if (C.shadowGroup && !C._shadowFig) {
      busy++; C._shadowFig = 'loading';
      figLoadGLB(FIG_MAX.base + FIG_MAX.file[lod === 'vr' ? 'vr' : 'low'], function (g) {
        busy--; try { C._shadowFig = g && figCineShadow(C.shadowGroup, g) ? true : 'fail'; } catch (e) { C._shadowFig = 'fail'; console.warn('shadow glb', e); }
      });
    }
    if (C.botPivot && !C._botFig) {
      busy++; C._botFig = 'loading';
      figLoadGLB(FIG_PERCY.base + FIG_PERCY.file[lod], function (g) {
        busy--; try { C._botFig = g && figCineBot(C.botPivot, g) ? true : 'fail'; } catch (e) { C._botFig = 'fail'; console.warn('bot glb', e); }
      });
    }
  }, 400);
})();
