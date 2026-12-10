/* STEAM QUEST EP05 · scene-lab.js — ลานตลาดไซเบอร์ (ฉากในเกม) + ภาพคัตซีนเปิด
 * ผู้ดูแล: Claude
 * ห้อง 3 มิติแปดเหลี่ยม (โครงเดียวกับ EP03–04) ผิวผนัง/พื้น/เพดานจาก ChatGPT (assets/lab/t5_*.jpg) · ท้องฟ้าดาวตลาดหลังช่องเปิด v5_sky.jpg
 * แม็กซ์ = ภาพโฮโลแกรม (assets/char/m5_max.png) บนแท่นกลางลาน · เงาซีโร่ (z5_hood.png) พุ่งผ่านตอนไฟดับ
 * คัตซีน: c4_space.jpg (จาก EP04), c5_damage.jpg, c5_planet.jpg, c5_street.jpg
 */
'use strict';

var Lab = { group: null, flick: [], alarm: 0, alarmTarget: 0, tint: null, map: null, rocks: [], sym: null, symOn: false };
var Room = { redraw: null };   // EP01 มีห้องเก็บของ ตอนนี้ไม่ใช้ (คงชื่อไว้ให้โค้ดกลางเรียกได้)

// จอโค้งภาพวาด: รัศมี R, กว้าง 120°, ให้แนวสายตาในภาพ (horizon) อยู่ระดับตาผู้เล่น
function labCurvedImage(parent, file, R, horizon, onLoad, theta0, span) {
  var SPAN = span || Math.PI * 2 / 3, h = R * (Math.PI * 2 / 3) / 1.5;
  var geo = new THREE.CylinderGeometry(R, R, h, 48, 1, true, theta0 === undefined ? Math.PI - SPAN / 2 : theta0, SPAN);
  var mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthWrite: false, transparent: true, opacity: 0, color: 0xffffff });
  var m = new THREE.Mesh(geo, mat);
  m.position.y = 1.2 + (horizon - 0.5) * h; m.renderOrder = -2; m.visible = false; m.userData.theta0 = theta0 === undefined ? Math.PI - SPAN / 2 : theta0;
  parent.add(m);
  new THREE.TextureLoader().load('assets/cine/' + file, function (tex) {
    tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1; tex.anisotropy = 4;
    mat.map = tex; mat.opacity = 1; mat.needsUpdate = true; m.visible = true; m.userData.ok = true;
    if (onLoad) onLoad(m);
  });
  return m;
}
function labDarkDome(parent) {
  var back = new THREE.Mesh(new THREE.SphereGeometry(40, 16, 10), new THREE.MeshBasicMaterial({ color: 0x0A0820, side: THREE.BackSide, depthWrite: false }));
  back.renderOrder = -3; parent.add(back); return back;
}
function labDust(parent, n, spread) {
  var pos = new Float32Array(n * 3);
  for (var i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * spread; pos[i * 3 + 1] = Math.random() * 3.2; pos[i * 3 + 2] = -0.6 - Math.random() * 4.5; }
  var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  var p = new THREE.Points(g, new THREE.PointsMaterial({ map: dotTex(), color: 0xB9A8FF, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }));
  parent.add(p); return p;
}

// ข้อความเรืองแสงซ้อนบนแผงว่างในภาพ (แผ่นโค้งชิ้นเล็กบนจอโค้งเดียวกัน) · list = [[ข้อความ, x0, y0, x1, y1 (พิกเซลในภาพ 1536×1024)], ...]
function labPanelTexts(img, R, list, color) {
  var SPAN = Math.PI * 2 / 3, H = R * SPAN / 1.5, T0 = img.userData.theta0, out = [];
  list.forEach(function (c, i) {
    var fx0 = c[1] / 1536, fx1 = c[3] / 1536, fy0 = c[2] / 1024, fy1 = c[4] / 1024;
    var hseg = (fy1 - fy0) * H, wpx = Math.round((c[3] - c[1]) * 0.8), hpx = Math.round((c[4] - c[2]) * 0.8);
    var cv = document.createElement('canvas'); cv.width = wpx; cv.height = hpx;
    var fr = hasFrac(c[0]), g = cv.getContext('2d'), fs = Math.min(hpx * (fr ? 0.42 : 0.5), wpx / (Math.max(3, fr ? 3 : c[0].length) * 0.75));
    g.font = '700 ' + Math.round(fs) + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = color || '#00E5FF'; g.shadowBlur = fs * 0.35; g.fillStyle = '#E6FCFF'; drawRich(g, c[0], wpx / 2, hpx * 0.54, 'center');
    var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1;
    var geo = new THREE.CylinderGeometry(R - 0.06, R - 0.06, hseg, 12, 1, true, T0 + (1 - fx1) * SPAN, (fx1 - fx0) * SPAN);
    var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    m.position.y = H / 2 - (fy0 + fy1) / 2 * H; m.renderOrder = -1; m.userData.ph = i * 0.9;
    img.add(m); out.push(m);
  });
  return out;
}
// พิกัดแผงว่าง 6 แผ่นในภาพ c_wall.jpg (เรียงซ้ายบน → กลาง → ขวาบน → ซ้ายล่าง → ขวาล่าง → กลางล่าง)
var WALL_PANELS = [[535, 278, 1095, 555], [195, 220, 495, 410], [1125, 212, 1460, 385], [140, 430, 495, 690], [1150, 432, 1420, 665], [555, 588, 1105, 720]];
// ---------- ห้องแล็บกลาง 3 มิติ (สร้างด้วยโค้ดทั้งห้อง: พื้น เพดาน ผนัง 8 ด้าน ครบ 360°) ----------
// ผังห้อง (มองจากจุดยืนผู้เล่น): หน้า 3 ด้าน = หน้าต่างโค้งบานใหญ่เห็นดาวมืดสลัว (135°) · ขวา = ผนังแผงข้อความลับ 6 แผ่น
// ซ้าย = โต๊ะทำงาน ดร.โอไรออน · หลัง = ประตูกลมที่ถูกงัด · มุมหลังขวา = ชั้นวางขวดผลึก · มุมหลังซ้าย = ตู้เซิร์ฟเวอร์และท่อ
var LAB_R = 4.6, LAB_H = 3.8, LAB_WALL_W = 2 * LAB_R * Math.tan(Math.PI / 8);
// ตำแหน่งบนผนังด้าน θ (θ = π คือด้านหน้า): x ตามแนวผนัง, y สูงจากพื้น, z ยื่นออกจากผนังเข้าหากลางห้อง
function labWallMtx(theta, x, y, z, rx, ry, rz, sx, sy, sz) {
  var base = new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(theta) * LAB_R, 0, Math.cos(theta) * LAB_R),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(0, theta + Math.PI, 0)), new THREE.Vector3(1, 1, 1));
  var loc = new THREE.Matrix4().compose(new THREE.Vector3(x || 0, y || 0, z || 0),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1));
  return base.multiply(loc);
}
function labPart(list, geo, color, theta, x, y, z, rx, ry, rz, sx, sy, sz) {
  list.push({ geo: geo, m: labWallMtx(theta, x, y, z, rx, ry, rz, sx, sy, sz), color: color });
}
function labTextures() {
  var wall = canvasTex('labWall2', 512, 512, function (c, w, h) {
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#120E2E'); g.addColorStop(0.45, '#251D58'); g.addColorStop(0.8, '#1C1646'); g.addColorStop(1, '#0E0B22');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(8,6,20,0.85)'; c.lineWidth = 4;
    for (var x = 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    [0.22, 0.62].forEach(function (k) { c.beginPath(); c.moveTo(0, h * k); c.lineTo(w, h * k); c.stroke(); });
    c.fillStyle = 'rgba(150,130,255,0.07)'; for (x = 8; x < w; x += 128) c.fillRect(x, 0, 10, h);
    c.fillStyle = 'rgba(160,150,220,0.35)';
    for (x = 16; x < w; x += 64) { c.fillRect(x, h * 0.22 + 8, 4, 4); c.fillRect(x, h * 0.62 + 8, 4, 4); }
    // แถบไฟไซแอนระดับเอว และแถบม่วงด้านบน
    c.save(); c.shadowColor = '#00E5FF'; c.shadowBlur = 14; c.fillStyle = '#39EEFF'; c.fillRect(0, h * 0.78, w, 5); c.restore();
    c.save(); c.shadowColor = '#B050FF'; c.shadowBlur = 12; c.fillStyle = 'rgba(190,110,255,0.9)'; c.fillRect(0, h * 0.06, w, 3); c.restore();
    c.fillStyle = '#07051A'; c.fillRect(0, h * 0.93, w, h * 0.07);
    // รอยร้าวและคราบไหม้
    c.strokeStyle = 'rgba(5,3,14,0.75)'; c.lineWidth = 2;
    for (var k = 0; k < 7; k++) {
      var cx = Math.random() * w, cy = h * (0.1 + Math.random() * 0.7); c.beginPath(); c.moveTo(cx, cy);
      for (var j = 0; j < 5; j++) { cx += (Math.random() - 0.5) * 50; cy += Math.random() * 36; c.lineTo(cx, cy); } c.stroke();
    }
    for (k = 0; k < 4; k++) { var sx = Math.random() * w, sy = Math.random() * h * 0.8, rg = c.createRadialGradient(sx, sy, 2, sx, sy, 60);
      rg.addColorStop(0, 'rgba(0,0,0,0.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = rg; c.fillRect(sx - 60, sy - 60, 120, 120); }
  });
  var floor = canvasTex('labFloor2', 1024, 1024, function (c, w, h) {
    c.fillStyle = '#100D28'; c.fillRect(0, 0, w, h);
    var T = 64;
    for (var y = 0; y < h; y += T) for (var x = 0; x < w; x += T) {
      c.fillStyle = ((x + y) / T) % 2 ? '#17133A' : '#1B1744'; c.fillRect(x + 2, y + 2, T - 4, T - 4);
      c.fillStyle = 'rgba(255,255,255,0.025)'; c.fillRect(x + 4, y + 4, T - 8, 6);
    }
    var cx = w / 2, cy = h / 2, s = w / 9.6;   // 1 m = s px (พื้นกว้าง 9.6 m)
    // วงแหวนแท่นถอดรหัสใต้ตาราง (ด้านหน้า) และวงกลางห้อง
    c.save(); c.shadowColor = '#00E5FF'; c.shadowBlur = 18; c.strokeStyle = 'rgba(0,229,255,0.85)'; c.lineWidth = 5;
    c.beginPath(); c.arc(cx, cy - 2.0 * s, 1.15 * s, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 3; c.strokeStyle = 'rgba(180,110,255,0.7)'; c.beginPath(); c.arc(cx, cy, 3.4 * s, 0, Math.PI * 2); c.stroke(); c.restore();
    c.strokeStyle = 'rgba(0,229,255,0.35)'; c.lineWidth = 2;
    for (var a = 0; a < 8; a++) { var an = a * Math.PI / 4 + Math.PI / 8; c.beginPath(); c.moveTo(cx + Math.cos(an) * 3.4 * s, cy + Math.sin(an) * 3.4 * s); c.lineTo(cx + Math.cos(an) * 4.5 * s, cy + Math.sin(an) * 4.5 * s); c.stroke(); }
    // รอยแตก
    c.strokeStyle = 'rgba(4,2,12,0.9)'; c.lineWidth = 3;
    for (var k = 0; k < 14; k++) {
      var px = Math.random() * w, py = Math.random() * h; c.beginPath(); c.moveTo(px, py);
      for (var j = 0; j < 6; j++) { px += (Math.random() - 0.5) * 90; py += (Math.random() - 0.5) * 90; c.lineTo(px, py); } c.stroke();
    }
    var v = c.createRadialGradient(cx, cy, w * 0.2, cx, cy, w * 0.5); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)');
    c.fillStyle = v; c.fillRect(0, 0, w, h);
  });
  var ceil = canvasTex('labCeil2', 1024, 1024, function (c, w, h) {
    c.fillStyle = '#0B0920'; c.fillRect(0, 0, w, h);
    var cx = w / 2, cy = h / 2;
    c.strokeStyle = 'rgba(70,60,140,0.55)'; c.lineWidth = 3;
    for (var r = 90; r < w * 0.7; r += 110) { c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); }
    for (var a = 0; a < 16; a++) { var an = a * Math.PI / 8; c.beginPath(); c.moveTo(cx + Math.cos(an) * 90, cy + Math.sin(an) * 90); c.lineTo(cx + Math.cos(an) * w, cy + Math.sin(an) * w); c.stroke(); }
    // วงไฟกลางเพดาน (บางช่วงดับ)
    c.save(); c.shadowColor = '#00E5FF'; c.shadowBlur = 24; c.lineWidth = 12;
    for (a = 0; a < 12; a++) { if (a === 3 || a === 8) continue; c.strokeStyle = a === 5 ? 'rgba(0,229,255,0.35)' : 'rgba(110,245,255,0.95)';
      c.beginPath(); c.arc(cx, cy, 200, a * Math.PI / 6 + 0.05, (a + 1) * Math.PI / 6 - 0.05); c.stroke(); }
    c.restore();
    // แผ่นเพดานหลุด (ช่องมืด)
    c.fillStyle = '#020108'; [[0.68, 0.3, 120, 80], [0.25, 0.72, 90, 110]].forEach(function (p) { c.fillRect(w * p[0], h * p[1], p[2], p[3]); });
  });
  floor.anisotropy = 4; wall.anisotropy = 4;
  return { wall: wall, floor: floor, ceil: ceil };
}
// แผงโฮโลแกรมว่าง (ใช้ทั้งผนังข้อความลับ และจอบนโต๊ะ)
function labHoloTex(key, color, cracked) {
  return canvasTex(key, 512, 288, function (c, w, h) {
    c.fillStyle = 'rgba(10,30,80,0.55)'; chamfer(c, 6, 6, w - 12, h - 12, 26); c.fill();
    c.fillStyle = 'rgba(0,229,255,0.05)'; for (var y = 14; y < h; y += 9) c.fillRect(12, y, w - 24, 2);
    c.save(); c.shadowColor = color; c.shadowBlur = 20; c.strokeStyle = color; c.lineWidth = 7; chamfer(c, 10, 10, w - 20, h - 20, 24); c.stroke(); c.restore();
    c.strokeStyle = 'rgba(230,252,255,0.9)'; c.lineWidth = 2; chamfer(c, 10, 10, w - 20, h - 20, 24); c.stroke();
    if (cracked) { c.strokeStyle = 'rgba(220,250,255,0.7)'; c.lineWidth = 2; var x0 = w * 0.62, y0 = h * 0.4;
      for (var k = 0; k < 7; k++) { c.beginPath(); c.moveTo(x0, y0); var a = k * 0.9; c.lineTo(x0 + Math.cos(a) * 140, y0 + Math.sin(a) * 90); c.stroke(); } }
  });
}
function labWordMesh(text) {
  var cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
  var g = cv.getContext('2d'), fs = Math.min(150, 420 / Math.max(2.2, text.length * 0.62));
  g.font = '700 ' + Math.round(fs) + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.shadowColor = '#FF4BB4'; g.shadowBlur = fs * 0.3; g.fillStyle = '#FFF0FA'; g.fillText(text, 256, 136);
  var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.45), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
}

// ภาพผิวห้องจาก ChatGPT (assets/lab/*.jpg) · ระหว่างโหลดใช้ลายวาดด้วยโค้ดไปก่อน
function labSkin(mat, file) {
  new THREE.TextureLoader().load('assets/lab/' + file, function (t) {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mat.map = t; mat.needsUpdate = true;
  });
  return mat;
}
// ตัดภาพ 3:2 ให้พอดีผนังสี่เหลี่ยมจัตุรัส (ใช้ช่วงกลาง 2/3 ของภาพ) · flip = กลับซ้ายขวา
function labWallUV(geo, y, h, flip) {
  var uv = geo.attributes.uv, u0 = 1 / 6, u1 = 5 / 6;
  for (var n = 0; n < uv.count; n++) {
    var u = uv.getX(n); if (flip) u = 1 - u;
    uv.setXY(n, u0 + u * (u1 - u0), (y + (uv.getY(n) - 0.5) * h) / LAB_H);
  }
  return geo;
}

// ---------- ฉากในเกม: ลานตลาดไซเบอร์ ----------
// ผังห้อง (มองจากจุดยืนผู้เล่น): หน้า = ซุ้มสภาพ่อค้า (t5_booth) · ซ้าย/ขวา = แผงร้านค้า (t5_stall) · มุมหน้า = ผนังตลาด (t5_wall)
// หลัง 3 ด้าน = ผนังตลาดช่วงล่าง + ช่องเปิดเห็นท้องฟ้าดาวตลาด (v5_sky) · แม็กซ์ = ภาพโฮโลแกรมกลางลาน (เฉพาะตอนแม็กซ์พูด)
function buildLab(o) {
  var G = new THREE.Group(); o.add(G); Lab.group = G;
  var T = labTextures(), F = Math.PI, SIDES = 8;
  var WW = LAB_WALL_W + 0.02, OPEN_Y0 = 1.9, OPEN_Y1 = 3.3;
  var isBack = function (k) { return k === 0 || k === 1 || k === 7; };
  var skins = { wall: [], stall: [], booth: [] };
  for (var k = 0; k < SIDES; k++) {
    var th = k * Math.PI / 4;
    var key = k === 4 ? 'booth' : (k === 2 || k === 6) ? 'stall' : 'wall';
    var add = function (y, h) {
      var geo = new THREE.PlaneGeometry(WW, h);
      labWallUV(geo, y, h, false);
      skins[key].push({ geo: geo, m: labWallMtx(th, 0, y, 0) });
    };
    if (isBack(k)) { add(OPEN_Y0 / 2, OPEN_Y0); add((OPEN_Y1 + LAB_H) / 2, LAB_H - OPEN_Y1); }
    else add(LAB_H / 2, LAB_H);
  }
  [['wall', 't5_wall.jpg'], ['stall', 't5_stall.jpg'], ['booth', 't5_booth.jpg']].forEach(function (d) {
    G.add(new THREE.Mesh(mergeGeos(skins[d[0]]), labSkin(new THREE.MeshBasicMaterial({ map: T.wall, color: 0xEDEAF4 }), d[1])));
  });
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), labSkin(new THREE.MeshBasicMaterial({ map: T.floor, color: 0xD8D6EA }), 't5_floor.jpg'));
  floor.rotation.x = -Math.PI / 2; G.add(floor);
  var ceil = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), labSkin(new THREE.MeshBasicMaterial({ map: T.ceil, color: 0xD0CEE4 }), 't5_ceiling.jpg'));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = LAB_H; G.add(ceil);
  // ท้องฟ้าดาวตลาดหลังช่องเปิดด้านหลัง
  labDarkDome(G);
  labCurvedImage(G, 'v5_sky.jpg', 12, 0.42, null, -Math.PI * 0.45, Math.PI * 0.9);
  // กรอบช่องเปิดและเสา
  var P = [], B = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };
  var metalD = '#3A2C6E', trim = '#C79A3A';
  [-Math.PI / 4, 0, Math.PI / 4].forEach(function (th) {
    labPart(P, B(LAB_WALL_W, 0.12, 0.16), trim, th, 0, OPEN_Y0, 0.05);
    labPart(P, B(LAB_WALL_W, 0.12, 0.16), trim, th, 0, OPEN_Y1, 0.05);
  });
  for (k = 0; k < SIDES; k++) {
    var thc = k * Math.PI / 4 + Math.PI / 8;
    P.push({ geo: B(0.3, LAB_H, 0.3), m: new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(thc) * LAB_R * 1.06, LAB_H / 2, Math.cos(thc) * LAB_R * 1.06), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, thc, 0)), new THREE.Vector3(1, 1, 1)), color: metalD });
  }
  // แท่นฉายโฮโลแกรมกลางลาน (ที่ยืนของแม็กซ์)
  P.push({ geo: new THREE.CylinderGeometry(0.42, 0.52, 0.12, 24), m: new THREE.Matrix4().makeTranslation(0, 0.06, -2.75), color: '#5A3E8C' });
  G.add(new THREE.Mesh(mergeColored(P), toonMat()));
  var E = [];
  E.push({ geo: new THREE.TorusGeometry(0.44, 0.022, 6, 32), m: new THREE.Matrix4().compose(new THREE.Vector3(0, 0.13, -2.75), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), new THREE.Vector3(1, 1, 1)), color: '#FFC94D' });
  G.add(new THREE.Mesh(mergeColored(E), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false })));
  // ----- แม็กซ์ (ภาพโฮโลแกรม 2 มิติ) -----
  var hm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, color: 0xE8F6FF });
  var holo = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.725), hm);
  holo.position.set(0, 0.95, -2.75); holo.renderOrder = 6; G.add(holo);
  new THREE.TextureLoader().load('assets/char/m5_max.png', function (t) { t.colorSpace = THREE.SRGBColorSpace; hm.map = t; hm.needsUpdate = true; });
  var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 1.9, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x6FD8FF, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  beam.position.set(0, 1.0, -2.75); G.add(beam);
  Lab.max = { mesh: holo, beam: beam, on: false, v: 0 };
  // ----- เงาซีโร่ (พุ่งผ่านตอนไฟดับ) -----
  var zm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
  var hood = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.5), zm);
  hood.position.set(-3, 0.85, -2.4); hood.renderOrder = 7; hood.visible = false; G.add(hood);
  new THREE.TextureLoader().load('assets/char/z5_hood.png', function (t) { t.colorSpace = THREE.SRGBColorSpace; zm.map = t; zm.needsUpdate = true; });
  Lab.hood = { mesh: hood, t0: -1 };
  // ----- โคมไฟกะพริบ -----
  [[0, LAB_H - 0.3, -2.0, 0xFFB347], [-3.0, 2.6, 2.9, 0xFF4BB4], [3.0, 2.6, 2.9, 0x00E5FF], [0.2, 1.3, 4.1, 0xB050FF], [-3.9, 1.9, 0.1, 0xFFC94D], [3.9, 1.9, 0.1, 0xFF4BB4]].forEach(function (d, k) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: d[3], transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.set(d[0], d[1], d[2]); sp.scale.setScalar(k === 3 ? 2.4 : 1.1); G.add(sp); Lab.flick.push({ s: sp, ph: k * 1.9, base: k === 3 ? 0.4 : 0.5 });
  });
  // สีเตือนภัย (แดง) และไฟดับ (มืด)
  Lab.tint = new THREE.Mesh(new THREE.SphereGeometry(4.0, 24, 12), new THREE.MeshBasicMaterial({ color: 0xFF2D6A, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  Lab.tint.renderOrder = 5; G.add(Lab.tint);
  Lab.dark = new THREE.Mesh(new THREE.SphereGeometry(4.3, 24, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false }));
  Lab.dark.renderOrder = 4; G.add(Lab.dark); Lab.darkV = 0; Lab.darkTarget = 0;
  G.visible = false;
}
function labAlarm(on) { Lab.alarmTarget = on ? 1 : 0; }
function labSymbol(on) {}
function labRoute() {}
function labMax(on) { if (Lab.max) Lab.max.on = !!on; }
function labDark(on) { Lab.darkTarget = on ? 0.72 : 0; }
function labHood() { if (Lab.hood) { Lab.hood.t0 = performance.now() / 1000; Lab.hood.mesh.visible = true; } }
function updateLab(t, dt) {
  Lab.flick.forEach(function (f) {
    var n = Math.sin(t * 7 + f.ph) * Math.sin(t * 2.3 + f.ph * 2);
    f.s.material.opacity = (n > 0.85 ? 0.2 : f.base + Math.sin(t * 1.4 + f.ph) * 0.1) * (1 - Lab.darkV);
  });
  Lab.alarm += (Lab.alarmTarget - Lab.alarm) * Math.min(1, dt * 2);
  Lab.darkV += (Lab.darkTarget - Lab.darkV) * Math.min(1, dt * 4);
  if (Lab.dark) { Lab.dark.material.opacity = Lab.darkV; Lab.dark.visible = Lab.darkV > 0.01; }
  var M = Lab.max;
  if (M) {
    M.v += ((M.on ? 1 : 0) - M.v) * Math.min(1, dt * 5);
    var flick = Math.sin(t * 31) > 0.93 ? 0.55 : 1;
    M.mesh.material.opacity = M.v * 0.92 * flick; M.mesh.visible = M.v > 0.01;
    M.beam.material.opacity = M.v * (0.14 + Math.sin(t * 4) * 0.04); M.beam.visible = M.v > 0.01;
    M.mesh.position.y = 0.95 + Math.sin(t * 1.6) * 0.015;
  }
  var H = Lab.hood;
  if (H && H.t0 > 0) {
    var k = (t - H.t0) / 1.3;
    if (k >= 1) { H.mesh.visible = false; H.t0 = -1; }
    else { H.mesh.position.x = -3 + k * 6; H.mesh.material.opacity = Math.sin(k * Math.PI) * 0.95; }
  }
  if (Lab.tint) {
    var pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
    Lab.tint.material.opacity = Lab.alarm * (0.05 + pulse * 0.07);
    Lab.tint.visible = Lab.alarm > 0.01;
  }
}

// ---------- คัตซีนเปิด EP05 (ภาพวาด 4 ภาพ 5 ช็อต) ----------
// space: ยานหลังผ่านแนวดาวเคราะห์น้อย (ภาพจาก EP04 + ภาพสั่น) · damage: ห้องเครื่องเสียหาย · planet: ดาวตลาดไซเบอร์ · street/title: ถนนตลาด
var Cine = { group: null, shots: {}, imgs: {}, glow: null };
var CINE_SHOTS = {
  // ชื่อช็อต: [ไฟล์, รัศมี, แนวสายตา, แพนเริ่ม (เรเดียน), แพนจบ]
  space:  ['c4_space.jpg', 14, 0.55, -0.05, 0.04],
  damage: ['c5_damage.jpg', 12, 0.5, 0.04, -0.03],
  planet: ['c5_planet.jpg', 14, 0.55, -0.05, 0.05],
  street: ['c5_street.jpg', 12, 0.5, 0.03, -0.03],
  title:  ['c5_street.jpg', 8, 0.5, 0.0, 0.0]
};
function buildCinematic(o) {
  var G = new THREE.Group(); o.add(G); G.visible = false; Cine.group = G;
  labDarkDome(G);
  Object.keys(CINE_SHOTS).forEach(function (k) {
    var d = CINE_SHOTS[k], grp = new THREE.Group(); grp.visible = false; G.add(grp); Cine.shots[k] = grp;
    Cine.imgs[k] = labCurvedImage(grp, d[0], d[1], d[2]);
  });
}
function updateCinematic(t, dt, shot, k) {
  var d = CINE_SHOTS[shot], grp = Cine.shots[shot];
  if (!d || !grp) return;
  var e = k * k * (3 - 2 * k);
  grp.rotation.y = d[3] + (d[4] - d[3]) * e;
  if (Cine.imgs[shot]) Cine.imgs[shot].scale.setScalar(1 + e * 0.04);
  if (shot === 'space') { var sh = 0.01 * (1 - k); grp.position.set(Math.sin(t * 43) * sh, Math.sin(t * 57) * sh, e * 1.0); }
  if (shot === 'damage') grp.position.z = e * 0.8;
  if (shot === 'planet') grp.position.z = e * 1.6;
  if (shot === 'street') grp.position.z = e * 1.4;
  if (shot === 'title') grp.position.z = 1.4 + e * 1.0;
}
