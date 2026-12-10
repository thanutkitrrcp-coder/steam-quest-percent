/* STEAM QUEST EP01 · scene-room.js — ห้องเก็บของโรงเรียนประถมไทย + ซุ้มประตูมิติโบราณ
 * ผู้ดูแลด้านภาพ: Gemini · ดูข้อตกลงใน DESIGN_BRIEF.md หัวข้อ "ฉากห้องเก็บของ"
 * งบ: 11 draw calls (ต่ำกว่าเพดาน 14 calls) · ขอบในซุ้มประตูห่างศูนย์กลาง PORTAL > 1.25 m
 */
'use strict';

var Room = { group: null, gateGlow: null, energy: null, sunbeams: null, dust: null, board: null, redraw: null, floatMesh: null, floatMeta: [] };

function buildRoom(o) {
  var G = new THREE.Group(); o.add(G); Room.group = G;
  var W = 7, H = 3.2, Z0 = -2.45, Z1 = 2.6, D = Z1 - Z0, ZC = (Z0 + Z1) / 2;

  // ----- 1. ผนัง / เพดาน / พื้น (4 เมช = 4 Draw Calls) -----
  var wallWinTex = canvasTex('plWallWin20', 512, 512, function (c, w, h) {
    var wg = c.createLinearGradient(0, 0, 0, h * 0.68);
    wg.addColorStop(0, '#DFCEAA'); wg.addColorStop(0.35, '#EFE4C6'); wg.addColorStop(1, '#DFD2B0');
    c.fillStyle = wg; c.fillRect(0, 0, w, h);
    for (var i = 0; i < 280; i++) {
      c.fillStyle = 'rgba(115,92,62,' + (Math.random() * 0.042) + ')';
      c.fillRect(Math.random() * w, Math.random() * h * 0.68, 2 + Math.random() * 8, 2 + Math.random() * 8);
    }
    for (var j = 0; j < 3; j++) {
      var wx = 44 + j * 150, wy = 22, ww = 124, wh = 68;
      var sg = c.createLinearGradient(wx, wy, wx, wy + wh);
      sg.addColorStop(0, '#FFFDF0'); sg.addColorStop(1, '#FCE3A2');
      c.fillStyle = sg; c.fillRect(wx, wy, ww, wh);
      c.strokeStyle = '#7E6446'; c.lineWidth = 5; c.strokeRect(wx, wy, ww, wh);
      c.lineWidth = 2.5; c.beginPath(); c.moveTo(wx + ww * 0.5, wy); c.lineTo(wx + ww * 0.5, wy + wh); c.stroke();
    }
    var dado = h * (1 - 1.05 / H);
    c.fillStyle = '#4B7255'; c.fillRect(0, dado, w, h - dado);
    c.fillStyle = '#314D39'; c.fillRect(0, dado - 6, w, 8);
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, h - 14, w, 14);
  });

  var wallPlainTex = canvasTex('plWallPlain20', 512, 512, function (c, w, h) {
    var wg = c.createLinearGradient(0, 0, 0, h * 0.68);
    wg.addColorStop(0, '#DFCEAA'); wg.addColorStop(0.35, '#EDE1C2'); wg.addColorStop(1, '#DDD0AE');
    c.fillStyle = wg; c.fillRect(0, 0, w, h);
    for (var i = 0; i < 240; i++) {
      c.fillStyle = 'rgba(115,92,62,' + (Math.random() * 0.04) + ')';
      c.fillRect(Math.random() * w, Math.random() * h * 0.68, 2 + Math.random() * 8, 2 + Math.random() * 8);
    }
    var dado = h * (1 - 1.05 / H);
    c.fillStyle = '#4B7255'; c.fillRect(0, dado, w, h - dado);
    c.fillStyle = '#314D39'; c.fillRect(0, dado - 6, w, 8);
    c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(0, h - 14, w, 14);
    var sun = c.createLinearGradient(0, 40, w * 0.7, h * 0.85);
    sun.addColorStop(0, 'rgba(255,244,200,0.24)'); sun.addColorStop(0.55, 'rgba(255,236,178,0.10)'); sun.addColorStop(1, 'rgba(255,230,160,0)');
    c.fillStyle = sun;
    c.beginPath(); c.moveTo(w * 0.12, 80); c.lineTo(w * 0.62, 80); c.lineTo(w * 0.88, h * 0.82); c.lineTo(w * 0.34, h * 0.82); c.closePath(); c.fill();
  });

  var ceilTex = canvasTex('plCeil20', 256, 256, function (c, w, h) {
    c.fillStyle = '#D5CCB6'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(92,80,62,0.22)'; c.lineWidth = 2;
    for (var x = 0; x <= w; x += 64) {
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
      c.beginPath(); c.moveTo(0, x); c.lineTo(w, x); c.stroke();
    }
  });

  var floorTex = canvasTex('plFloor20', 256, 256, function (c, w, h) {
    for (var y = 0; y < 4; y++) {
      for (var x = 0; x < 4; x++) {
        c.fillStyle = (x + y) % 2 ? '#B8AC94' : '#C9BFA8';
        c.fillRect(x * 64, y * 64, 64, 64);
        c.fillStyle = 'rgba(0,0,0,0.04)';
        c.fillRect(x * 64 + Math.random() * 34, y * 64 + Math.random() * 34, 16, 12);
      }
    }
    c.strokeStyle = 'rgba(70,58,44,0.32)'; c.lineWidth = 2;
    for (var k = 0; k <= w; k += 64) {
      c.beginPath(); c.moveTo(k, 0); c.lineTo(k, h); c.stroke();
      c.beginPath(); c.moveTo(0, k); c.lineTo(w, k); c.stroke();
    }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(W / 1.2, D / 1.2);
  ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping; ceilTex.repeat.set(W / 1.2, D / 1.2);

  var winWalls = [
    { geo: new THREE.PlaneGeometry(W, H), m: mtx(0, H / 2, Z0, 0) },
    { geo: new THREE.PlaneGeometry(D, H), m: mtx(-W / 2, H / 2, ZC, Math.PI / 2) }
  ];
  var plainWalls = [
    { geo: new THREE.PlaneGeometry(D, H), m: mtx(W / 2, H / 2, ZC, -Math.PI / 2) },
    { geo: new THREE.PlaneGeometry(W, H), m: mtx(0, H / 2, Z1, Math.PI) }
  ];
  G.add(new THREE.Mesh(mergeGeos(winWalls), new THREE.MeshBasicMaterial({ map: wallWinTex })));
  G.add(new THREE.Mesh(mergeGeos(plainWalls), new THREE.MeshBasicMaterial({ map: wallPlainTex })));

  var floorM = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: floorTex }));
  floorM.rotation.x = -Math.PI / 2; floorM.position.set(0, 0, ZC); G.add(floorM);

  var ceilM = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: ceilTex }));
  ceilM.rotation.x = Math.PI / 2; ceilM.position.set(0, H, ZC); G.add(ceilM);

  // ----- 2. ของประกอบฉากในห้องเก็บของ + ซุ้มประตูหินโบราณสลักลาย % (รวม 1 Draw Call) -----
  var P = [], B = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };
  var steel = '#646F80', card = '#B48656', card2 = '#9E7144', wood = '#845432', dark = '#363B46';

  [[-3.1, -1.3], [-3.1, 0.2]].forEach(function (s) {
    [[-0.35, -0.6], [-0.35, 0.6], [0.25, -0.6], [0.25, 0.6]].forEach(function (p) {
      P.push({ geo: B(0.04, 2.05, 0.04), m: mtx(s[0] + p[0], 1.025, s[1] + p[1]), color: steel });
    });
    [0.15, 0.7, 1.25, 1.8].forEach(function (y) {
      P.push({ geo: B(0.66, 0.03, 1.26), m: mtx(s[0] - 0.05, y, s[1]), color: steel });
    });
    [0.15, 0.7, 1.25].forEach(function (y, k) {
      for (var i = 0; i < 3; i++) if ((i + k) % 3 !== 2 || k === 0) {
        var bh = 0.22 + ((i * 7 + k * 3) % 4) * 0.05;
        P.push({ geo: B(0.42, bh, 0.34), m: mtx(s[0] - 0.05, y + 0.015 + bh / 2, s[1] - 0.4 + i * 0.4, (i - 1) * 0.08), color: (i + k) % 2 ? card : card2 });
      }
    });
  });
  P.push({ geo: B(0.48, 0.36, 0.44), m: mtx(-3.12, 1.99, -1.55, 0.08), color: card });
  P.push({ geo: B(0.42, 0.30, 0.38), m: mtx(-3.10, 1.96, -1.02, -0.10), color: card2 });

  [[2.6, 0.25, -1.9, 0.6, 0.5, 0.5, 0.1], [2.55, 0.73, -1.95, 0.5, 0.46, 0.45, -0.15],
   [2.0, 0.2, -2.1, 0.5, 0.4, 0.42, 0.25], [2.95, 0.22, -1.25, 0.44, 0.44, 0.44, 0]].forEach(function (b) {
    P.push({ geo: B(b[3], b[4], b[5]), m: mtx(b[0], b[1], b[2], b[6]), color: card });
    P.push({ geo: B(b[3] + 0.005, 0.01, 0.07), m: mtx(b[0], b[1] + b[4] / 2, b[2], b[6]), color: '#D8C08A' });
  });

  [[2.45, 0, -0.35, 0.2], [2.50, 0.74, -0.40, -0.1]].forEach(function (d, k) {
    var base = mtx(d[0], d[1], d[2], d[3]);
    var top = new THREE.Matrix4().makeTranslation(0, k ? 0.04 : 0.72, 0);
    if (k) top.multiply(new THREE.Matrix4().makeRotationZ(Math.PI));
    P.push({ geo: B(0.6, 0.03, 0.42), m: base.clone().multiply(top), color: wood });
    [[-0.27, -0.18], [0.27, -0.18], [-0.27, 0.18], [0.27, 0.18]].forEach(function (l) {
      P.push({ geo: B(0.025, 0.72, 0.025), m: base.clone().multiply(new THREE.Matrix4().makeTranslation(l[0], k ? 0.4 : 0.36, l[1])), color: dark });
    });
  });
  [[2.85, 0.55, -0.45], [2.80, 1.35, 0.3]].forEach(function (c) {
    var base = mtx(c[0], 0, c[1], c[2]);
    var add = function (geo, x, y, z, col) { P.push({ geo: geo, m: base.clone().multiply(new THREE.Matrix4().makeTranslation(x, y, z)), color: col }); };
    add(B(0.38, 0.025, 0.36), 0, 0.42, 0, wood); add(B(0.38, 0.32, 0.025), 0, 0.62, -0.17, wood);
    [[-0.17, -0.16], [0.17, -0.16], [-0.17, 0.16], [0.17, 0.16]].forEach(function (l) { add(B(0.022, 0.42, 0.022), l[0], 0.21, l[1], dark); });
  });

  P.push({ geo: B(0.4, 0.4, 0.4), m: mtx(-2.4, 0.2, -2.02, 0.28), color: card2 });
  P.push({ geo: new THREE.CylinderGeometry(0.07, 0.09, 0.04, 12), m: mtx(-2.4, 0.42, -2.02), color: '#B0893A' });
  P.push({ geo: new THREE.CylinderGeometry(0.01, 0.01, 0.12, 6), m: mtx(-2.4, 0.48, -2.02), color: '#B0893A' });
  P.push({ geo: new THREE.SphereGeometry(0.13, 14, 10), m: mtx(-2.4, 0.66, -2.02, 0, 0.4), color: '#3A8BC8' });
  P.push({ geo: new THREE.TorusGeometry(0.15, 0.008, 4, 20, Math.PI), m: mtx(-2.4, 0.66, -2.02, Math.PI / 2, 0.4), color: '#B0893A' });
  [[-1.88, -2.06], [-1.64, -2.16]].forEach(function (c) {
    P.push({ geo: new THREE.ConeGeometry(0.10, 0.32, 10), m: mtx(c[0], 0.16, c[1]), color: '#FF7020' });
    P.push({ geo: new THREE.CylinderGeometry(0.068, 0.078, 0.045, 10), m: mtx(c[0], 0.15, c[1]), color: '#FFFFFF' });
  });
  P.push({ geo: new THREE.SphereGeometry(0.115, 14, 10), m: mtx(-1.72, 0.115, -1.62), color: '#D64232' });
  P.push({ geo: new THREE.CylinderGeometry(0.012, 0.012, 1.2, 6), m: mtx(-3.35, 0.62, 1.2).multiply(new THREE.Matrix4().makeRotationZ(-0.18)), color: '#C9A26B' });
  P.push({ geo: new THREE.ConeGeometry(0.10, 0.25, 8), m: mtx(-3.24, 0.1, 1.2), color: '#C8B06A' });

  P.push({ geo: B(0.05, 1.18, 2.06), m: mtx(3.47, 1.55, 0.7), color: wood });
  P.push({ geo: B(0.20, 0.06, 1.30), m: mtx(0, H - 0.04, -0.2), color: '#D8DCE4' });
  P.push({ geo: B(0.10, 0.04, 1.20), m: mtx(0, H - 0.08, -0.2), color: '#FFFFFF' });
  P.push({ geo: B(1.0, 2.1, 0.06), m: mtx(1.6, 1.05, Z1 - 0.02), color: '#7A5A3E' });
  P.push({ geo: new THREE.SphereGeometry(0.035, 8, 6), m: mtx(1.2, 1.0, Z1 - 0.07), color: '#D8B860' });

  // ซุ้มหินโบราณทรงโค้งสลักลาย % สำริด (ขอบในห่างศูนย์กลาง PORTAL > 1.28 m)
  var GX = PORTAL.x, GY = PORTAL.y, GZ = PORTAL.z - 0.14;
  var stone = '#686258', stoneDark = '#4D4840', bronze = '#B98C46', bronzeDark = '#8E6830';
  P.push({ geo: B(3.16, 0.13, 0.38), m: mtx(GX, 0.065, GZ + 0.04), color: stoneDark });
  [-1, 1].forEach(function (s) {
    P.push({ geo: B(0.25, 1.48, 0.28), m: mtx(GX + s * 1.44, 0.80, GZ), color: stone });
    P.push({ geo: B(0.34, 0.24, 0.34), m: mtx(GX + s * 1.44, 0.22, GZ), color: stoneDark });
    P.push({ geo: B(0.30, 0.12, 0.30), m: mtx(GX + s * 1.44, 1.54, GZ), color: stoneDark });
    P.push({ geo: B(0.06, 1.02, 0.04), m: mtx(GX + s * 1.44, 0.88, GZ + 0.14), color: bronzeDark });
    var px = GX + s * 1.44, py = 0.22, pz = GZ + 0.18;
    part(P, new THREE.TorusGeometry(0.026, 0.008, 5, 10), bronze, px - 0.038, py + 0.036, pz);
    part(P, new THREE.TorusGeometry(0.026, 0.008, 5, 10), bronze, px + 0.038, py - 0.036, pz);
    part(P, B(0.016, 0.12, 0.014), bronze, px, py, pz, 0, 0, -0.78);
  });
  P.push({ geo: new THREE.TorusGeometry(1.44, 0.13, 8, 28, Math.PI), m: mtx(GX, GY, GZ), color: stone });
  P.push({ geo: new THREE.TorusGeometry(1.56, 0.048, 6, 28, Math.PI), m: mtx(GX, GY, GZ), color: stoneDark });
  P.push({ geo: new THREE.TorusGeometry(1.44, 0.024, 6, 28, Math.PI), m: mtx(GX, GY, GZ + 0.12), color: bronzeDark });
  P.push({ geo: B(0.36, 0.34, 0.32), m: mtx(GX, GY + 1.48, GZ + 0.02), color: stoneDark });
  part(P, new THREE.TorusGeometry(0.036, 0.012, 6, 12), bronze, GX - 0.056, GY + 1.53, GZ + 0.19);
  part(P, new THREE.TorusGeometry(0.036, 0.012, 6, 12), bronze, GX + 0.056, GY + 1.43, GZ + 0.19);
  part(P, B(0.024, 0.17, 0.02), bronze, GX, GY + 1.48, GZ + 0.19, 0, 0, -0.78);
  G.add(new THREE.Mesh(mergeColored(P), toonMat()));

  // ----- 3. กระดานดำ (1 Draw Call) -----
  var drawBoard = function (c, w, h) {
    c.fillStyle = '#234232'; c.fillRect(0, 0, w, h);
    for (var i = 0; i < 140; i++) {
      c.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.035) + ')';
      c.fillRect(Math.random() * w, Math.random() * h, 18 + Math.random() * 55, 4);
    }
    c.fillStyle = 'rgba(248,248,236,0.94)'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = '600 44px ' + FONT; c.fillText('ร้อยละ คือ ส่วนร้อย', w / 2, 74);
    c.font = '500 36px ' + FONT; drawRich(c, '35% = [[35/100]]', w / 2, 142, 'center');
    c.fillStyle = '#8CF4FF'; c.font = '500 32px ' + FONT; c.fillText('25% คือ 25 ส่วน ใน 100 ส่วน', w / 2, 210);
    c.fillStyle = 'rgba(255,205,220,0.88)'; c.font = '400 24px ' + FONT; c.fillText('ทบทวน ป.5 · บทที่ 5', w / 2, 266);
  };
  var boardTex = canvasTex('plBoard20', 512, 300, drawBoard);
  Room.redraw = function () { var cv = boardTex.image; drawBoard(cv.getContext('2d'), cv.width, cv.height); boardTex.needsUpdate = true; };
  Room.board = new THREE.Mesh(new THREE.PlaneGeometry(1.94, 1.08), new THREE.MeshBasicMaterial({ map: boardTex }));
  Room.board.position.set(3.44, 1.55, 0.7); Room.board.rotation.y = -Math.PI / 2; G.add(Room.board);

  // ----- 4. ลำแสงแดดบ่าย + แพตช์แดดพื้น (1 Draw Call) -----
  Room.sunbeams = null;
  if (qi() >= 1) {
    var beams = [];
    [-1.85, 0.0, 1.85].forEach(function (bx0) {
      var bg = new THREE.CylinderGeometry(0.14, 0.54, 3.8, 10, 1, true);
      bg.translate(0, -1.9, 0);
      var bm = new THREE.Matrix4();
      var bq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.68, 0.16, -0.18));
      bm.compose(new THREE.Vector3(bx0, 2.95, Z0 + 0.15), bq, new THREE.Vector3(1, 1, 1));
      beams.push({ geo: bg, m: bm });
    });
    var sp = new THREE.PlaneGeometry(3.4, 1.6); sp.rotateX(-Math.PI / 2);
    beams.push({ geo: sp, m: mtx(0.55, 0.008, -0.35, -0.18) });
    Room.sunbeams = new THREE.Mesh(mergeGeos(beams), new THREE.MeshBasicMaterial({
      color: 0xFFF2CC, transparent: true, opacity: 0.11,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    }));
    G.add(Room.sunbeams);
  }

  // ----- 5. เส้นวงจรโฮโลแกรม + Gate Glow + ฝุ่นแสง + ตัวเลขลอยรวม 1 เมช (4 Draw Calls) -----
  var energyTex = canvasTex('plEnergy20', 512, 256, function (c, w, h) {
    c.strokeStyle = 'rgba(0,229,255,0.92)'; c.lineWidth = 3; c.shadowColor = '#00E5FF'; c.shadowBlur = 8;
    for (var i = 0; i < 9; i++) {
      var y = 26 + i * 25, x = 0;
      c.beginPath(); c.moveTo(0, y);
      while (x < w) {
        x += 34 + Math.random() * 54; c.lineTo(x, y);
        if (Math.random() < 0.42) { y += (Math.random() < 0.5 ? -14 : 14); c.lineTo(x, y); }
      }
      c.stroke();
      c.fillStyle = 'rgba(170,252,255,0.96)'; c.beginPath(); c.arc(Math.random() * w, y, 4, 0, Math.PI * 2); c.fill();
    }
  });
  var eMat = new THREE.MeshBasicMaterial({ map: energyTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  var E = [];
  [-1, 1].forEach(function (s) { E.push({ geo: new THREE.PlaneGeometry(2.0, 1.25), m: mtx(GX + s * 2.45, 1.55, Z0 + 0.025) }); });
  var floorE = new THREE.PlaneGeometry(2.6, 1.5); floorE.rotateX(-Math.PI / 2);
  E.push({ geo: floorE, m: mtx(GX, 0.012, PORTAL.z + 0.88) });
  Room.energy = new THREE.Mesh(mergeGeos(E), eMat); G.add(Room.energy);

  Room.gateGlow = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({
    map: glowTex('rgba(0,229,255,0.48)', 'rmg20'), transparent: true, depthWrite: false, opacity: 0.14, blending: THREE.AdditiveBlending
  }));
  Room.gateGlow.position.set(GX, GY, PORTAL.z - 0.2); G.add(Room.gateGlow);

  if (qi() >= 1) {
    var dn = 96, dpos = new Float32Array(dn * 3);
    for (var k = 0; k < dn; k++) {
      dpos[k * 3] = (Math.random() - 0.5) * 5.6;
      dpos[k * 3 + 1] = 0.25 + Math.random() * 2.7;
      dpos[k * 3 + 2] = -2.2 + Math.random() * 3.6;
    }
    var dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    Room.dust = new THREE.Points(dg, new THREE.PointsMaterial({
      color: 0xFFE9B3, size: 0.026, map: dotTex(), transparent: true, opacity: 0.54,
      depthWrite: false, blending: THREE.AdditiveBlending
    }));
    G.add(Room.dust);
  }

  var digits = ['35%', '25%', '[[1/100]]', '50%', '75%', '10%'];
  var numAtlas = canvasTex('rmNumAtlas20', 256, 256, function (c) {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = '#8CF8FF'; c.font = '600 32px ' + FONT;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = '#00E5FF'; c.shadowBlur = 8;
    for (var i = 0; i < 6; i++) {
      var col = i % 2, row = Math.floor(i / 2);
      drawRich(c, digits[i], col * 128 + 64, row * 85 + 42, 'center');
    }
  });
  var fPos = [], fUv = [], fIdx = [];
  var xs = [-1.85, -1.62, -1.48, 1.48, 1.65, 1.88];
  Room.floatMeta = [];
  for (var m = 0; m < 6; m++) {
    var c0 = (m % 2) * 0.5, c1 = c0 + 0.5;
    var r0 = 1 - ((Math.floor(m / 2) + 1) * 85) / 256;
    var r1 = 1 - (Math.floor(m / 2) * 85) / 256;
    var bx = xs[m], by = 0.72 + (m % 3) * 0.48, bz = Z0 + 0.22 + (m % 2) * 0.14;
    var hw = 0.17, hh = 0.095, v0 = m * 4;
    fPos.push(bx - hw, by - hh, bz,  bx + hw, by - hh, bz,  bx + hw, by + hh, bz,  bx - hw, by + hh, bz);
    fUv.push(c0, r0, c1, r0, c1, r1, c0, r1);
    fIdx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3);
    Room.floatMeta.push({ x: bx, y: by, z: bz, hw: hw, hh: hh, speed: 0.14 + m * 0.025, ph: m * 1.1 });
  }
  var fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
  fGeo.setAttribute('uv', new THREE.Float32BufferAttribute(fUv, 2));
  fGeo.setIndex(fIdx);
  Room.floatMesh = new THREE.Mesh(fGeo, new THREE.MeshBasicMaterial({
    map: numAtlas, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  G.add(Room.floatMesh);

  return G;
}

var _warmDust = new THREE.Color(0xFFE9B3);
var _holoDust = new THREE.Color(0x4CF2FF);

function updateRoom(t, dt, power) {
  if (!Room.group) return;
  var p = Math.max(0, Math.min(1, power || 0));
  if (Room.gateGlow) Room.gateGlow.material.opacity = 0.08 + p * 0.42 + Math.sin(t * 1.6) * 0.05;
  if (Room.energy) { Room.energy.visible = p > 0.01; Room.energy.material.opacity = p * (0.72 + Math.sin(t * 2.4) * 0.18); }
  if (Room.sunbeams) Room.sunbeams.material.opacity = (0.11 + Math.sin(t * 0.7) * 0.02) * (1 - p * 0.38);
  if (Room.dust) {
    Room.dust.material.color.copy(_warmDust).lerp(_holoDust, p);
    var pa = Room.dust.geometry.attributes.position, arr = pa.array;
    for (var i = 1; i < arr.length; i += 3) {
      arr[i] += dt * (0.02 + p * 0.05);
      if (arr[i] > 2.95) arr[i] = 0.25;
    }
    pa.needsUpdate = true;
  }
  if (Room.floatMesh) {
    Room.floatMesh.visible = p > 0.06;
    Room.floatMesh.material.opacity = p > 0.06 ? p * (0.78 + Math.sin(t * 2.0) * 0.12) : 0;
    if (p > 0.06) {
      var fp = Room.floatMesh.geometry.attributes.position, farr = fp.array;
      for (var m = 0; m < Room.floatMeta.length; m++) {
        var it = Room.floatMeta[m];
        it.y += dt * it.speed;
        if (it.y > 2.45) it.y = 0.65;
        var cx = it.x + Math.sin(t * 1.3 + it.ph) * 0.05;
        var base = m * 12;
        farr[base]     = cx - it.hw; farr[base + 1]  = it.y - it.hh;
        farr[base + 3] = cx + it.hw; farr[base + 4]  = it.y - it.hh;
        farr[base + 6] = cx + it.hw; farr[base + 7]  = it.y + it.hh;
        farr[base + 9] = cx - it.hw; farr[base + 10] = it.y + it.hh;
      }
      fp.needsUpdate = true;
    }
  }
}
