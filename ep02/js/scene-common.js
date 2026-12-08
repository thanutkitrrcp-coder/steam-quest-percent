/* STEAM QUEST EP01 · scene-common.js — ของที่ใช้ร่วมทุกฉาก: ดาว เอฟเฟกต์ประตูมิติ (วงแหวนความคืบหน้าหนาชัด) และเพอร์ซี่
 * ผู้ดูแลด้านภาพ: Gemini · ดูข้อตกลงใน DESIGN_BRIEF.md
 */
'use strict';

function geoAt(list, geo, lx, ly, lz, base, rx, ry, rz, sx, sy, sz) {
  var m = new THREE.Matrix4();
  var q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0));
  m.compose(new THREE.Vector3(lx || 0, ly || 0, lz || 0), q, new THREE.Vector3(sx || 1, sy || 1, sz || 1));
  list.push({ geo: geo, m: base ? base.clone().multiply(m) : m });
}

function buildStars() {
  if (!SQ.world) return;
  var o = SQ.world.object3D;
  Env.stars.concat(Env.nebula).forEach(disposeObj); disposeObj(Env.dust);
  Env.stars = []; Env.nebula = []; Env.dust = null;
  var n = QP[SQ.quality].stars;
  if (n) [[0.24, 0xE0F8FF, n], [0.54, 0xA8DCFF, Math.round(n * 0.22)]].forEach(function (cfg) {
    var pos = new Float32Array(cfg[2] * 3);
    for (var i = 0; i < cfg[2]; i++) {
      var u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, rr = 38 + Math.random() * 12, s = Math.sqrt(1 - u * u);
      pos[i * 3] = rr * s * Math.cos(th); pos[i * 3 + 1] = Math.abs(rr * u) + 0.5; pos[i * 3 + 2] = rr * s * Math.sin(th);
    }
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var pts = new THREE.Points(geo, new THREE.PointsMaterial({
      color: cfg[1], size: cfg[0], map: dotTex(), transparent: true,
      depthWrite: false, blending: THREE.AdditiveBlending
    }));
    o.add(pts); Env.stars.push(pts);
  });
  if (qi() >= 1) [
    [-18, 10, -30, 120, 80, 255, 'p', 36], [18, 9, -28, 0, 210, 255, 'c', 34], [0, 24, -32, 160, 100, 255, 'v', 42]
  ].forEach(function (nb) {
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({
      map: nebulaTex(nb[3], nb[4], nb[5], nb[6]), transparent: true,
      opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    sp.position.set(nb[0], nb[1], nb[2]); sp.scale.set(nb[7], nb[7] * 0.65, 1); o.add(sp); Env.nebula.push(sp);
  });
  if (qi() >= 1) {
    var dn = qi() >= 2 ? 200 : 120, dpos = new Float32Array(dn * 3);
    for (var k = 0; k < dn; k++) {
      dpos[k * 3] = (Math.random() - 0.5) * 6.5;
      dpos[k * 3 + 1] = Math.random() * 3.2;
      dpos[k * 3 + 2] = -4.2 + Math.random() * 5.5;
    }
    var dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dpos, 3));
    Env.dust = new THREE.Points(dg, new THREE.PointsMaterial({
      color: hexOf(C.cyan), size: 0.022, map: dotTex(), transparent: true,
      opacity: 0.62, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    o.add(Env.dust);
  }
}

function holoRingTex(key, isOuter) {
  return canvasTex(key, 512, 512, function (c, W) {
    var cx = W / 2, cy = W / 2;
    c.lineCap = 'round';
    if (isOuter) {
      c.strokeStyle = 'rgba(0,229,255,0.42)'; c.lineWidth = 3;
      for (var i = 0; i < 6; i++) {
        var a0 = (i * Math.PI) / 3 + 0.08;
        c.beginPath(); c.arc(cx, cy, 236, a0, a0 + Math.PI / 3 - 0.16); c.stroke();
      }
      for (var t = 0; t < 72; t++) {
        var ang = (t * Math.PI * 2) / 72, major = t % 6 === 0;
        var r1 = major ? 214 : 222, r2 = 230;
        c.strokeStyle = major ? 'rgba(180,252,255,0.75)' : 'rgba(0,229,255,0.32)';
        c.lineWidth = major ? 2.6 : 1.3;
        c.beginPath();
        c.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
        c.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
        c.stroke();
      }
      c.fillStyle = 'rgba(255,75,180,0.82)';
      for (var q = 0; q < 4; q++) {
        var qa = q * Math.PI / 2 + Math.PI / 4;
        c.beginPath(); c.arc(cx + Math.cos(qa) * 236, cy + Math.sin(qa) * 236, 4.5, 0, Math.PI * 2); c.fill();
      }
    } else {
      c.strokeStyle = 'rgba(0,229,255,0.32)'; c.lineWidth = 2.2;
      c.setLineDash([28, 18, 8, 18]);
      c.beginPath(); c.arc(cx, cy, 206, 0, Math.PI * 2); c.stroke();
      c.setLineDash([]);
      c.strokeStyle = 'rgba(255,75,180,0.38)'; c.lineWidth = 3.5;
      for (var k = 0; k < 4; k++) {
        var b0 = k * Math.PI / 2 + 0.25;
        c.beginPath(); c.arc(cx, cy, 192, b0, b0 + 0.45); c.stroke();
      }
    }
  });
}

function buildSpacePortal(o) {
  var P = new THREE.Group(); P.position.set(PORTAL.x, PORTAL.y, PORTAL.z); o.add(P); Env.portal = P;
  Env.glow = new THREE.Mesh(new THREE.PlaneGeometry(3.35, 3.35), new THREE.MeshBasicMaterial({
    map: glowTex('rgba(0,229,255,0.44)', 'pc20'),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffffff
  }));
  Env.glow.position.z = -0.14; P.add(Env.glow);

  Env.ringA = null; Env.ringB = null;
  if (qi() >= 1) {
    Env.ringA = new THREE.Mesh(new THREE.PlaneGeometry(2.68, 2.68), new THREE.MeshBasicMaterial({
      map: holoRingTex('holoringA20', true), transparent: true, opacity: 0.65, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    Env.ringA.position.z = -0.115; P.add(Env.ringA);

    Env.ringB = new THREE.Mesh(new THREE.PlaneGeometry(2.44, 2.44), new THREE.MeshBasicMaterial({
      map: holoRingTex('holoringB20', false), transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending
    }));
    Env.ringB.position.z = -0.125; P.add(Env.ringB);
  }

  var back = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.96), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false,
    map: canvasTex('gate20', 1024, 1024, function (c, W) {
      var s = W / 1.96, inner = 1.48 * s, x0 = (W - inner) / 2;
      var g = c.createLinearGradient(0, x0, 0, x0 + inner);
      g.addColorStop(0, 'rgba(14,32,80,0.74)');
      g.addColorStop(0.5, 'rgba(9,19,52,0.80)');
      g.addColorStop(1, 'rgba(6,13,38,0.86)');
      chamfer(c, x0, x0, inner, inner, 26); c.fillStyle = g; c.fill();

      c.save(); chamfer(c, x0, x0, inner, inner, 26); c.clip();
      var sheen = c.createLinearGradient(x0, x0, x0 + inner * 0.75, x0 + inner * 0.75);
      sheen.addColorStop(0, 'rgba(180,248,255,0.09)'); sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
      c.fillStyle = sheen; c.fillRect(x0, x0, inner, inner);
      c.fillStyle = 'rgba(0,229,255,0.032)';
      for (var sy = x0 + 6; sy < x0 + inner; sy += 10) c.fillRect(x0, sy, inner, 2);
      c.restore();

      var f = 1.62 * s, f0 = (W - f) / 2;
      c.save(); c.shadowColor = '#00E5FF'; c.shadowBlur = 28; c.strokeStyle = '#00E5FF'; c.lineWidth = 7.5;
      chamfer(c, f0, f0, f, f, 36); c.stroke();
      c.shadowBlur = 0; c.lineWidth = 2.4; c.strokeStyle = 'rgba(230,254,255,0.92)';
      chamfer(c, f0, f0, f, f, 36); c.stroke(); c.restore();

      var f2 = 1.72 * s, f20 = (W - f2) / 2;
      c.strokeStyle = 'rgba(0,229,255,0.42)'; c.lineWidth = 2;
      chamfer(c, f20, f20, f2, f2, 44); c.stroke();
      c.fillStyle = 'rgba(140,248,255,0.65)';
      for (var t = -3; t <= 3; t++) {
        var ty = W / 2 + t * 56;
        c.fillRect(f20 - 12, ty - 2, 8, 4); c.fillRect(f20 + f2 + 4, ty - 2, 8, 4);
      }

      c.save(); c.shadowColor = '#FF4BB4'; c.shadowBlur = 24; c.strokeStyle = '#FF4BB4'; c.lineWidth = 8.5; c.lineCap = 'round'; c.lineJoin = 'round';
      var L = 82, cut = 34, o2 = f20 - 6, e2 = f20 + f2 + 6;
      c.beginPath(); c.moveTo(o2, o2 + cut + L); c.lineTo(o2, o2 + cut); c.lineTo(o2 + cut, o2); c.lineTo(o2 + cut + L, o2); c.stroke();
      c.beginPath(); c.moveTo(e2 - cut - L, o2); c.lineTo(e2 - cut, o2); c.lineTo(e2, o2 + cut); c.lineTo(e2, o2 + cut + L); c.stroke();
      c.beginPath(); c.moveTo(o2, e2 - cut - L); c.lineTo(o2, e2 - cut); c.lineTo(o2 + cut, e2); c.lineTo(o2 + cut + L, e2); c.stroke();
      c.beginPath(); c.moveTo(e2 - cut - L, e2); c.lineTo(e2 - cut, e2); c.lineTo(e2, e2 - cut); c.lineTo(e2, e2 - cut - L); c.stroke();
      c.restore();

      c.fillStyle = 'rgba(220,250,255,0.95)'; c.font = '600 22px ' + FONT; c.textAlign = 'center';
      c.fillText('PERCENTAGE DECODER · 100', W / 2, e2 + 34);
      c.fillStyle = 'rgba(0,229,255,0.75)';
      c.fillRect(W / 2 - 210, e2 + 25, 48, 3); c.fillRect(W / 2 + 162, e2 + 25, 48, 3);
    })
  }));
  back.position.z = -0.015; P.add(back);

  // วงแหวนความคืบหน้าหนาขึ้นเห็นชัดทั้ง 2 ฉาก (รัศมี 1.148–1.202 m ไม่โดนซุ้มประตูบัง)
  var track = new THREE.Mesh(new THREE.RingGeometry(1.152, 1.198, 96), new THREE.MeshBasicMaterial({
    color: 0x162458, transparent: true, opacity: 0.88, depthWrite: false
  }));
  track.position.z = -0.08; P.add(track);
  Env.arc = new THREE.Mesh(new THREE.RingGeometry(1.148, 1.202, 96, 1, Math.PI / 2, 0.0001), new THREE.MeshBasicMaterial({
    color: hexOf(C.mint), side: THREE.DoubleSide, depthWrite: false
  }));
  Env.arc.position.z = -0.075; P.add(Env.arc);
  Env.arcTip = new THREE.Sprite(new THREE.SpriteMaterial({
    map: dotTex(), color: hexOf(C.mint), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  Env.arcTip.scale.setScalar(0.15); Env.arcTip.position.set(0, 1.175, -0.07); P.add(Env.arcTip);
}

function setArcTarget(pct) { Env.arcTarget = Math.max(0, Math.min(1, pct)); }
function shockwave(color) {
  var m = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.04, 64), new THREE.MeshBasicMaterial({
    color: color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide
  }));
  m.position.set(PORTAL.x, PORTAL.y, PORTAL.z + 0.05); m.scale.setScalar(0.4); m.userData.t = 0;
  SQ.world.object3D.add(m); Env.shocks.push(m);
  Env.glowColor.set(color);
}
function updateEnv(t, dt) {
  if (Env.beams) Env.beams.forEach(function (b, k) { b.material.opacity = 0.72 + Math.sin(t * 2.2 + k) * 0.22; });
  if (Env.ringA) Env.ringA.rotation.z += dt * 0.08;
  if (Env.ringB) Env.ringB.rotation.z -= dt * 0.05;
  if (Env.pulse) {
    var p = (t % 4.5) / 4.5;
    Env.pulse.scale.setScalar(1 + p * (Env.pulse.userData.maxScale || 4));
    Env.pulse.material.opacity = 0.36 * (1 - p);
  }
  Env.beacons.forEach(function (b) { b.m.rotation.y += dt * 0.8; b.m.position.y = b.y + Math.sin(t * 1.3 + b.ph) * 0.12; });
  if (Env.stars[1]) Env.stars[1].material.opacity = 0.65 + Math.sin(t * 2.3) * 0.35;
  if (Env.dust) {
    var pa = Env.dust.geometry.attributes.position, arr = pa.array;
    for (var i = 1; i < arr.length; i += 3) { arr[i] += dt * 0.05; if (arr[i] > 3.2) arr[i] = 0; }
    pa.needsUpdate = true;
  }
  if (Env.arc && Math.abs(Env.arcPct - Env.arcTarget) > 0.001) {
    Env.arcPct += (Env.arcTarget - Env.arcPct) * Math.min(1, dt * 6.5);
    Env.arc.geometry.dispose();
    Env.arc.geometry = new THREE.RingGeometry(1.148, 1.202, 96, 1, Math.PI / 2, -Math.max(0.0001, Env.arcPct * Math.PI * 2));
    var a = Math.PI / 2 - Env.arcPct * Math.PI * 2;
    Env.arcTip.position.set(Math.cos(a) * 1.175, Math.sin(a) * 1.175, -0.07);
    Env.arcTip.visible = Env.arcPct > 0.005;
  }
  if (Env.glow) {
    Env.glow.material.color.lerp(Env.glowColor, Math.min(1, dt * 3));
    Env.glowColor.lerp(new THREE.Color(0xffffff), Math.min(1, dt * 0.8));
    Env.glow.scale.setScalar(1 + Math.sin(t * 1.5) * 0.025);
  }
  for (var k = Env.shocks.length - 1; k >= 0; k--) {
    var s = Env.shocks[k]; s.userData.t += dt; var q = s.userData.t / 0.9;
    s.scale.setScalar(0.4 + q * 2.2); s.material.opacity = Math.max(0, 1 - q);
    if (q >= 1) { disposeObj(s); Env.shocks.splice(k, 1); }
  }
}

// ---------- เพอร์ซี่ (หุ่นยนต์ AI คู่หู — มีคราบฝุ่นจาง ๆ เพราะเพิ่งตื่นจากการปิดเครื่อง แต่ยังน่ารัก) ----------
var percy = null, percyEyes = [];
function buildPercy(parent) {
  percyEyes = [];
  percy = ent(parent, { position: '0 0.88 -0.08', scale: '1.18 1.18 1.18' });
  var o = percy.object3D;

  // Matcap เปลือกขาวแบบมีคราบฝุ่น/รอยเก่าบาง ๆ ให้เข้ากับเนื้อเรื่องในห้องเก็บของ
  var dustyShell = canvasTex('percyDusty20', 128, 128, function (c) {
    c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128);
    var g = c.createRadialGradient(46, 40, 4, 64, 64, 64);
    g.addColorStop(0, '#FFFDF7'); g.addColorStop(0.28, '#EAE4D8'); g.addColorStop(0.78, '#A9A094'); g.addColorStop(1, '#84DCEB');
    c.fillStyle = g; c.beginPath(); c.arc(64, 64, 64, 0, Math.PI * 2); c.fill();
    for (var i = 0; i < 45; i++) {
      c.fillStyle = 'rgba(115,92,66,' + (0.04 + Math.random() * 0.08) + ')';
      c.beginPath(); c.arc(20 + Math.random() * 88, 28 + Math.random() * 78, 2 + Math.random() * 7, 0, Math.PI * 2); c.fill();
    }
  });
  var shellMat = new THREE.MeshMatcapMaterial({ matcap: dustyShell });
  var armorMat = new THREE.MeshMatcapMaterial({ matcap: matcap('#5EC8FF', '#1C5EC8', 'percyB20') });
  var darkMat = new THREE.MeshMatcapMaterial({ matcap: matcap('#1A2552', '#4C64C4', 'percyDark20') });
  var glowMat = function (col, op) {
    return new THREE.SpriteMaterial({ map: dotTex(), color: col, transparent: true, opacity: op || 1, depthWrite: false, blending: THREE.AdditiveBlending });
  };
  var cy = hexOf(C.cyan), pk = hexOf(C.pink);

  var whiteParts = [], armorParts = [], darkParts = [], cyanGlowParts = [], pinkGlowParts = [];

  geoAt(whiteParts, new THREE.SphereGeometry(0.102, 26, 18), 0, 0.005, 0, null, 0, 0, 0, 1.32, 0.98, 1.06);
  geoAt(armorParts, new THREE.BoxGeometry(0.036, 0.022, 0.135), 0, 0.098, -0.006, null, -0.08, 0, 0);
  geoAt(whiteParts, new THREE.BoxGeometry(0.018, 0.012, 0.115), 0, 0.108, -0.008, null, -0.08, 0, 0);
  geoAt(darkParts, new THREE.CylinderGeometry(0.036, 0.044, 0.034, 16), 0, -0.092, 0);
  geoAt(whiteParts, new THREE.SphereGeometry(0.068, 20, 14), 0, -0.145, 0, null, 0, 0, 0, 1.08, 0.96, 0.90);
  geoAt(armorParts, new THREE.CylinderGeometry(0.064, 0.048, 0.038, 18), 0, -0.172, 0);
  geoAt(darkParts, new THREE.CylinderGeometry(0.042, 0.026, 0.032, 16), 0, -0.198, 0);
  geoAt(darkParts, new THREE.TorusGeometry(0.021, 0.0045, 8, 18), 0, -0.132, 0.058);
  geoAt(cyanGlowParts, new THREE.CircleGeometry(0.016, 16), 0, -0.132, 0.060);
  geoAt(cyanGlowParts, new THREE.TorusGeometry(0.056, 0.0042, 8, 24), 0, -0.205, 0, null, Math.PI / 2, 0, 0);

  geoAt(darkParts, new THREE.SphereGeometry(0.101, 24, 16, -Math.PI * 0.37, Math.PI * 0.74, Math.PI * 0.27, Math.PI * 0.45),
    0, 0.005, 0.006, null, 0, 0, 0, 1.24, 0.90, 1.09);
  geoAt(cyanGlowParts, new THREE.TorusGeometry(0.096, 0.0032, 8, 28), 0, 0.004, 0.064, null, 0, 0, 0, 1.15, 0.76, 1);

  [-1, 1].forEach(function (sd) {
    geoAt(darkParts, new THREE.CylinderGeometry(0.036, 0.036, 0.024, 18), sd * 0.130, 0.005, 0, null, 0, 0, Math.PI / 2);
    geoAt(armorParts, new THREE.CylinderGeometry(0.028, 0.032, 0.024, 18), sd * 0.146, 0.005, 0, null, 0, 0, Math.PI / 2);
    geoAt(cyanGlowParts, new THREE.TorusGeometry(0.029, 0.0042, 8, 20), sd * 0.156, 0.005, 0, null, 0, Math.PI / 2, 0);
    geoAt(armorParts, new THREE.CylinderGeometry(0.0045, 0.0075, 0.058, 10), sd * 0.064, 0.112, -0.012, null, -0.22, 0, -sd * 0.34);
    geoAt(pinkGlowParts, new THREE.SphereGeometry(0.0115, 10, 8), sd * 0.075, 0.140, -0.019);
  });

  o.add(new THREE.Mesh(mergeGeos(whiteParts), shellMat));
  o.add(new THREE.Mesh(mergeGeos(armorParts), armorMat));
  o.add(new THREE.Mesh(mergeGeos(darkParts), darkMat));
  o.add(new THREE.Mesh(mergeGeos(cyanGlowParts), new THREE.MeshBasicMaterial({ color: cy })));
  o.add(new THREE.Mesh(mergeGeos(pinkGlowParts), new THREE.MeshBasicMaterial({ color: pk })));

  [-1, 1].forEach(function (sd) {
    var tg = new THREE.Sprite(glowMat(pk, 0.90));
    tg.position.set(sd * 0.075, 0.140, -0.019); tg.scale.setScalar(0.058); o.add(tg);
  });

  [-0.044, 0.044].forEach(function (x) {
    var eye = new THREE.Mesh(new THREE.CircleGeometry(0.017, 18), new THREE.MeshBasicMaterial({ color: cy }));
    eye.scale.set(0.88, 1.28, 1); eye.position.set(x, 0.016, 0.116); o.add(eye); percyEyes.push(eye);
    var eg = new THREE.Sprite(glowMat(cy, 0.92));
    eg.position.set(x, 0.016, 0.121); eg.scale.setScalar(0.078); o.add(eg); percyEyes.push(eg);
  });
  var smile = new THREE.Mesh(new THREE.TorusGeometry(0.019, 0.0036, 6, 16, Math.PI), new THREE.MeshBasicMaterial({ color: cy }));
  smile.rotation.z = Math.PI; smile.position.set(0, -0.020, 0.115); o.add(smile); percyEyes.push(smile);

  percy.arms = [-1, 1].map(function (sd) {
    var pivot = new THREE.Group(); pivot.position.set(sd * 0.072, -0.125, 0.005); o.add(pivot);
    var armParts = [];
    geoAt(armParts, new THREE.SphereGeometry(0.016, 10, 8), sd * 0.008, 0, 0);
    geoAt(armParts, new THREE.SphereGeometry(0.021, 12, 8), sd * 0.022, -0.036, 0.006, null, 0, 0, sd * 0.15, 0.82, 1.55, 0.85);
    pivot.add(new THREE.Mesh(mergeGeos(armParts), armorMat));
    pivot.rotation.z = sd * 0.45;
    return pivot;
  });

  var thr = new THREE.Sprite(glowMat(cy, 0.85));
  thr.position.y = -0.225; thr.scale.set(0.11, 0.15, 1); o.add(thr);
}
function percyEyeColor(hex) { percyEyes.forEach(function (e) { e.material.color.set(hex); }); }
