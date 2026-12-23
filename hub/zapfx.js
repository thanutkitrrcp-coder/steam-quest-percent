/* ไฟฟ้าวิ่งรอบการ์ด — 10 แบบ (วาดด้วย canvas 2D ไม่ใช้ภาพหรือไฟล์ภายนอก)
   ZapFX.draw(g, W, H, R, PAD, t, styleNo, col) : วาด 1 เฟรม ลงบน canvas ที่ setTransform ตาม dpr แล้ว
   col = 'r,g,b' (สีหลัก) · t = เวลาวินาที */
(function () {
  var seed = [], lastJ = -1, sparks = [];
  function jitter(t, rate) {                                        // สุ่มรูปหยักใหม่เป็นจังหวะ (เหมือนกระแสไฟกระตุก)
    var k = Math.floor(t * rate);
    if (k !== lastJ) { lastJ = k; seed = []; for (var i = 0; i < 256; i++) seed.push(Math.random() * 2 - 1); }
  }
  function mk(W, H, R) {                                            // จุดบนขอบสี่เหลี่ยมมุมโค้ง: คืน [x, y, nx, ny]
    var r = Math.min(R, W / 2, H / 2), sw = W - 2 * r, sh = H - 2 * r, arc = Math.PI * r / 2;
    var segs = [[sw, function (u) { return [r + u, 0, 0, -1]; }], [arc, function (u) { var a = -Math.PI / 2 + u / r; return [W - r + Math.cos(a) * r, r + Math.sin(a) * r, Math.cos(a), Math.sin(a)]; }],
      [sh, function (u) { return [W, r + u, 1, 0]; }], [arc, function (u) { var a = u / r; return [W - r + Math.cos(a) * r, H - r + Math.sin(a) * r, Math.cos(a), Math.sin(a)]; }],
      [sw, function (u) { return [W - r - u, H, 0, 1]; }], [arc, function (u) { var a = Math.PI / 2 + u / r; return [r + Math.cos(a) * r, H - r + Math.sin(a) * r, Math.cos(a), Math.sin(a)]; }],
      [sh, function (u) { return [0, H - r - u, -1, 0]; }], [arc, function (u) { var a = Math.PI + u / r; return [r + Math.cos(a) * r, r + Math.sin(a) * r, Math.cos(a), Math.sin(a)]; }]];
    var P = 0; segs.forEach(function (s) { P += s[0]; });
    var f = function (t) { var d = (((t % 1) + 1) % 1) * P; for (var i = 0; i < segs.length; i++) { if (d <= segs[i][0] || i === segs.length - 1) return segs[i][1](Math.min(d, segs[i][0])); d -= segs[i][0]; } };
    f.P = P; return f;
  }
  // เส้นตามขอบ จาก t0 ถอยหลัง len · off(i,u) = ระยะเบี่ยงออกจากขอบ
  function path(g, pt, PAD, t0, len, n, off) {
    g.beginPath();
    for (var i = 0; i <= n; i++) {
      var u = i / n, p = pt(t0 - len * u), j = off(i, u), x = PAD + p[0] + p[2] * j, y = PAD + p[1] + p[3] * j;
      if (i) g.lineTo(x, y); else g.moveTo(x, y);
    }
  }
  function stroke(g, col, a, w, blur) { g.lineWidth = w; g.strokeStyle = 'rgba(' + col + ',' + a + ')'; g.shadowColor = 'rgba(' + col + ',0.95)'; g.shadowBlur = blur; g.stroke(); }
  function boltRun(g, pt, PAD, head, len, amp, col, P) {           // สายฟ้าหยัก 3 ชั้น (เรือง · แกน · แกนขาว)
    var n = Math.max(8, Math.round(len * P / 7));
    var J = function (i, u) { return i === 0 ? 0 : seed[i % 256] * amp * (1 - u * 0.4); };
    path(g, pt, PAD, head, len, n, J); stroke(g, col, 0.35, 4, 18);
    path(g, pt, PAD, head, len * 0.85, n, J); stroke(g, col, 0.95, 1.8, 8);
    path(g, pt, PAD, head, len * 0.5, Math.max(4, n >> 1), function (i, u) { return J(i, u) * 0.6; }); stroke(g, '255,255,255', 0.85, 1, 0);
  }
  function glowDot(g, x, y, r, col, a) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,' + (0.95 * (a == null ? 1 : a)) + ')'); gr.addColorStop(0.3, 'rgba(' + col + ',' + (0.7 * (a == null ? 1 : a)) + ')'); gr.addColorStop(1, 'rgba(' + col + ',0)');
    g.shadowBlur = 0; g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  function branch(g, x, y, nx, ny, col, steps, spread) {
    g.beginPath(); g.moveTo(x, y);
    for (var s = 0; s < steps; s++) { x += nx * (2 + Math.random() * 3) + (Math.random() - 0.5) * spread; y += ny * (2 + Math.random() * 3) + (Math.random() - 0.5) * spread; g.lineTo(x, y); }
    stroke(g, col, 0.85, 1.2, 8);
  }
  function rim(g, pt, PAD, col, a, amp, P) {                        // ขอบเรืองทั้งรอบ
    path(g, pt, PAD, 0.00001, 1, Math.round(P / 8), function (i) { return amp ? seed[(i * 7) % 256] * amp : 0; }); stroke(g, col, a, 1.2, 10);
  }
  var RAINBOW = ['79,227,255', '255,79,216', '170,110,255', '255,209,102', '90,255,160', '255,120,90'];   // ฟ้า ชมพู ม่วง ทอง เขียว ส้ม
  function rimMulti(g, pt, PAD, a, amp, P, t) {                     // ขอบเรืองไล่หลายสี หมุนวนช้า ๆ
    var N = 48, RB = RAINBOW.map(function (c) { return c.split(',').map(Number); });
    for (var s2 = 0; s2 < N; s2++) {
      var u0 = s2 / N, u1 = (s2 + 1) / N, cu = ((u0 + t * 0.06) % 1) * RB.length, i0 = Math.floor(cu) % RB.length, i1 = (i0 + 1) % RB.length, f = cu - Math.floor(cu);
      var cc = [0, 1, 2].map(function (q) { return Math.round(RB[i0][q] * (1 - f) + RB[i1][q] * f); }).join(',');
      g.beginPath();
      for (var j = 0; j <= 4; j++) { var u = u0 + (u1 - u0) * j / 4, p = pt(u), d = amp ? seed[(Math.round(u * 400) * 7) % 256] * amp : 0, x = PAD + p[0] + p[2] * d, y = PAD + p[1] + p[3] * d; if (j) g.lineTo(x, y); else g.moveTo(x, y); }
      stroke(g, cc, a, 1.6, 10);
    }
  }
  var NAMES = ['สายฟ้าคู่ไล่กัน', 'พายุเทสลา', 'งูไฟฟ้า', 'วงจรนีออน', 'พลาสมาสองขั้ว', 'ฟ้าผ่าข้ามมุม', 'สนามพลังสั่น', 'สะเก็ดไฟกระเด็น', 'สายฟ้าสี่ทิศ', 'ชีพจรพลังงาน'];
  function draw(g, W, H, R, PAD, t, style, col, multi) {   // multi = สายฟ้าหลายสี (ขอบยังเป็นสี col)
    var pt = mk(W, H, R), P = pt.P, k;
    g.clearRect(-PAD, -PAD, W + PAD * 4, H + PAD * 4);
    g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.lineCap = 'round';
    switch (style) {
      case 1: default:                                              // 1 สายฟ้าคู่ไล่กัน
        jitter(t, 18); rim(g, pt, PAD, col, 0.22 + 0.06 * Math.sin(t * 5), 0, P);
        [0, 0.5].forEach(function (o) { var h = t * 0.32 + o, p = pt(h); boltRun(g, pt, PAD, h, 0.15, 5, col, P); glowDot(g, PAD + p[0], PAD + p[1], 14, col);
          if (Math.random() < 0.18) branch(g, PAD + p[0], PAD + p[1], p[2], p[3], col, 6, 6); });
        break;
      case 2:                                                       // 2 พายุเทสลา: สายฟ้าแรงรอบตัวทั้งใบ แต่ละสายเกิด-ค่อย ๆ ไถลไปตามขอบ-จางหาย (ช้าลงให้ดูหนักแน่น)
        jitter(t, 9);
        if (!draw.tz || t < draw.tzT) draw.tz = [];
        draw.tzT = t; var TZ = draw.tz;
        while (TZ.length < 5) TZ.push({ h: Math.random(), v: (Math.random() < 0.5 ? -1 : 1) * (0.015 + Math.random() * 0.025), L: 0.07 + Math.random() * 0.1, a: 4 + Math.random() * 5, b: t, life: 0.9 + Math.random() * 1.1, c: RAINBOW[(draw.tzN = ((draw.tzN || 0) + 1 + Math.floor(Math.random() * 2)) % RAINBOW.length)] });
        for (k = TZ.length - 1; k >= 0; k--) {
          var z = TZ[k], age = t - z.b; if (age > z.life) { TZ.splice(k, 1); continue; }
          var fa = Math.min(1, age / 0.18, (z.life - age) / 0.3), h2 = z.h + z.v * age;
          g.globalAlpha = Math.max(0, fa); boltRun(g, pt, PAD, h2, z.L, z.a, multi ? z.c : col, P); g.globalAlpha = 1;
        }
        if (multi) rimMulti(g, pt, PAD, 0.6 + 0.15 * Math.sin(t * 3), 2, P, t); else rim(g, pt, PAD, col, 0.3 + 0.12 * Math.sin(t * 3) + 0.06 * seed[3], 2.5, P);
        if (seed[9] > 0.75) { var pb = pt((seed[11] + 1) / 2); branch(g, PAD + pb[0], PAD + pb[1], pb[2], pb[3], multi ? RAINBOW[(seed[13] + 1) * 2.99 | 0] : col, 7, 9); }
        break;
      case 3:                                                       // 3 งูไฟฟ้า: ตัวเดียวยาว เลื้อยเป็นคลื่น
        jitter(t, 14); rim(g, pt, PAD, col, 0.14, 0, P);
        var h3 = t * 0.22, n3 = Math.round(0.42 * P / 5);
        var W3 = function (i, u) { return Math.sin(u * 26 - t * 14) * 5 * (1 - u) + seed[i % 256] * 1.5; };
        path(g, pt, PAD, h3, 0.42, n3, W3); stroke(g, col, 0.35, 6, 20);
        path(g, pt, PAD, h3, 0.42, n3, W3); stroke(g, col, 0.95, 2, 8);
        path(g, pt, PAD, h3, 0.2, n3 >> 1, W3); stroke(g, '255,255,255', 0.8, 1, 0);
        var p3 = pt(h3); glowDot(g, PAD + p3[0], PAD + p3[1], 16, col);
        break;
      case 4:                                                       // 4 วงจรนีออน: ขีดแสงเป็นจังหวะไหลรอบขอบ + จุดโหนดวงจร
        rim(g, pt, PAD, col, 0.18, 0, P);
        g.setLineDash([P * 0.05, P * 0.03]); g.lineDashOffset = -t * P * 0.25;
        path(g, pt, PAD, 0.00001, 1, Math.round(P / 6), function () { return 0; }); stroke(g, col, 0.85, 2.4, 12);
        g.setLineDash([2, P * 0.08 - 2]); g.lineDashOffset = t * P * 0.12;
        path(g, pt, PAD, 0.00001, 1, Math.round(P / 6), function () { return -5; }); stroke(g, '255,255,255', 0.9, 3, 10);
        g.setLineDash([]);
        for (k = 0; k < 8; k++) { var p4 = pt(k / 8 + 0.03), a4 = 0.5 + 0.5 * Math.sin(t * 6 + k * 1.7); glowDot(g, PAD + p4[0], PAD + p4[1], 6 + a4 * 5, col, a4); }
        break;
      case 5:                                                       // 5 พลาสมาสองขั้ว: ฟ้ากับชมพูวิ่งสวนทางกัน ปะทะแล้วแตกประกาย
        jitter(t, 18); var c2 = '255,79,216';
        rim(g, pt, PAD, col, 0.12, 0, P);
        var hA = t * 0.3, hB = -t * 0.3 + 0.5;
        boltRun(g, pt, PAD, hA, 0.14, 5, col, P); var pA = pt(hA); glowDot(g, PAD + pA[0], PAD + pA[1], 14, col);
        path(g, pt, PAD, hB + 0.14, 0.14, 40, function (i, u) { return i === 40 ? 0 : seed[(i * 3) % 256] * 5; }); stroke(g, c2, 0.4, 4, 18);
        path(g, pt, PAD, hB + 0.12, 0.12, 34, function (i, u) { return i === 34 ? 0 : seed[(i * 3) % 256] * 5; }); stroke(g, c2, 0.95, 1.8, 8);
        var pB = pt(hB); glowDot(g, PAD + pB[0], PAD + pB[1], 14, c2);
        var dd = Math.abs(((hA - hB) % 0.5 + 0.5) % 0.5); if (dd < 0.03 || dd > 0.47) { glowDot(g, PAD + pA[0], PAD + pA[1], 34, '255,255,255', 0.8); branch(g, PAD + pA[0], PAD + pA[1], pA[2], pA[3], c2, 8, 12); }
        break;
      case 6:                                                       // 6 ฟ้าผ่าข้ามมุม: มุมเรืองแสง แล้วมีสายฟ้าฟาดจากมุมหนึ่งไปอีกมุมเป็นระยะ
        jitter(t, 20); rim(g, pt, PAD, col, 0.2, 0, P);
        var C = [[0, 0], [W, 0], [W, H], [0, H]];
        C.forEach(function (c, i) { glowDot(g, PAD + c[0] + (i % 3 ? -6 : 6), PAD + c[1] + (i < 2 ? 6 : -6), 14 + 4 * Math.sin(t * 7 + i), col, 0.8); });
        var ph = t * 1.4, cyc = Math.floor(ph), fr = ph - cyc;
        if (fr < 0.35) { var a6 = C[cyc % 4], b6 = C[(cyc + 1) % 4], n6 = 22;
          for (var L6 = 0; L6 < 2; L6++) { g.beginPath(); for (k = 0; k <= n6; k++) { var u6 = k / n6, x6 = a6[0] + (b6[0] - a6[0]) * u6, y6 = a6[1] + (b6[1] - a6[1]) * u6, sp = Math.sin(u6 * Math.PI) * 14;
            x6 += seed[(k + L6 * 40) % 256] * sp; y6 += seed[(k * 3 + L6 * 40) % 256] * sp; if (k) g.lineTo(PAD + x6, PAD + y6); else g.moveTo(PAD + x6, PAD + y6); }
            stroke(g, L6 ? '255,255,255' : col, (1 - fr / 0.35) * (L6 ? 0.8 : 0.9), L6 ? 1 : 2.2, L6 ? 0 : 16); } }
        break;
      case 7:                                                       // 7 สนามพลังสั่น: ขอบทั้งใบสั่นเป็นสายฟ้าเบา ๆ มีคลื่นสว่างไล่รอบ
        jitter(t, 16);
        var n7 = Math.round(P / 6), wv = t * 0.5;
        path(g, pt, PAD, 0.00001, 1, n7, function (i, u) { var dw = Math.abs(((u - (1 - (wv % 1))) % 1 + 1.5) % 1 - 0.5); return seed[i % 256] * (1.5 + 5 * Math.max(0, 1 - dw * 8)); });
        stroke(g, col, 0.5, 3.5, 18);
        path(g, pt, PAD, 0.00001, 1, n7, function (i, u) { var dw = Math.abs(((u - (1 - (wv % 1))) % 1 + 1.5) % 1 - 0.5); return seed[i % 256] * (1.5 + 5 * Math.max(0, 1 - dw * 8)); });
        stroke(g, col, 0.9, 1.2, 6);
        var p7 = pt(wv); glowDot(g, PAD + p7[0], PAD + p7[1], 22, col, 0.6);
        break;
      case 8:                                                       // 8 สะเก็ดไฟกระเด็น: หัวประกายวิ่งรอบ พ่นสะเก็ดไฟที่ตกด้วยแรงโน้มถ่วง
        jitter(t, 18); rim(g, pt, PAD, col, 0.18, 0, P);
        var h8 = t * 0.28, p8 = pt(h8); boltRun(g, pt, PAD, h8, 0.1, 4, col, P); glowDot(g, PAD + p8[0], PAD + p8[1], 16, col);
        for (k = 0; k < 3; k++) sparks.push({ x: PAD + p8[0], y: PAD + p8[1], vx: p8[2] * (40 + Math.random() * 90) + (Math.random() - 0.5) * 80, vy: p8[3] * (40 + Math.random() * 90) - 40 - Math.random() * 60, life: 0.5 + Math.random() * 0.4, t: t });
        sparks = sparks.filter(function (s) { return t - s.t < s.life && sparks.length < 400; });
        sparks.forEach(function (s) { var a = t - s.t, x = s.x + s.vx * a, y = s.y + s.vy * a + 260 * a * a, al = 1 - a / s.life;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x - s.vx * 0.02, y - (s.vy + 520 * a) * 0.02); stroke(g, al > 0.5 ? '255,255,255' : col, al, 1.6, 6); });
        break;
      case 9:                                                       // 9 สายฟ้าสี่ทิศ: สี่หัววิ่งเร็ว หางสั้นคม
        jitter(t, 22); rim(g, pt, PAD, col, 0.2, 0, P);
        for (k = 0; k < 4; k++) { var h9 = t * 0.55 + k / 4, p9 = pt(h9); boltRun(g, pt, PAD, h9, 0.08, 4, col, P); glowDot(g, PAD + p9[0], PAD + p9[1], 11, col); }
        break;
      case 10:                                                      // 10 ชีพจรพลังงาน: คลื่นหัวใจเต้น (ECG) วิ่งรอบขอบ
        rim(g, pt, PAD, col, 0.2, 0, P);
        var h10 = t * 0.3, n10 = Math.round(0.3 * P / 3);
        var E = function (i, u) { var x = u * 10; if (x < 1) return 0; if (x < 1.3) return -(x - 1) / 0.3 * 4; if (x < 1.6) return -4 + (x - 1.3) / 0.3 * 22; if (x < 1.9) return 18 - (x - 1.6) / 0.3 * 26; if (x < 2.2) return -8 + (x - 1.9) / 0.3 * 8; if (x > 3 && x < 3.8) return Math.sin((x - 3) / 0.8 * Math.PI) * 5; return 0; };
        path(g, pt, PAD, h10, 0.3, n10, E); g.save(); var gL = 1; stroke(g, col, 0.35, 5, 18); g.restore();
        path(g, pt, PAD, h10, 0.3, n10, function (i, u) { return E(i, u); });
        var fade = g.createLinearGradient(0, 0, 1, 1); stroke(g, col, 0.95, 2, 8);
        var p10 = pt(h10 - 0.016); glowDot(g, PAD + p10[0] + p10[2] * 18, PAD + p10[1] + p10[3] * 18, 10, col, 0.9);
        break;
    }
    g.shadowBlur = 0; g.globalCompositeOperation = 'source-over';
  }
  window.ZapFX = { draw: draw, names: NAMES, count: 10 };
})();
