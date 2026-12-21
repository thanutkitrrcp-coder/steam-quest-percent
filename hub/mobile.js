// ตัวช่วยอ่านบนมือถือ/แท็บเล็ต (ไฟล์กลาง: hub/mobile.js → คัดลอกไปไว้ที่ epXX/js/mobile.js ทุกตอน)
// 1) กล่องโจทย์ตัวใหญ่บนจอ  2) ซูมภาพในห้อง (ถ่างสองนิ้ว / ปุ่ม + −)  3) แนะนำให้หมุนจอเป็นแนวนอน
// ทำงานเฉพาะตอนเล่นบนจอ (ไม่ใช่ในแว่น VR) และเป็นอุปกรณ์จอสัมผัสหรือจอเล็ก
(function () {
  'use strict';
  var FOV0 = 80, FOV_MIN = 38;          // 80° = มุมปกติ, 38° ≈ ซูม 2 เท่า
  var zoomFov = FOV0, applied = FOV0;
  var box, txt, opts, zoomUI, tip, lastText = null, lastOpts = '', optSrc = [];
  var coarse = window.matchMedia && matchMedia('(pointer: coarse)').matches;

  function $(id) { return document.getElementById(id); }
  function small() { return Math.min(innerWidth, innerHeight) < 560; }   // จอเล็ก (มือถือ) แม้ไม่มีจอสัมผัส
  function onScreen() {   // กำลังเล่นบนจอ (ไม่ใช่หน้าเริ่ม ไม่ใช่ในแว่น)
    var ov = $('overlay'), inXR = window.SQ && SQ.inXR;
    return !!(!inXR && window.S && S.started && (!ov || ov.classList.contains('hidden')));
  }
  function helpOn() { return !!(onScreen() && (coarse || small())); }
  function cine() { return !!(window.CS && CS.active) || document.body.classList.contains('cine'); }

  function css() {
    var s = document.createElement('style');
    s.textContent = [
      '#qbox{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top));transform:translateX(-50%);z-index:5;',
      ' width:min(94vw,780px);box-sizing:border-box;background:rgba(8,14,40,.88);border:1.5px solid rgba(0,229,255,.7);',
      ' border-radius:14px;box-shadow:0 0 18px rgba(0,229,255,.25);color:#fff;font-family:Prompt,Sarabun,sans-serif;display:none;}',
      '#qbox.on{display:block;}',
      '#qbox .qh{display:flex;justify-content:space-between;align-items:center;padding:4px 12px;font-size:13px;color:#7FEFFF;',
      ' cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none;}',
      '#qbox .qt{padding:0 14px 10px;font-weight:600;line-height:1.55;white-space:pre-line;max-height:34vh;overflow:auto;',
      ' font-size:clamp(15px,min(4.4vw,5.2vh),24px);}',
      '#qbox.min .qt{display:none;}',
      '#qbox .qo{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 12px 12px;}',
      '#qbox .qo:empty{display:none;}',
      '#qbox .qo button{margin:0;min-height:46px;padding:6px 8px;border-radius:12px;font:700 clamp(16px,4.6vw,22px) Prompt,Sarabun,sans-serif;',
      ' color:#fff;background:rgba(0,229,255,.14);border:1.5px solid rgba(0,229,255,.8);-webkit-tap-highlight-color:transparent;}',
      '#qbox .qo button:active{background:rgba(0,229,255,.45);}',
      // มือถือแนวนอน: จอเตี้ย ย้ายกล่องไปมุมซ้ายบน แคบลง ไม่บังกลางฉาก
      '@media (orientation:landscape) and (max-height:560px){',
      ' #qbox{left:calc(10px + env(safe-area-inset-left));top:10px;transform:none;width:min(46vw,520px);}',
      ' #qbox .qt{font-size:clamp(14px,4.6vh,20px);max-height:42vh;padding:0 12px 8px;}',
      ' #qbox .qh{padding:3px 10px;font-size:12px;}',
      ' #qbox .qo button{min-height:38px;font-size:clamp(14px,4.4vh,19px);}}',
      '#zoomUI{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:5;display:none;flex-direction:column;gap:8px;}',
      '#zoomUI.on{display:flex;}',
      '#zoomUI button{width:46px;height:46px;margin:0;padding:0;border-radius:50%;font-size:22px;font-weight:700;color:#fff;',
      ' background:rgba(10,20,50,.6);border:1.5px solid rgba(0,229,255,.75);-webkit-tap-highlight-color:transparent;}',
      '#zoomUI button:active{background:rgba(0,229,255,.4);}',
      '#zoomUI .lv{font-size:12px;text-align:center;color:#BFF6FF;text-shadow:0 1px 3px #000;}',
      '#rotTip{position:fixed;left:50%;top:70%;transform:translate(-50%,-50%);z-index:12;display:none;width:min(84vw,340px);',
      ' padding:18px 16px;border-radius:16px;text-align:center;background:rgba(8,14,40,.94);border:1.5px solid #FFD166;',
      ' color:#fff;font:600 17px/1.5 Prompt,Sarabun,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.6);}',
      '#rotTip .ic{font-size:40px;display:block;animation:rotIc 1.6s ease-in-out infinite;}',
      '#rotTip small{display:block;margin-top:8px;font-weight:400;font-size:13px;color:#A9B3DD;}',
      '@keyframes rotIc{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(90deg)}}'
    ].join('');
    document.head.appendChild(s);
  }

  function build() {
    css();
    box = document.createElement('div'); box.id = 'qbox';
    box.innerHTML = '<div class="qh"><span>📜 โจทย์</span><span class="tg"></span></div><div class="qt"></div><div class="qo"></div>';
    document.body.appendChild(box);
    txt = box.querySelector('.qt'); opts = box.querySelector('.qo');
    // ปุ่มตัวเลือกบนจอ = กดปุ่มตัวเลือกในฉาก (แบบทดสอบ/ข้อเลือกตอบ)
    opts.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      var src = optSrc[+b.dataset.i]; if (src && src.object3D.visible) src.emit('click');
    });
    var min = false; try { min = localStorage.getItem('sq_qbox_min') === '1'; } catch (e) {}
    box.classList.toggle('min', min); tg();
    box.querySelector('.qh').addEventListener('click', function (e) {
      e.stopPropagation(); box.classList.toggle('min');
      try { localStorage.setItem('sq_qbox_min', box.classList.contains('min') ? '1' : '0'); } catch (er) {}
      tg();
    });

    zoomUI = document.createElement('div'); zoomUI.id = 'zoomUI';
    zoomUI.innerHTML = '<button type="button" data-z="in" aria-label="ซูมเข้า">＋</button>' +
      '<div class="lv">1.0×</div><button type="button" data-z="out" aria-label="ซูมออก">－</button>';
    document.body.appendChild(zoomUI);
    zoomUI.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      setZoom(b.dataset.z === 'in' ? zoomFov / 1.25 : zoomFov * 1.25);
    });
    ['touchstart', 'touchend', 'mousedown', 'mouseup'].forEach(function (ev) {
      zoomUI.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
      box.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });

    tip = document.createElement('div'); tip.id = 'rotTip';
    tip.innerHTML = '<span class="ic">📱</span>หมุนจอเป็นแนวนอน<br>จะเห็นฉากและตัวหนังสือชัดขึ้น<small>แตะเพื่อปิด</small>';
    tip.addEventListener('click', function () { tip.style.display = 'none'; });
    document.body.appendChild(tip);

    pinch();
    setInterval(tick, 250);
    addEventListener('resize', function () { if (innerWidth > innerHeight) tip.style.display = 'none'; });
  }
  function tg() { box.querySelector('.tg').textContent = box.classList.contains('min') ? 'แตะเพื่อเปิด ▾' : 'ย่อ ▴'; }

  // ---------- ซูม: เปลี่ยนมุมมองกล้อง (fov) ----------
  function setZoom(f) {
    zoomFov = Math.max(FOV_MIN, Math.min(FOV0, f));
    if (Math.abs(zoomFov - FOV0) < 0.5) zoomFov = FOV0;
    zoomUI.querySelector('.lv').textContent = (FOV0 / zoomFov).toFixed(1) + '×';
    applyFov();
  }
  function applyFov() {
    var cam = $('camera'); if (!cam) return;
    var want = (onScreen() && !cine()) ? zoomFov : FOV0;
    if (Math.abs(want - applied) < 0.01) return;
    applied = want; cam.setAttribute('camera', 'fov', want);
  }
  function pinch() {
    var d0 = 0, f0 = FOV0, active = false;
    function dist(t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy); }
    // ถ่างนิ้วได้ทั้งบนฉากและบนกล่องโจทย์ ยกเว้นบนปุ่ม/แป้นตัวเลข/เครื่องคิดเลข
    function onCanvas(e) { var t = e.target; return !!t && !(t.closest && t.closest('button, input, select, a, #pad2d, #calc2d, #zoomUI, #hud2d')); }
    addEventListener('touchstart', function (e) {
      if (e.touches.length === 2 && helpOn() && !cine() && onCanvas(e)) {
        active = true; d0 = dist(e.touches); f0 = zoomFov; e.preventDefault(); e.stopPropagation();
      }
    }, { capture: true, passive: false });
    addEventListener('touchmove', function (e) {
      if (!active || e.touches.length < 2) return;
      e.preventDefault(); e.stopPropagation();
      var d = dist(e.touches); if (d0 > 0 && d > 0) setZoom(f0 * d0 / d);
    }, { capture: true, passive: false });
    addEventListener('touchend', function (e) {
      if (!active) return; e.stopPropagation();
      if (e.touches.length === 0) active = false;
    }, { capture: true, passive: true });
  }

  // ---------- กล่องโจทย์: คัดลอกข้อความจากแผงโจทย์ในฉาก ----------
  function visibleChain(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }
  function tick() {
    var on = helpOn();
    zoomUI.classList.toggle('on', on && !cine());
    applyFov();
    var q = window.UI && UI.question, text = '';
    if (on && q && q.object3D && !cine() && visibleChain(q.object3D)) {
      var a = q.getAttribute('sq-text'); text = a && a.text ? String(a.text) : '';
    }
    if (text !== lastText) {
      lastText = text;
      txt.innerHTML = typeof fracHTML === 'function' ? fracHTML(text) : text.replace(/\[\[(\d+)\/(\d+)\]\]/g, '$1/$2');
    }
    // ตัวเลือกที่กำลังแสดงในฉาก
    var vis = [];
    if (on && !cine() && window.Assess && Assess.opts) Assess.opts.forEach(function (b) {
      if (b && b.object3D && visibleChain(b.object3D)) { var a = b.getAttribute('sq-text'); vis.push([b, a && a.text ? String(a.text) : '']); }
    });
    var sig = vis.map(function (v) { return v[1]; }).join('|');
    if (sig !== lastOpts) {
      lastOpts = sig; optSrc = vis.map(function (v) { return v[0]; });
      opts.innerHTML = vis.map(function (v, i) {
        return '<button type="button" data-i="' + i + '">' + (typeof fracHTML === 'function' ? fracHTML(v[1]) : v[1]) + '</button>';
      }).join('');
    }
    box.classList.toggle('on', !!text.trim() || vis.length > 0);
    // แนะนำหมุนจอ: มือถือแนวตั้ง ครั้งเดียวต่อการเปิด
    var playing = window.S && /^(level|tutorial|test|explain)$/.test(S.mode);
    if (on && playing && innerHeight > innerWidth && innerWidth < 600 && !cine()) {
      var shown = false; try { shown = sessionStorage.getItem('sq_rot_tip') === '1'; } catch (e) {}
      if (!shown) {
        try { sessionStorage.setItem('sq_rot_tip', '1'); } catch (e) {}
        tip.style.display = 'block'; setTimeout(function () { tip.style.display = 'none'; }, 6000);
      }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
