/* STEAM QUEST EP02 · scene-lab.js — ห้องแล็บกลางที่พังยับ (ฉากในเกม) + ภาพคัตซีนเปิด "ถอดรหัสลับ"
 * ผู้ดูแล: Claude
 * ภาพวาดจาก ChatGPT (1536×1024) วางบนจอโค้ง 120° รอบผู้เล่น · ของที่ขยับได้ (ฝุ่น แสงกะพริบ แผงรหัส) เป็น 3 มิติด้านหน้า
 * ไฟล์: assets/cine/lab.jpg (ฉากในเกม + ช็อตชื่อตอน), c_dark.jpg, c_path.jpg, c_door.jpg, c_wall.jpg
 */
'use strict';

var Lab = { group: null, screen: null, dust: null, flick: [], alarm: 0, alarmTarget: 0, tint: null };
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

// ---------- ฉากในเกม ----------
function buildLab(o) {
  var G = new THREE.Group(); o.add(G); Lab.group = G;
  var T = labTextures(), F = Math.PI, SIDES = 8;
  // ----- 1. ผนัง 8 ด้าน (ภาพผิวจาก ChatGPT) · แยกตามภาพ 4 ชุด = 4 draw calls -----
  // หลัง = ประตูกลมที่ถูกงัด · หลังขวา/หลังซ้าย = ชั้นขวดผลึก (ซ้ายกลับด้าน) · ซ้าย = โต๊ะ ดร.โอไรออน · ขวา + หน้าต่าง 3 บาน = ผนังเรียบ
  var WW = LAB_WALL_W + 0.02, WIN_Y0 = 0.85, WIN_Y1 = 3.3;
  var isWin = function (th) { return Math.abs(th - F) < 0.9; };   // ด้านหน้า + มุมหน้าซ้าย/ขวา
  var skins = { wall: [], door: [], shelf: [], desk: [] };
  for (var k = 0; k < SIDES; k++) {
    var th = k * Math.PI / 4;
    var key = k === 0 ? 'door' : (k === 1 || k === 7) ? 'shelf' : k === 6 ? 'desk' : 'wall';
    var add = function (y, h) { skins[key].push({ geo: labWallUV(new THREE.PlaneGeometry(WW, h), y, h, k === 7), m: labWallMtx(th, 0, y, 0) }); };
    if (isWin(th)) { add(WIN_Y0 / 2, WIN_Y0); add((WIN_Y1 + LAB_H) / 2, LAB_H - WIN_Y1); }
    else add(LAB_H / 2, LAB_H);
  }
  [['wall', 't_wall.jpg'], ['door', 't_door.jpg'], ['shelf', 't_shelf.jpg'], ['desk', 't_desk.jpg']].forEach(function (d) {
    G.add(new THREE.Mesh(mergeGeos(skins[d[0]]), labSkin(new THREE.MeshBasicMaterial({ map: T.wall, color: 0xE4E2F2 }), d[1])));
  });
  // ----- 2. พื้นและเพดาน (ภาพผิวจาก ChatGPT) -----
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), labSkin(new THREE.MeshBasicMaterial({ map: T.floor, color: 0xD2D0E6 }), 't_floor.jpg'));
  floor.rotation.x = -Math.PI / 2; G.add(floor);
  var ceil = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), labSkin(new THREE.MeshBasicMaterial({ map: T.ceil, color: 0xC8C6DE }), 't_ceiling.jpg'));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = LAB_H; G.add(ceil);
  // ----- 3. วิวนอกหน้าต่าง: ดาวร้อยละที่มืดสลัว (ภาพเดียวกับคัตซีน) -----
  labDarkDome(G);
  labCurvedImage(G, 'c_dark.jpg', 12, 0.56, null, Math.PI - Math.PI * 0.45, Math.PI * 0.9);   // จอโค้ง 162° นอกหน้าต่าง
  // ----- 4. ของประกอบฉาก (สีต่อจุด + matcap แบบเดียวกับตัวละคร) · 1 draw call -----
  var P = [], B = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };
  var metalD = '#3A2C6E', trim = '#8A6FD0';
  // กรอบหน้าต่าง 3 ด้าน + เสากลาง + กระจกแตกบางช่อง
  [F - Math.PI / 4, F, F + Math.PI / 4].forEach(function (th) {
    labPart(P, B(LAB_WALL_W, 0.14, 0.16), trim, th, 0, WIN_Y0, 0.05);
    labPart(P, B(LAB_WALL_W, 0.14, 0.16), trim, th, 0, WIN_Y1, 0.05);
    labPart(P, B(LAB_WALL_W + 0.1, 0.12, 0.5), metalD, th, 0, WIN_Y0 - 0.1, 0.25);   // ขอบหน้าต่างยื่น
    labPart(P, B(0.08, WIN_Y1 - WIN_Y0, 0.1), trim, th, 0, (WIN_Y0 + WIN_Y1) / 2, 0.05);
  });
  // เสามุมห้อง 8 ต้น
  for (k = 0; k < SIDES; k++) {
    var thc = k * Math.PI / 4 + Math.PI / 8;
    P.push({ geo: B(0.3, LAB_H, 0.3), m: new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(thc) * LAB_R * 1.06, LAB_H / 2, Math.cos(thc) * LAB_R * 1.06), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, thc, 0)), new THREE.Vector3(1, 1, 1)), color: metalD });
  }
  // ชั้นวาง โต๊ะ และประตู อยู่ในภาพผิวผนังแล้ว (ไม่สร้างซ้ำเป็น 3 มิติ)
  // เศษซากบนพื้น (ไม่วางกลางห้อง)
  var rock = new THREE.DodecahedronGeometry(0.18, 0);
  [[2.8, -2.6], [-3.0, -2.2], [3.2, 1.2], [-2.6, 2.7], [1.8, 3.2], [-3.4, 0.4], [3.6, -0.6], [-1.6, -3.6], [2.2, -3.4]].forEach(function (d, i) {
    var sc = 0.6 + (i % 3) * 0.35;
    P.push({ geo: rock.clone(), m: new THREE.Matrix4().compose(new THREE.Vector3(d[0], 0.1 * sc, d[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(i, i * 2, 0)), new THREE.Vector3(sc, sc * 0.7, sc)), color: i % 2 ? '#3A3566' : '#2D2A52' });
  });
  // สายไฟห้อยจากเพดาน
  [[1.6, -2.4, 0.5], [-2.2, -1.2, -0.4], [2.6, 1.8, 0.3], [-1.2, 2.8, -0.6]].forEach(function (d) {
    P.push({ geo: new THREE.CylinderGeometry(0.025, 0.025, 1.5, 6), m: new THREE.Matrix4().compose(new THREE.Vector3(d[0], LAB_H - 0.7, d[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(d[2] * 0.5, 0, d[2])), new THREE.Vector3(1, 1, 1)), color: '#1A1830' });
  });
  var props = new THREE.Mesh(mergeColored(P), toonMat()); G.add(props);
  // ----- 5. ของเรืองแสง (ผลึก แสงจอ ไฟตู้ แสงลอดประตู) · additive 1 draw call -----
  var E = [], oct = new THREE.OctahedronGeometry(0.12, 0), B2 = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };
  [[2.6, -2.5], [-2.9, -2.0], [3.0, 1.5], [-2.4, 2.5], [-3.3, 0.7], [2.1, -3.2]].forEach(function (d, i) {
    E.push({ geo: oct.clone(), m: new THREE.Matrix4().compose(new THREE.Vector3(d[0], 0.12, d[1]), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.4, i, 0.3)), new THREE.Vector3(0.9, 1.5, 0.9)), color: i % 2 ? '#B050FF' : '#00E5FF' });
  });
  // แถบไฟไซแอนตามแนวกรอบหน้าต่าง
  [F - Math.PI / 4, F, F + Math.PI / 4].forEach(function (th) { labPart(E, B2(LAB_WALL_W - 0.2, 0.03, 0.02), '#39EEFF', th, 0, WIN_Y0 + 0.08, 0.15); });
  var glow = new THREE.Mesh(mergeColored(E), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  G.add(glow);
  // ----- 6. แผงโฮโลแกรมผนังขวา 6 แผ่น (คำในข้อความลับขึ้นตามด่านที่ถอดรหัส) + จอแตกบนโต๊ะ -----
  var holo = labHoloTex('labHolo', '#00E5FF', false), R2 = Math.PI / 2;
  Lab.words = []; Lab.panels = [];
  SECRET.forEach(function (w, i) {
    var col = i % 3, row = Math.floor(i / 3), x = (col - 1) * 1.08, y = 2.45 - row * 0.72;
    var pm = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.56), new THREE.MeshBasicMaterial({ map: holo, transparent: true, depthWrite: false }));
    pm.applyMatrix4(labWallMtx(R2, x, y, 0.06)); G.add(pm); Lab.panels.push(pm);
    var wm = labWordMesh(w); wm.applyMatrix4(labWallMtx(R2, x, y, 0.08)); wm.userData.ph = i; G.add(wm); Lab.words.push(wm);
  });
  // ----- 7. ไฟกะพริบ ฝุ่น ไฟเตือนภัย -----
  [[0, LAB_H - 0.25, -2.0, 0x00E5FF], [-3.0, 2.6, 2.9, 0xFF4BB4], [3.0, 2.6, 2.9, 0x00E5FF], [0.2, 1.3, 4.1, 0x4D8BFF], [-3.9, 1.9, 0.1, 0xB050FF]].forEach(function (d, k) {
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: d[3], transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(d[0], d[1], d[2]); s.scale.setScalar(k === 3 ? 2.4 : 1.1); G.add(s); Lab.flick.push({ s: s, ph: k * 1.9, base: k === 3 ? 0.4 : 0.5 });
  });
  if (qi() >= 1) Lab.dust = labDust(G, qi() >= 2 ? 220 : 120, 7);
  if (Lab.dust) Lab.dust.geometry.attributes.position.array.forEach(function (v, i, a) { if (i % 3 === 2) a[i] = (Math.random() - 0.5) * 7; });
  Lab.tint = new THREE.Mesh(new THREE.SphereGeometry(4.0, 24, 12), new THREE.MeshBasicMaterial({ color: 0xFF2D6A, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  Lab.tint.renderOrder = 5; G.add(Lab.tint);
  G.visible = false;
}
function labAlarm(on) { Lab.alarmTarget = on ? 1 : 0; }
// คำในข้อความลับขึ้นบนแผงผนังขวาตามด่านที่ถอดรหัส (หันไปดูได้ในแว่น)
function labWallWords(words) { (Lab.words || []).forEach(function (m, i) { m.userData.on = !!(words && words[i]); }); }
function updateLab(t, dt) {
  Lab.flick.forEach(function (f) {
    var n = Math.sin(t * 7 + f.ph) * Math.sin(t * 2.3 + f.ph * 2);
    f.s.material.opacity = n > 0.75 ? 0.12 : f.base + Math.sin(t * 1.4 + f.ph) * 0.1;
  });
  if (Lab.dust) {
    var a = Lab.dust.geometry.attributes.position.array;
    for (var i = 1; i < a.length; i += 3) { a[i] += dt * 0.04; if (a[i] > 3.6) a[i] = 0; }
    Lab.dust.geometry.attributes.position.needsUpdate = true;
  }
  (Lab.words || []).forEach(function (m) {
    var tgt = m.userData.on ? 0.9 + Math.sin(t * 6 + m.userData.ph) * 0.08 : 0;
    m.material.opacity += (tgt - m.material.opacity) * Math.min(1, dt * 3);
  });
  Lab.alarm += (Lab.alarmTarget - Lab.alarm) * Math.min(1, dt * 2);
  if (Lab.tint) {
    var pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
    Lab.tint.material.opacity = Lab.alarm * (0.05 + pulse * 0.07);
    Lab.tint.visible = Lab.alarm > 0.01;
  }
}

// ---------- คัตซีนเปิด EP02 (ภาพวาด 4 ช็อต + ชื่อตอน) ----------
// แต่ละช็อตค่อย ๆ หมุนจอโค้งช้า ๆ (เหมือนกล้องแพน) · ช็อตผนังมีรหัสเรืองแสงลอยบนแผงว่างในภาพ
var Cine = { group: null, shots: {}, imgs: {}, codes: [] };
var CINE_SHOTS = {
  // ชื่อช็อต: [ไฟล์, รัศมี, แนวสายตา, แพนเริ่ม (เรเดียน), แพนจบ]
  dark: ['c_dark.jpg', 20, 0.62, 0.06, -0.06],
  path: ['c_path.jpg', 14, 0.62, -0.05, 0.04],
  door: ['c_door.jpg', 16, 0.54, 0.04, -0.03],
  wall: ['c_wall.jpg', 15, 0.46, -0.03, 0.03],
  title: ['lab.jpg', 7.5, 0.62, 0.02, -0.02]
};
function buildCinematic(o) {
  var G = new THREE.Group(); o.add(G); G.visible = false; Cine.group = G;
  labDarkDome(G);
  Object.keys(CINE_SHOTS).forEach(function (k) {
    var d = CINE_SHOTS[k], grp = new THREE.Group(); grp.visible = false; G.add(grp); Cine.shots[k] = grp;
    Cine.imgs[k] = labCurvedImage(grp, d[0], d[1], d[2]);
  });
  // รหัสเรืองแสงบนผนัง (ตัวเลขจริงวาดด้วยโค้ด เพราะภาพจาก AI เขียนตัวเลขผิดได้)
  Cine.codes = labPanelTexts(Cine.imgs.wall, CINE_SHOTS.wall[1], ['[[3/4]]', '0.4', '[[9/100]]', '60%', '8%', '[[9/20]]'].map(function (c, i) { return [c].concat(WALL_PANELS[i]); }));
}
function updateCinematic(t, dt, shot, k) {
  var d = CINE_SHOTS[shot], grp = Cine.shots[shot];
  if (!d || !grp) return;
  var e = k * k * (3 - 2 * k);
  grp.rotation.y = d[3] + (d[4] - d[3]) * e;
  if (Cine.imgs[shot]) Cine.imgs[shot].scale.setScalar(1 + e * 0.04);
  if (shot === 'wall') {
    Cine.codes.forEach(function (m, i) {
      var on = Math.max(0, Math.min(1, (k - 0.12 - i * 0.09) / 0.12));
      var fl = 0.82 + Math.sin(t * 9 + m.userData.ph) * 0.12 + (Math.sin(t * 31 + i) > 0.96 ? -0.5 : 0);
      m.material.opacity = on * fl;
    });
  }
  if (shot === 'dark') grp.position.z = e * 0.6;
  if (shot === 'path') grp.position.z = e * 1.2;   // เดินเข้าหาแล็บ
}
