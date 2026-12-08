/* STEAM QUEST EP01 · scene-planet.js — ดาวร้อยละ (จุดที่ออกจากประตูหลังคืนผลึกแตก)
 * ผู้ดูแลด้านภาพ: Gemini · ดูข้อตกลงใน DESIGN_BRIEF.md หัวข้อ "ฉากดาวร้อยละ"
 * งบ: 10 draw calls (ต่ำกว่าเพดาน 15 calls) · ขอบในซุ้มประตูห่างศูนย์กลาง PORTAL > 1.25 m
 */
'use strict';

var Planet = { group: null, shards: null, beam: null, windows: null, aurora: null, veins: null };

function buildPlanet(o) {
  var G = new THREE.Group(); o.add(G); G.visible = false; Planet.group = G;
  var B = function (w, h, d) { return new THREE.BoxGeometry(w, h, d); };

  // ----- 1. ท้องฟ้าม่วงคราม + ดาวเคราะห์วงแหวนขนาดใหญ่ + แสงออโรรา -----
  var sky = new THREE.Mesh(new THREE.SphereGeometry(60, 28, 14), new THREE.MeshBasicMaterial({
    side: THREE.BackSide, depthWrite: false,
    map: canvasTex('plnSky20', 4, 512, function (c) {
      var g = c.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0.00, '#050618');
      g.addColorStop(0.30, '#161142');
      g.addColorStop(0.47, '#4B2374');
      g.addColorStop(0.51, '#26174E');
      g.addColorStop(1.00, '#070518');
      c.fillStyle = g; c.fillRect(0, 0, 4, 512);
    })
  }));
  sky.renderOrder = -1; G.add(sky);

  var moon = new THREE.Sprite(new THREE.SpriteMaterial({
    depthWrite: false,
    map: canvasTex('plnMoon20', 256, 256, function (c) {
      var g = c.createRadialGradient(96, 92, 8, 128, 128, 108);
      g.addColorStop(0.00, '#FFE4F9'); g.addColorStop(0.42, '#C874CE'); g.addColorStop(0.86, '#482276'); g.addColorStop(1.00, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(128, 128, 108, 0, Math.PI * 2); c.fill();
      c.save(); c.beginPath(); c.arc(128, 128, 106, 0, Math.PI * 2); c.clip();
      c.fillStyle = 'rgba(255,215,248,0.16)';
      c.fillRect(10, 74, 240, 14); c.fillRect(10, 114, 240, 18); c.fillRect(10, 152, 240, 12);
      c.restore();
      c.strokeStyle = 'rgba(255,205,244,0.62)'; c.lineWidth = 6.5;
      c.beginPath(); c.ellipse(128, 132, 122, 24, -0.22, 0, Math.PI * 2); c.stroke();
      c.strokeStyle = 'rgba(130,235,255,0.32)'; c.lineWidth = 2.5;
      c.beginPath(); c.ellipse(128, 132, 134, 28, -0.22, 0, Math.PI * 2); c.stroke();
    })
  }));
  moon.position.set(-16, 13.5, -34); moon.scale.set(16.5, 16.5, 1); G.add(moon);

  if (qi() >= 1) {
    var aurTex = canvasTex('plnAurora20', 512, 128, function (c, w, h) {
      var g = c.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0.0, 'rgba(0,229,255,0)');
      g.addColorStop(0.28, 'rgba(0,229,255,0.32)');
      g.addColorStop(0.55, 'rgba(165,120,255,0.38)');
      g.addColorStop(0.80, 'rgba(255,75,180,0.28)');
      g.addColorStop(1.0, 'rgba(255,75,180,0)');
      c.fillStyle = g;
      for (var i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(0, 78 + i * 8);
        c.bezierCurveTo(w * 0.3, 18 + i * 10, w * 0.65, 110 - i * 8, w, 46 + i * 6);
        c.lineTo(w, 64 + i * 8);
        c.bezierCurveTo(w * 0.65, 124 - i * 8, w * 0.3, 36 + i * 10, 0, 96 + i * 8);
        c.closePath(); c.fill();
      }
    });
    var aurGeo = new THREE.CylinderGeometry(36, 36, 9.5, 32, 1, true, Math.PI * 0.68, Math.PI * 0.64);
    Planet.aurora = new THREE.Mesh(aurGeo, new THREE.MeshBasicMaterial({
      map: aurTex, transparent: true, opacity: 0.72, side: THREE.BackSide,
      blending: THREE.AdditiveBlending, depthWrite: false
    }));
    Planet.aurora.position.set(0, 12.5, 0);
    G.add(Planet.aurora);
  }

  // ----- 2. พื้นดาว + รอยแยกพลังงานเรืองแสง -----
  var groundTex = canvasTex('plnGround20', 512, 512, function (c, w, h) {
    c.fillStyle = '#221B38'; c.fillRect(0, 0, w, h);
    for (var i = 0; i < 360; i++) {
      c.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '115,92,165' : '10,8,24') + ',' + (Math.random() * 0.24) + ')';
      c.beginPath(); c.arc(Math.random() * w, Math.random() * h, 2 + Math.random() * 14, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = 'rgba(0,229,255,0.44)'; c.lineWidth = 2.4;
    c.shadowColor = '#00E5FF'; c.shadowBlur = 6;
    for (var k = 0; k < 16; k++) {
      var x = Math.random() * w, y = Math.random() * h; c.beginPath(); c.moveTo(x, y);
      for (var j = 0; j < 5; j++) { x += (Math.random() - 0.5) * 86; y += (Math.random() - 0.5) * 86; c.lineTo(x, y); }
      c.stroke();
    }
  });
  groundTex.wrapS = groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(9, 9);
  var ground = new THREE.Mesh(new THREE.CircleGeometry(42, 44), new THREE.MeshBasicMaterial({ map: groundTex }));
  ground.rotation.x = -Math.PI / 2; G.add(ground);

  var veinTex = canvasTex('plnVeins20', 512, 512, function (c, w, h) {
    var cx = w / 2, cy = h / 2;
    c.strokeStyle = 'rgba(0,229,255,0.85)'; c.shadowColor = '#00E5FF'; c.shadowBlur = 12;
    c.lineWidth = 3.5;
    c.beginPath(); c.arc(cx, cy, 120, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 2.5;
    for (var i = 0; i < 12; i++) {
      var a = (i / 12) * Math.PI * 2 + 0.15;
      var rx = cx + Math.cos(a) * 124, ry = cy + Math.sin(a) * 124;
      c.beginPath(); c.moveTo(rx, ry);
      for (var s = 1; s <= 4; s++) {
        var r2 = 124 + s * 30;
        var a2 = a + (Math.random() - 0.5) * 0.28;
        c.lineTo(cx + Math.cos(a2) * r2, cy + Math.sin(a2) * r2);
      }
      c.stroke();
    }
  });
  Planet.veins = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), new THREE.MeshBasicMaterial({
    map: veinTex, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  Planet.veins.rotation.x = -Math.PI / 2; Planet.veins.position.set(0, 0.015, -1.2);
  G.add(Planet.veins);

  // ----- 3. ลานรับประตู + ซุ้มประตูฝั่งดาว + ภูเขาขอบฟ้า + เมืองไกล + หอผลึกแตกร้าว (1 Draw Call) -----
  var P = [], winList = [];
  var GZ = PORTAL.z - 0.14;
  P.push({ geo: new THREE.CylinderGeometry(2.65, 2.85, 0.07, 40), m: mtx(0, 0.035, -1.2), color: '#453D68' });
  P.push({ geo: new THREE.CylinderGeometry(2.05, 2.05, 0.076, 40), m: mtx(0, 0.04, -1.2), color: '#342D56' });
  P.push({ geo: new THREE.TorusGeometry(2.06, 0.018, 6, 48), m: mtx(0, 0.078, -1.2, 0, Math.PI / 2), color: '#00E5FF' });

  [-1, 1].forEach(function (s) {
    P.push({ geo: new THREE.CylinderGeometry(0.11, 0.15, 1.55, 8), m: mtx(s * 1.44, 0.80, GZ), color: '#564F84' });
    P.push({ geo: new THREE.OctahedronGeometry(0.16, 0), m: mtx(s * 1.44, 1.66, GZ), color: '#7FE9FF' });
  });
  P.push({ geo: new THREE.TorusGeometry(1.44, 0.11, 8, 28, Math.PI), m: mtx(0, PORTAL.y, GZ), color: '#564F84' });
  P.push({ geo: new THREE.OctahedronGeometry(0.18, 0), m: mtx(0, PORTAL.y + 1.56, GZ), color: '#FF75C8' });

  for (var m = 0; m < 18; m++) {
    var ma = (m / 18) * Math.PI * 2;
    var mr = 31 + (m % 3) * 2.5, mh = 2.6 + (m % 4) * 1.2;
    P.push({
      geo: new THREE.ConeGeometry(4.5 + (m % 3) * 1.4, mh, 5),
      m: mtx(Math.sin(ma) * mr, mh * 0.45, -Math.cos(ma) * mr, ma),
      color: '#1A1434'
    });
  }

  for (var i = 0; i < 28; i++) {
    var ang = -Math.PI * 0.92 + (i / 27) * Math.PI * 1.84;
    var r = 18.5 + (i % 3) * 3.2;
    var wB = 1.5 + (i % 2) * 0.6, hgt = 2.4 + ((i * 7) % 5) * 1.4;
    var bx0 = Math.sin(ang) * r, bz0 = -Math.cos(ang) * r;
    P.push({ geo: B(wB, hgt, 1.5), m: mtx(bx0, hgt / 2, bz0, -ang), color: i % 4 ? '#1B1633' : '#272048' });
    if (i % 3 !== 1) {
      for (var wy = 0.85; wy < hgt - 0.55; wy += 0.72) {
        if (((i + Math.round(wy * 3)) % 3) === 0) {
          [-0.30, 0.30].forEach(function (wxOff, wi) {
            if ((i + wi) % 2 === 0) {
              var base = mtx(bx0, wy, bz0, -ang);
              var lm = new THREE.Matrix4().makeTranslation(wxOff, 0, 0.77);
              winList.push({ geo: new THREE.PlaneGeometry(0.26, 0.15), m: base.multiply(lm) });
            }
          });
        }
      }
    }
  }

  var sx = 7.8, sz = -21.5;
  P.push({ geo: new THREE.CylinderGeometry(0.45, 1.38, 8.2, 6), m: mtx(sx, 4.1, sz), color: '#2A2250' });
  P.push({ geo: new THREE.OctahedronGeometry(1.42, 0), m: mtx(sx, 9.0, sz, 0.25, 0.20), color: '#78D8FF' });
  P.push({ geo: new THREE.OctahedronGeometry(0.62, 0), m: mtx(sx + 1.05, 10.3, sz + 0.4, 0.6, 0.5), color: '#9CEEFF' });
  P.push({ geo: new THREE.OctahedronGeometry(0.48, 0), m: mtx(sx - 0.92, 8.5, sz + 0.5, -0.4, 0.3), color: '#FF78CC' });

  for (var k = 0; k < 18; k++) {
    var a2 = (k / 18) * Math.PI * 2 + 0.3, rr = 4.2 + (k % 4) * 1.65;
    P.push({
      geo: new THREE.ConeGeometry(0.18 + (k % 3) * 0.08, 0.5 + (k % 4) * 0.35, 5),
      m: mtx(Math.sin(a2) * rr, 0.2, -Math.cos(a2) * rr - 1, a2, 0.28 * ((k % 2) ? 1 : -1)),
      color: '#3A326C'
    });
  }
  G.add(new THREE.Mesh(mergeColored(P), toonMat()));

  if (winList.length) {
    Planet.windows = new THREE.Mesh(mergeGeos(winList), new THREE.MeshBasicMaterial({
      color: 0xFFE6A8, side: THREE.DoubleSide
    }));
    G.add(Planet.windows);
  }

  var S = [];
  for (var j = 0; j < 28; j++) {
    var aa = (j / 28) * Math.PI * 2, rad = 3.5 + (j % 5) * 1.3;
    var g = new THREE.OctahedronGeometry(0.095 + (j % 3) * 0.032, 0); g.scale(0.82, 1.75, 0.82);
    S.push({ geo: g, m: mtx(Math.sin(aa) * rad, 0.72 + (j % 4) * 0.54, -Math.cos(aa) * rad - 1.1, aa) });
  }
  Planet.shards = new THREE.Mesh(mergeGeos(S), new THREE.MeshBasicMaterial({
    color: 0x7FE9FF, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false
  }));
  G.add(Planet.shards);

  if (qi() >= 1) {
    Planet.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 1.25, 12.0, 8, 1, true), new THREE.MeshBasicMaterial({
      color: 0xEE9EFF, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
    }));
    Planet.beam.position.set(sx, 7.6, sz);
    G.add(Planet.beam);
  }

  return G;
}

function updatePlanet(t, dt) {
  if (Planet.shards) {
    Planet.shards.position.y = Math.sin(t * 0.8) * 0.05;
    Planet.shards.material.opacity = 0.62 + Math.sin(t * 1.3) * 0.16;
  }
  if (Planet.beam) Planet.beam.material.opacity = 0.20 + Math.sin(t * 2.1) * 0.07;
  if (Planet.aurora) Planet.aurora.material.opacity = 0.62 + Math.sin(t * 0.65) * 0.14;
  if (Planet.veins) Planet.veins.material.opacity = 0.58 + Math.sin(t * 1.5) * 0.16;
  // ไฟเมืองตกเป็นช่วง (ตามเรื่อง) แบบค่อย ๆ หรี่ ไม่กะพริบแรง
  if (Planet.windows) { var dim = Math.max(0, -Math.sin(t * 0.9) - 0.6) * 1.6; Planet.windows.material.color.setRGB(1 - dim * 0.45, 0.9 - dim * 0.35, 0.66 - dim * 0.1); }
}
