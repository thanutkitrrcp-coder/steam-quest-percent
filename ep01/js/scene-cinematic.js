/* STEAM QUEST EP01 · scene-cinematic.js — ภาพคัตซีนเปิด "คืนผลึกแตก" (รอบที่ 3 · Stylized Sci-Fi)
 * ผู้ดูแลด้านภาพ: Gemini · ข้อตกลง: ดู DESIGN_BRIEF.md ข้อ 11 และคำสั่งรอบที่ 3
 *
 * สัญญา:
 *   buildCinematic(o) → THREE.Group (เพิ่มเข้า o, ตั้ง Cine.group, visible = false)
 *     Cine.shots = { core, lab, shadow, vortex } เป็น THREE.Group
 *   updateCinematic(t, dt, shot, k) เรียกทุกเฟรมระหว่างคัตซีน
 *     shot = 'core-calm' | 'lab' | 'core-shatter' | 'shadow' | 'vortex' | 'title'
 *     k = ความคืบหน้าของช็อตนั้น 0..1
 */
'use strict';

var Cine = {
  group: null,
  shots: {},
  // ช็อต core (ใช้ร่วมกันระหว่าง core-calm และ core-shatter)
  coreCenter: new THREE.Vector3(0, 0, -11.5),
  ring: null,
  ringBase: [],
  trailPoints: null,
  trailPos: null,
  towerBeacon: null,
  towerCrack: null,
  coreMist: null,
  drones: null,
  dronesBase: [],
  windows: null,
  winTotal: 0,
  winOrder: [],
  alarmCone: null,
  alarmRing: null,
  shatterFlash: null,
  // ช็อต lab
  orionGroup: null,
  orionArmR: null,
  orionForeR: null,
  orionArmL: null,
  orionHead: null,
  labHoloRing: null,
  labHoloMain: null,
  labHoloSideL: null,
  labHoloSideR: null,
  labDust: null,
  // ช็อต shadow
  shadowGroup: null,
  shadowCape: null,
  shadowBackGlow: null,
  shadowMistLow: null,
  shadowMistMid: null,
  shadowShards: null,
  shadowShardsBase: [],
  shadowDust: null,
  // ช็อต vortex
  vortexFar: null,
  vortexMid: null,
  vortexNear: null,
  vortexFlash: null,
  vortexStream: null,
  vortexStreamBase: null,
  gatePivot: null,
  botPivot: null
};

// ---------- ตัวช่วยเรขาคณิตและวัสดุเฉพาะคัตซีน ----------
function _cineLathe(pairs, segs, phiStart, phiLen) {
  var pts = pairs.map(function (p) { return new THREE.Vector2(p[0], p[1]); });
  return new THREE.LatheGeometry(pts, segs || 20, phiStart || 0, phiLen === undefined ? Math.PI * 2 : phiLen);
}
function _cineCap(r, len, cs, rs) {
  return new THREE.CapsuleGeometry(r, len, cs || 4, rs || 10);
}
function _cineMatcap(base, mid, rim, key) {
  return canvasTex('cineMc_' + key, 128, 128, function (c) {
    c.fillStyle = '#050818';
    c.fillRect(0, 0, 128, 128);
    var g = c.createRadialGradient(46, 38, 4, 64, 64, 66);
    g.addColorStop(0.00, '#FFFFFF');
    g.addColorStop(0.28, base);
    g.addColorStop(0.66, mid);
    g.addColorStop(0.88, '#14193B');
    g.addColorStop(1.00, rim);
    c.fillStyle = g;
    c.beginPath();
    c.arc(64, 64, 64, 0, Math.PI * 2);
    c.fill();
  });
}
function _cineFogTex(colInner, colOuter, key) {
  return canvasTex('cineFog_' + key, 256, 128, function (c) {
    c.clearRect(0, 0, 256, 128);
    var g = c.createRadialGradient(128, 76, 10, 128, 76, 124);
    g.addColorStop(0.00, colInner);
    g.addColorStop(0.55, colOuter);
    g.addColorStop(1.00, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 128);
  });
}
function _cineRingTex(key) {
  return canvasTex('cineRing_' + key, 256, 256, function (c) {
    c.clearRect(0, 0, 256, 256);
    var g = c.createRadialGradient(128, 128, 46, 128, 128, 124);
    g.addColorStop(0.00, 'rgba(0,0,0,0)');
    g.addColorStop(0.45, 'rgba(0,229,255,0.08)');
    g.addColorStop(0.64, 'rgba(0,229,255,0.65)');
    g.addColorStop(0.76, 'rgba(255,75,180,0.55)');
    g.addColorStop(0.88, 'rgba(180,250,255,0.22)');
    g.addColorStop(1.00, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(128, 128, 124, 0, Math.PI * 2);
    c.fill();
  });
}
function _cineVortexLayerTex(key, colA, colB, spiralCount) {
  return canvasTex('cineVx_' + key, 512, 512, function (c, w, h) {
    c.clearRect(0, 0, w, h);
    var cx = w * 0.5, cy = h * 0.5;
    var coreG = c.createRadialGradient(cx, cy, 2, cx, cy, 190);
    coreG.addColorStop(0.00, 'rgba(255,255,255,0.98)');
    coreG.addColorStop(0.18, 'rgba(190,252,255,0.78)');
    coreG.addColorStop(0.42, 'rgba(255,75,180,0.34)');
    coreG.addColorStop(0.75, 'rgba(42,30,110,0.12)');
    coreG.addColorStop(1.00, 'rgba(0,0,0,0)');
    c.fillStyle = coreG;
    c.fillRect(0, 0, w, h);

    for (var arm = 0; arm < spiralCount; arm++) {
      var baseAng = (arm / spiralCount) * Math.PI * 2;
      for (var step = 0; step < 140; step++) {
        var frac = step / 139;
        var rad = 18 + frac * 226;
        var ang = baseAng + frac * 4.4;
        var px = cx + Math.cos(ang) * rad;
        var py = cy + Math.sin(ang) * rad;
        var alpha = (1 - frac * 0.88) * 0.52;
        var sz = (1 - frac * 0.65) * 11 + 2;
        c.fillStyle = (arm % 2 === 0) ? rgba(colA, alpha) : rgba(colB, alpha * 0.85);
        c.beginPath();
        c.arc(px, py, sz, 0, Math.PI * 2);
        c.fill();
      }
    }
  });
}
function _cineSkyTex() {
  return canvasTex('cineSkyR3', 32, 512, function (c, w, h) {
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.00, '#040519');
    g.addColorStop(0.28, '#140E42');
    g.addColorStop(0.46, '#2E196E');
    g.addColorStop(0.53, '#53237E');
    g.addColorStop(0.58, '#1C1446');
    g.addColorStop(1.00, '#060516');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    // เนบิวลานุ่ม ๆ บนแถบฟ้ากลาง
    for (var i = 0; i < 16; i++) {
      var nx = (i * 73) % w + 16;
      var ny = 155 + ((i * 37) % 120);
      var ng = c.createRadialGradient(nx, ny, 2, nx, ny, 44);
      ng.addColorStop(0, i % 2 === 0 ? 'rgba(0,229,255,0.12)' : 'rgba(255,75,180,0.14)');
      ng.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = ng;
      c.fillRect(0, 0, w, h);
    }
  });
}
function _cineFloorTex() {
  return canvasTex('cineFloorR3', 512, 512, function (c, w, h) {
    var cx = w * 0.5, cy = h * 0.5;
    var bg = c.createRadialGradient(cx, cy, 8, cx, cy, 256);
    bg.addColorStop(0.00, '#222866');
    bg.addColorStop(0.35, '#15183E');
    bg.addColorStop(0.75, '#0D0E26');
    bg.addColorStop(1.00, '#080818');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);

    // ลายวงกลมรอบแกน + รัศมีวงจรเรืองแสง
    c.strokeStyle = 'rgba(0,229,255,0.28)';
    c.lineWidth = 2;
    [36, 66, 98, 134, 174, 218].forEach(function (r, idx) {
      c.strokeStyle = idx % 2 === 0 ? 'rgba(0,229,255,0.34)' : 'rgba(255,75,180,0.22)';
      c.beginPath();
      c.arc(cx, cy, r, 0, Math.PI * 2);
      c.stroke();
    });

    for (var k = 0; k < 24; k++) {
      var a = (k / 24) * Math.PI * 2;
      c.strokeStyle = k % 4 === 0 ? 'rgba(0,229,255,0.26)' : 'rgba(145,165,245,0.12)';
      c.lineWidth = k % 4 === 0 ? 1.8 : 1;
      c.beginPath();
      c.moveTo(cx + Math.cos(a) * 34, cy + Math.sin(a) * 34);
      c.lineTo(cx + Math.cos(a) * 238, cy + Math.sin(a) * 238);
      c.stroke();
    }
  });
}
function _cineWinTex() {
  return canvasTex('cineWinR3', 256, 256, function (c, w, h) {
    c.clearRect(0, 0, w, h);
    var cols = 6, rows = 14, padX = 14, padY = 10;
    var cw = (w - padX * (cols + 1)) / cols;
    var ch = (h - padY * (rows + 1)) / rows;
    for (var r = 0; r < rows; r++) {
      for (var col = 0; col < cols; col++) {
        var seed = ((r * 13 + col * 7) % 11) / 11;
        if (seed < 0.76) {
          var warm = ((r + col) % 5 === 0);
          c.fillStyle = warm ? 'rgba(170,245,255,0.88)' : 'rgba(255,224,152,0.92)';
          var x = padX + col * (cw + padX);
          var y = padY + r * (ch + padY);
          c.fillRect(x, y, cw, ch);
        }
      }
    }
  });
}
function _cineLabWallTex() {
  return canvasTex('cineLabWallR3', 512, 256, function (c, w, h) {
    var g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.00, '#0A102B');
    g.addColorStop(0.55, '#121D47');
    g.addColorStop(1.00, '#090F26');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    // แผงผนังโค้ง + เส้นวงจรสีฟ้าไซแอนและชมพูอ่อน
    c.strokeStyle = 'rgba(0,229,255,0.22)';
    c.lineWidth = 2;
    for (var x = 0; x <= w; x += 64) {
      c.beginPath();
      c.moveTo(x, 0);
      c.lineTo(x, h);
      c.stroke();
    }
    [48, 128, 208].forEach(function (yy, i) {
      c.strokeStyle = i === 1 ? 'rgba(0,229,255,0.34)' : 'rgba(255,75,180,0.16)';
      c.beginPath();
      c.moveTo(0, yy);
      c.lineTo(w, yy);
      c.stroke();
    });
    // จุดโหนดแผงวงจร
    for (var n = 0; n < 18; n++) {
      var nx = ((n * 59) % 440) + 36;
      var ny = ((n * 43) % 180) + 34;
      c.fillStyle = n % 3 === 0 ? 'rgba(255,75,180,0.55)' : 'rgba(0,229,255,0.65)';
      c.beginPath();
      c.arc(nx, ny, 3.5, 0, Math.PI * 2);
      c.fill();
    }
  });
}
function _cineHoloMainTex() {
  // แผนภาพวงแหวนผลึกสมดุล + กราฟแถบ (ห้ามมีตัว 0 หรือ O)
  return canvasTex('cineHoloMainR3', 512, 256, function (c, w, h) {
    c.clearRect(0, 0, w, h);
    roundRect(c, 8, 8, w - 16, h - 16, 16);
    c.fillStyle = 'rgba(8, 26, 58, 0.72)';
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(0, 229, 255, 0.78)';
    c.stroke();

    // วงแหวนผลึกจำลอง 100 จุดด้านซ้าย
    var rcx = 132, rcy = 128, rad = 74;
    c.strokeStyle = 'rgba(0, 229, 255, 0.35)';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(rcx, rcy, rad, 0, Math.PI * 2);
    c.stroke();

    for (var i = 0; i < 100; i++) {
      var a = (i / 100) * Math.PI * 2 - Math.PI / 2;
      var px = rcx + Math.cos(a) * rad;
      var py = rcy + Math.sin(a) * rad;
      c.fillStyle = (i % 10 === 0) ? '#FF4BB4' : '#00E5FF';
      c.beginPath();
      c.arc(px, py, (i % 10 === 0) ? 4.2 : 2.7, 0, Math.PI * 2);
      c.fill();
    }

    // ตัวเลขสัดส่วนด้านในวงแหวน (ใช้ 1/1 และ 100% — ไม่มีเลข 0 หรือตัว O)
    c.fillStyle = '#E8FCFF';
    c.font = '700 28px ' + FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('สมดุล', rcx, rcy - 10);
    c.fillStyle = '#7FF3FF';
    c.font = '600 18px ' + FONT;
    c.fillText('100%', rcx, rcy + 16);

    // กราฟแท่งและเส้นกราฟด้านขวา
    var gx = 248, gy = 54, gw = 224, gh = 148;
    c.strokeStyle = 'rgba(159, 179, 232, 0.32)';
    c.lineWidth = 1.5;
    c.strokeRect(gx, gy, gw, gh);

    var bars = [0.45, 0.62, 0.74, 0.86, 0.95, 1.0];
    var bw = 24, gap = 12;
    for (var b = 0; b < bars.length; b++) {
      var bh = (gh - 28) * bars[b];
      var bx = gx + 14 + b * (bw + gap);
      var by = gy + gh - 12 - bh;
      c.fillStyle = b === bars.length - 1 ? 'rgba(255, 75, 180, 0.82)' : 'rgba(0, 229, 255, 0.72)';
      c.fillRect(bx, by, bw, bh);
    }

    c.strokeStyle = '#9CF8FF';
    c.lineWidth = 2.5;
    c.beginPath();
    bars.forEach(function (val, idx) {
      var px2 = gx + 26 + idx * (bw + gap);
      var py2 = gy + gh - 16 - (gh - 28) * val;
      if (idx === 0) c.moveTo(px2, py2);
      else c.lineTo(px2, py2);
    });
    c.stroke();
  });
}
function _cineHoloSideTex(key, accentHex) {
  return canvasTex('cineHoloSide_' + key, 256, 256, function (c, w, h) {
    c.clearRect(0, 0, w, h);
    roundRect(c, 10, 10, w - 20, h - 20, 14);
    c.fillStyle = 'rgba(10, 22, 54, 0.66)';
    c.fill();
    c.lineWidth = 2.5;
    c.strokeStyle = rgba(accentHex, 0.75);
    c.stroke();

    // กริดและคลื่นสัญญาณ
    c.strokeStyle = rgba(accentHex, 0.25);
    c.lineWidth = 1.5;
    for (var y = 44; y < h - 24; y += 34) {
      c.beginPath();
      c.moveTo(24, y);
      c.lineTo(w - 24, y);
      c.stroke();
    }
    c.strokeStyle = accentHex;
    c.lineWidth = 3;
    c.beginPath();
    for (var x = 26; x <= w - 26; x += 8) {
      var tNorm = (x - 26) / (w - 52);
      var wy = h * 0.52 + Math.sin(tNorm * Math.PI * 4) * 34 * Math.sin(tNorm * Math.PI);
      if (x === 26) c.moveTo(x, wy);
      else c.lineTo(x, wy);
    }
    c.stroke();
  });
}

// ---------- สร้าง ดร.โอไรออน (ผู้ใหญ่ ~1.78 m หันหน้า +z ตอนสร้าง แล้วหมุนหันหลังให้ผู้ชม) ----------
function _buildOrion(matcapTex) {
  var g = new THREE.Group();
  var mat = new THREE.MeshMatcapMaterial({ matcap: matcapTex, vertexColors: true });
  var P = [];

  // รองเท้า + ขากางเกงผู้ใหญ่เรียวต่อเนื่อง
  [-1, 1].forEach(function (s) {
    part(P, _cineCap(0.066, 0.36, 4, 10), '#252B42', s * 0.105, 0.56, 0, 0, 0, s * -0.015);
    part(P, _cineCap(0.056, 0.34, 4, 10), '#1E2338', s * 0.108, 0.24, 0.01, 0.04, 0, 0);
    part(P, _cineCap(0.058, 0.14, 4, 10), '#323A56', s * 0.11, 0.05, 0.035, Math.PI / 2, 0, 0, 1.05, 1.0, 0.82);
  });

  // ลำตัวเสื้อกาวน์ยาวถึงเข่า-หน้าแข้ง สอบเอวและผายไหล่สมส่วนผู้ใหญ่ (~1.78 m)
  var coatProf = [
    [0.001, 0.42], [0.24, 0.44], [0.22, 0.68], [0.185, 0.94],
    [0.215, 1.24], [0.245, 1.42], [0.145, 1.50], [0.055, 1.53], [0.001, 1.54]
  ];
  part(P, _cineLathe(coatProf, 24), '#EEF3FC', 0, 0, 0, 0, 0, 0, 1.12, 1.0, 0.78);

  // ปกเสื้อกาวน์และแถบกระเป๋าด้านหลัง
  [-1, 1].forEach(function (s) {
    part(P, _cineCap(0.024, 0.14, 3, 8), '#D6E0F2', s * 0.085, 1.44, -0.145, 0.35, 0, s * -0.25);
    part(P, new THREE.BoxGeometry(0.11, 0.12, 0.025), '#C7D3EA', s * 0.125, 0.92, -0.175, -0.06, 0, 0);
  });
  part(P, new THREE.BoxGeometry(0.032, 0.96, 0.022), '#CBD7EE', 0, 0.96, -0.182);

  // คอและศีรษะผู้ใหญ่
  part(P, _cineCap(0.052, 0.08, 4, 10), '#E6B890', 0, 1.55, 0.005);
  var headProf = [
    [0.001, 0.0], [0.045, 0.015], [0.086, 0.055], [0.105, 0.105],
    [0.102, 0.155], [0.078, 0.195], [0.036, 0.215], [0.001, 0.22]
  ];
  part(P, _cineLathe(headProf, 22), '#E6B890', 0, 1.58, 0.01, 0, 0, 0, 0.96, 1.0, 1.05);

  // ผมสีเทาเข้มเต็มศีรษะและด้านหลัง
  part(P, new THREE.SphereGeometry(0.112, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.66), '#4B505E', 0, 1.695, -0.004, 0, 0, 0, 1.02, 1.0, 1.08);
  part(P, new THREE.SphereGeometry(0.108, 16, 12, Math.PI * 0.5, Math.PI, 0.2, Math.PI * 0.72), '#3D4250', 0, 1.675, -0.012, 0, 0, 0, 1.02, 1.0, 1.08);

  var bodyMesh = new THREE.Mesh(mergeColored(P), mat);
  bodyMesh.name = 'orionBody';
  g.add(bodyMesh);

  // แขนซ้าย (อยู่นิ่งผ่อนคลาย)
  var armLP = [];
  part(armLP, _cineCap(0.052, 0.26, 4, 10), '#EEF3FC', 0, -0.15, 0);
  part(armLP, _cineCap(0.044, 0.25, 4, 10), '#EEF3FC', 0, -0.40, 0.03, 0.22, 0, 0);
  part(armLP, _cineCap(0.038, 0.06, 3, 8), '#E6B890', 0, -0.55, 0.06);
  var armL = new THREE.Mesh(mergeColored(armLP), mat);
  armL.position.set(-0.26, 1.41, 0.01);
  armL.rotation.z = -0.09;
  g.add(armL);

  // แขนขวา + ข้อศอก (ยกมือแตะ/ชี้จอโฮโลแกรมในช็อต lab)
  var armR = new THREE.Group();
  armR.position.set(0.26, 1.41, 0.01);
  armR.rotation.z = 0.09;
  var upRP = [];
  part(upRP, _cineCap(0.052, 0.25, 4, 10), '#EEF3FC', 0, -0.14, 0);
  armR.add(new THREE.Mesh(mergeColored(upRP), mat));

  var foreR = new THREE.Group();
  foreR.position.set(0, -0.28, 0);
  var foRP = [];
  part(foRP, _cineCap(0.044, 0.24, 4, 10), '#EEF3FC', 0, -0.12, 0);
  part(foRP, _cineCap(0.038, 0.06, 3, 8), '#E6B890', 0, -0.26, 0);
  part(foRP, _cineCap(0.012, 0.045, 2, 6), '#E6B890', 0, -0.29, 0.025, 1.1, 0, 0);
  foreR.add(new THREE.Mesh(mergeColored(foRP), mat));
  armR.add(foreR);
  g.add(armR);

  return { group: g, armL: armL, armR: armR, foreR: foreR };
}

// ---------- สร้างเงาลึกลับผู้ใหญ่ (เงาดำล้วน ไม่มีหน้า ไม่มีสัญลักษณ์ เสื้อโค้ตยาวพลิ้วได้) ----------
function _buildShadowFigure() {
  var root = new THREE.Group();
  var darkMat = new THREE.MeshBasicMaterial({ color: 0x05050A });
  var P = [];

  [-1, 1].forEach(function (s) {
    P.push({ geo: _cineCap(0.062, 0.42, 3, 8), m: mtx(s * 0.105, 0.56, 0), color: '#05050A' });
    P.push({ geo: _cineCap(0.052, 0.36, 3, 8), m: mtx(s * 0.108, 0.20, 0.02), color: '#05050A' });
  });
  var torsoProf = [
    [0.001, 0.45], [0.22, 0.48], [0.19, 0.85], [0.17, 1.12],
    [0.22, 1.38], [0.13, 1.48], [0.001, 1.51]
  ];
  P.push({ geo: _cineLathe(torsoProf, 20), m: mtx(0, 0, 0), color: '#05050A' });
  [-1, 1].forEach(function (s) {
    P.push({ geo: _cineCap(0.045, 0.46, 3, 8), m: mtx(s * 0.25, 1.14, 0.02), color: '#05050A' });
  });
  P.push({ geo: _cineCap(0.05, 0.07, 3, 8), m: mtx(0, 1.52, 0), color: '#05050A' });
  P.push({ geo: new THREE.SphereGeometry(0.105, 14, 10), m: mtx(0, 1.65, 0, 0, 0).multiply(new THREE.Matrix4().makeScale(0.96, 1.06, 1.0)), color: '#05050A' });

  var body = new THREE.Mesh(mergeGeos(P), darkMat);
  root.add(body);

  // ผ้าคลุม/เสื้อโค้ตยาวด้านหลังที่ขยับพลิ้วได้นุ่ม ๆ
  var capeGeo = new THREE.CylinderGeometry(0.15, 0.36, 1.12, 16, 1, true, Math.PI * 0.55, Math.PI * 0.9);
  var cape = new THREE.Mesh(capeGeo, new THREE.MeshBasicMaterial({ color: 0x06060D, side: THREE.DoubleSide }));
  cape.position.set(0, 0.88, -0.02);
  root.add(cape);

  return { root: root, cape: cape };
}

// ---------- สร้างซุ้มประตูหินโบราณและหุ่นยนต์ตัวเล็กตาดับ (สำหรับช็อต vortex) ----------
function _buildVortexGate() {
  var mat = toonMat();
  var G = [];
  // เสาซ้าย-ขวา + โค้งด้านบน + แผ่นกรอบด้านใน
  [-0.64, 0.64].forEach(function (x) {
    G.push({ geo: new THREE.BoxGeometry(0.16, 0.82, 0.18), m: mtx(x, -0.36, 0), color: '#6F6A64' });
    G.push({ geo: new THREE.BoxGeometry(0.20, 0.08, 0.22), m: mtx(x, 0.04, 0), color: '#847E76' });
    G.push({ geo: new THREE.BoxGeometry(0.22, 0.10, 0.24), m: mtx(x, -0.76, 0), color: '#5A5550' });
  });
  G.push({ geo: new THREE.TorusGeometry(0.64, 0.085, 8, 28, Math.PI), m: mtx(0, 0.04, 0), color: '#78726B' });
  G.push({ geo: new THREE.BoxGeometry(1.12, 0.78, 0.04), m: mtx(0, -0.36, -0.03), color: '#1B2A5A' });
  // ลายสลักนูนบนซุ้มโค้ง (เส้นแถบเรียบง่าย ไม่เป็นเลข 0 หรือตัว O)
  G.push({ geo: new THREE.BoxGeometry(0.16, 0.03, 0.19), m: mtx(0, 0.71, 0), color: '#9BA6C8' });
  [-0.45, 0.45].forEach(function (x, idx) {
    G.push({ geo: new THREE.BoxGeometry(0.03, 0.14, 0.19), m: mtx(x, 0.54 - idx * 0.02, 0), color: '#9BA6C8' });
  });
  return new THREE.Mesh(mergeColored(G), mat);
}

function _buildDeadBot() {
  var B = [];
  // หัวทรงกลมรีสีขาวนวลคล้ายเพอร์ซี่ แต่ไฟดับและไม่มีวงแหวนติดไฟ
  B.push({ geo: new THREE.SphereGeometry(0.115, 16, 12), m: mtx(0, 0.11, 0, 0, 0).multiply(new THREE.Matrix4().makeScale(1.25, 0.96, 1.02)), color: '#C8CEDC' });
  B.push({ geo: new THREE.SphereGeometry(0.072, 12, 10), m: mtx(0, -0.055, 0, 0, 0).multiply(new THREE.Matrix4().makeScale(1.05, 0.95, 1.0)), color: '#AEB6C8' });
  // ตา 2 ข้างดับสนิท (สีเข้มทึบ ไม่มีแสง)
  [-0.045, 0.045].forEach(function (x) {
    B.push({ geo: new THREE.SphereGeometry(0.017, 8, 6), m: mtx(x, 0.115, 0.105), color: '#141928' });
  });
  return new THREE.Mesh(mergeColored(B), toonMat());
}

// ---------- ฟังก์ชันหลัก: buildCinematic(o) ----------
function buildCinematic(o) {
  var G = new THREE.Group();
  G.visible = false;
  o.add(G);
  Cine.group = G;

  var CZ = Cine.coreCenter.z; // -11.5 (ชั้นกลาง ~11.5 m, เมือง 19–28 m, ฟ้า 54 m)
  var mcTower = _cineMatcap('#5E68B8', '#2A2F68', '#00E5FF', 'tower');
  var mcCity  = _cineMatcap('#3E427A', '#1E1D42', '#7A68D8', 'city');
  var mcLab   = _cineMatcap('#6D82B8', '#33416E', '#00E5FF', 'lab');
  var mcBody  = _cineMatcap('#D8DFEE', '#8893B2', '#9CF4FF', 'body');

  // =========================================================================
  // 1. ช็อต CORE (ใช้ร่วมสำหรับ 'core-calm' และ 'core-shatter')
  // =========================================================================
  var core = new THREE.Group();
  G.add(core);
  Cine.shots.core = core;

  // ชั้นหลัง: ท้องฟ้า + ดาวเคราะห์มีวงแหวน + เนบิวลา
  var sky = new THREE.Mesh(
    new THREE.SphereGeometry(54, 28, 16),
    new THREE.MeshBasicMaterial({ map: _cineSkyTex(), side: THREE.BackSide, depthWrite: false })
  );
  sky.renderOrder = -2;
  core.add(sky); Cine.coreSky = sky;

  if (qi() >= 1) {
    var starGeo = new THREE.BufferGeometry();
    var sPos = [], sCount = 260;
    for (var si = 0; si < sCount; si++) {
      var sa = (si / sCount) * Math.PI * 2 + (si % 7) * 0.17;
      var sr = 46;
      var sy = 5 + ((si * 19) % 34);
      sPos.push(Math.cos(sa) * sr, sy, -Math.sin(sa) * sr - 6);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPos, 3));
    core.add(Cine.coreStars = new THREE.Points(starGeo, new THREE.PointsMaterial({
      color: 0xCFF8FF, size: 0.28, map: dotTex(), transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending
    })));
  }

  // ดาวเคราะห์มีวงแหวนขนาดใหญ่ด้านหลัง (เยื้องซ้ายบน พ้นแนวมาตรวัดและซับ)
  var planetGroup = new THREE.Group();
  planetGroup.position.set(-14, 15.5, -42);
  var pBody = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 24, 18),
    new THREE.MeshBasicMaterial({
      map: canvasTex('cinePlanetR3', 128, 128, function (c, w, h) {
        var pg = c.createLinearGradient(0, 0, w, h);
        pg.addColorStop(0.0, '#7A56C8');
        pg.addColorStop(0.45, '#3E2D84');
        pg.addColorStop(0.8, '#201852');
        pg.addColorStop(1.0, '#120E34');
        c.fillStyle = pg;
        c.fillRect(0, 0, w, h);
      })
    })
  );
  planetGroup.add(pBody);
  var pRing = new THREE.Mesh(
    new THREE.RingGeometry(7.2, 11.4, 36),
    new THREE.MeshBasicMaterial({ map: _cineRingTex('planet'), transparent: true, opacity: 0.58, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  pRing.rotation.x = Math.PI * 0.42;
  pRing.rotation.y = 0.24;
  planetGroup.add(pRing);
  core.add(planetGroup); Cine.planetGroup = planetGroup; Cine.planetBody = pBody; Cine.planetRing = pRing;

  // ลานกลางเมืองลอยฟ้ายามค่ำ + พื้นกระเบื้องเรืองแสงเป็นลายวงกลมรอบแกน
  var plazaFloor = new THREE.Mesh(
    new THREE.CircleGeometry(34, 48),
    new THREE.MeshBasicMaterial({ map: _cineFloorTex() })
  );
  plazaFloor.rotation.x = -Math.PI / 2;
  plazaFloor.position.set(0, 0, CZ);
  core.add(plazaFloor); Cine.plazaFloor = plazaFloor;

  // หอแกนดาวสูงสง่า: ฐานขั้นบันได + ชั้นเสา + วงแหวนลอย + ยอดคริสตัลใหญ่เรืองแสง
  var towerGroup = new THREE.Group();
  towerGroup.position.set(0, 0, CZ);
  var T = [];
  part(T, _cineLathe([[0.01, 0.0], [3.6, 0.0], [3.5, 0.22], [2.7, 0.22], [2.6, 0.45], [1.9, 0.45]], 24), '#393472', 0, 0, 0);
  part(T, _cineLathe([[1.45, 0.45], [1.12, 1.8], [0.92, 3.3], [0.78, 4.8], [0.64, 6.2], [0.95, 6.4], [0.52, 6.6]], 16), '#4B4496', 0, 0, 0);
  // ชั้นเสา 6 ต้นรอบลำหอ
  for (var pi = 0; pi < 6; pi++) {
    var pa = (pi / 6) * Math.PI * 2;
    part(T, new THREE.CylinderGeometry(0.08, 0.12, 5.4, 8), '#6C64C4', Math.cos(pa) * 1.05, 3.1, Math.sin(pa) * 1.05);
  }
  var towerBody = new THREE.Mesh(mergeColored(T), new THREE.MeshMatcapMaterial({ matcap: mcTower, vertexColors: true }));
  towerGroup.add(towerBody);

  // วงแหวนลอยรอบหอ + แถบแสงไหลขึ้นด้านบน
  var glowMatCyan = new THREE.MeshBasicMaterial({ color: 0x00E5FF, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false });
  var ringA = new THREE.Mesh(new THREE.TorusGeometry(1.65, 0.045, 8, 36), glowMatCyan);
  ringA.position.y = 2.4;
  ringA.rotation.x = Math.PI * 0.46;
  towerGroup.add(ringA);

  var ringB = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.035, 8, 36), new THREE.MeshBasicMaterial({ color: 0xFF4BB4, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false }));
  ringB.position.y = 4.5;
  ringB.rotation.x = Math.PI * 0.54;
  towerGroup.add(ringB);

  // ยอดคริสตัลใหญ่เรืองแสง (y ≈ 7.35 สูงเหนือซับและป้ายมาตรวัด)
  var topCrystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.95, 0),
    new THREE.MeshBasicMaterial({ color: 0x9FF6FF, transparent: true, opacity: 0.94 })
  );
  topCrystal.scale.set(0.85, 1.55, 0.85);
  topCrystal.position.y = 7.35;
  towerGroup.add(topCrystal); Cine.topCrystal = topCrystal; Cine.towerRings = [ringA, ringB];

  // รอยร้าวบนหอแกนดาว (จะเด่นขึ้นในช็อต core-shatter)
  var crackGeo = mergeGeos([
    { geo: new THREE.BoxGeometry(0.09, 2.2, 0.14), m: mtx(0.42, 3.6, 0.78, 0, 0.3, -0.18) },
    { geo: new THREE.BoxGeometry(0.08, 1.8, 0.14), m: mtx(-0.48, 2.5, 0.85, 0, -0.2, 0.24) },
    { geo: new THREE.BoxGeometry(0.10, 1.5, 0.14), m: mtx(0.15, 5.2, 0.68, 0, 0.1, 0.28) }
  ]);
  Cine.towerCrack = new THREE.Mesh(crackGeo, new THREE.MeshBasicMaterial({ color: 0xFF4BB4, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false }));
  towerGroup.add(Cine.towerCrack);

  Cine.towerBeacon = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex('rgba(0,229,255,0.75)', 'cineBeacon'),
    transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  Cine.towerBeacon.position.set(0, 7.35, 0);
  Cine.towerBeacon.scale.set(8.5, 8.5, 1);
  towerGroup.add(Cine.towerBeacon);
  core.add(towerGroup); Cine.towerGroup = towerGroup;

  // ผลึกสมดุล 100 ชิ้นลอยวนเป็นวงแหวน 3 ชั้นรอบหอ (InstancedMesh = 1 draw call)
  var shardGeo = new THREE.OctahedronGeometry(0.13, 0);
  shardGeo.scale(0.85, 1.85, 0.85);
  Cine.ring = new THREE.InstancedMesh(
    shardGeo,
    new THREE.MeshBasicMaterial({ color: 0x7FF3FF }),
    100
  );
  Cine.ring.frustumCulled = false;
  Cine.ringBase = [];
  for (var n = 0; n < 100; n++) {
    var ang = (n / 100) * Math.PI * 2;
    var tier = n % 3;
    var rad = 2.35 + tier * 0.42;
    var by = 3.55 + (tier - 1) * 0.48 + Math.sin(n * 1.9) * 0.14;
    // ทิศทางพุ่งกระจายเมื่อผลึกแตก (หลบแนวสายตาผู้ชมใกล้จุดกำเนิดเล็กน้อย)
    var outDir = new THREE.Vector3(
      Math.cos(ang) * (4.5 + (n % 5) * 1.3),
      0.8 + ((n * 7) % 10) * 0.35 - 0.6,
      Math.sin(ang) * (4.5 + (n % 5) * 1.3) + (Math.sin(ang) > 0.3 ? 1.8 : -1.2)
    );
    Cine.ringBase.push({
      a: ang,
      r: rad,
      y: by,
      tier: tier,
      out: outDir,
      spin: (n % 7) * 0.9
    });
  }
  core.add(Cine.ring);

  // เส้นแสงตามหลังผลึกตอนแตกพุ่งกระจาย (Points = 1 draw call)
  Cine.trailPos = new Float32Array(100 * 3);
  var trailGeo = new THREE.BufferGeometry();
  trailGeo.setAttribute('position', new THREE.BufferAttribute(Cine.trailPos, 3));
  Cine.trailPoints = new THREE.Points(trailGeo, new THREE.PointsMaterial({
    color: 0xFF4BB4, size: 0.24, map: dotTex(), transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  Cine.trailPoints.frustumCulled = false;
  core.add(Cine.trailPoints);

  // เมืองไซไฟรอบลาน: ตึกหลายทรง (เรียว ทรงขั้นบันได เสาอากาศ สะพานเชื่อม) + หน้าต่างสว่าง
  var C = [];
  var W = [];
  var winTex = _cineWinTex();
  var bCount = 26;
  for (var bi = 0; bi < bCount; bi++) {
    var ba = -Math.PI * 0.85 + (bi / (bCount - 1)) * Math.PI * 1.7;
    var br = 19.5 + (bi % 3) * 3.4;
    var bx = Math.sin(ba) * br;
    var bz = CZ - Math.cos(ba) * br * 0.72;
    var bh = 4.2 + ((bi * 5) % 6) * 1.85;
    var bw = 1.9 + (bi % 2) * 0.65;
    var bd = 1.9 + ((bi + 1) % 2) * 0.65;
    var rotY = Math.atan2(-bx, CZ - bz);
    var mBase = mtx(bx, 0, bz, rotY);

    // ตึกทรงเรียวหรือทรงขั้นบันได
    part(C, new THREE.BoxGeometry(bw, bh, bd), '#272352', 0, bh * 0.5, 0, 0, 0, 0, 1, 1, 1);
    if (bi % 2 === 0) {
      part(C, new THREE.BoxGeometry(bw * 0.68, bh * 0.36, bd * 0.68), '#35306E', 0, bh + bh * 0.18, 0);
    }
    if (bi % 3 === 0) {
      part(C, new THREE.CylinderGeometry(0.04, 0.07, 1.8, 6), '#8CF2FF', 0, bh + bh * 0.36 + 0.9, 0);
    }
    // สะพานเชื่อมระหว่างตึกที่อยู่ติดกัน
    if (bi < bCount - 1 && bi % 4 === 1) {
      var nAng = -Math.PI * 0.85 + ((bi + 1) / (bCount - 1)) * Math.PI * 1.7;
      var nRad = 19.5 + ((bi + 1) % 3) * 3.4;
      var nx = Math.sin(nAng) * nRad;
      var nz = CZ - Math.cos(nAng) * nRad * 0.72;
      var mx = (bx + nx) * 0.5, mz = (bz + nz) * 0.5;
      var bridgeY = Math.min(bh, 4.2 + (((bi + 1) * 5) % 6) * 1.85) * 0.55;
      var dx = nx - bx, dz = nz - bz;
      var dist = Math.hypot(dx, dz);
      var bRot = Math.atan2(dx, dz);
      part(C, new THREE.BoxGeometry(0.45, 0.36, Math.max(1.2, dist - 1.4)), '#3B367A', mx, bridgeY, mz, 0, bRot, 0);
    }

    // แผ่นหน้าต่างด้านหน้าตึก (1 แผ่นต่อตึกแทนหลายสิบชิ้น ประหยัด draw calls)
    W.push({
      geo: new THREE.PlaneGeometry(bw * 0.82, bh * 0.82),
      m: mBase.clone().multiply(new THREE.Matrix4().makeTranslation(0, bh * 0.52, bd * 0.5 + 0.02))
    });
  }
  core.add(Cine.cityMesh = new THREE.Mesh(mergeColored(C), new THREE.MeshMatcapMaterial({ matcap: mcCity, vertexColors: true })));
  Cine.windows = new THREE.Mesh(
    mergeGeos(W),
    new THREE.MeshBasicMaterial({ map: winTex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  core.add(Cine.windows);

  // ยานบินเล็ก ๆ เป็นจุดแสงเคลื่อนช้าไกล ๆ
  if (qi() >= 1) {
    Cine.drones = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.26, 0.07, 0.14),
      new THREE.MeshBasicMaterial({ color: 0x9CF8FF }),
      14
    );
    Cine.drones.frustumCulled = false;
    Cine.dronesBase = [];
    for (var di = 0; di < 14; di++) {
      Cine.dronesBase.push({
        baseX: ((di % 7) - 3) * 4.5,
        y: 5.5 + (di % 4) * 2.2,
        z: CZ - 4 - (di % 3) * 4.5,
        speed: 0.14 + (di % 5) * 0.03,
        phase: di * 0.9
      });
    }
    core.add(Cine.drones);
  }

  // หมอกเป็นชั้น (แผ่น gradient โปร่งแสงซ้อนตามระยะ) + ไฟเตือนช็อต shatter
  var mistTex = _cineFogTex('rgba(0,229,255,0.22)', 'rgba(255,75,180,0.12)', 'core');
  Cine.coreMist = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 6.5),
    new THREE.MeshBasicMaterial({ map: mistTex, transparent: true, opacity: 0.42, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  );
  Cine.coreMist.position.set(0, 1.4, CZ + 2.5);
  core.add(Cine.coreMist);

  Cine.alarmCone = new THREE.Mesh(
    new THREE.ConeGeometry(5.5, 11, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xFF2846, transparent: true, opacity: 0.0, side: THREE.BackSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  Cine.alarmCone.position.set(0, 5.2, CZ);
  core.add(Cine.alarmCone);

  Cine.alarmRing = new THREE.Mesh(
    new THREE.RingGeometry(2.8, 5.8, 36),
    new THREE.MeshBasicMaterial({ color: 0xFF2846, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  Cine.alarmRing.rotation.x = -Math.PI / 2;
  Cine.alarmRing.position.set(0, 0.15, CZ);
  core.add(Cine.alarmRing);

  Cine.shatterFlash = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 9),
    new THREE.MeshBasicMaterial({ color: 0xFF64B8, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  Cine.shatterFlash.position.set(0, 2.2, -5.5);
  core.add(Cine.shatterFlash);

  // =========================================================================
  // 2. ช็อต LAB: ห้องแล็บของ ดร.โอไรออน (หันหลัง มองจอโฮโลแกรม)
  // =========================================================================
  var lab = new THREE.Group();
  G.add(lab);
  Cine.shots.lab = lab;

  // ห้องแล็บไซไฟโทนอบอุ่นแบบนักวิทยาศาสตร์: ผนังโค้ง + พื้น + หน้าต่างบานใหญ่มองเห็นหอไกล ๆ
  var labShell = new THREE.Mesh(
    new THREE.CylinderGeometry(7.2, 7.2, 4.6, 28, 1, true, Math.PI * 0.58, Math.PI * 0.84),
    new THREE.MeshBasicMaterial({ map: _cineLabWallTex(), side: THREE.BackSide })
  );
  labShell.position.set(0, 2.1, -1.2);
  lab.add(labShell); Cine.labShell = labShell;

  var labFloor = new THREE.Mesh(
    new THREE.CircleGeometry(7.2, 32),
    new THREE.MeshBasicMaterial({ map: _cineFloorTex() })
  );
  labFloor.rotation.x = -Math.PI / 2;
  lab.add(labFloor); Cine.labFloor = labFloor;

  // หน้าต่างบานใหญ่ด้านหลัง (มองเห็นยอดหอเรืองแสงไกล ๆ)
  var labWinGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.8, 2.1),
    new THREE.MeshBasicMaterial({
      map: canvasTex('cineLabWinView', 256, 128, function (c, w, h) {
        var wg = c.createLinearGradient(0, 0, 0, h);
        wg.addColorStop(0.0, '#090D2B');
        wg.addColorStop(0.55, '#1B1954');
        wg.addColorStop(1.0, '#2A2266');
        c.fillStyle = wg;
        c.fillRect(0, 0, w, h);
        // แสงหอแกนดาวระยะไกล
        var cg = c.createRadialGradient(w * 0.5, h * 0.42, 4, w * 0.5, h * 0.42, 56);
        cg.addColorStop(0, 'rgba(0,229,255,0.65)');
        cg.addColorStop(0.5, 'rgba(255,75,180,0.22)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = cg;
        c.fillRect(0, 0, w, h);
      }),
      transparent: true,
      opacity: 0.82,
      depthWrite: false
    })
  );
  labWinGlow.position.set(0, 2.35, -7.85);
  lab.add(labWinGlow); Cine.labWin = labWinGlow;

  // โต๊ะทำงาน อุปกรณ์ทดลอง หลอดแก้วเรืองแสง และชั้นวางผลึกตัวอย่าง (mergeColored = 1 draw call)
  var L = [];
  part(L, new THREE.BoxGeometry(3.4, 0.09, 0.95), '#38467A', 0, 0.92, -4.45);
  part(L, new THREE.BoxGeometry(3.1, 0.88, 0.72), '#20294E', 0, 0.44, -4.52);
  part(L, new THREE.BoxGeometry(0.55, 0.14, 0.36), '#495C99', -1.05, 1.04, -4.45);
  part(L, new THREE.CylinderGeometry(0.14, 0.16, 0.42, 12), '#5268A8', 1.15, 1.17, -4.45);
  // ชั้นวางผลึกตัวอย่างด้านซ้าย-ขวา (หลบแนวสายตาตรงกลาง)
  [-2.65, 2.65].forEach(function (rx, idx) {
    part(L, new THREE.BoxGeometry(0.22, 2.2, 0.42), '#26325C', rx, 1.1, -4.2, 0, idx === 0 ? 0.25 : -0.25, 0);
    [0.75, 1.35, 1.9].forEach(function (sy) {
      part(L, new THREE.BoxGeometry(0.85, 0.06, 0.38), '#3A4B82', rx, sy, -4.2, 0, idx === 0 ? 0.25 : -0.25, 0);
    });
  });
  lab.add(Cine.labProps = new THREE.Mesh(mergeColored(L), new THREE.MeshMatcapMaterial({ matcap: mcLab, vertexColors: true })));

  // หลอดแก้วเรืองแสงบนโต๊ะทดลอง
  var tubeCyan = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.065, 0.48, 12),
    new THREE.MeshBasicMaterial({ color: 0x00E5FF, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  tubeCyan.position.set(1.15, 1.24, -4.45);
  lab.add(tubeCyan); Cine.labTube = tubeCyan;

  // จอโฮโลแกรมหลายจอลอยรอบ (วงแหวนผลึก + กราฟ + จอข้างซ้าย-ขวา)
  Cine.labHoloMain = new THREE.Mesh(
    new THREE.PlaneGeometry(2.6, 1.3),
    new THREE.MeshBasicMaterial({ map: _cineHoloMainTex(), transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  Cine.labHoloMain.position.set(0, 2.05, -4.85);
  lab.add(Cine.labHoloMain);

  Cine.labHoloSideL = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 1.25),
    new THREE.MeshBasicMaterial({ map: _cineHoloSideTex('L', '#00E5FF'), transparent: true, opacity: 0.76, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  Cine.labHoloSideL.position.set(-1.95, 1.95, -4.45);
  Cine.labHoloSideL.rotation.y = 0.28;
  lab.add(Cine.labHoloSideL);

  Cine.labHoloSideR = new THREE.Mesh(
    new THREE.PlaneGeometry(1.25, 1.25),
    new THREE.MeshBasicMaterial({ map: _cineHoloSideTex('R', '#FF4BB4'), transparent: true, opacity: 0.76, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  Cine.labHoloSideR.position.set(1.95, 1.95, -4.45);
  Cine.labHoloSideR.rotation.y = -0.28;
  lab.add(Cine.labHoloSideR);

  Cine.labHoloRing = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 32),
    new THREE.MeshBasicMaterial({ map: _cineRingTex('labHolo'), transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  Cine.labHoloRing.position.set(-1.05, 1.42, -4.25);
  Cine.labHoloRing.rotation.x = -Math.PI * 0.42;
  lab.add(Cine.labHoloRing);

  // ดร.โอไรออน: ผู้ใหญ่สูง ~1.78 m ระยะ ~3.3 m ยืนหันหลังให้ผู้ชม มองจอโฮโลแกรม
  var orionObj = _buildOrion(mcBody);
  Cine.orionGroup = orionObj.group;
  Cine.orionArmL = orionObj.armL;
  Cine.orionArmR = orionObj.armR;
  Cine.orionForeR = orionObj.foreR;
  Cine.orionGroup.position.set(0.18, 0, -3.35);
  Cine.orionGroup.rotation.y = Math.PI; // หันหลังให้ผู้ชมที่อยู่ (0, 1.2, 0) มองไปทาง -z
  lab.add(Cine.orionGroup);

  if (qi() >= 1) {
    var ldGeo = new THREE.BufferGeometry();
    var ldPos = [];
    for (var li = 0; li < 90; li++) {
      ldPos.push(((li * 37) % 100) / 100 * 6 - 3, 0.6 + ((li * 23) % 100) / 100 * 2.6, -1.8 - ((li * 53) % 100) / 100 * 5.2);
    }
    ldGeo.setAttribute('position', new THREE.Float32BufferAttribute(ldPos, 3));
    Cine.labDust = new THREE.Points(ldGeo, new THREE.PointsMaterial({
      color: 0x8EF6FF, size: 0.06, map: dotTex(), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    lab.add(Cine.labDust);
  }

  // =========================================================================
  // 3. ช็อต SHADOW: ซากลานที่พังในความมืด + เงาคนผู้ใหญ่ (ห้ามเห็นหน้า/สัญลักษณ์)
  // =========================================================================
  var sh = new THREE.Group();
  G.add(sh);
  Cine.shots.shadow = sh;

  var shSky = new THREE.Mesh(
    new THREE.SphereGeometry(48, 24, 14),
    new THREE.MeshBasicMaterial({ map: _cineSkyTex(), side: THREE.BackSide, depthWrite: false })
  );
  shSky.renderOrder = -2;
  sh.add(shSky); Cine.shSky = shSky;

  var shGround = new THREE.Mesh(
    new THREE.CircleGeometry(28, 36),
    new THREE.MeshBasicMaterial({ color: 0x090818 })
  );
  shGround.rotation.x = -Math.PI / 2;
  shGround.position.set(0, 0, -4.5);
  sh.add(shGround); Cine.shGround = shGround;

  // ซากเสาและหินพังรอบลาน (ชั้นกลาง)
  var R = [];
  [[-2.8, -5.8, 1.3], [3.1, -6.2, 1.6], [-4.4, -8.5, 2.2], [4.6, -8.8, 1.9]].forEach(function (rk, idx) {
    part(R, new THREE.CylinderGeometry(0.28, 0.48, rk[2], 7), '#16132E', rk[0], rk[2] * 0.45, rk[1], 0.14 * (idx % 2 ? 1 : -1), idx * 0.7, 0.22);
  });
  sh.add(Cine.shRuins = new THREE.Mesh(mergeGeos(R), new THREE.MeshBasicMaterial({ color: 0x14112B })));

  // แสงย้อนหลังสีม่วงเรืองตัดกับเงาคนผู้ใหญ่ระยะ ~4 m
  Cine.shadowBackGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTex('rgba(168,95,255,0.78)', 'cineShadowPurple'),
    transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  Cine.shadowBackGlow.position.set(0, 1.65, -5.2);
  Cine.shadowBackGlow.scale.set(6.8, 6.2, 1);
  sh.add(Cine.shadowBackGlow);

  var shFig = _buildShadowFigure();
  Cine.shadowGroup = shFig.root;
  Cine.shadowCape = shFig.cape;
  Cine.shadowGroup.position.set(0, 0, -4.1); // ระยะ ~4.1 m ด้านหน้าผู้ชม
  sh.add(Cine.shadowGroup);

  // หมอกต่ำคลุมพื้น 2 ชั้น
  Cine.shadowMistLow = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 3.2),
    new THREE.MeshBasicMaterial({ map: _cineFogTex('rgba(145,85,255,0.25)', 'rgba(55,30,115,0.12)', 'shLow'), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  );
  Cine.shadowMistLow.position.set(0, 0.65, -3.5);
  sh.add(Cine.shadowMistLow);

  Cine.shadowMistMid = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 4.5),
    new THREE.MeshBasicMaterial({ map: _cineFogTex('rgba(0,229,255,0.14)', 'rgba(130,70,230,0.10)', 'shMid'), transparent: true, opacity: 0.36, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
  );
  Cine.shadowMistMid.position.set(0, 1.5, -6.2);
  sh.add(Cine.shadowMistMid);

  // เศษผลึกลอยนิ่งกลางอากาศรอบ ๆ
  Cine.shadowShards = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshBasicMaterial({ color: 0x9CF6FF, transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, depthWrite: false }),
    28
  );
  Cine.shadowShards.frustumCulled = false;
  Cine.shadowShardsBase = [];
  for (var ssi = 0; ssi < 28; ssi++) {
    var sAng = (ssi / 28) * Math.PI * 2;
    var sRad = 1.65 + (ssi % 4) * 0.72;
    var sxx = Math.sin(sAng) * sRad;
    if (Math.abs(sxx) < 0.6) sxx = sxx < 0 ? -0.6 - Math.abs(sxx) * 0.5 : 0.6 + sxx * 0.5;   // Claude: เว้นแนวลำตัวเงา
    Cine.shadowShardsBase.push({
      x: sxx,
      y: 0.65 + ((ssi * 13) % 10) * 0.24,
      z: -4.1 - Math.cos(sAng) * sRad * 0.65,
      phase: ssi * 0.65
    });
  }
  sh.add(Cine.shadowShards);

  if (qi() >= 1) {
    var sdGeo = new THREE.BufferGeometry();
    var sdPos = [];
    for (var sdi = 0; sdi < 80; sdi++) {
      sdPos.push(((sdi * 29) % 100) / 100 * 8 - 4, 0.3 + ((sdi * 41) % 100) / 100 * 3.0, -2.2 - ((sdi * 61) % 100) / 100 * 5.5);
    }
    sdGeo.setAttribute('position', new THREE.Float32BufferAttribute(sdPos, 3));
    Cine.shadowDust = new THREE.Points(sdGeo, new THREE.PointsMaterial({
      color: 0xD7A8FF, size: 0.07, map: dotTex(), transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    sh.add(Cine.shadowDust);
  }

  // =========================================================================
  // 4. ช็อต VORTEX: วังวนแสงมิติ + ซุ้มประตูหินโบราณ + หุ่นยนต์ตาดับ
  // =========================================================================
  var vx = new THREE.Group();
  G.add(vx);
  Cine.shots.vortex = vx;

  var vxBg = new THREE.Mesh(
    new THREE.SphereGeometry(45, 24, 14),
    new THREE.MeshBasicMaterial({ map: _cineSkyTex(), side: THREE.BackSide, depthWrite: false })
  );
  vxBg.renderOrder = -2;
  vx.add(vxBg); Cine.vxBg = vxBg;

  // วังวนแสงมิติหลายชั้น (ชั้นหลัง กลาง หน้า หมุนช้าในระนาบของมันเอง)
  Cine.vortexFar = new THREE.Mesh(
    new THREE.PlaneGeometry(13.5, 13.5),
    new THREE.MeshBasicMaterial({
      map: _cineVortexLayerTex('far', '#2B6CFF', '#FF4BB4', 6),
      transparent: true, opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending
    })
  );
  Cine.vortexFar.position.set(0, 1.55, -8.8);
  vx.add(Cine.vortexFar);

  Cine.vortexMid = new THREE.Mesh(
    new THREE.PlaneGeometry(10.2, 10.2),
    new THREE.MeshBasicMaterial({
      map: _cineVortexLayerTex('mid', '#00E5FF', '#FF4BB4', 5),
      transparent: true, opacity: 0.84, depthWrite: false, blending: THREE.AdditiveBlending
    })
  );
  Cine.vortexMid.position.set(0, 1.55, -7.2);
  vx.add(Cine.vortexMid);

  Cine.vortexNear = new THREE.Mesh(
    new THREE.PlaneGeometry(7.0, 7.0),
    new THREE.MeshBasicMaterial({
      map: _cineVortexLayerTex('near', '#9CF8FF', '#FF9AD8', 4),
      transparent: true, opacity: 0.68, depthWrite: false, blending: THREE.AdditiveBlending
    })
  );
  Cine.vortexNear.position.set(0, 1.55, -5.8);
  vx.add(Cine.vortexNear);

  // อนุภาคไหลเข้าศูนย์กลางวังวน (Points = 1 draw call)
  var stCount = 120;
  Cine.vortexStreamBase = new Float32Array(stCount * 3);
  var stCur = new Float32Array(stCount * 3);
  for (var vti = 0; vti < stCount; vti++) {
    var vAng = (vti / stCount) * Math.PI * 2 + (vti % 5) * 0.3;
    var vRad = 1.4 + (vti % 8) * 0.62;
    var px = Math.cos(vAng) * vRad;
    var py = 1.55 + Math.sin(vAng) * vRad;
    var pz = -7.2 + ((vti % 7) - 3) * 0.35;
    Cine.vortexStreamBase[vti * 3] = px;
    Cine.vortexStreamBase[vti * 3 + 1] = py;
    Cine.vortexStreamBase[vti * 3 + 2] = pz;
    stCur[vti * 3] = px;
    stCur[vti * 3 + 1] = py;
    stCur[vti * 3 + 2] = pz;
  }
  var stGeo = new THREE.BufferGeometry();
  stGeo.setAttribute('position', new THREE.BufferAttribute(stCur, 3));
  Cine.vortexStream = new THREE.Points(stGeo, new THREE.PointsMaterial({
    color: 0xC8FAFF, size: 0.14, map: dotTex(), transparent: true, opacity: 0.78, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  vx.add(Cine.vortexStream);

  // ซุ้มประตูหินโบราณ + หุ่นยนต์ตัวเล็กตาดับ (ลอยหมุนคว้างช้า ๆ จากใกล้ ~2.5 m เข้าหาศูนย์กลาง)
  Cine.gatePivot = new THREE.Group();
  Cine.gatePivot.add(_buildVortexGate());
  Cine.gatePivot.position.set(-0.42, 1.42, -2.55);
  vx.add(Cine.gatePivot);

  Cine.botPivot = new THREE.Group();
  Cine.botPivot.add(_buildDeadBot());
  Cine.botPivot.position.set(0.48, 1.15, -2.35);
  Cine.botPivot.scale.setScalar(1.85);
  vx.add(Cine.botPivot);

  // แสงศูนย์กลางสว่างขึ้นเกือบขาวตอนท้าย (k > 0.85)
  Cine.vortexFlash = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 10),
    new THREE.MeshBasicMaterial({ color: 0xF5FEFF, transparent: true, opacity: 0.0, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  Cine.vortexFlash.position.set(0, 1.5, -4.5);
  vx.add(Cine.vortexFlash);

  buildCineBackdrops();
  return G;
}

// ---------- ตัวแปรชั่วคราวสำหรับอัปเดตทุกเฟรม (ไม่สร้างอ็อบเจกต์ใหม่ใน loop) ----------
var _cm = new THREE.Matrix4();
var _cq = new THREE.Quaternion();
var _cs = new THREE.Vector3(1, 1, 1);
var _cp = new THREE.Vector3();
var _ce = new THREE.Euler();

function _smooth01(x) {
  var c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

// ---------- ฟังก์ชันหลัก: updateCinematic(t, dt, shot, k) ----------
function updateCinematic(t, dt, shot, k) {
  if (!Cine.group || shot === 'title') return;
  cineBackdropFor(shot);
  if (shot === 'core-calm' || shot === 'core-shatter') cineTrailerCore(t, shot, k);

  var CZ = Cine.coreCenter.z;

  if (shot === 'core-calm' || shot === 'core-shatter') {
    var isShatter = (shot === 'core-shatter');
    var tension = isShatter ? _smooth01(Math.min(1, k / 0.32)) : 0;
    var burstRaw = isShatter ? Math.max(0, (k - 0.3) / 0.7) : 0;
    var burstEase = 1 - Math.pow(1 - Math.min(1, burstRaw), 3);

    // ผลึกสมดุล 100 ชิ้นลอยวน หรือสั่นตึงเครียดแล้วแตกพุ่งกระจาย
    var orbitSpeed = isShatter ? (0.14 * (1 - burstEase * 0.85)) : 0.14;
    var jitterAmp = isShatter ? (0.045 * tension * (1 - burstEase * 0.7)) : 0.012;

    for (var i = 0; i < 100; i++) {
      var b = Cine.ringBase[i];
      var ang = b.a + t * orbitSpeed + (isShatter ? Math.sin(t * 9 + i) * 0.025 * tension : 0);
      var bobY = b.y + Math.sin(t * 1.4 + i * 0.35) * 0.06 * (1 - burstEase * 0.5);
      var jx = Math.sin(t * 16 + i * 2.1) * jitterAmp;
      var jy = Math.cos(t * 14 + i * 1.7) * jitterAmp;

      _cp.set(
        Math.cos(ang) * b.r + jx,
        bobY + jy,
        CZ + Math.sin(ang) * b.r
      );

      if (burstEase > 0) {
        _cp.addScaledVector(b.out, burstEase);
        // เศษประกายค่อย ๆ ร่วงลงเล็กน้อยช่วงท้าย
        _cp.y -= Math.max(0, burstRaw - 0.45) * 1.65 * ((i % 5) * 0.25 + 0.35);
      }

      _ce.set(
        t * 0.65 + b.spin * (0.2 + burstEase * 2.2),
        t * 1.05 + b.spin,
        burstEase * 0.6 * ((i % 2 === 0) ? 1 : -1)
      );
      _cq.setFromEuler(_ce);
      _cs.setScalar(1 - burstEase * 0.22);
      _cm.compose(_cp, _cq, _cs);
      Cine.ring.setMatrixAt(i, _cm);

      // อัปเดตตำแหน่งเส้นแสงตามหลังผลึก
      Cine.trailPos[i * 3] = _cp.x - b.out.x * 0.14 * burstEase;
      Cine.trailPos[i * 3 + 1] = _cp.y - b.out.y * 0.14 * burstEase;
      Cine.trailPos[i * 3 + 2] = _cp.z - b.out.z * 0.14 * burstEase;
    }
    Cine.ring.instanceMatrix.needsUpdate = true;
    Cine.trailPoints.geometry.attributes.position.needsUpdate = true;
    Cine.trailPoints.material.opacity = burstRaw > 0 ? Math.sin(Math.min(1, burstRaw * 1.25) * Math.PI) * 0.72 : 0;

    // ยอดหอแกนดาว รอยร้าว และหน้าต่างเมืองดับเป็นระลอก
    var fadeOut = isShatter ? _smooth01(Math.min(1, burstRaw * 1.35)) : 0;
    Cine.towerBeacon.material.opacity = (0.85 + Math.sin(t * 2.0) * 0.08) * (1 - fadeOut * 0.92);
    Cine.towerBeacon.scale.setScalar((8.5 + Math.sin(t * 2.0) * 0.35) * (1 - fadeOut * 0.55));
    if (Cine.towerCrack) {
      Cine.towerCrack.material.opacity = isShatter ? Math.min(0.88, tension * 0.4 + burstRaw * 0.85) : 0;
    }
    // Claude: ทำให้ core-shatter ต่างจาก core-calm ตั้งแต่วินาทีแรก (ฟ้าแดงเข้ม → มืด, พื้นแดง, ยอดคริสตัลดับ)
    var doom = isShatter ? Math.max(0.42 + tension * 0.2, fadeOut) : 0;   // บรรยากาศเปลี่ยนทันทีตั้งแต่ต้นช็อต
    Cine.coreSky.material.color.setRGB(1 - doom * 0.3, Math.max(0.12, 1 - doom * 1.05), Math.max(0.15, 1 - doom * 0.95));
    Cine.plazaFloor.material.color.setRGB(1, 1 - doom * 0.55, 1 - doom * 0.5);
    Cine.planetBody.material.color.setRGB(1 - doom * 0.6, 1 - doom * 0.7, 1 - doom * 0.6);
    Cine.planetRing.material.opacity = 0.58 * (1 - doom * 0.8);
    Cine.topCrystal.material.color.setRGB(0.62 + (1 - doom) * 0.38 - doom * 0.2, 0.96 - doom * 0.62, 1 - doom * 0.5);
    Cine.towerRings[0].material.opacity = 0.72 * (1 - doom * 0.9);
    Cine.towerRings[1].material.opacity = 0.62 * (1 - doom * 0.9);
    Cine.windows.material.opacity = 0.92 * (1 - Math.max(0.3 + tension * 0.2, fadeOut) * 0.92);
    Cine.coreMist.material.opacity = 0.42 * (1 - fadeOut * 0.72);

    // ไฟเตือนสีแดงหมุนวาบช้า ๆ นุ่ม ๆ (ไม่กะพริบถี่แรง)
    var slowPulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    var alarmStrength = isShatter ? ((0.35 + tension * 0.65) * 0.16 * slowPulse + burstRaw * 0.08 * slowPulse * (1 - fadeOut * 0.6)) : 0;
    Cine.alarmCone.material.opacity = alarmStrength * 0.35;   // Claude: เบาลงให้เป็นแสงเรือง ไม่ทึบ
    Cine.alarmCone.rotation.y = t * 0.55;
    Cine.alarmRing.material.opacity = alarmStrength * 1.15;
    Cine.shatterFlash.material.opacity = isShatter && burstRaw > 0.02 && burstRaw < 0.35
      ? Math.sin((burstRaw / 0.35) * Math.PI) * 0.22
      : 0;

    if (Cine.drones) {
      for (var di = 0; di < Cine.dronesBase.length; di++) {
        var db = Cine.dronesBase[di];
        var dx = db.baseX + Math.sin(t * db.speed + db.phase) * 3.2;
        var dy = db.y + Math.cos(t * 0.9 + db.phase) * 0.18;
        _cp.set(dx, dy, db.z);
        _ce.set(0, Math.cos(t * db.speed + db.phase) * 0.25, 0);
        _cq.setFromEuler(_ce);
        _cs.setScalar(1 - fadeOut * 0.5);
        _cm.compose(_cp, _cq, _cs);
        Cine.drones.setMatrixAt(di, _cm);
      }
      Cine.drones.instanceMatrix.needsUpdate = true;
    }
  } else if (shot === 'lab') {
    // ดร.โอไรออน: หายใจนุ่ม ๆ + ยกแขนขวาแตะ/ชี้จอโฮโลแกรมอย่างเป็นธรรมชาติ
    var breath = Math.sin(t * 1.8) * 0.012;
    Cine.orionGroup.position.y = breath;
    Cine.orionArmL.rotation.x = Math.sin(t * 1.4) * 0.03;

    var reachWave = 0.5 + 0.5 * Math.sin(t * 1.15);
    Cine.orionArmR.rotation.x = -0.35 - reachWave * 0.42;
    Cine.orionArmR.rotation.z = 0.12 - reachWave * 0.08;
    Cine.orionForeR.rotation.x = -0.45 - reachWave * 0.35;

    Cine.labHoloMain.material.opacity = 0.82 + Math.sin(t * 2.2) * 0.08;
    Cine.labHoloSideL.material.opacity = 0.72 + Math.cos(t * 1.9) * 0.07;
    Cine.labHoloSideR.material.opacity = 0.72 + Math.sin(t * 2.1 + 1.0) * 0.07;
    if (Cine.labHoloRing) {
      Cine.labHoloRing.rotation.z = t * 0.35;
    }
  } else if (shot === 'shadow') {
    // เงาคนผู้ใหญ่ยืนนิ่ง + ผ้าคลุม/เสื้อโค้ตพลิ้วเบา ๆ + เศษผลึกลอยนิ่งรอบ ๆ
    Cine.shadowCape.rotation.x = 0.06 + Math.sin(t * 1.5) * 0.035;
    Cine.shadowCape.rotation.z = Math.cos(t * 1.1) * 0.025;
    Cine.shadowBackGlow.material.opacity = 0.80 + Math.sin(t * 1.3) * 0.08;
    Cine.shadowMistLow.position.x = Math.sin(t * 0.35) * 0.35;
    Cine.shadowMistMid.position.x = -Math.cos(t * 0.28) * 0.45;

    for (var si = 0; si < Cine.shadowShardsBase.length; si++) {
      var sb = Cine.shadowShardsBase[si];
      _cp.set(
        sb.x + Math.sin(t * 0.8 + sb.phase) * 0.04,
        sb.y + Math.cos(t * 1.1 + sb.phase) * 0.05,
        sb.z
      );
      _ce.set(t * 0.35 + sb.phase, t * 0.5 + sb.phase, sb.phase * 0.4);
      _cq.setFromEuler(_ce);
      _cs.setScalar(1);
      _cm.compose(_cp, _cq, _cs);
      Cine.shadowShards.setMatrixAt(si, _cm);
    }
    Cine.shadowShards.instanceMatrix.needsUpdate = true;
  } else if (shot === 'vortex') {
    // วังวนหลายชั้นหมุนช้าในระนาบของมันเอง
    Cine.vortexFar.rotation.z = -t * 0.22;
    Cine.vortexMid.rotation.z = t * 0.34;
    Cine.vortexNear.rotation.z = -t * 0.48;

    // อนุภาคไหลเข้าสู่ศูนย์กลางวังวน (0, 1.55, -7.2)
    var posAttr = Cine.vortexStream.geometry.attributes.position;
    var flowPhase = (t * 0.38) % 1;
    for (var vi = 0; vi < posAttr.count; vi++) {
      var bx = Cine.vortexStreamBase[vi * 3];
      var by = Cine.vortexStreamBase[vi * 3 + 1];
      var bz = Cine.vortexStreamBase[vi * 3 + 2];
      var pull = 1 - ((flowPhase + vi * 0.017) % 1) * 0.82;
      var swirl = (1 - pull) * 2.2;
      var dx = bx - 0;
      var dy = by - 1.55;
      var cosS = Math.cos(swirl), sinS = Math.sin(swirl);
      posAttr.setXYZ(
        vi,
        (dx * cosS - dy * sinS) * pull,
        1.55 + (dx * sinS + dy * cosS) * pull,
        bz * 0.5 - 3.6 * (1 - pull)
      );
    }
    posAttr.needsUpdate = true;

    // ซุ้มประตูหินโบราณและหุ่นยนต์ตัวเล็กตาดับ ลอยหมุนคว้างจากใกล้ (~2.5 m) เข้าหาศูนย์กลางวังวน
    var pEase = _smooth01(k);
    var scaleFactor = Math.max(0.03, 1 - pEase * 0.92);

    Cine.gatePivot.position.set(
      -0.42 * (1 - pEase),
      1.42 + (1.55 - 1.42) * pEase + Math.sin(t * 1.8) * 0.04 * (1 - pEase),
      -2.55 + (-7.2 - (-2.55)) * pEase
    );
    Cine.gatePivot.rotation.set(0.18 * (1 - pEase), 0.35 + pEase * 1.4, pEase * 0.95);
    Cine.gatePivot.scale.setScalar(scaleFactor);

    Cine.botPivot.position.set(
      0.48 * (1 - pEase),
      1.15 + (1.55 - 1.15) * pEase + Math.cos(t * 2.1) * 0.04 * (1 - pEase),
      -2.35 + (-7.2 - (-2.35)) * pEase
    );
    Cine.botPivot.rotation.set(pEase * 2.1, pEase * 3.2, -pEase * 0.7);
    Cine.botPivot.scale.setScalar(1.85 * scaleFactor);

    // แสงศูนย์กลางสว่างขึ้นเกือบขาวตอนท้าย (k > 0.85)
    var tailFlash = k > 0.85 ? _smooth01((k - 0.85) / 0.15) : 0;
    Cine.vortexFlash.material.opacity = tailFlash * 0.95;
  }
}

// ======================================================================================
// ฉากหลังภาพวาด (Claude เพิ่ม v2.3.0) — ภาพจาก ChatGPT วางบนจอโค้งด้านหลัง ของ 3 มิติที่ขยับได้อยู่ด้านหน้า
// ไฟล์: assets/cine/bg1.jpg … bg6.jpg (1536×1024) · ถ้าโหลดภาพไม่ได้ ช็อตนั้นใช้ฉาก 3 มิติเดิมทั้งหมด
// ======================================================================================
var CINE_BG = {
  // ชื่อ: [ไฟล์, ช็อต(Group), รัศมีจอโค้ง (m), สัดส่วนแนวขอบฟ้าจากด้านบนของภาพ (ให้อยู่ระดับสายตา)]
  calm:    ['tr_core.webp', 'core', 28, 0.40],    // ภาพเดียวกับตัวอย่าง (trailer): วงผลึก 100 ชิ้นเหนือเมืองลอยฟ้า
  lab:     ['bg2', 'lab',     6.5, 0.60],
  shatter: ['tr_red.webp',  'core', 28, 0.55],    // ตัวอย่าง: ฟ้าแดงหลังผลึกแตก
  shdark:  ['tr_dark.webp', 'core', 27.5, 0.55],  // ตัวอย่าง: เมืองมืดลง (ค่อย ๆ ซ้อนทับช่วงท้าย)
  dark:    ['bg4', 'shadow', 20, 0.62],
  vortex:  ['bg5', 'vortex', 25, 0.40],
  earth:   ['bg6', 'title',  14, 0.66]
};
// 3 มิติที่ภาพวาดมาแทน (ซ่อนเมื่อภาพของช็อตนั้นโหลดสำเร็จ)
var CINE_BG_REPLACES = {
  calm:   function () { return [Cine.coreSky, Cine.coreStars, Cine.plazaFloor, Cine.cityMesh, Cine.windows, Cine.planetGroup, Cine.drones, Cine.towerGroup, Cine.coreMist, Cine.alarmCone, Cine.alarmRing]; },
  lab:    function () { return [Cine.labShell, Cine.labFloor, Cine.labWin, Cine.labProps, Cine.labTube]; },
  dark:   function () { return [Cine.shSky, Cine.shGround, Cine.shRuins]; },
  vortex: function () { return [Cine.vxBg, Cine.vortexFar, Cine.vortexMid]; }
};
Cine.bg = {};
function buildCineBackdrops() {
  // ทรงกลมมืดด้านหลังสุด: หันศีรษะเกินขอบภาพในแว่นจะเห็นเป็นอวกาศมืดกลืนกับขอบภาพ
  var back = new THREE.Mesh(new THREE.SphereGeometry(50, 16, 10), new THREE.MeshBasicMaterial({ color: 0x090718, side: THREE.BackSide, depthWrite: false }));
  back.renderOrder = -3; Cine.group.add(back);
  if (!Cine.shots.title) { Cine.shots.title = new THREE.Group(); Cine.group.add(Cine.shots.title); }
  var loader = new THREE.TextureLoader(), SPAN = Math.PI * 2 / 3;   // จอโค้งกว้าง 120°
  Object.keys(CINE_BG).forEach(function (key) {
    var d = CINE_BG[key], R = d[2], h = R * SPAN / 1.5;
    var geo = new THREE.CylinderGeometry(R, R, h, 48, 1, true, Math.PI - SPAN / 2, SPAN);
    var mat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, depthWrite: false, transparent: true, opacity: 0 });
    var m = new THREE.Mesh(geo, mat);
    m.position.y = 1.2 + (d[3] - 0.5) * h;   // แนวขอบฟ้าในภาพตรงระดับสายตาผู้ชม
    m.renderOrder = -2; m.visible = false;
    Cine.shots[d[1]].add(m); Cine.bg[key] = m;
    loader.load('assets/cine/' + (d[0].indexOf('.') > 0 ? d[0] : d[0] + '.jpg'), function (tex) {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping; tex.repeat.x = -1;   // มองจากด้านในจอโค้ง ภาพจะกลับด้าน จึงพลิกกลับ
      tex.anisotropy = 4;
      mat.map = tex; mat.opacity = 1; mat.needsUpdate = true; m.visible = true; m.userData.ok = true;
      var rep = CINE_BG_REPLACES[key];
      if (rep) rep().forEach(function (o) { if (o) { o.visible = false; o.userData.bgHidden = true; } });
      if (key === 'vortex' && Cine.vortexNear) Cine.vortexNear.material.opacity = 0.35;   // เหลือชั้นหน้าไว้ให้วังวนขยับ
    });
  });
}
// เลือกภาพของช็อต core ตามจังหวะ (ยามสงบ / ผลึกแตก) — เรียกจาก updateCinematic ผ่าน cineBackdropFor
function cineBackdropFor(shot) {
  if (Cine.bg.calm && Cine.bg.calm.userData.ok) Cine.bg.calm.visible = shot === 'core-calm';
  if (Cine.bg.shatter && Cine.bg.shatter.userData.ok) Cine.bg.shatter.visible = shot === 'core-shatter';
  if (Cine.bg.shdark && Cine.bg.shdark.userData.ok) Cine.bg.shdark.visible = shot === 'core-shatter';
}
// ===== ช่วงดาวร้อยละ / คืนผลึกแตก แบบเดียวกับตัวอย่าง (trailer) =====
// ภาพเต็มจอซูมช้า ๆ (Ken Burns) + ประกายบนวงผลึกในภาพ · ผลึกแตก: ภาพเดิมสั่นแดง → แสงวาบ → ฟ้าแดง → ค่อย ๆ มืดลง
var CINE_TR = { SPAN: Math.PI * 2 / 3, ring: { cx: 0.5, cy: 0.105, rx: 0.205, ry: 0.035 }, spark: null };
function _cineKB(m, s, ox, oy) {                                      // ซูมภาพรอบจุด (ox, oy) ของภาพ · s = 1 คือเต็มภาพ
  var tx = m && m.material.map; if (!tx) return;
  tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
  var gy = 1 - oy;
  tx.repeat.set(-1 / s, 1 / s); tx.offset.set(ox * (1 - 1 / s) + 1 / s, gy * (1 - 1 / s));
}
function _cineImgToWorld(m, key, u, v, s, ox, oy, out) {              // ตำแหน่งบนภาพ (ภายใต้การซูม) → จุดบนจอโค้ง
  var d = CINE_BG[key], R = d[2] * 0.97, h = d[2] * CINE_TR.SPAN / 1.5;
  var ug = 1 - (ox + (u - ox) * s), vg = (1 - oy) + ((1 - v) - (1 - oy)) * s;
  var th = Math.PI - CINE_TR.SPAN / 2 + ug * CINE_TR.SPAN;
  out.set(R * Math.sin(th), m.position.y + (vg - 0.5) * h, R * Math.cos(th));
}
function _cineSparks() {
  if (CINE_TR.spark || !Cine.shots.core || typeof dotTex !== 'function') return CINE_TR.spark;
  var g = new THREE.Group(), L = [];
  for (var i = 0; i < 46; i++) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: i % 3 ? '#9FF6FF' : '#FFF3C4', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.renderOrder = -1; g.add(sp); L.push({ s: sp, a: i / 46 * Math.PI * 2, ph: Math.random() * 6.28, sp: 1.5 + Math.random() * 2.5 });
  }
  var top = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex(), color: '#E8FDFF', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  top.renderOrder = -1; g.add(top);
  Cine.shots.core.add(g); CINE_TR.spark = { g: g, L: L, top: top };
  return CINE_TR.spark;
}
var _cineTV = null;
function cineTrailerCore(t, shot, k) {
  var calm = Cine.bg.calm, red = Cine.bg.shatter, dk = Cine.bg.shdark;
  if (!calm || !calm.userData.ok) return;                             // ภาพยังไม่มา → ใช้ฉาก 3 มิติเดิม
  _cineTV = _cineTV || new THREE.Vector3();
  var isSh = shot === 'core-shatter', burst = isSh ? Math.max(0, (k - 0.3) / 0.7) : 0, boom = isSh && k >= 0.3;
  var sc = isSh ? 1.12 + Math.min(1, k / 0.3) * 0.05 : 1 + k * 0.12;    // ช่วงสงบซูมเข้าช้า ๆ · ก่อนแตกซูมต่ออีกนิด
  var ten = isSh ? Math.min(1, k / 0.12) : 0, shake = isSh && !boom ? Math.sin(t * 38) * 0.003 * ten : 0;   // ตึงเครียดเร็ว ให้เห็นว่าไม่ใช่ยามสงบ
  calm.visible = !boom; _cineKB(calm, sc, 0.5 + shake, 0.2);
  calm.material.color.setRGB(1, 1 - 0.55 * ten * (0.65 + 0.35 * Math.sin(t * 6)), 1 - 0.5 * ten);
  if (red && red.userData.ok) { red.visible = boom; _cineKB(red, 1.12 - burst * 0.12, 0.5, 0.4); }
  if (dk && dk.userData.ok) {
    var dop = boom ? Math.max(0, Math.min(1, (burst - 0.45) / 0.4)) : 0;
    dk.visible = dop > 0; dk.material.opacity = dop; _cineKB(dk, 1 + burst * 0.08, 0.5, 0.55);
  }
  if (Cine.towerGroup) Cine.towerGroup.visible = false;
  if (Cine.ring) Cine.ring.visible = boom;                            // ผลึก 3 มิติพุ่งออกมาตอนแตกเท่านั้น
  if (Cine.trailPoints) Cine.trailPoints.visible = boom;
  var S = _cineSparks(); if (!S) return;
  S.g.visible = !boom;
  var R = CINE_TR.ring, fade = 1 - ten * 0.6;
  S.L.forEach(function (o, i) {
    var a = o.a + t * 0.05, u = R.cx + Math.cos(a) * R.rx, v = R.cy + Math.sin(a) * R.ry;
    _cineImgToWorld(calm, 'calm', u, v, sc, 0.5 + shake, 0.2, o.s.position);
    var tw = Math.max(0, Math.sin(t * o.sp + o.ph)); o.s.material.opacity = tw * tw * 0.85 * fade;
    o.s.scale.setScalar(0.35 + tw * 0.55);
  });
  _cineImgToWorld(calm, 'calm', 0.5, 0.06, sc, 0.5 + shake, 0.2, S.top.position);   // ผลึกใหญ่ตรงกลาง
  S.top.material.opacity = (0.55 + Math.sin(t * 2.2) * 0.2) * fade; S.top.scale.setScalar(4.2 + Math.sin(t * 2.2) * 0.4);
}
