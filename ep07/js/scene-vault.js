/* STEAM QUEST EP07 · scene-vault.js — ห้องนิรภัยใต้สภาพ่อค้า (ฉากในเกม) + กุญแจวงแหวน 2 ชั้น + ภาพคัตซีนเปิด
 * ผู้ดูแล: Claude
 * ห้อง 3 มิติแปดเหลี่ยม (โครงเดียวกับ EP03–06) ผิวจาก ChatGPT (assets/lab/t7_*.jpg)
 * หน้า = ประตูกุญแจ (t7_lockdoor) · หน้าขวา = ตู้บัญชีลับ (t7_wall → t7_ledger เมื่อเปิด) · หน้าซ้าย = คอนโซลเพอร์ซี่ (t7_console)
 * กลางฉาก = กุญแจวงแหวน 2 ชั้น (วงนอก 3 สลัก = ด่าน 1–3 · วงใน 3 สลัก = ด่าน 4–6) สร้างด้วยโค้ด หมุนและเปิดได้
 * คัตซีน: c7_vault.jpg, c7_lock.jpg, c7_core.jpg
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

// ---------- ฉากในเกม: ห้องนิรภัย ----------
var VAULT_LEDGER_K = 3, VAULT_DOOR_K = 4, VAULT_CONSOLE_K = 5;
function buildLab(o) {
  var G = new THREE.Group(); o.add(G); Lab.group = G;
  var T = labTextures(), SIDES = 8, WW = LAB_WALL_W + 0.02;
  var skins = { wall: [], door: [], ledger: [], console: [] };
  for (var k = 0; k < SIDES; k++) {
    var th = k * Math.PI / 4;
    var key = k === VAULT_DOOR_K ? 'door' : k === VAULT_LEDGER_K ? 'ledger' : k === VAULT_CONSOLE_K ? 'console' : 'wall';
    var geo = new THREE.PlaneGeometry(WW, LAB_H);
    labWallUV(geo, LAB_H / 2, LAB_H, k === 1 || k === 6);
    skins[key].push({ geo: geo, m: labWallMtx(th, 0, LAB_H / 2, 0) });
  }
  var mats = {};
  [['wall', 't7_wall.jpg'], ['door', 't7_lockdoor.jpg'], ['ledger', 't7_wall.jpg'], ['console', 't7_console.jpg']].forEach(function (d) {
    mats[d[0]] = labSkin(new THREE.MeshBasicMaterial({ map: T.wall, color: 0xEEF2FA }), d[1]);
    G.add(new THREE.Mesh(mergeGeos(skins[d[0]]), mats[d[0]]));
  });
  Lab.ledgerMat = mats.ledger;
  new THREE.TextureLoader().load('assets/lab/t7_ledger.jpg', function (t) { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; Lab.ledgerTex = t; });
  var floor = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), labSkin(new THREE.MeshBasicMaterial({ map: T.floor, color: 0xE4E8F2 }), 't7_floor.jpg'));
  floor.rotation.x = -Math.PI / 2; G.add(floor);
  var ceil = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), labSkin(new THREE.MeshBasicMaterial({ map: T.ceil, color: 0xDDE2EE }), 't7_ceiling.jpg'));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = LAB_H; G.add(ceil);
  // เสาโลหะมุมห้อง + แท่นฉายโฮโลแกรมแม็กซ์ (กลางห้อง หน้าประตู)
  var P = [], B = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };
  for (k = 0; k < SIDES; k++) {
    var thc = k * Math.PI / 4 + Math.PI / 8;
    P.push({ geo: B(0.3, LAB_H, 0.3), m: new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(thc) * LAB_R * 1.06, LAB_H / 2, Math.cos(thc) * LAB_R * 1.06), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, thc, 0)), new THREE.Vector3(1, 1, 1)), color: '#1E2B4C' });
  }
  P.push({ geo: new THREE.CylinderGeometry(0.42, 0.52, 0.12, 24), m: new THREE.Matrix4().makeTranslation(0, 0.06, -1.75), color: '#2A3A62' });
  G.add(new THREE.Mesh(mergeColored(P), toonMat()));
  // ----- แม็กซ์ (ภาพโฮโลแกรม 2 มิติ) -----
  var hm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, color: 0xFFF1C8 });
  var holo = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.1), hm);
  // กลางจอ หน้าประตูห้องนิรภัย ระหว่างไลรากับไค · วาดหลังแผงประตู (renderOrder สูง) ไม่ให้ถูกทับ
  holo.position.set(0, 1.18, -1.75); holo.rotation.y = 0; holo.renderOrder = 50; G.add(holo);
  new THREE.TextureLoader().load('assets/char/m5_max.png', function (t) { t.colorSpace = THREE.SRGBColorSpace; hm.map = t; hm.needsUpdate = true; });
  var beam = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 2.3, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xFFC94D, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  beam.position.set(0, 1.2, -1.75); G.add(beam);
  Lab.max = { mesh: holo, beam: beam, on: false, v: 0, y: 1.18 };
  // ----- แสงทองจากแกนดาวใต้พื้นกระจก (สว่างขึ้นทุกด่าน) -----
  Lab.core = new THREE.Mesh(new THREE.CircleGeometry(1.25, 48), new THREE.MeshBasicMaterial({ map: dotTex(), color: 0xFFB43C, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending }));
  Lab.core.rotation.x = -Math.PI / 2; Lab.core.position.y = 0.02; G.add(Lab.core); Lab.coreV = 0.15; Lab.coreTarget = 0.15;
  // ----- ไฟตู้บัญชีลับ (ทองเมื่อเปิด) -----
  var th3 = VAULT_LEDGER_K * Math.PI / 4;
  Lab.ledgerGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: 0xFFC14D, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  Lab.ledgerGlow.position.set(Math.sin(th3) * LAB_R * 0.9, 1.8, Math.cos(th3) * LAB_R * 0.9); Lab.ledgerGlow.scale.setScalar(2.6); G.add(Lab.ledgerGlow);
  Lab.ledgerV = 0; Lab.ledgerOn = false;
  // ----- ไฟเตือนสีแดงบนเพดาน 4 ดวง (ALARM และด่าน 6) -----
  Lab.reds = [];
  for (k = 0; k < 4; k++) {
    var ta = k * Math.PI / 2 + Math.PI / 4, sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: 0xFF2D4A, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.set(Math.sin(ta) * 3.0, LAB_H - 0.25, Math.cos(ta) * 3.0); sp.scale.setScalar(1.2); G.add(sp); Lab.reds.push(sp);
  }
  // ----- ไฟฟ้าเย็นกะพริบ -----
  [[0, LAB_H - 0.3, -2.2, 0x9FE3FF], [-3.0, 2.7, 2.9, 0x6FB8FF], [3.0, 2.7, 2.9, 0x9FE3FF], [0.2, 1.6, 4.1, 0x4F6BFF]].forEach(function (d, k) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: d[3], transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.position.set(d[0], d[1], d[2]); sp.scale.setScalar(k === 3 ? 2.4 : 1.1); G.add(sp); Lab.flick.push({ s: sp, ph: k * 1.9, base: k === 3 ? 0.3 : 0.36 });
  });
  Lab.tint = new THREE.Mesh(new THREE.SphereGeometry(4.0, 24, 12), new THREE.MeshBasicMaterial({ color: 0xFF2D6A, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending }));
  Lab.tint.renderOrder = 5; G.add(Lab.tint);
  Lab.dark = new THREE.Mesh(new THREE.SphereGeometry(4.3, 24, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, side: THREE.BackSide, depthWrite: false }));
  Lab.dark.renderOrder = 4; G.add(Lab.dark); Lab.darkV = 0; Lab.darkTarget = 0;
  buildLock(o);
  G.visible = false;
}

// ---------- กุญแจวงแหวน 2 ชั้น (กลางฉาก แทนตาราง 100 ช่อง) ----------
// วงนอก (ฟ้า) 3 สลัก = ด่าน 1–3 · วงใน (ทอง) 3 สลัก = ด่าน 4–6 · ขั้นที่ 1 ถูก → วงหมุนไปครึ่งทาง · ผ่านด่าน → สลักเปิด 1 ตัว
var Lock = { group: null, rings: [], bolts: [], wave: null, waveOn: 0, waveV: 0 };
function lockBoltMat(c) { return new THREE.MeshBasicMaterial({ color: c }); }
function buildLock(o) {
  var G = new THREE.Group(); G.position.set(PORTAL.x, PORTAL.y, PORTAL.z + 0.06); o.add(G); Lock.group = G;
  var back = new THREE.Mesh(new THREE.CircleGeometry(0.98, 64), new THREE.MeshBasicMaterial({ color: 0x0A1430, transparent: true, opacity: 0.82, depthWrite: false }));
  back.position.z = -0.03; G.add(back);
  [[0.8, 0x7FDBFF, 0.055], [0.5, 0xFFC94D, 0.05]].forEach(function (d, ri) {
    var ring = new THREE.Group(); G.add(ring);
    var tor = new THREE.Mesh(new THREE.TorusGeometry(d[0], d[2], 12, 96), new THREE.MeshBasicMaterial({ color: d[1] }));
    ring.add(tor);
    var glow = new THREE.Mesh(new THREE.RingGeometry(d[0] - 0.12, d[0] + 0.12, 96), new THREE.MeshBasicMaterial({ map: null, color: d[1], transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.z = -0.01; ring.add(glow);
    // ขีดกลไกรอบวง
    var ticks = [];
    for (var n = 0; n < 24; n++) { var a = n * Math.PI / 12; ticks.push({ geo: new THREE.BoxGeometry(0.018, 0.07, 0.02), m: new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * (d[0] - 0.1), Math.sin(a) * (d[0] - 0.1), 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, a - Math.PI / 2)), new THREE.Vector3(1, 1, 1)), color: ri ? '#8A6A2A' : '#2C5C88' }); }
    ring.add(new THREE.Mesh(mergeColored(ticks), toonMat()));
    Lock.rings.push({ g: ring, glow: glow, rot: 0, rotTo: 0, open: 0, openTo: 0, r: d[0], color: d[1] });
    for (var b = 0; b < 3; b++) {
      var ang = Math.PI / 2 + b * Math.PI * 2 / 3, piv = new THREE.Group(); piv.rotation.z = ang - Math.PI / 2; ring.add(piv);
      var bolt = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.2, 0.08), lockBoltMat(0x3B4B70)); bolt.position.y = d[0]; piv.add(bolt);
      var cap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.09), lockBoltMat(d[1])); cap.position.y = d[0] + 0.07; piv.add(cap);
      Lock.bolts.push({ m: bolt, cap: cap, v: 0, on: false, y: d[0] });
    }
  });
  // จอคลื่นเสียงโอไรออน (กลางกุญแจ) และตราผู้ก่อตั้ง
  var N = 96, pos = new Float32Array(N * 3);
  for (var i = 0; i < N; i++) { pos[i * 3] = -0.4 + i * 0.8 / (N - 1); }
  var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  Lock.wave = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0xFF7FD0, transparent: true, opacity: 0 }));
  Lock.wave.position.z = 0.02; G.add(Lock.wave);
}
function lockBolt(n, open) { var b = Lock.bolts[n]; if (b) b.on = open !== false; }
function lockHalf(ringIdx) { var r = Lock.rings[ringIdx]; if (r) r.rotTo += Math.PI / 3; }
function lockOpenRing(ringIdx, open) { var r = Lock.rings[ringIdx]; if (r) r.openTo = open === false ? 0 : 1; }
function lockReset() {
  Lock.bolts.forEach(function (b) { b.on = false; });
  Lock.rings.forEach(function (r) { r.openTo = 0; r.open = 0; r.g.scale.setScalar(1); r.g.visible = true; });
}
function lockShow(on) { if (Lock.group) Lock.group.visible = on; }
function vaultWave(on) { Lock.waveOn = on ? 1 : 0; }
function vaultLedger(open) {
  Lab.ledgerOn = !!open;
  if (Lab.ledgerMat && Lab.ledgerTex && open) { Lab.ledgerMat.map = Lab.ledgerTex; Lab.ledgerMat.needsUpdate = true; }
}
function vaultCore(v) { Lab.coreTarget = v; }
function vaultShake(sec) { Lab.shakeUntil = performance.now() / 1000 + (sec || 1.6); }
function updateLock(t, dt) {
  if (!Lock.group || !Lock.group.visible) return;
  var k = Math.min(1, dt * 3);
  Lock.rings.forEach(function (r, i) {
    r.rot += (r.rotTo - r.rot) * k; r.g.rotation.z = r.rot + Math.sin(t * (i ? -0.5 : 0.35)) * 0.02;
    r.open += (r.openTo - r.open) * Math.min(1, dt * 1.6);
    r.g.scale.setScalar(1 + r.open * (i ? 0.9 : 0.45)); r.g.visible = r.open < 0.98;
    r.glow.material.opacity = (0.16 + Math.sin(t * 2 + i) * 0.05) * (1 - r.open);
  });
  Lock.bolts.forEach(function (b) {
    b.v += ((b.on ? 1 : 0) - b.v) * Math.min(1, dt * 4);
    b.m.position.y = b.y + b.v * 0.1; b.m.rotation.y = b.v * Math.PI;
    b.m.material.color.setHex(b.v > 0.5 ? 0x3CFFA0 : 0x3B4B70);
  });
  Lock.waveV += (Lock.waveOn - Lock.waveV) * Math.min(1, dt * 4);
  var w = Lock.wave; w.visible = Lock.waveV > 0.02; w.material.opacity = Lock.waveV;
  if (w.visible) {
    var p = w.geometry.attributes.position, a = p.array, amp = DlgVoice.playing ? 0.16 : 0.03;
    for (var i = 0; i < p.count; i++) { var x = i / (p.count - 1); a[i * 3 + 1] = Math.sin(x * 40 + t * 14) * Math.sin(x * Math.PI) * amp * (0.6 + 0.4 * Math.sin(t * 9 + x * 13)); }
    p.needsUpdate = true;
  }
}

function labAlarm(on) { Lab.alarmTarget = on ? 1 : 0; }
function labSymbol(on) {}
function labRoute() {}
function labMax(on) { if (Lab.max) Lab.max.on = !!on; }
function labNova(on) {}
function labDark(on) { Lab.darkTarget = on ? 0.72 : 0; }
function labDim(v) { Lab.darkTarget = v; }
function labShops(n) {}
function labDoor(open) {}
function labHood() {}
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
    M.mesh.position.y = M.y + Math.sin(t * 1.6) * 0.015;
  }
  Lab.coreV += (Lab.coreTarget - Lab.coreV) * Math.min(1, dt * 1.5);
  if (Lab.core) { Lab.core.material.opacity = Lab.coreV * (0.85 + Math.sin(t * 2.2) * 0.15); Lab.core.scale.setScalar(1 + Lab.coreV * 0.25); }
  Lab.ledgerV += ((Lab.ledgerOn ? 1 : 0) - Lab.ledgerV) * Math.min(1, dt * 2);
  if (Lab.ledgerGlow) { Lab.ledgerGlow.material.opacity = Lab.ledgerV * (0.32 + Math.sin(t * 2.6) * 0.06); Lab.ledgerGlow.visible = Lab.ledgerV > 0.01; }
  if (Lab.tint) {
    var pulse = 0.5 + 0.5 * Math.sin(t * 3.2);
    Lab.tint.material.opacity = Lab.alarm * (0.05 + pulse * 0.07);
    Lab.tint.visible = Lab.alarm > 0.01;
  }
  if (Lab.reds) Lab.reds.forEach(function (s, i) { var on = Lab.alarm * (0.5 + 0.5 * Math.sin(t * 6 + i * Math.PI / 2)); s.material.opacity = 0.05 + on * 0.75; });
  var sh = (Lab.shakeUntil || 0) - t;
  if (SQ.world) { var amp = sh > 0 ? Math.min(1, sh) * 0.03 : 0; SQ.world.object3D.position.set(Math.sin(t * 61) * amp, Math.sin(t * 47) * amp * 0.6, 0); }
  updateLock(t, dt);
}

// ---------- คัตซีนเปิด EP07 (ภาพวาด 3 ภาพ 5 ช็อต) ----------
// vault: ประตูห้องนิรภัยปิด (แสงแดงกะพริบ) · lock: กลไกกุญแจ 2 ชั้น · core: แกนดาวใต้ดิน · vault2: ประตูซ้ำ ซูมเข้าช้า · title: กุญแจซ้ำ หรี่แสง
var Cine = { group: null, shots: {}, imgs: {}, glow: null, dimMesh: null };
var CINE_SHOTS = {
  vault:  ['c7_vault.jpg', 12, 0.5, -0.03, 0.03],
  lock:   ['c7_lock.jpg', 12, 0.5, 0.04, -0.03],
  core:   ['c7_core.jpg', 12, 0.5, -0.03, 0.03],
  vault2: ['c7_vault.jpg', 9, 0.5, 0.0, 0.0],
  title:  ['c7_lock.jpg', 9, 0.5, 0.0, 0.0]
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
  var e = k * k * (3 - 2 * k), img = Cine.imgs[shot];
  grp.rotation.y = d[3] + (d[4] - d[3]) * e;
  if (img) img.scale.setScalar(1 + e * 0.04);
  if (shot === 'vault') { grp.position.z = e * 1.0; if (img && img.material) img.material.color.setRGB(1, 0.9 + 0.1 * Math.sin(t * 5), 0.9 + 0.1 * Math.sin(t * 5)); }
  if (shot === 'lock') grp.position.z = e * 1.2;
  if (shot === 'core') { grp.position.z = e * 0.8; if (img && img.material) img.material.color.setScalar(0.85 + 0.15 * Math.sin(t * 2.2)); }
  if (shot === 'vault2') grp.position.z = 1.0 + e * 2.2;
  if (shot === 'title') { grp.position.z = 1.4 + e * 0.6; if (img && img.material) img.material.color.setScalar(1 - 0.5 * Math.min(1, k * 1.5)); }
}
