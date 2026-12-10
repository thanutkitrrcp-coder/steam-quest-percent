/* STEAM QUEST EP06 · nova3d.js — ลุงโนวา ตัวละคร 3 มิติ (พ่อค้าอะไหล่วัยหกสิบ)
 * ผู้ดูแล: Claude · สไตล์เดียวกับไลราและไค (Matcap Cel-Shading + ใบหน้า Canvas Texture)
 * สูงจริง ~1.72 m · หันหน้าไปทาง +z · เท้าแตะพื้น y = 0
 * buildNova3D() → { root, head, armL, armR, foreL, foreR, faceMat, faceOpen, faceBlink }
 * updateNova3D(rig, t, talk) — ยืนหายใจ กะพริบตา พยักหน้าและยกเฟืองขึ้นลงตอนพูด
 */
'use strict';

var NOVA = {
  skin: '#E2B08C', skinSh: '#C98F6C', hair: '#C9C7CF', hairSh: '#A9A6B2', brow: '#B9B6BF',
  shirt: '#CDB48C', shirtSh: '#B09670', apron: '#7A583D', apronSh: '#5E4330', stain: '#4F3A2C',
  pants: '#3E3B52', patch: '#7A5A3E', boot: '#5A3B27', sole: '#2E221C', belt: '#4A3426',
  strap: '#6B4A33', brass: '#B98A3E', lens: '#86D6FF', gear: '#C28F3A', rag: '#7B4E8A',
  red: '#C8453B', yellow: '#E2B23A', steel: '#B8C0CC'
};

function novaFaceTex(blink) {
  return canvasTex('novaFace_' + (blink ? 'b' : 'o'), 256, 256, function (c) {
    c.fillStyle = NOVA.skin; c.fillRect(0, 0, 256, 256);
    // เงาใต้หน้าผาก (ใต้แว่นกันลม) และแก้มอุ่น
    var top = c.createLinearGradient(0, 30, 0, 80);
    top.addColorStop(0, 'rgba(120,70,45,0.28)'); top.addColorStop(1, 'rgba(120,70,45,0)');
    c.fillStyle = top; c.fillRect(0, 30, 256, 50);
    [-1, 1].forEach(function (s) {
      var g = c.createRadialGradient(128 + s * 58, 136, 3, 128 + s * 58, 136, 26);
      g.addColorStop(0, 'rgba(214,110,96,0.30)'); g.addColorStop(1, 'rgba(214,110,96,0)');
      c.fillStyle = g; c.beginPath(); c.arc(128 + s * 58, 136, 26, 0, Math.PI * 2); c.fill();
    });
    // รอยย่นหน้าผาก
    c.strokeStyle = 'rgba(140,86,60,0.35)'; c.lineWidth = 2; c.lineCap = 'round';
    [56, 64].forEach(function (y) { c.beginPath(); c.moveTo(96, y); c.quadraticCurveTo(128, y - 4, 160, y); c.stroke(); });
    [-1, 1].forEach(function (s) {
      var ex = 128 + s * 42, ey = 104;
      if (blink) {
        c.strokeStyle = '#2A1810'; c.lineWidth = 3.6;
        c.beginPath(); c.moveTo(ex - 15, ey); c.quadraticCurveTo(ex, ey + 7, ex + 15, ey); c.stroke();
      } else {
        // ตาใจดี เปลือกตาบนตกเล็กน้อย
        c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(ex, ey + 1, 15, 11, 0, 0, Math.PI * 2); c.fill();
        c.save(); c.beginPath(); c.ellipse(ex, ey + 1, 15, 11, 0, 0, Math.PI * 2); c.clip();
        var ig = c.createRadialGradient(ex, ey, 2, ex, ey + 2, 10);
        ig.addColorStop(0, '#6E4A30'); ig.addColorStop(1, '#2E1A10');
        c.fillStyle = ig; c.beginPath(); c.arc(ex, ey + 2, 9.5, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#120A08'; c.beginPath(); c.arc(ex, ey + 2, 4.4, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(ex - 3, ey - 2, 3, 0, Math.PI * 2); c.fill();
        // เปลือกตาบนหนัก ๆ แบบคนสูงวัย
        c.fillStyle = NOVA.skinSh; c.fillRect(ex - 16, ey - 12, 32, 7);
        c.restore();
        c.strokeStyle = '#2A1810'; c.lineWidth = 3.4;
        c.beginPath(); c.moveTo(ex - 16, ey - 3); c.quadraticCurveTo(ex, ey - 9, ex + 16, ey - 2); c.stroke();
      }
      // ตีนกา
      c.strokeStyle = 'rgba(130,80,56,0.45)'; c.lineWidth = 1.8;
      [-6, 0, 6].forEach(function (d) { c.beginPath(); c.moveTo(ex + s * 19, ey + d * 0.6); c.lineTo(ex + s * 27, ey + d); c.stroke(); });
      // ถุงใต้ตา
      c.beginPath(); c.moveTo(ex - 11, ey + 15); c.quadraticCurveTo(ex, ey + 20, ex + 11, ey + 15); c.stroke();
      // คิ้วหนาสีเทา
      c.strokeStyle = NOVA.brow; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(ex - s * 16, ey - 20); c.quadraticCurveTo(ex, ey - 27, ex + s * 20, ey - 17); c.stroke();
      c.strokeStyle = NOVA.hairSh; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(ex - s * 12, ey - 22); c.lineTo(ex + s * 14, ey - 21); c.stroke();
    });
    // เงาจมูก
    var ns = c.createRadialGradient(132, 136, 2, 132, 136, 16);
    ns.addColorStop(0, 'rgba(150,90,62,0.30)'); ns.addColorStop(1, 'rgba(150,90,62,0)');
    c.fillStyle = ns; c.beginPath(); c.arc(132, 136, 16, 0, Math.PI * 2); c.fill();
    // ร่องแก้มและรอยยิ้มอบอุ่น (ใต้หนวด)
    c.strokeStyle = 'rgba(140,84,58,0.5)'; c.lineWidth = 2.2;
    [-1, 1].forEach(function (s) { c.beginPath(); c.moveTo(128 + s * 26, 138); c.quadraticCurveTo(128 + s * 34, 152, 128 + s * 28, 166); c.stroke(); });
    c.strokeStyle = '#8E4A3E'; c.lineWidth = 3.6; c.lineCap = 'round';
    c.beginPath(); c.moveTo(108, 160); c.quadraticCurveTo(128, 172, 148, 160); c.stroke();
  });
}

// ศีรษะ: กะโหลก Lathe + ใบหน้าแปะเฉพาะด้านหน้า (สามเหลี่ยมด้านอื่นใช้สีผิวจากมุมภาพ)
function novaHeadMesh(faceTex) {
  var g = lathe([[0.001, -0.120], [0.045, -0.112], [0.080, -0.082], [0.100, -0.030], [0.105, 0.020],
    [0.100, 0.070], [0.078, 0.105], [0.040, 0.125], [0.001, 0.130]], 26).toNonIndexed();
  g.scale(0.95, 1, 1.02);
  var pa = g.attributes.position.array, uv = [];
  for (var i = 0; i < pa.length; i += 9) {
    var front = true;
    for (var v = 0; v < 3; v++) if (pa[i + v * 3 + 2] < 0.02 || pa[i + v * 3 + 1] < -0.115) front = false;
    for (v = 0; v < 3; v++) {
      var x = pa[i + v * 3], y = pa[i + v * 3 + 1];
      if (front) uv.push(Math.max(0.03, Math.min(0.97, 0.5 + x / 0.1 * 0.42)), Math.max(0.03, Math.min(0.97, 0.6 + y / 0.11 * 0.36)));
      else uv.push(0.02, 0.98);
    }
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  var mat = new THREE.MeshMatcapMaterial({ matcap: charMatcapTex(), map: faceTex });
  return new THREE.Mesh(g, mat);
}

function buildNova3D() {
  var K = NOVA, mat = charBodyMat();
  var body = [], headP = [], armLp = [], foreLp = [], armRp = [], foreRp = [];
  var HIP = 0.86, SH_Y = 1.40, SH_X = 0.19, HEAD = 1.585;

  // ----- ขา (ติดลำตัว ไม่ขยับ): กางเกง แผ่นปะเข่า รองเท้าบูต -----
  [-1, 1].forEach(function (s) {
    var x = s * 0.085;
    part(body, cap(0.074, 0.30, 4, 12), K.pants, x, HIP - 0.21, 0);
    part(body, cap(0.064, 0.30, 4, 12), K.pants, x, HIP - 0.55, 0.005);
    part(body, bx(0.105, 0.10, 0.022), K.patch, x, HIP - 0.42, 0.062, -0.05, 0, 0);
    part(body, cyl(0.068, 0.074, 0.13, 12), K.boot, x, 0.085, 0.005);
    part(body, cap(0.06, 0.09, 4, 10), K.boot, x, 0.05, 0.06, Math.PI / 2, 0, 0, 1.05, 1, 0.8);
    part(body, bx(0.13, 0.03, 0.25), K.sole, x, 0.015, 0.035);
  });
  // สะโพกและเข็มขัด
  part(body, lathe([[0.001, 0.78], [0.17, 0.80], [0.185, 0.90], [0.18, 0.95], [0.001, 0.96]], 20), K.pants, 0, 0, 0, 0, 0, 0, 1, 1, 0.82);
  part(body, new THREE.TorusGeometry(0.182, 0.016, 6, 24), K.belt, 0, 0.93, 0, Math.PI / 2, 0, 0, 1, 0.83, 1);
  // ลำตัวเสื้อเชิ้ต + พุงนิด ๆ
  part(body, lathe([[0.001, 0.90], [0.175, 0.92], [0.19, 1.02], [0.18, 1.14], [0.172, 1.26], [0.18, 1.37], [0.12, 1.43], [0.055, 1.46], [0.001, 1.465]], 22), K.shirt, 0, 0, 0, 0, 0, 0, 1, 1, 0.8);
  part(body, sph(0.16, 16, 12), K.shirt, 0, 1.02, 0.045, 0, 0, 0, 1, 0.92, 0.85);
  // ปกเสื้อ
  [-1, 1].forEach(function (s) { part(body, bx(0.06, 0.035, 0.05), K.shirtSh, s * 0.05, 1.445, 0.07, 0.4, s * 0.4, s * -0.3); });
  // คอ
  part(body, cap(0.052, 0.07, 4, 10), K.skin, 0, 1.47, 0);
  // ผ้ากันเปื้อน: ส่วนล่างโค้งรับพุง + เอี๊ยมด้านบน + สายคล้องบ่า
  part(body, lathe([[0.212, 0.50], [0.218, 0.80], [0.212, 1.12]], 14, -0.95, 1.9), K.apron, 0, 0, 0, 0, 0, 0, 1, 1, 0.97);
  part(body, bx(0.25, 0.25, 0.022), K.apron, 0, 1.24, 0.158, -0.12, 0, 0);
  [-1, 1].forEach(function (s) {
    part(body, bx(0.034, 0.2, 0.02), K.strap, s * 0.095, 1.37, 0.135, -0.35, 0, s * 0.18);
    part(body, bx(0.034, 0.26, 0.02), K.strap, s * 0.09, 1.25, -0.14, 0.2, 0, s * -0.12);
  });
  // คราบน้ำมันบนผ้ากันเปื้อน
  [[-0.06, 0.62, 0.032], [0.08, 0.86, 0.026], [-0.02, 1.0, 0.02], [0.05, 1.2, 0.018]].forEach(function (d) {
    part(body, sph(d[2], 8, 6), K.stain, d[0], d[1], 0.205, 0, 0, 0, 1.2, 0.7, 0.12);
  });
  // กระเป๋าหน้าผ้ากันเปื้อน + เครื่องมือ
  [-1, 1].forEach(function (s) { part(body, bx(0.13, 0.12, 0.022), K.apronSh, s * 0.075, 0.74, 0.225, 0, s * -0.12, 0); });
  part(body, bx(0.11, 0.08, 0.02), K.apronSh, 0.04, 1.20, 0.172, -0.12, 0, 0);
  [[0.015, K.red], [0.045, K.yellow], [0.075, K.steel]].forEach(function (d, k) {
    part(body, cyl(0.009, 0.009, 0.08, 8), d[1], d[0], 1.265, 0.175, 0, 0, (k - 1) * 0.15);
  });
  part(body, cyl(0.010, 0.010, 0.10, 8), K.steel, -0.09, 0.82, 0.23, 0, 0, 0.3);
  part(body, cyl(0.012, 0.012, 0.06, 8), K.red, -0.06, 0.80, 0.235, 0, 0, -0.2);
  // ผ้าขี้ริ้วสีม่วงห้อยเอว
  part(body, bx(0.07, 0.22, 0.02), K.rag, -0.19, 0.80, 0.08, 0.05, 0.9, 0.12);

  // ----- ศีรษะ: หู จมูก ผม เครา หนวด แว่นกันลมบนหน้าผาก -----
  [-1, 1].forEach(function (s) { part(headP, cap(0.016, 0.03, 3, 8), K.skin, s * 0.1, 0.0, -0.005, 0, 0, s * -0.15, 0.6, 1, 0.9); });
  part(headP, sph(0.019, 10, 8), K.skin, 0, -0.028, 0.102, 0, 0, 0, 0.9, 1, 1.1);
  // ผมขาวด้านหลังและข้าง (ส่วนบนบางลง)
  part(headP, lathe([[0.001, -0.07], [0.07, -0.06], [0.108, -0.02], [0.113, 0.04], [0.104, 0.09], [0.07, 0.122], [0.001, 0.135]], 20, Math.PI * 0.55, Math.PI * 0.9), K.hair, 0, 0, -0.004, 0, 0, 0, 0.97, 1, 1.05);
  part(headP, lathe([[0.101, 0.05], [0.104, 0.08], [0.083, 0.11], [0.045, 0.13], [0.001, 0.136]], 20), K.hairSh, 0, 0, 0, 0, 0, 0, 0.97, 1, 1.03);
  // ปอยผมชี้ฟู
  [[-0.06, 0.12, -0.02, 0.5], [0.05, 0.125, -0.03, -0.5], [-0.095, 0.07, -0.02, 1.1], [0.095, 0.07, -0.03, -1.1], [0.0, 0.13, -0.06, 0.1]].forEach(function (d) {
    part(headP, new THREE.ConeGeometry(0.022, 0.06, 6), K.hair, d[0], d[1], d[2], -0.6, 0, d[3]);
  });
  // จอนต่อเครา + เคราใต้คาง + หนวด
  [-1, 1].forEach(function (s) { part(headP, cap(0.018, 0.05, 3, 8), K.hair, s * 0.088, -0.045, 0.025, 0, 0, s * 0.1, 0.55, 1, 1); });
  part(headP, lathe([[0.001, -0.150], [0.036, -0.147], [0.068, -0.130], [0.090, -0.102], [0.095, -0.080]], 18, -1.5, 3.0), K.hair, 0, 0, 0.006);
  [-1, 1].forEach(function (s) { part(headP, cap(0.014, 0.034, 3, 8), K.hair, s * 0.022, -0.052, 0.096, 0, 0, s * 1.25); });
  // แว่นกันลม (สายรัดรอบศีรษะ + เลนส์ 2 ข้างบนหน้าผาก)
  part(headP, new THREE.TorusGeometry(0.109, 0.009, 6, 26), K.strap, 0, 0.078, -0.01, Math.PI / 2 - 0.22, 0, 0, 0.98, 1.05, 1);
  [-1, 1].forEach(function (s) {
    part(headP, cyl(0.031, 0.031, 0.03, 14), K.brass, s * 0.036, 0.086, 0.088, Math.PI / 2 - 0.35, 0, 0);
    part(headP, cyl(0.024, 0.024, 0.032, 14), K.lens, s * 0.036, 0.087, 0.091, Math.PI / 2 - 0.35, 0, 0);
  });
  part(headP, bx(0.02, 0.012, 0.012), K.brass, 0, 0.09, 0.097);

  // ----- แขน: ต้นแขนเสื้อพับแขน ปลายแขนผิว มือ · มือขวาถือเฟือง -----
  [[armLp, foreLp, -1], [armRp, foreRp, 1]].forEach(function (a) {
    part(a[0], sph(0.055, 12, 10), K.shirt, 0, 0, 0);
    part(a[0], cap(0.049, 0.20, 4, 10), K.shirt, 0, -0.14, 0);
    part(a[0], cyl(0.056, 0.053, 0.05, 12), K.shirtSh, 0, -0.27, 0);
    part(a[1], cap(0.044, 0.20, 4, 10), K.skin, 0, -0.13, 0);
    part(a[1], sph(0.046, 10, 8), K.skin, 0, -0.27, 0.005, 0, 0, 0, 0.85, 1.1, 0.7);
    part(a[1], cap(0.014, 0.03, 3, 6), K.skin, -a[2] * 0.035, -0.255, 0.02, 0.4, 0, -a[2] * 0.6);
  });
  // เฟืองเก่าในมือขวา
  var gearP = [];
  part(gearP, new THREE.TorusGeometry(0.052, 0.016, 6, 18), K.gear, 0, 0, 0);
  for (var k = 0; k < 10; k++) {
    var an = k / 10 * Math.PI * 2;
    part(gearP, bx(0.024, 0.026, 0.026), K.gear, Math.cos(an) * 0.072, Math.sin(an) * 0.072, 0, 0, 0, an);
  }
  part(gearP, cyl(0.015, 0.015, 0.03, 10), K.brass, 0, 0, 0, Math.PI / 2, 0, 0);

  // ----- ประกอบ -----
  var root = new THREE.Group();
  root.add(new THREE.Mesh(mergeColored(body), mat));
  var faceOpen = novaFaceTex(false), faceBlink = novaFaceTex(true);
  var head = new THREE.Group(); head.position.set(0, HEAD + 0.012, 0); head.scale.setScalar(1.12);
  var skull = novaHeadMesh(faceOpen); head.add(skull);
  head.add(new THREE.Mesh(mergeColored(headP), mat));
  root.add(head);
  var armL = new THREE.Group(), armR = new THREE.Group(), foreL = new THREE.Group(), foreR = new THREE.Group();
  armL.position.set(-SH_X, SH_Y, 0); armR.position.set(SH_X, SH_Y, 0);
  armL.add(new THREE.Mesh(mergeColored(armLp), mat)); armR.add(new THREE.Mesh(mergeColored(armRp), mat));
  foreL.position.set(0, -0.29, 0); foreR.position.set(0, -0.29, 0);
  foreL.add(new THREE.Mesh(mergeColored(foreLp), mat)); foreR.add(new THREE.Mesh(mergeColored(foreRp), mat));
  var gear = new THREE.Mesh(mergeColored(gearP), mat); gear.position.set(0, -0.31, 0.03); gear.rotation.x = 1.45; foreR.add(gear);
  armL.add(foreL); armR.add(foreR); root.add(armL); root.add(armR);
  // ท่ายืน: มือซ้ายเท้าสะเอว · มือขวายกเฟืองระดับอก
  armL.rotation.set(0.05, 0, -0.62); foreL.rotation.set(-0.35, 0, 1.55);
  armR.rotation.set(-0.2, 0, 0.22); foreR.rotation.set(-1.75, 0, -0.25);
  return { root: root, head: head, armL: armL, armR: armR, foreL: foreL, foreR: foreR, gear: gear,
    faceMat: skull.material, faceOpen: faceOpen, faceBlink: faceBlink, blinkAt: 2, talkV: 0 };
}

function updateNova3D(r, t, talk, dt) {
  r.talkV += ((talk ? 1 : 0) - r.talkV) * Math.min(1, (dt || 0.016) * 6);
  var tv = r.talkV, br = Math.sin(t * 1.6);
  r.root.scale.y = 1 + br * 0.004;
  r.head.rotation.x = Math.sin(t * 0.7) * 0.03 + tv * (Math.sin(t * 7.5) * 0.05 - 0.04);
  r.head.rotation.y = Math.sin(t * 0.45) * 0.08 + tv * Math.sin(t * 2.3) * 0.06;
  r.head.rotation.z = tv * Math.sin(t * 3.1) * 0.03;
  r.armR.rotation.x = -0.2 + br * 0.02 - tv * (0.12 + Math.sin(t * 4.2) * 0.1);
  r.foreR.rotation.x = -1.75 - tv * Math.abs(Math.sin(t * 4.2)) * 0.18;
  r.gear.rotation.z = t * 0.6;
  r.armL.rotation.z = -0.62 + br * 0.015;
  var shut = t > r.blinkAt && t < r.blinkAt + 0.13;
  if (shut !== !!r.shut) { r.shut = shut; r.faceMat.map = shut ? r.faceBlink : r.faceOpen; r.faceMat.needsUpdate = true; }
  if (t > r.blinkAt + 0.13) r.blinkAt = t + 2.5 + Math.random() * 3;
}
