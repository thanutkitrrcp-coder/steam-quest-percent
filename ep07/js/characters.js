/* STEAM QUEST EP01 · characters.js — ไลราและไค (นักเรียน ป.5 อายุ 10–11 ปี · Studio Overhaul)
 * ผู้ดูแลด้านภาพ: Gemini · ดูข้อตกลงใน DESIGN_BRIEF.md หัวข้อ "ตัวละคร"
 *
 * สัญญา (ห้ามเปลี่ยน): buildCharacter(kind, outfit) → { root, armL, armR, foreL, foreR, legL, legR, head, lids, height }
 *   - ใบหน้าวาดด้วย Canvas Texture 256×256 แยก UV ด้านหน้าแบบปลอดรอยสีใต้คาง 100%
 *   - ทรงผมเต็มศีรษะพร้อมปอยปลายเรียว 3 มิติ + Matcap โทนอุ่น Cel-Shading
 *   - สัดส่วนศีรษะต่อตัว ~ 1:5.5 (สูงจริง 1.32 m), 8 draw calls ต่อชุด, ~4,800 สามเหลี่ยม
 */
'use strict';

var CHAR_SKIN = { lyra: '#F7D2B6', kai: '#E6B58F' };
var CHAR_HAIR = {
  lyra: { base: '#2D1C17', mid: '#442C24', hi: '#604036' },
  kai:  { base: '#211A16', mid: '#352B25', hi: '#4E4038' }
};
var CASUAL = {
  lyra: {
    cardigan: '#F59CC5', cardiganTrim: '#E278AA', tee: '#FFFFFF', teeStar: '#FF4BB4',
    shorts: '#688AC2', belt: '#8B5E40', pouch: '#B87B4B', pouchFlap: '#996238',
    goggleFrame: '#4C5672', goggleLens: '#6CF2FF',
    sock: '#FFFFFF', shoe: '#F7F8FC', shoeTrim: '#FF5CB2', sole: '#E5EAF2'
  },
  kai: {
    shirt: '#4C7F9E', shirtTrim: '#396580', tee: '#F6FAFD', teeGraphic: '#19D3F0',
    shorts: '#414B5C', pocket: '#333C4B', watchBand: '#232A38', watchFace: '#19D3F0',
    sock: '#F4F6FA', shoe: '#374662', shoeTrim: '#19D3F0', sole: '#E5EAF2'
  }
};
var SUIT = {
  white: '#F0F4FB', pearl: '#D5DFEE', navy: '#222D54', seam: '#3E5088',
  boot: '#EAF0FA', accent: { lyra: '#FF4BB4', kai: '#19D3F0' },
  accentSoft: { lyra: '#FFB8E2', kai: '#9CF4FF' }
};

// ---------- 1. Matcap โทนอุ่นแบบ Cel-Shading สำหรับผิวและเสื้อผ้า ----------
var _charMatcap = null, _charBodyMat = null;
function charMatcapTex() {
  if (_charMatcap) return _charMatcap;
  _charMatcap = canvasTex('charCelMatcap20', 128, 128, function (c) {
    c.fillStyle = '#E8DFDA'; c.fillRect(0, 0, 128, 128);
    var g = c.createRadialGradient(48, 42, 6, 64, 64, 64);
    g.addColorStop(0.00, '#FFFFFF');
    g.addColorStop(0.55, '#FAF6F4');
    g.addColorStop(0.76, '#E2D8D5');
    g.addColorStop(0.92, '#C7BDC2');
    g.addColorStop(1.00, '#DFEEF8');
    c.fillStyle = g; c.beginPath(); c.arc(64, 64, 64, 0, Math.PI * 2); c.fill();
  });
  return _charMatcap;
}
function charBodyMat() {
  if (_charBodyMat) return _charBodyMat;
  _charBodyMat = new THREE.MeshMatcapMaterial({ matcap: charMatcapTex(), vertexColors: true });
  return _charBodyMat;
}

// ---------- 2. Texture ใบหน้า 256×256 + แถบสี Swatch ด้านล่าง ----------
// แถบ Swatch (แถวล่าง y=216..256, v=0..0.156) แบ่ง 8 ช่อง (ศูนย์กลาง u=(idx+0.5)/8, v=0.078)
// 0: skin, 1: hairBase, 2: hairMid, 3: hairHi, 4: accent, 5: suitWhite, 6: suitSeam, 7: dark
function charHeadAtlas(kind) {
  var girl = kind === 'lyra';
  var skin = CHAR_SKIN[kind], H = CHAR_HAIR[kind], acc = SUIT.accent[kind];
  return canvasTex('charFace20_' + kind, 256, 256, function (c) {
    // พื้นผิวหน้าทั้งหมด (y = 0..216, v = 0.156..1.0)
    c.fillStyle = skin; c.fillRect(0, 0, 256, 216);

    // เงาใต้ผมด้านบนและแก้มระเรื่อ
    var topSh = c.createLinearGradient(0, 0, 0, 48);
    topSh.addColorStop(0, 'rgba(135,84,58,0.16)'); topSh.addColorStop(1, 'rgba(135,84,58,0)');
    c.fillStyle = topSh; c.fillRect(0, 0, 256, 48);

    [-1, 1].forEach(function (s) {
      var bx = 128 + s * 62, by = 138;
      var bg = c.createRadialGradient(bx, by, 3, bx, by, 28);
      bg.addColorStop(0, girl ? 'rgba(246,120,136,0.38)' : 'rgba(228,118,108,0.28)');
      bg.addColorStop(1, 'rgba(246,120,136,0)');
      c.fillStyle = bg; c.beginPath(); c.arc(bx, by, 28, 0, Math.PI * 2); c.fill();
    });

    // ดวงตาคู่: ตาขาว ม่านตาน้ำตาลไล่เฉด รูม่านตา จุดแสง 2 จุด ขนตาโค้ง และคิ้ว
    [-1, 1].forEach(function (s) {
      var ex = 128 + s * 44, ey = 108;
      // เงาเปลือกตาบนบาง ๆ
      c.strokeStyle = 'rgba(130,82,62,0.34)'; c.lineWidth = 2.2;
      c.beginPath(); c.arc(ex, ey - 2, 23, Math.PI * 1.15, Math.PI * 1.85); c.stroke();

      // ตาขาว
      c.fillStyle = '#FFFFFF';
      c.beginPath(); c.ellipse(ex, ey, 21, girl ? 18 : 16, 0, 0, Math.PI * 2); c.fill();

      // ม่านตาน้ำตาลอุ่นไล่เฉด
      c.save();
      c.beginPath(); c.ellipse(ex, ey, 20, girl ? 17 : 15, 0, 0, Math.PI * 2); c.clip();
      var ix = ex - s * 1.5, iy = ey + 1;
      var ig = c.createRadialGradient(ix, iy - 3, 2, ix, iy + 2, 15);
      ig.addColorStop(0.0, '#7A4C2E'); ig.addColorStop(0.65, '#4A2918'); ig.addColorStop(1.0, '#2A150C');
      c.fillStyle = ig; c.beginPath(); c.ellipse(ix, iy, 13.5, girl ? 15.5 : 14, 0, 0, Math.PI * 2); c.fill();
      // แสงล่างม่านตา
      c.fillStyle = 'rgba(210,148,88,0.45)';
      c.beginPath(); c.ellipse(ix, iy + 7, 8, 4.5, 0, 0, Math.PI * 2); c.fill();
      // รูม่านตา
      c.fillStyle = '#140C10';
      c.beginPath(); c.arc(ix, iy, 6.2, 0, Math.PI * 2); c.fill();
      // จุดแววตา 2 จุด
      c.fillStyle = '#FFFFFF';
      c.beginPath(); c.arc(ix - 4.5, iy - 5, 4.2, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(ix + 4.5, iy + 4.5, 2.0, 0, Math.PI * 2); c.fill();
      c.restore();

      // ขนตาและขอบตาบนคมชัด
      c.strokeStyle = '#1E120F'; c.lineWidth = girl ? 4.4 : 3.8; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(ex - s * 22, ey + 2);
      c.quadraticCurveTo(ex, ey - (girl ? 22 : 19), ex + s * 23, ey - (girl ? 3 : 1));
      c.stroke();
      if (girl) {
        c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(ex + s * 20, ey - 3); c.lineTo(ex + s * 26, ey - 8); c.stroke();
      }

      // คิ้วโค้งธรรมชาติ
      c.strokeStyle = H.base; c.lineWidth = girl ? 4.2 : 5.4; c.lineCap = 'round';
      c.beginPath();
      c.moveTo(ex - s * 17, ey - 28);
      c.quadraticCurveTo(ex, ey - 35, ex + s * 19, ey - 27);
      c.stroke();
    });

    // จมูกเล็กนุ่ม (เงาเล็กน้อย)
    // จมูก: เงานุ่มด้านข้าง + ปลายจมูกโค้งสั้น (ไม่วาดวงกลมรอบ)
    var ns = c.createRadialGradient(133, 132, 1, 133, 132, 9);
    ns.addColorStop(0, 'rgba(160,100,72,0.26)'); ns.addColorStop(1, 'rgba(160,100,72,0)');
    c.fillStyle = ns; c.beginPath(); c.arc(133, 132, 9, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(135,84,58,0.5)'; c.lineWidth = 2.2; c.lineCap = 'round';
    c.beginPath(); c.moveTo(124, 137); c.quadraticCurveTo(128, 140, 133, 137.5); c.stroke();

    // รอยยิ้มสดใส
    c.strokeStyle = girl ? '#C95A68' : '#A8564F'; c.lineWidth = 3.8; c.lineCap = 'round';
    c.beginPath();
    c.moveTo(111, 162);
    c.quadraticCurveTo(128, 176, 145, 162);
    c.stroke();
    c.fillStyle = 'rgba(255,215,215,0.4)';
    c.beginPath(); c.ellipse(128, 174, 8, 2.2, 0, 0, Math.PI * 2); c.fill();

    // แถบสี Swatch ด้านล่าง (y = 216..256)
    var sw = [skin, H.base, H.mid, H.hi, acc, SUIT.white, SUIT.seam, '#1E2438'];
    for (var i = 0; i < 8; i++) {
      c.fillStyle = sw[i];
      c.fillRect(i * 32, 216, 32, 40);
    }
  });
}

function charBlinkTex(kind) {
  var skin = CHAR_SKIN[kind];
  return canvasTex('blinkTex20_' + kind, 128, 64, function (c) {
    c.clearRect(0, 0, 128, 64);
    var g = c.createRadialGradient(64, 32, 24, 64, 32, 62);
    g.addColorStop(0.0, skin);
    g.addColorStop(0.75, skin);
    g.addColorStop(1.0, rgba(skin, 0));
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 64);
    c.strokeStyle = '#1E120F'; c.lineWidth = 4.2; c.lineCap = 'round';
    [-1, 1].forEach(function (s) {
      var ex = 64 + s * 31, ey = 34;
      c.beginPath();
      c.moveTo(ex - 16, ey - 2);
      c.quadraticCurveTo(ex, ey + 9, ex + 16, ey - 2);
      c.stroke();
    });
  });
}

// ---------- 3. ตัวช่วยเรขาคณิต ช่อผมปลายเรียว 3 มิติ และดาว 5 แฉก ----------
function lathe(pairs, segs, phiStart, phiLen) {
  var pts = pairs.map(function (p) { return new THREE.Vector2(p[0], p[1]); });
  return new THREE.LatheGeometry(pts, segs || 16, phiStart || 0, phiLen === undefined ? Math.PI * 2 : phiLen);
}
function cap(r, len, cs, rs) { return new THREE.CapsuleGeometry(r, len, cs || 4, rs || 10); }
function sph(r, w, h) { return new THREE.SphereGeometry(r, w || 12, h || 10); }
function bx(w, h, d) { return new THREE.BoxGeometry(w, h, d); }
function cyl(rt, rb, h, s) { return new THREE.CylinderGeometry(rt, rb, h, s || 10); }

// ช่อผม 3 มิติปลายเรียวตามแนวเส้นโค้ง (nodes: [[x, y, z, rx, rz], ...])
function hairStrand(nodes, segs) {
  segs = segs || 6;
  var pos = [], idx = [], n = nodes.length;
  var upHint = new THREE.Vector3(0, 0, 1), altHint = new THREE.Vector3(1, 0, 0);
  for (var i = 0; i < n; i++) {
    var cur = new THREE.Vector3(nodes[i][0], nodes[i][1], nodes[i][2]);
    var prev = i > 0 ? new THREE.Vector3(nodes[i - 1][0], nodes[i - 1][1], nodes[i - 1][2]) : cur;
    var next = i < n - 1 ? new THREE.Vector3(nodes[i + 1][0], nodes[i + 1][1], nodes[i + 1][2]) : cur;
    var tan = next.clone().sub(prev).normalize();
    if (tan.lengthSq() < 0.0001) tan.set(0, -1, 0);
    var ref = Math.abs(tan.dot(upHint)) > 0.9 ? altHint : upHint;
    var right = new THREE.Vector3().crossVectors(tan, ref).normalize();
    var out = new THREE.Vector3().crossVectors(right, tan).normalize();
    var rx = nodes[i][3], rz = nodes[i][4];
    for (var j = 0; j < segs; j++) {
      var a = (j / segs) * Math.PI * 2;
      var px = cur.x + right.x * Math.cos(a) * rx + out.x * Math.sin(a) * rz;
      var py = cur.y + right.y * Math.cos(a) * rx + out.y * Math.sin(a) * rz;
      var pz = cur.z + right.z * Math.cos(a) * rx + out.z * Math.sin(a) * rz;
      pos.push(px, py, pz);
    }
  }
  for (var r = 0; r < n - 1; r++) {
    for (var j2 = 0; j2 < segs; j2++) {
      var jn = (j2 + 1) % segs;
      var v00 = r * segs + j2, v01 = r * segs + jn;
      var v10 = (r + 1) * segs + j2, v11 = (r + 1) * segs + jn;
      idx.push(v00, v10, v11, v00, v11, v01);
    }
  }
  var geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// ดาว 5 แฉกจริงสำหรับเสื้อยืดไลรา
function star5Geo(rOut, rIn, depth) {
  var sh = new THREE.Shape();
  for (var i = 0; i < 10; i++) {
    var r = (i % 2 === 0) ? rOut : rIn;
    var a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  sh.closePath();
  var g = new THREE.ExtrudeGeometry(sh, { depth: depth || 0.008, bevelEnabled: false });
  g.translate(0, 0, -(depth || 0.008) * 0.5);
  return g;
}

function addHeadPiece(pieces, geo, swatchIdx, x, y, z, rx, ry, rz, sx, sy, sz) {
  var m = new THREE.Matrix4();
  var q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
  m.compose(new THREE.Vector3(x || 0, y || 0, z || 0), q, new THREE.Vector3(sx || 1, sy || 1, sz || 1));
  pieces.push({ geo: geo, m: m, sw: swatchIdx });
}

// สัดส่วนเด็ก ป.5 สมส่วนเป็นธรรมชาติ (สูงรวม 1.32 m, อัตราส่วนศีรษะ ~1:5.5)
var HIP_Y = 0.61;
var SHOULDER_Y = 0.968;
var ELBOW_DY = -0.185;
var HEAD_Y = 1.135;

// ---------- 4. ศีรษะ + ใบหน้า 256×256 + ผมเต็มทรง (1 Draw Call, Zero Chin Bleed) ----------
function buildHeadMesh(kind, outfit) {
  var girl = kind === 'lyra';
  var pieces = [];

  // โครงกะโหลกและใบหน้า (LatheGeometry จากล่างขึ้นบน)
  var headProf = [
    [0.001, -0.100], [0.036, -0.092], [0.066, -0.068], [0.086, -0.028],
    [0.092,  0.018], [0.088,  0.066], [0.068,  0.098], [0.036,  0.112], [0.001,  0.115]
  ];
  var baseHead = lathe(headProf, 24);
  baseHead.scale(0.96, 1.0, 1.03);
  pieces.push({ geo: baseHead, m: new THREE.Matrix4(), sw: -1 }); // -1 = map face UV เฉพาะสามเหลี่ยมด้านหน้า

  // จมูกเล็กและหู (ใช้สีผิวจาก swatch 0)
  [-1, 1].forEach(function (s) {
    addHeadPiece(pieces, cap(0.011, 0.016, 3, 6), 0, s * 0.089, -0.008, -0.004, 0, 0, s * -0.12, 0.55, 1.0, 0.9);
  });

  // โดมผมเต็มศีรษะ (ใหญ่และสูงกว่ากะโหลกทุกทิศทาง ไม่มีทางหัวล้าน!)
  var crownProf = [
    [0.097,  0.024], [0.102,  0.056], [0.098,  0.088],
    [0.080,  0.112], [0.046,  0.124], [0.001,  0.127]
  ];
  addHeadPiece(pieces, lathe(crownProf, 22), 1, 0, 0.002, -0.006, 0, 0, 0, 0.99, 1.02, 1.06);

  var backProf = [
    [0.001, -0.082], [0.062, -0.072], [0.092, -0.038],
    [0.102,  0.012], [0.102,  0.064], [0.082,  0.106], [0.001,  0.125]
  ];
  addHeadPiece(pieces, lathe(backProf, 18, Math.PI * 0.55, Math.PI * 0.90), 1, 0, 0.0, -0.008, 0, 0, 0, 0.99, 1.01, 1.08);

  if (girl) {
    // ไลรา: หน้าม้า 7 ช่อโค้งแนบหน้าผาก + ปอยข้างรับแก้ม + หางม้าสูง 3 ช่อฟูพลิ้ว
    var bangs = [
      [-0.066, 0.080, 0.062, -0.076, 0.026, 0.068, 0.017, 0.011],
      [-0.044, 0.092, 0.072, -0.048, 0.038, 0.085, 0.018, 0.011],
      [-0.020, 0.096, 0.076, -0.022, 0.036, 0.094, 0.018, 0.011],
      [ 0.002, 0.098, 0.077,  0.002, 0.038, 0.096, 0.018, 0.011],
      [ 0.024, 0.096, 0.076,  0.026, 0.036, 0.094, 0.018, 0.011],
      [ 0.046, 0.092, 0.072,  0.050, 0.038, 0.085, 0.018, 0.011],
      [ 0.066, 0.080, 0.062,  0.076, 0.026, 0.068, 0.017, 0.011]
    ];
    bangs.forEach(function (b, bi) {
      var mx = (b[0] + b[3]) * 0.5, my = (b[1] + b[4]) * 0.5 + 0.008, mz = Math.max(b[2], b[5]) + 0.005;
      var g = hairStrand([
        [b[0] * 0.65, 0.118, b[2] * 0.55, b[6] * 0.9, b[7]],
        [b[0], b[1], b[2], b[6], b[7]],
        [mx, my, mz, b[6] * 0.82, b[7] * 0.9],
        [b[3], b[4], b[5], 0.001, 0.001]
      ]);
      addHeadPiece(pieces, g, bi % 2 === 0 ? 1 : 2, 0, 0, 0);
    });

    // ปอยผมข้างแก้มโค้งโอบใบหน้า (แบนแนบแก้ม ไม่กางออกด้านข้าง)
    [-1, 1].forEach(function (s) {
      var sideLock = hairStrand([
        [s * 0.086,  0.066, 0.032, 0.011, 0.022],
        [s * 0.091,  0.020, 0.042, 0.010, 0.020],
        [s * 0.086, -0.036, 0.044, 0.008, 0.016],
        [s * 0.074, -0.095, 0.038, 0.001, 0.001]
      ]);
      addHeadPiece(pieces, sideLock, 1, 0, 0, 0);
      var rearLock = hairStrand([
        [s * 0.092,  0.052, -0.008, 0.011, 0.020],
        [s * 0.095,  0.002, -0.004, 0.010, 0.018],
        [s * 0.088, -0.058,  0.006, 0.001, 0.001]
      ]);
      addHeadPiece(pieces, rearLock, 2, 0, 0, 0);
    });

    // ยางรัดผมสีชมพู + หางม้าสูง 3 ช่อโค้งพลิ้ว
    addHeadPiece(pieces, new THREE.TorusGeometry(0.026, 0.009, 6, 14), 4, 0, 0.074, -0.106, 0.55, 0, 0);
    var mainPony = hairStrand([
      [0,  0.080, -0.108, 0.026, 0.026],
      [0,  0.088, -0.145, 0.044, 0.038],
      [0,  0.015, -0.184, 0.048, 0.042],
      [0, -0.085, -0.194, 0.034, 0.030],
      [0, -0.175, -0.178, 0.002, 0.002]
    ], 8);
    addHeadPiece(pieces, mainPony, 1, 0, 0, 0);
    [-1, 1].forEach(function (s) {
      var subPony = hairStrand([
        [s * 0.012,  0.078, -0.114, 0.018, 0.018],
        [s * 0.038,  0.045, -0.160, 0.026, 0.024],
        [s * 0.046, -0.045, -0.180, 0.020, 0.018],
        [s * 0.032, -0.132, -0.168, 0.001, 0.001]
      ]);
      addHeadPiece(pieces, subPony, 2, 0, 0, 0);
    });

    if (outfit === 'space') {
      [-1, 1].forEach(function (s) {
        addHeadPiece(pieces, cyl(0.026, 0.024, 0.018, 12), 5, s * 0.102, -0.008, -0.004, 0, 0, Math.PI / 2);
        addHeadPiece(pieces, cyl(0.016, 0.016, 0.022, 10), 4, s * 0.104, -0.008, -0.004, 0, 0, Math.PI / 2);
      });
      addHeadPiece(pieces, new THREE.TorusGeometry(0.114, 0.006, 5, 22, Math.PI), 5, 0, 0.022, -0.006);
      addHeadPiece(pieces, cap(0.0038, 0.056, 3, 5), 6, -0.076, -0.040, 0.056, 0.65, 0.45, 0.75);
      addHeadPiece(pieces, sph(0.0075, 6, 4), 4, -0.044, -0.052, 0.090);
    } else {
      addHeadPiece(pieces, cap(0.006, 0.026, 3, 6), 4, 0.062, 0.078, 0.082, 0.25, 0, 1.25);
    }
  } else {
    // ไค: ผมสั้นเท็กซ์เจอร์เต็มทรง ปอยซ้อนชั้น 7 ช่อ + จอนแนบแก้ม
    addHeadPiece(pieces, sph(0.096, 16, 12), 1, 0, 0.042, -0.008, 0, 0, 0, 1.04, 0.94, 1.06);
    var kaiTufts = [
      [[-0.058, 0.092, 0.060, 0.018, 0.012], [-0.070, 0.046, 0.074, 0.001, 0.001]],
      [[-0.032, 0.104, 0.068, 0.022, 0.014], [-0.038, 0.050, 0.092, 0.001, 0.001]],
      [[-0.002, 0.110, 0.068, 0.024, 0.015], [ 0.006, 0.052, 0.096, 0.001, 0.001]],
      [[ 0.030, 0.104, 0.066, 0.022, 0.014], [ 0.042, 0.048, 0.090, 0.001, 0.001]],
      [[ 0.058, 0.092, 0.058, 0.018, 0.012], [ 0.072, 0.044, 0.072, 0.001, 0.001]],
      [[-0.034, 0.124, 0.036, 0.024, 0.010], [-0.046, 0.104, -0.044, 0.004, 0.004]],
      [[ 0.000, 0.128, 0.040, 0.026, 0.011], [ 0.002, 0.108, -0.048, 0.004, 0.004]],
      [[ 0.034, 0.124, 0.034, 0.024, 0.010], [ 0.048, 0.102, -0.042, 0.004, 0.004]]
    ];
    kaiTufts.forEach(function (kt, ki) {
      var a = kt[0], b = kt[1];
      var swept = b[2] < 0;   // ปอยที่ปัดไปด้านหลัง: แนบกะโหลก ไม่ยกกลางช่อ
      var mid = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5 + (swept ? 0.006 : 0.012), (a[2] + b[2]) * 0.5 + (swept ? 0 : 0.008), a[3] * 0.85, a[4] * 0.85];
      addHeadPiece(pieces, hairStrand([a, mid, b]), ki % 2 === 0 ? 1 : 2, 0, 0, 0);
    });

    [-1, 1].forEach(function (s) {
      var sb = hairStrand([
        [s * 0.088,  0.052, 0.028, 0.009, 0.018],
        [s * 0.090,  0.018, 0.024, 0.007, 0.014],
        [s * 0.087, -0.012, 0.018, 0.001, 0.001]
      ]);
      addHeadPiece(pieces, sb, 1, 0, 0, 0);
    });

    if (outfit === 'space') {
      addHeadPiece(pieces, cyl(0.027, 0.025, 0.020, 12), 5, 0.102, -0.008, -0.004, 0, 0, Math.PI / 2);
      addHeadPiece(pieces, cyl(0.017, 0.017, 0.023, 10), 4, 0.105, -0.008, -0.004, 0, 0, Math.PI / 2);
      addHeadPiece(pieces, cap(0.0035, 0.058, 3, 5), 6, 0.108, 0.044, -0.01, 0, 0, -0.16);
      addHeadPiece(pieces, sph(0.0075, 6, 4), 4, 0.115, 0.076, -0.01);
      addHeadPiece(pieces, cap(0.0038, 0.056, 3, 5), 6, 0.076, -0.040, 0.056, 0.65, -0.45, -0.75);
      addHeadPiece(pieces, sph(0.0075, 6, 4), 4, 0.044, -0.052, 0.090);
    }
  }

  // รวมชิ้นส่วนศีรษะทั้งหมดเป็น 1 เมช พร้อม Per-Triangle UV Isolation (กันสีเลอะใต้คาง 100%)
  var pos = [], nor = [], uv = [];
  pieces.forEach(function (it) {
    var g = it.geo.index ? it.geo.toNonIndexed() : it.geo.clone();
    g.applyMatrix4(it.m);
    var pa = g.attributes.position.array, na = g.attributes.normal.array;
    if (it.sw === -1) {
      for (var i = 0; i < pa.length; i += 9) {
        var z0 = pa[i + 2], z1 = pa[i + 5], z2 = pa[i + 8];
        var y0 = pa[i + 1], y1 = pa[i + 4], y2 = pa[i + 7];
        var onFront = (z0 > 0.015 && z1 > 0.015 && z2 > 0.015 && y0 > -0.102 && y1 > -0.102 && y2 > -0.102);
        for (var v = 0; v < 3; v++) {
          var k = i + v * 3;
          var vx = pa[k], vy = pa[k + 1], vz = pa[k + 2];
          pos.push(vx, vy, vz);
          nor.push(na[k], na[k + 1], na[k + 2]);
          if (onFront) {
            var uu = 0.5 + (vx / 0.088) * 0.42;
            var vv = 0.64 + (vy / 0.096) * 0.34;
            uv.push(Math.max(0.04, Math.min(0.96, uu)), Math.max(0.20, Math.min(0.97, vv)));
          } else {
            uv.push(0.5 / 8, 0.078); // สีผิว swatch 0 เสมอ
          }
        }
      }
    } else {
      var su = (it.sw + 0.5) / 8, sv = 0.078;
      for (var j = 0; j < pa.length; j += 3) {
        pos.push(pa[j], pa[j + 1], pa[j + 2]);
        nor.push(na[j], na[j + 1], na[j + 2]);
        uv.push(su, sv);
      }
    }
    g.dispose(); it.geo.dispose();
  });

  var merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));

  var mat = new THREE.MeshMatcapMaterial({ matcap: charMatcapTex(), map: charHeadAtlas(kind) });
  return new THREE.Mesh(merged, mat);
}

// ---------- 5. มือ รองเท้า และต้นแขนหัวโค้งมน ----------
function addHand(list, color, side) {
  part(list, cap(0.019, 0.028, 3, 8), color, 0, -0.198, 0.004, 0, 0, 0, 0.72, 1.0, 1.05);
  part(list, cap(0.0085, 0.018, 3, 6), color, -side * 0.015, -0.190, 0.017, 0.45, 0, -side * 0.55);
}

function addSneaker(list, shoeCol, soleCol, trimCol) {
  // ฐานรองเท้าอยู่ที่ y = -0.610 (รวมกับ HIP_Y = 0.61 → เท้าแตะพื้น y = 0.000 เป๊ะ)
  part(list, bx(0.072, 0.020, 0.158), soleCol, 0, -0.600, 0.026);
  part(list, cap(0.033, 0.078, 4, 10), shoeCol, 0, -0.570, 0.024, Math.PI / 2, 0, 0, 1.04, 1.0, 0.72);
  part(list, cyl(0.034, 0.037, 0.040, 10), shoeCol, 0, -0.554, -0.012);
  part(list, bx(0.052, 0.012, 0.040), trimCol, 0, -0.554, 0.042, 0.24, 0, 0);
}

function closedUpperArmGeo() {
  return lathe([
    [0.001, -0.198], [0.018, -0.194], [0.025, -0.180], [0.027, -0.100],
    [0.030, -0.022], [0.028,  0.004], [0.018,  0.018], [0.001,  0.022]
  ], 14);
}

// ---------- 6. ชุดอยู่บ้านทันสมัย (casual) ----------
function buildBodyCasual(kind, body, armL, foreL, armR, foreR, legL, legR) {
  var girl = kind === 'lyra', skin = CHAR_SKIN[kind], K = CASUAL[kind];

  // ลำตัวเสื้อยืดด้านใน (LatheGeometry จากล่างขึ้นบน)
  var teeProf = girl
    ? [[0.001, 0.61], [0.095, 0.63], [0.096, 0.69], [0.082, 0.77], [0.092, 0.89], [0.104, 0.96], [0.068, 0.995], [0.038, 1.015], [0.001, 1.018]]
    : [[0.001, 0.61], [0.096, 0.63], [0.097, 0.69], [0.085, 0.77], [0.097, 0.90], [0.110, 0.965], [0.072, 0.998], [0.040, 1.018], [0.001, 1.020]];
  part(body, lathe(teeProf, 20), K.tee, 0, 0, 0, 0, 0, 0, 1.05, 1.0, 0.76);

  // คอสั้นสมส่วนเด็ก ป.5
  part(body, cap(0.030, 0.056, 4, 10), skin, 0, 1.032, 0);

  // เสื้อคลุมผ่าหน้าทรงโอบลำตัว (เว้นระยะห่างจากเสื้อยืด ไร้ Z-fighting)
  var jacketProf = girl
    ? [[0.114, 0.64], [0.109, 0.69], [0.096, 0.77], [0.104, 0.89], [0.114, 0.964], [0.082, 0.999], [0.048, 1.018]]
    : [[0.114, 0.64], [0.110, 0.69], [0.099, 0.77], [0.109, 0.90], [0.120, 0.968], [0.086, 1.003], [0.050, 1.021]];
  var jacketCol = girl ? K.cardigan : K.shirt;
  var trimCol = girl ? K.cardiganTrim : K.shirtTrim;
  part(body, lathe(jacketProf, 24, 0.34, Math.PI * 2 - 0.68), jacketCol, 0, 0, 0, 0, 0, 0, 1.07, 1.0, 0.81);

  // หัวไหล่โค้งมนเชื่อมบ่ากับต้นแขน
  var shX = girl ? 0.104 : 0.110;
  [-1, 1].forEach(function (s) {
    part(body, sph(0.036, 12, 10), jacketCol, s * shX, 0.968, 0, 0, 0, 0, 1.05, 0.88, 0.95);
    part(body, cap(0.0085, 0.305, 4, 8), trimCol, s * 0.038, 0.812, 0.083, -0.04, 0, s * -0.02);
  });
  part(body, new THREE.TorusGeometry(0.114, 0.008, 6, 22, Math.PI * 2 - 0.68), trimCol, 0, 0.644, 0, Math.PI / 2, 0, 0.34 + Math.PI / 2, 1.07, 0.81, 1);

  if (girl) {
    // ไลรา: ดาว 5 แฉก + กางเกงยีนส์ + เข็มขัด + กระเป๋าเครื่องมือ + แว่นช่างห้อยคอ
    part(body, star5Geo(0.024, 0.011, 0.008), K.teeStar, 0, 0.84, 0.075);
    part(body, lathe([[0.001, 0.58], [0.104, 0.60], [0.106, 0.68], [0.095, 0.725], [0.001, 0.728]], 18), K.shorts, 0, 0, 0, 0, 0, 0, 1.06, 1.0, 0.79);
    part(body, new THREE.TorusGeometry(0.096, 0.010, 6, 18), K.belt, 0, 0.715, 0, Math.PI / 2, 0, 0, 1.06, 0.80, 1);
    part(body, bx(0.044, 0.060, 0.030), K.pouch, 0.098, 0.68, 0.036, 0, 0.35, 0.06);
    part(body, bx(0.046, 0.022, 0.033), K.pouchFlap, 0.098, 0.702, 0.036, 0, 0.35, 0.06);
    // แว่นช่างห้อยคอพ้นเสื้อยืดชัดเจน
    part(body, new THREE.TorusGeometry(0.056, 0.006, 5, 16), K.goggleFrame, 0, 0.992, 0.032, 1.05, 0, 0);
    [-1, 1].forEach(function (s) {
      part(body, cyl(0.021, 0.021, 0.016, 12), K.goggleFrame, s * 0.023, 0.946, 0.088, Math.PI / 2 + 0.16, 0, 0);
      part(body, cyl(0.015, 0.015, 0.019, 12), K.goggleLens, s * 0.023, 0.946, 0.090, Math.PI / 2 + 0.16, 0, 0);
    });
  } else {
    // ไค: ปกเสื้อเชิ้ตพับ 2 ข้าง + กราฟิกเสื้อยืด + กางเกงคาร์โก้ขาสั้น
    [-1, 1].forEach(function (s) {
      part(body, bx(0.032, 0.022, 0.038), K.shirtTrim, s * 0.044, 1.005, 0.048, 0.35, s * 0.38, s * -0.25);
    });
    part(body, new THREE.TorusGeometry(0.050, 0.012, 6, 16), K.shirt, 0, 1.012, -0.004, Math.PI / 2, 0, 0);
    part(body, bx(0.052, 0.038, 0.008), K.teeGraphic, 0, 0.86, 0.078);
    part(body, bx(0.030, 0.012, 0.010), K.shirt, 0, 0.86, 0.080);
    part(body, lathe([[0.001, 0.58], [0.106, 0.60], [0.106, 0.68], [0.098, 0.728], [0.001, 0.732]], 18), K.shorts, 0, 0, 0, 0, 0, 0, 1.06, 1.0, 0.80);
  }

  // แขน (ต้นแขนหัวโค้งมน + ปลายแขน + มือ)
  [[armL, foreL, -1], [armR, foreR, 1]].forEach(function (a) {
    var up = a[0], fo = a[1], s = a[2];
    part(up, closedUpperArmGeo(), jacketCol, 0, 0, 0);
    if (!girl) part(up, cyl(0.028, 0.028, 0.014, 10), K.shirtTrim, 0, -0.172, 0);
    part(fo, cap(0.022, 0.130, 4, 10), girl ? K.cardigan : skin, 0, -0.082, 0);
    if (girl) part(fo, cyl(0.024, 0.023, 0.020, 10), K.cardiganTrim, 0, -0.150, 0);
    if (!girl && s < 0) {
      part(fo, cyl(0.025, 0.025, 0.018, 10), K.watchBand, 0, -0.146, 0);
      part(fo, bx(0.020, 0.022, 0.012), K.watchFace, 0, -0.146, 0.021);
    }
    addHand(fo, skin, s);
  });

  // ขา + ถุงเท้า + รองเท้าผ้าใบแตะพื้น y = 0
  [[legL, -1], [legR, 1]].forEach(function (lg) {
    var g = lg[0], s = lg[1];
    part(g, cap(0.049, 0.125, 4, 10), K.shorts, 0, -0.085, 0);
    if (!girl) part(g, bx(0.015, 0.062, 0.048), K.pocket, s * 0.047, -0.105, 0);
    part(g, lathe([[0.025, -0.52], [0.028, -0.43], [0.034, -0.34], [0.032, -0.27], [0.040, -0.17], [0.045, -0.11]], 14), skin, 0, 0, 0);
    part(g, cyl(0.030, 0.027, 0.078, 12), K.sock, 0, -0.502, 0);
    addSneaker(g, K.shoe, K.sole, K.shoeTrim);
  });
}

// ---------- 7. ชุดผู้พิทักษ์ร้อยละ (space: ชุดนักบินผ้าเข้ารูป + ตรา % ที่หน้าอก) ----------
function buildBodySpace(kind, body, armL, foreL, armR, foreR, legL, legR) {
  var girl = kind === 'lyra', skin = CHAR_SKIN[kind], S = SUIT;
  var acc = S.accent[kind], accS = S.accentSoft[kind];

  var suitProf = girl
    ? [[0.001, 0.58], [0.098, 0.61], [0.102, 0.68], [0.082, 0.77], [0.095, 0.89], [0.108, 0.962], [0.072, 0.996], [0.042, 1.016], [0.001, 1.020]]
    : [[0.001, 0.58], [0.098, 0.61], [0.099, 0.68], [0.085, 0.77], [0.100, 0.90], [0.114, 0.966], [0.076, 1.000], [0.044, 1.018], [0.001, 1.022]];
  part(body, lathe(suitProf, 20), S.white, 0, 0, 0, 0, 0, 0, 1.06, 1.0, 0.76);
  part(body, lathe([[0.096, 0.61], [0.100, 0.68], [0.085, 0.77], [0.089, 0.805]], 18), S.navy, 0, 0, 0, 0, 0, 0, 1.08, 1.0, 0.78);
  part(body, new THREE.TorusGeometry(0.088, 0.010, 6, 18), acc, 0, 0.762, 0, Math.PI / 2, 0, 0, 1.08, 0.79, 1);

  // หัวไหล่ผ้านุ่มโค้งมน + ปกคอ
  var shX = girl ? 0.104 : 0.110;
  [-1, 1].forEach(function (s) {
    part(body, sph(0.036, 12, 10), S.white, s * shX, 0.968, 0, 0, 0, 0, 1.05, 0.88, 0.95);
    part(body, cap(0.006, 0.055, 3, 6), acc, s * shX, 0.994, 0, Math.PI / 2, 0, 0);
  });
  part(body, new THREE.TorusGeometry(0.050, 0.013, 6, 16), S.pearl, 0, 1.015, 0, Math.PI / 2, 0, 0);
  part(body, new THREE.TorusGeometry(0.051, 0.0048, 5, 16), acc, 0, 1.024, 0, Math.PI / 2, 0, 0);
  part(body, cap(0.030, 0.054, 4, 10), skin, 0, 1.036, 0);

  // แผงอกผ้านุ่ม + ตรา % เรืองแสงที่หน้าอก (บทพูดไคอ้างถึง)
  part(body, cap(0.050, 0.042, 4, 12), S.navy, 0, 0.892, 0.068, 0, 0, Math.PI / 2, 1.0, 1.0, 0.34);
  var ey = 0.892, ez = 0.087;
  part(body, cyl(0.031, 0.031, 0.008, 18), acc, 0, ey, ez, Math.PI / 2, 0, 0);
  part(body, sph(0.0070, 6, 4), '#FFFFFF', -0.010, ey + 0.010, ez + 0.005);
  part(body, sph(0.0070, 6, 4), '#FFFFFF',  0.010, ey - 0.010, ez + 0.005);
  part(body, bx(0.0048, 0.034, 0.004), '#FFFFFF', 0, ey, ez + 0.005, 0, 0, -0.78);

  if (girl) {
    // ชายเสื้อทูนิคสั้นเรียว (ขยายพ้นแนวสีกรมท่าทุกจุด ไร้การทะลุ)
    part(body, lathe([[0.132, 0.58], [0.118, 0.65], [0.099, 0.755]], 20), S.white, 0, 0, 0, 0, 0, 0, 1.09, 1.0, 0.83);
    part(body, new THREE.TorusGeometry(0.132, 0.0055, 5, 20), acc, 0, 0.582, 0, Math.PI / 2, 0, 0, 1.09, 0.83, 1);
  }

  // เป้พลังงานโค้งแนบหลัง
  part(body, cap(0.052, 0.105, 4, 10), S.pearl, 0, 0.865, -0.092, 0, 0, 0, 1.24, 1.0, 0.52);
  part(body, bx(0.072, 0.011, 0.011), acc, 0, 0.905, -0.120);
  part(body, bx(0.054, 0.009, 0.011), accS, 0, 0.825, -0.120);

  // แขนชุดนักบินผ้าเข้ารูป
  [[armL, foreL, -1], [armR, foreR, 1]].forEach(function (a) {
    var up = a[0], fo = a[1], s = a[2];
    part(up, closedUpperArmGeo(), S.white, 0, 0, 0);
    part(up, cyl(0.028, 0.027, 0.016, 10), acc, 0, -0.155, 0);
    part(fo, cap(0.024, 0.132, 4, 10), S.navy, 0, -0.082, 0);
    part(fo, cyl(0.025, 0.025, 0.016, 10), acc, 0, -0.150, 0);
    if (s < 0) part(fo, bx(0.024, 0.040, 0.011), accS, -0.014, -0.112, 0.021, 0, -0.45, 0);
    addHand(fo, S.white, s);
  });

  // ขาชุดนักบิน + บูตเพรียวแตะพื้น y = 0
  [[legL, -1], [legR, 1]].forEach(function (lg) {
    var g = lg[0], s = lg[1];
    part(g, lathe([[0.031, -0.42], [0.036, -0.34], [0.035, -0.27], [0.045, -0.16], [0.050, -0.05], [0.047, 0.0]], 14), S.navy, 0, 0, 0);
    part(g, cap(0.0055, 0.27, 3, 6), acc, s * 0.041, -0.215, 0);
    part(g, sph(0.024, 8, 6), S.pearl, 0, -0.268, 0.027, 0, 0, 0, 1.0, 1.15, 0.42);
    part(g, lathe([[0.034, -0.56], [0.038, -0.47], [0.040, -0.39]], 14), S.boot, 0, 0, 0);
    part(g, new THREE.TorusGeometry(0.040, 0.0055, 5, 14), acc, 0, -0.395, 0, Math.PI / 2, 0, 0);
    addSneaker(g, S.boot, acc, accS);
  });
}

function buildCharacter(kind, outfit) {
  outfit = outfit === 'space' ? 'space' : 'casual';
  var body = [], armLp = [], foreLp = [], armRp = [], foreRp = [], legLp = [], legRp = [];

  if (outfit === 'space') buildBodySpace(kind, body, armLp, foreLp, armRp, foreRp, legLp, legRp);
  else buildBodyCasual(kind, body, armLp, foreLp, armRp, foreRp, legLp, legRp);

  var mat = charBodyMat();
  var root = new THREE.Group();

  // 1) ลำตัว
  root.add(new THREE.Mesh(mergeColored(body), mat));

  // 2) ศีรษะ + ใบหน้า 256×256 + ผมเต็มทรง (1 Draw Call) + เปลือกตาปิดโค้งแนบใบหน้า
  var headG = new THREE.Group();
  headG.position.set(0, HEAD_Y, 0);
  headG.add(buildHeadMesh(kind, outfit));

  // ตำแหน่งตาบน texture ใบหน้า: ศูนย์กลาง y ≈ −0.018, x ≈ ±0.036 → เปลือกตาครอบ y −0.042..0.009
  // ช่วงมุม ±0.89 rad ทำให้เส้นตาปิดใน charBlinkTex (u = 0.258 / 0.742) ตกตรงตาพอดี
  var lidGeo = lathe([[0.0905, -0.042], [0.0935, -0.017], [0.0925, 0.009]], 20, -0.89, 1.78);
  lidGeo.scale(0.96, 1.0, 1.04);
  var lids = new THREE.Mesh(lidGeo, new THREE.MeshMatcapMaterial({
    matcap: charMatcapTex(), map: charBlinkTex(kind), transparent: true, depthWrite: false
  }));
  lids.visible = false;
  headG.add(lids);
  root.add(headG);

  // 3–6) แขนซ้าย-ขวา พร้อมข้อศอก foreL / foreR
  var armL = new THREE.Group(), armR = new THREE.Group();
  var foreL = new THREE.Group(), foreR = new THREE.Group();
  var sx = kind === 'lyra' ? 0.108 : 0.114;
  armL.position.set(-sx, SHOULDER_Y, 0); armR.position.set(sx, SHOULDER_Y, 0);
  armL.add(new THREE.Mesh(mergeColored(armLp), mat));
  armR.add(new THREE.Mesh(mergeColored(armRp), mat));
  foreL.position.set(0, ELBOW_DY, 0); foreR.position.set(0, ELBOW_DY, 0);
  foreL.add(new THREE.Mesh(mergeColored(foreLp), mat));
  foreR.add(new THREE.Mesh(mergeColored(foreRp), mat));
  armL.add(foreL); armR.add(foreR);
  armL.rotation.z = -0.10; armR.rotation.z = 0.10;

  // 7–8) ขาซ้าย-ขวา (หมุนที่สะโพก)
  var legL = new THREE.Group(), legR = new THREE.Group();
  legL.position.set(-0.054, HIP_Y, 0); legR.position.set(0.054, HIP_Y, 0);
  legL.add(new THREE.Mesh(mergeColored(legLp), mat));
  legR.add(new THREE.Mesh(mergeColored(legRp), mat));

  [armL, armR, legL, legR].forEach(function (g) { root.add(g); });

  return {
    root: root, armL: armL, armR: armR, foreL: foreL, foreR: foreR,
    legL: legL, legR: legR, head: headG, lids: lids, height: 1.32
  };
}
