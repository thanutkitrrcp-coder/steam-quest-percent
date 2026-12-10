/* STEAM QUEST EP01 · ui-style.js — หน้าตาแผงข้อความ ปุ่ม และช่องคริสตัล
 * ผู้ดูแลด้านภาพ: Gemini · ดูข้อตกลงใน DESIGN_BRIEF.md
 * ข้อตกลง: drawChrome(ctx, W, H, ppm, accent, isBtn, hover) และ cellTexture(kind) kind = off | cyan | pink | flash
 */
'use strict';

function drawChrome(ctx, W, H, ppm, accent, isBtn, hover) {
  var hi = QUALITY_ORDER.indexOf(SQ.quality) >= 1;
  var m = Math.max(5, Math.min(W, H) * (isBtn ? 0.095 : 0.052));
  var x = m, y = m, w = W - m * 2, h = H - m * 2;
  var cut = isBtn ? Math.min(h * 0.42, 22) : Math.min(w, h) * 0.11;
  var r = isBtn ? h / 2 : Math.min(w, h) * 0.10;

  function traceShape(px, py, pw, ph, c) {
    if (isBtn) roundRect(ctx, px, py, pw, ph, Math.min(ph / 2, r));
    else chamfer(ctx, px, py, pw, ph, Math.max(4, c));
  }

  // พื้นหลังกระจกโฮโลแกรมเข้ม คอนทราสต์สูง อ่านชัดทั้งในห้องเก็บของสว่างและดาวร้อยละมืด
  var bg = ctx.createLinearGradient(0, y, 0, y + h);
  if (isBtn) {
    if (hover) {
      bg.addColorStop(0, rgba(accent, 0.65));
      bg.addColorStop(0.5, rgba(accent, 0.36));
      bg.addColorStop(1, 'rgba(9,20,54,0.88)');
    } else {
      bg.addColorStop(0, rgba(accent, 0.30));
      bg.addColorStop(0.45, 'rgba(9,19,50,0.82)');
      bg.addColorStop(1, 'rgba(5,12,34,0.90)');
    }
  } else {
    bg.addColorStop(0, rgba(accent, 0.22));
    bg.addColorStop(0.16, 'rgba(10,20,52,0.85)');
    bg.addColorStop(0.76, 'rgba(6,13,36,0.89)');
    bg.addColorStop(1, rgba(accent, 0.16));
  }

  ctx.save();
  if (hi) {
    ctx.shadowColor = rgba(accent, hover ? 0.95 : 0.62);
    ctx.shadowBlur = m * (hover ? 1.5 : 1.0);
  }
  traceShape(x, y, w, h, cut);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.restore();

  if (hi) {
    ctx.save();
    traceShape(x, y, w, h, cut);
    ctx.clip();
    var shine = ctx.createLinearGradient(x, y, x + w * 0.6, y + h * 0.85);
    shine.addColorStop(0, isBtn ? (hover ? 'rgba(255,255,255,0.26)' : 'rgba(255,255,255,0.13)') : 'rgba(220,248,255,0.11)');
    shine.addColorStop(0.38, 'rgba(255,255,255,0.03)');
    shine.addColorStop(0.55, 'rgba(255,255,255,0)');
    ctx.fillStyle = shine;
    ctx.fillRect(x, y, w, h);

    if (!isBtn) {
      ctx.fillStyle = rgba(accent, 0.032);
      var step = Math.max(4, Math.round(ppm * 0.009));
      for (var sy = y + step; sy < y + h; sy += step * 2) ctx.fillRect(x, sy, w, 1);
      var topGlow = ctx.createLinearGradient(0, y, 0, y + h * 0.16);
      topGlow.addColorStop(0, rgba(accent, 0.20));
      topGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = topGlow;
      ctx.fillRect(x, y, w, h * 0.16);
    }
    ctx.restore();
  }

  var lw = Math.max(1.8, ppm * (isBtn ? (hover ? 0.0055 : 0.0044) : 0.0038));
  ctx.save();
  if (hi) {
    ctx.shadowColor = rgba(accent, hover ? 0.95 : 0.72);
    ctx.shadowBlur = lw * 2.4;
  }
  ctx.lineWidth = lw;
  ctx.strokeStyle = rgba(accent, isBtn ? (hover ? 1.0 : 0.92) : 0.88);
  traceShape(x, y, w, h, cut);
  ctx.stroke();
  ctx.restore();

  var inset = Math.max(3, lw * 1.9);
  if (w > inset * 4 && h > inset * 4) {
    ctx.lineWidth = Math.max(1, lw * 0.42);
    ctx.strokeStyle = isBtn ? 'rgba(255,255,255,0.22)' : 'rgba(210,245,255,0.20)';
    traceShape(x + inset, y + inset, w - inset * 2, h - inset * 2, Math.max(3, cut - inset * 0.6));
    ctx.stroke();
  }

  ctx.strokeStyle = hover ? 'rgba(255,255,255,0.72)' : 'rgba(230,252,255,0.42)';
  ctx.lineWidth = Math.max(1.2, lw * 0.45);
  var topPad = isBtn ? r : cut + 4;
  if (w > topPad * 2 + 8) {
    ctx.beginPath();
    ctx.moveTo(x + topPad, y + lw * 0.55);
    ctx.lineTo(x + w - topPad, y + lw * 0.55);
    ctx.stroke();
  }

  if (isBtn) {
    var tickH = h * 0.30;
    ctx.strokeStyle = hover ? '#FFFFFF' : rgba(accent, 0.85);
    ctx.lineWidth = Math.max(2, lw * 0.75);
    ctx.lineCap = 'round';
    var tx1 = x + Math.min(r * 0.55, 16), tx2 = x + w - Math.min(r * 0.55, 16);
    if (w > h * 1.45) {
      ctx.beginPath();
      ctx.moveTo(tx1, y + h * 0.5 - tickH * 0.5); ctx.lineTo(tx1, y + h * 0.5 + tickH * 0.5);
      ctx.moveTo(tx2, y + h * 0.5 - tickH * 0.5); ctx.lineTo(tx2, y + h * 0.5 + tickH * 0.5);
      ctx.stroke();
    }
  } else {
    var L = Math.min(w, h) * 0.16;
    var bt = Math.max(2.6, ppm * 0.0068);
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.lineWidth = bt;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (hi) { ctx.shadowColor = accent; ctx.shadowBlur = bt * 2.4; }
    ctx.beginPath(); ctx.moveTo(x, y + cut + L); ctx.lineTo(x, y + cut); ctx.lineTo(x + cut, y); ctx.lineTo(x + cut + L, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w - cut - L, y); ctx.lineTo(x + w - cut, y); ctx.lineTo(x + w, y + cut); ctx.lineTo(x + w, y + cut + L); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x, y + h - cut - L); ctx.lineTo(x, y + h - cut); ctx.lineTo(x + cut, y + h); ctx.lineTo(x + cut + L, y + h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + w - cut - L, y + h); ctx.lineTo(x + w - cut, y + h); ctx.lineTo(x + w, y + h - cut); ctx.lineTo(x + w, y + h - cut - L); ctx.stroke();

    var barW = Math.min(w * 0.22, Math.max(24, ppm * 0.14));
    ctx.strokeStyle = 'rgba(235,252,255,0.85)';
    ctx.lineWidth = Math.max(2, bt * 0.65);
    ctx.beginPath();
    ctx.moveTo(x + w * 0.5 - barW * 0.5, y); ctx.lineTo(x + w * 0.5 + barW * 0.5, y);
    ctx.moveTo(x + w * 0.5 - barW * 0.32, y + h); ctx.lineTo(x + w * 0.5 + barW * 0.32, y + h);
    ctx.stroke();
    ctx.restore();
  }
}

function cellTexture(kind) {
  return canvasTex('cell20_' + kind, 128, 128, function (c) {
    var p = 12, s = 128 - p * 2, r = 13;

    if (kind === 'off') {
      var og = c.createLinearGradient(0, p, 0, p + s);
      og.addColorStop(0, 'rgba(24,44,96,0.78)');
      og.addColorStop(0.55, 'rgba(13,25,62,0.86)');
      og.addColorStop(1, 'rgba(8,16,44,0.92)');
      roundRect(c, p, p, s, s, r);
      c.fillStyle = og;
      c.fill();
      roundRect(c, p + 6, p + 6, s - 12, s - 12, r - 4);
      c.strokeStyle = 'rgba(0,229,255,0.18)';
      c.lineWidth = 1.5;
      c.stroke();
      roundRect(c, p, p, s, s, r);
      c.strokeStyle = 'rgba(0,229,255,0.58)';
      c.lineWidth = 2.6;
      c.stroke();
      c.fillStyle = 'rgba(140,245,255,0.45)';
      c.fillRect(p + 10, p + 10, 4, 4);
      c.fillRect(p + s - 14, p + s - 14, 4, 4);
      return;
    }

    if (kind === 'flash') {
      c.save();
      c.shadowColor = '#7FF6FF';
      c.shadowBlur = 16;
      var fg = c.createRadialGradient(64, 64, 6, 64, 64, s * 0.62);
      fg.addColorStop(0, '#72B0FF');
      fg.addColorStop(0.6, '#2746A8');
      fg.addColorStop(1, '#142466');
      roundRect(c, p, p, s, s, r);
      c.fillStyle = fg;
      c.fill();
      c.restore();
      roundRect(c, p, p, s, s, r);
      c.lineWidth = 3.6;
      c.strokeStyle = '#C8FCFF';
      c.stroke();
      roundRect(c, p + 9, p + 9, s - 18, s - 18, r - 5);
      c.lineWidth = 2;
      c.strokeStyle = 'rgba(255,255,255,0.65)';
      c.stroke();
      return;
    }

    var pal = kind === 'cyan'
      ? { glow: '#00E5FF', core: '#E8FFFF', mid: '#38E8FF', bot: '#0084BA', rim: '#D8FFFF', facet: 'rgba(255,255,255,0.62)' }
      : { glow: '#FF4BB4', core: '#FFE6F6', mid: '#FF54BA', bot: '#A8126C', rim: '#FFD9F0', facet: 'rgba(255,240,250,0.62)' };

    c.save();
    c.shadowColor = pal.glow;
    c.shadowBlur = 18;
    var g = c.createLinearGradient(p, p, p, p + s);
    g.addColorStop(0, pal.core);
    g.addColorStop(0.42, pal.mid);
    g.addColorStop(1, pal.bot);
    roundRect(c, p, p, s, s, r);
    c.fillStyle = g;
    c.fill();
    c.restore();

    c.save();
    roundRect(c, p, p, s, s, r);
    c.clip();
    var sh = c.createLinearGradient(p, p, p + s * 0.78, p + s * 0.78);
    sh.addColorStop(0, pal.facet);
    sh.addColorStop(0.48, 'rgba(255,255,255,0.08)');
    sh.addColorStop(0.52, 'rgba(255,255,255,0)');
    c.fillStyle = sh;
    c.beginPath(); c.moveTo(p, p); c.lineTo(p + s, p); c.lineTo(p, p + s); c.closePath();
    c.fill();
    var core = c.createRadialGradient(64, 58, 4, 64, 64, s * 0.42);
    core.addColorStop(0, 'rgba(255,255,255,0.65)');
    core.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = core;
    c.fillRect(p, p, s, s);
    c.restore();

    roundRect(c, p + 8, p + 8, s - 16, s - 16, r - 5);
    c.lineWidth = 1.6;
    c.strokeStyle = 'rgba(255,255,255,0.45)';
    c.stroke();

    roundRect(c, p, p, s, s, r);
    c.lineWidth = 3.2;
    c.strokeStyle = pal.rim;
    c.stroke();
  });
}
