// โหมดจอแบน (ไฟล์กลาง: hub/flat.js → คัดลอกไปไว้ที่ epXX/js/flat.js)
// เล่นบนจอ (มือถือ แท็บเล็ต โน้ตบุ๊ก PC โปรเจกเตอร์) ตัวหนังสือและปุ่มย้ายมาอยู่บนหน้าจอ ปรับขนาดตามจอ
// ฉาก 3 มิติเหลือไว้ดูภาพ (ประตู ตาราง 100 ช่อง ตัวละคร) · ใส่แว่น VR = กลับเป็นแผงในห้องแบบเดิมทันที
//   1) แผงโจทย์บนจอ: โจทย์ + แถบสถานะด่าน + คำใบ้เพอร์ซี่ (จอแนวนอน) + ปุ่มตัวเลือกตัวใหญ่
//   2) แผงตอบบนจอ (#pad2d เดิม): แนวตั้งอยู่ล่าง แนวนอนอยู่ขวา
//   3) ขนาดตัวอักษร 4 ระดับ (ปุ่ม "ตัวอักษร" มุมจอ) จำค่าไว้ในเครื่อง · ระดับใหญ่มากสำหรับฉายโปรเจกเตอร์
//   4) ซูมภาพในฉาก: ถ่างนิ้ว / ลูกกลิ้งเมาส์ / ปุ่ม ＋ －
(function () {
  'use strict';
  var FOV0 = 80, FOV_MIN = 38;
  var FS = [['เล็ก', 0.9], ['กลาง', 1], ['ใหญ่', 1.2], ['ใหญ่มาก', 1.45]];
  var fsI = 1, zoomFov = FOV0, applied = FOV0, flatOn = false, land = false;
  var box, qa, qt, qs, qm, qh, qo, zoomUI, tip, fsBtn, last = {}, optSrc = [];

  function $(id) { return document.getElementById(id); }
  function started() { var ov = $('overlay'); return !!(window.S && S.started && (!ov || ov.classList.contains('hidden'))); }
  function inXR() { return !!(window.SQ && SQ.inXR); }
  function cine() { return !!(window.CS && CS.active) || document.body.classList.contains('cine'); }
  function txtOf(e) { var a = e && e.getAttribute && e.getAttribute('sq-text'); return a && a.text ? String(a.text) : ''; }
  function rich(s) { return typeof fracHTML === 'function' ? fracHTML(s) : String(s).replace(/\[\[(\d+)\/(\d+)\]\]/g, '$1/$2'); }
  function visibleChain(o) { for (; o; o = o.parent) if (!o.visible) return false; return true; }

  // ---------- หน้าตา ----------
  var PADW = 'clamp(232px, 29vw, 400px)';
  function css() {
    var s = document.createElement('style');
    s.textContent = [
      ':root{--fs:1}',
      // แผงโจทย์
      '#qbox{position:fixed;left:50%;top:calc(64px + env(safe-area-inset-top));transform:translateX(-50%);z-index:5;width:min(94vw,820px);',
      ' box-sizing:border-box;background:rgba(8,14,40,.9);border:1.5px solid rgba(0,229,255,.7);border-radius:14px;',
      ' box-shadow:0 0 18px rgba(0,229,255,.22);color:#fff;font-family:Prompt,Sarabun,sans-serif;display:none;max-height:calc(100vh - 90px);overflow:auto;}',
      '#qbox.on{display:block;}',
      '#qbox .qh{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:5px 12px 2px;',
      ' font-size:calc(12.5px*var(--fs));color:#7FEFFF;cursor:pointer;user-select:none;-webkit-tap-highlight-color:transparent;}',
      '#qbox .qh .st{color:#A9B3DD;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
      '#qbox .qh .tg{flex:none;}',
      '#qbox .qt{padding:2px 14px 8px;font-weight:600;line-height:1.55;white-space:pre-line;font-size:calc(clamp(15px,min(3.9vw,4.8vh),30px)*var(--fs));}',
      '#qbox .qm{margin:0 12px 8px;padding:4px 10px;border-radius:10px;border:1px solid rgba(255,159,64,.7);color:#FFD9B0;',
      ' font-size:calc(13.5px*var(--fs));font-weight:600;text-align:center;}',
      '#qbox .qa{margin:4px 12px 10px;padding:8px 12px;border-radius:12px;border:1.5px solid rgba(60,255,160,.75);background:rgba(10,40,40,.45);',
      ' white-space:pre-line;line-height:1.6;font-weight:600;font-size:calc(clamp(14px,min(3.4vw,4.2vh),24px)*var(--fs));}',
      '#qbox .qa:empty,#qbox .qt:empty,#qbox .qo:empty,#qbox .qp:empty{display:none;}',
      '#qbox .qp #percy2d{display:block;margin:0 12px 10px;font-size:calc(14px*var(--fs));}',
      '#qbox .qo{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:0 12px 12px;}',
      '#qbox .qo button{margin:0;min-height:calc(46px*var(--fs));padding:6px 8px;border-radius:12px;color:#fff;',
      ' font:700 calc(clamp(16px,min(4.4vw,5vh),24px)*var(--fs)) Prompt,Sarabun,sans-serif;',
      ' background:rgba(0,229,255,.14);border:1.5px solid rgba(0,229,255,.8);-webkit-tap-highlight-color:transparent;cursor:pointer;}',
      '#qbox .qo button:hover{background:rgba(0,229,255,.28);}',
      '#qbox .qo button:active{background:rgba(0,229,255,.45);}',
      '#qbox.min .qa,#qbox.min .qt,#qbox.min .qm,#qbox.min .qp{display:none;}',
      // แผงตอบ: ขนาดตัวอักษรตามระดับ
      'body.flat #pad2d button{font-size:calc(19px*var(--fs));min-height:calc(44px*var(--fs));}',
      'body.flat #pad2d button.ok,body.flat #pad2d button.del{font-size:calc(17px*var(--fs));}',
      'body.flat #pad2d .acts button{font-size:calc(16px*var(--fs));}',
      'body.flat #percy2d{font-size:calc(14px*var(--fs));}',
      'body.flat #disp2d{font-size:calc(20px*var(--fs));}',
      'body.flat #cineSub.dlg span{font-size:calc(clamp(15px, min(calc(2.4vw + 0.5vh), 4.6vh), 32px)*var(--fs));}',
      // จอแนวตั้ง: แป้นด้านล่าง กว้างไม่เกิน 640px (แท็บเล็ตจะได้ไม่ยืดเต็มจอ) ขนาดปุ่มตามความสูงจอ
      'body.flat:not(.land) #pad2d{left:max(0px,calc(50% - 320px));right:max(0px,calc(50% - 320px));}',
      'body.flat:not(.land) #pad2d button{font-size:calc(clamp(17px,2.4vh,28px)*var(--fs));min-height:calc(clamp(42px,5.6vh,68px)*var(--fs));}',
      'body.flat:not(.land) #pad2d button.ok,body.flat:not(.land) #pad2d button.del,body.flat:not(.land) #pad2d .acts button{font-size:calc(clamp(15px,2.1vh,24px)*var(--fs));}',
      'body.flat:not(.land) #disp2d{font-size:calc(clamp(18px,2.6vh,30px)*var(--fs));}',
      'body.flat:not(.land) #percy2d{font-size:calc(clamp(14px,1.8vh,20px)*var(--fs));}',
      // จอแนวนอน (มือถือนอน แท็บเล็ตนอน โน้ตบุ๊ก PC): แผงตอบเป็นคอลัมน์ขวา แผงโจทย์มุมซ้ายบน
      'body.flat.land #pad2d{left:auto;top:0;bottom:0;right:0;width:' + PADW + ';box-sizing:border-box;display:flex;flex-direction:column;',
      ' justify-content:center;gap:0;padding:calc(10px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) 10px 14px;',
      ' background:linear-gradient(90deg,rgba(7,12,31,0) 0%,rgba(7,12,31,.86) 14%,rgba(7,12,31,.95) 100%);overflow:auto;}',
      'body.flat.land #pad2d.hidden{display:none;}',
      'body.flat.land #pad2d .bar{flex-direction:column;}',
      'body.flat.land #pad2d button{font-size:calc(clamp(16px,3vh,28px)*var(--fs));min-height:calc(clamp(38px,7vh,72px)*var(--fs));}',
      'body.flat.land #pad2d button.ok,body.flat.land #pad2d button.del,body.flat.land #pad2d .acts button{font-size:calc(clamp(15px,2.6vh,24px)*var(--fs));}',
      'body.flat.land #disp2d{font-size:calc(clamp(18px,3.4vh,32px)*var(--fs));min-height:calc(clamp(40px,7vh,72px)*var(--fs));}',
      'body.flat.land #pad2d .keys{gap:clamp(5px,1vh,10px);}',
      'body.flat.land #qbox{left:calc(12px + env(safe-area-inset-left));top:12px;transform:none;width:auto;max-width:900px;',
      ' right:calc(' + PADW + ' + 12px);max-height:calc(100vh - 80px);}',
      'body.flat.land.nopad #qbox{right:auto;width:min(70vw,900px);}',
      // จอแนวนอน + ตอบด้วยการแตะในฉาก (ตาราง 100 ช่อง): ไม่มีแป้นตัวเลข ย้ายแผงโจทย์ไปคอลัมน์ขวาเหนือปุ่ม ฉากกลางจะโล่ง
      'body.flat.land.sideq #qbox{left:auto;right:calc(8px + env(safe-area-inset-right));top:8px;width:calc(' + PADW + ' - 16px);max-width:none;max-height:calc(100vh - 150px);}',
      'body.flat.land.sideq #qbox .qt{font-size:calc(clamp(14px,min(1.7vw,3.6vh),22px)*var(--fs));}',
      'body.flat.land.sideq #pad2d{top:auto;justify-content:flex-end;padding-top:10px;background:rgba(7,12,31,.72);border-top-left-radius:16px;}',
      // จอแนวนอนทุกขนาด: 3 คอลัมน์ โจทย์ซ้าย · ฉากกลาง · แป้นขวา ตาราง 100 ช่อง/ประตูกลางจอจะไม่ถูกบัง
      'body.flat.land:not(.sideq) #qbox{left:calc(8px + env(safe-area-inset-left));top:8px;bottom:auto;right:auto;max-height:calc(100vh - 76px) !important;',
      ' width:clamp(240px,30vw,540px);max-width:none;transform:none;}',
      'body.flat.land:not(.sideq) #qbox .qt{font-size:calc(clamp(14px,min(1.9vw,4vh),28px)*var(--fs));}',
      'body.flat.land:not(.sideq) #qbox .qp #percy2d{font-size:calc(clamp(12.5px,min(1.3vw,2.8vh),19px)*var(--fs));}',
      'body.flat.land #zoomUI{left:50% !important;transform:translateX(-50%) !important;bottom:calc(8px + env(safe-area-inset-bottom)) !important;}',
      'body.flat.land #hud2d{top:auto;bottom:calc(10px + env(safe-area-inset-bottom));left:calc(12px + env(safe-area-inset-left));right:auto;}',
      '@media (max-height:520px){body.flat.land #pad2d button{min-height:calc(36px*var(--fs));padding:3px;}',
      ' body.flat.land #pad2d .keys{gap:5px;} body.flat.land #pad2d .acts{margin-top:6px;gap:6px;}',
      ' body.flat.land #hud2d button{min-height:34px;padding:4px 10px;font-size:13px;}',
      ' body.flat.land #qbox .qt{font-size:calc(clamp(14px,4.4vh,20px)*var(--fs));}}',
      // มือถือแนวตั้ง: ปุ่มมุมบนเล็กลง ให้พอ 3 ปุ่มในแถวเดียว
      '@media (max-width:480px){#hud2d{gap:6px;right:8px;top:10px;} #hud2d button{padding:6px 10px;font-size:13px;min-height:38px;white-space:nowrap;}}',
      // เครื่องคิดเลขบนมือถือแนวนอน (จอเตี้ย): ย่อปุ่มให้แผงพอดีความสูงจอ
      '@media (orientation:landscape) and (max-height:520px){body.flat #calc2d{width:min(44vw,290px);padding:8px !important;box-sizing:border-box;}',
      ' body.flat #calc2d .hd{margin:-2px -2px 6px;padding:3px 4px 3px 8px;font-size:12px;}',
      ' body.flat #calc2d .sc{padding:3px 10px;margin-bottom:6px;} body.flat #calc2d .cx{min-height:14px;font-size:12px;}',
      ' body.flat #calc2d .cv{font-size:22px;} body.flat #calc2d .kg{gap:4px;}',
      ' body.flat #calc2d .kg button{min-height:0 !important;height:calc((100vh - 150px) / 5 - 4px);font-size:17px;padding:0;margin:0;}}',
      // ปุ่มซูม
      '#zoomUI{position:fixed;right:10px;top:50%;transform:translateY(-50%);z-index:5;display:none;flex-direction:column;align-items:center;gap:6px;}',
      'body.flat.land #zoomUI{right:auto;left:calc(12px + env(safe-area-inset-left));top:auto;bottom:calc(64px + env(safe-area-inset-bottom));transform:none;}',
      '#zoomUI.on{display:flex;}',
      '#zoomUI button{width:44px;height:44px;margin:0;padding:0;border-radius:50%;font-size:22px;font-weight:700;color:#fff;cursor:pointer;',
      ' background:rgba(10,20,50,.6);border:1.5px solid rgba(0,229,255,.75);-webkit-tap-highlight-color:transparent;}',
      '#zoomUI button:active{background:rgba(0,229,255,.4);}',
      '#zoomUI .lv{font-size:12px;color:#BFF6FF;text-shadow:0 1px 3px #000;}',
      'body.flat.land #zoomUI{flex-direction:row;}',
      // ปุ่มเข้า VR แบบไอคอนแว่น 3 มิติ ลอยข้างปุ่มซูม (ไม่บังโจทย์)
      'button#btnVRfloat.sqvr{position:absolute;right:calc(100% + 12px);top:-6px;width:58px;height:58px;margin:0;padding:0;border-radius:50%;cursor:pointer;',
      ' display:none;flex-direction:column;align-items:center;justify-content:center;gap:1px;border:2px solid #4FE3FF;color:#DFFBFF;',
      ' background:radial-gradient(circle at 34% 28%,#43559c 0%,#16204a 55%,#0b1026 100%);-webkit-tap-highlight-color:transparent;',
      ' box-shadow:0 7px 14px rgba(0,0,0,.55),0 0 18px rgba(79,227,255,.55),inset 0 2px 5px rgba(255,255,255,.28),inset 0 -4px 8px rgba(0,0,0,.45);}',
      'button#btnVRfloat.sqvr svg{width:40px;height:26px;filter:drop-shadow(0 3px 2px rgba(0,0,0,.6));animation:sqVRbob 2.6s ease-in-out infinite;}',
      'button#btnVRfloat.sqvr b{font:800 10px/1 sans-serif;letter-spacing:1px;color:#8FF3FF;text-shadow:0 1px 2px #000;}',
      'button#btnVRfloat.sqvr:active{transform:scale(.92);}',
      'button#btnVRfloat.sqvr{touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;}',
      'button#btnVRfloat.sqvr.free{position:fixed;right:auto;margin:0;z-index:6;transition:left .18s ease-out,top .18s ease-out;}',
      'button#btnVRfloat.sqvr.drag{transition:none;transform:scale(1.12);box-shadow:0 12px 22px rgba(0,0,0,.6),0 0 26px rgba(79,227,255,.9);}',
      '@keyframes sqVRbob{0%,100%{transform:translateY(0) rotate(-4deg);}50%{transform:translateY(-3px) rotate(4deg);}}',
      'body.flat.land #zoomUI button#btnVRfloat.sqvr{top:50%;margin-top:-29px;}',
      // แนะนำหมุนจอ
      '#rotTip{position:fixed;left:50%;top:70%;transform:translate(-50%,-50%);z-index:12;display:none;width:min(84vw,340px);',
      ' padding:16px;border-radius:16px;text-align:center;background:rgba(8,14,40,.95);border:1.5px solid #FFD166;',
      ' color:#fff;font:600 17px/1.5 Prompt,Sarabun,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.6);}',
      '#rotTip .ic{font-size:36px;display:block;animation:rotIc 1.6s ease-in-out infinite;}',
      '#rotTip small{display:block;margin-top:6px;font-weight:400;font-size:13px;color:#A9B3DD;}',
      '@keyframes rotIc{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(90deg)}}'
    ].join('\n');
    document.head.appendChild(s);
  }

  function build() {
    css();
    try { var raw = localStorage.getItem('sq_fs'), v = +raw; if (raw !== null && raw !== '' && v >= 0 && v < FS.length) fsI = v; } catch (e) {}
    document.documentElement.style.setProperty('--fs', FS[fsI][1]);

    box = document.createElement('div'); box.id = 'qbox';
    box.innerHTML = '<div class="qh"><span class="st"></span><span class="tg"></span></div>' +
      '<div class="qa"></div><div class="qt"></div><div class="qm"></div><div class="qp"></div><div class="qo"></div>';
    document.body.appendChild(box);
    qh = box.querySelector('.qh'); qa = box.querySelector('.qa'); qs = box.querySelector('.st'); qt = box.querySelector('.qt');
    qm = box.querySelector('.qm'); qo = box.querySelector('.qo');
    var min = false; try { min = localStorage.getItem('sq_qbox_min') === '1'; } catch (e) {}
    box.classList.toggle('min', min); tg();
    qh.addEventListener('click', function (e) {
      e.stopPropagation(); box.classList.toggle('min');
      try { localStorage.setItem('sq_qbox_min', box.classList.contains('min') ? '1' : '0'); } catch (er) {}
      tg();
    });
    qo.addEventListener('click', function (e) {   // ปุ่มตัวเลือกบนจอ = กดปุ่มตัวเลือกในฉาก
      var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      var src = optSrc[+b.dataset.i]; if (src && src.object3D.visible) src.emit('click');
    });

    zoomUI = document.createElement('div'); zoomUI.id = 'zoomUI';
    zoomUI.innerHTML = '<button type="button" data-z="in" aria-label="ซูมเข้า">＋</button>' +
      '<span class="lv">1.0×</span><button type="button" data-z="out" aria-label="ซูมออก">－</button>';
    document.body.appendChild(zoomUI);
    zoomUI.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return; e.stopPropagation();
      setZoom(b.dataset.z === 'in' ? zoomFov / 1.25 : zoomFov * 1.25);
    });
    [box, zoomUI].forEach(function (el) {
      ['touchstart', 'touchend', 'mousedown', 'mouseup'].forEach(function (ev) {
        el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
      });
    });

    // ปุ่มขนาดตัวอักษร ต่อท้ายแถบปุ่มมุมจอ (คุณภาพ / เสียง)
    var hud = $('hud2d');
    if (hud) {
      fsBtn = document.createElement('button'); fsBtn.type = 'button'; fsBtn.id = 'btnFont2d';
      fsBtn.onclick = function (e) {
        e.stopPropagation(); fsI = (fsI + 1) % FS.length;
        try { localStorage.setItem('sq_fs', fsI); } catch (er) {}
        document.documentElement.style.setProperty('--fs', FS[fsI][1]); fsLabel();
      };
      hud.insertBefore(fsBtn, hud.firstChild); fsLabel();
    }

    tip = document.createElement('div'); tip.id = 'rotTip';
    tip.innerHTML = '<span class="ic">📱</span>หมุนจอเป็นแนวนอน<br>จะเห็นฉากและตัวหนังสือชัดขึ้น<small>แตะเพื่อปิด</small>';
    tip.addEventListener('click', function () { tip.style.display = 'none'; });
    document.body.appendChild(tip);

    hookLayout(); pinch(); wheel();
    setInterval(tick, 200);
    requestAnimationFrame(hide3D);
    addEventListener('resize', function () { if (innerWidth > innerHeight) tip.style.display = 'none'; fsLabel(); });
  }
  function tg() { box.querySelector('.tg').textContent = box.classList.contains('min') ? 'แตะเพื่อเปิด ▾' : 'ย่อ ▴'; }
  function fsLabel() { if (fsBtn) fsBtn.textContent = (innerWidth < 480 ? 'ก ' : 'ตัวอักษร: ') + FS[fsI][0]; }

  // ---------- จัดวาง: ทุกจอที่ไม่ใช่แว่น ใช้แผงบนจอ (เดิมใช้เฉพาะมือถือแนวตั้ง) ----------
  function hookLayout() {
    if (typeof window.applyLayout !== 'function' || window.applyLayout._flat) return;
    var orig = window.applyLayout;
    window.applyLayout = function () {
      orig.apply(this, arguments);
      if (inXR() || !window.SQ) return;
      land = innerWidth >= innerHeight;
      SQ.compact = true;
      if (window.UI && UI.left) { UI.left.object3D.visible = false; UI.right.object3D.visible = false; }
      var lc = $('camera').components['look-controls'], c = cine();
      if (land && !c) {
        // แผงข้างในฉากซ่อนแล้ว: เลื่อนกล้องเข้าใกล้ประตู และเยื้องขวาเล็กน้อย ให้ประตูอยู่กลางพื้นที่ที่เหลือทางซ้ายของแผงตอบ
        // โจทย์อยู่ซ้าย แป้นอยู่ขวา ประตูอยู่กลางจอพอดี จึงไม่ต้องเยื้องกล้อง
        var wide = innerWidth / innerHeight;
        $('camera').setAttribute('position', '0.02 1.18 ' + (wide < 1.6 ? 0.45 : 0.25));
        if (lc && lc.pitchObject) { lc.pitchObject.rotation.x = 0; lc.yawObject.rotation.y = 0; }
      }
      if (typeof syncPad2D === 'function') syncPad2D();
      if (typeof refreshRaycasters === 'function') refreshRaycasters();
    };
    window.applyLayout._flat = true;
    if (started()) window.applyLayout();
  }

  // ซ่อนแผงโจทย์/แถบสถานะในฉาก (เฉพาะตอนเล่นบนจอ) โดยไม่ยุ่งกับสถานะแสดง/ซ่อนของเกม
  // ---------- เพอร์ซี่ในโหมดจอแบน ----------
  // แผงซ้ายในฉาก (กล่องคำพูด/ปุ่ม) ถูกซ่อนเพราะย้ายขึ้นจอแล้ว แต่ตัวหุ่นเพอร์ซี่อยู่ในแผงนั้น
  // จึงย้ายเฉพาะตัวหุ่นมาไว้ข้างประตูในมุมกล้องของโหมดจอแบน และคืนที่เดิมเมื่อเข้า VR หรือดูคัตซีน
  var percyHolder = null;
  function placePercy() {
    if (typeof percy === 'undefined' || !percy || !percy.object3D || !window.UI || !UI.left) return;
    var o = percy.object3D, home = UI.left.object3D;
    // แสดงระหว่างบทสนทนาด้วย (เพอร์ซี่เป็นผู้พูด) ยกเว้นคัตซีนซึ่งเป็นฉากภาพยนตร์แยก
    var want = flatOn && !(window.CS && CS.active) && !inXR();
    if (want) {
      if (!percyHolder) {
        var sc = $('scene'); if (!sc || !sc.object3D) return;
        percyHolder = new THREE.Group(); percyHolder.name = 'percyFlat'; sc.object3D.add(percyHolder);
      }
      var portrait = innerWidth < innerHeight, s = portrait ? 1.0 : 0.8;
      var talk = window.S && S.mode === 'dialog';
      var tx, ty, tz;
      if (talk) {
        // ระหว่างบทสนทนา: ลอยระดับสายตาข้างตัวละคร ไม่ถูกแถบคำพูดด้านล่างบัง
        tx = portrait ? -0.62 : -0.5; ty = portrait ? 0.38 : 0.42; tz = portrait ? -0.95 : -1.15;
      } else {
        tx = portrait ? -0.84 : -0.74; ty = portrait ? -0.05 : 0.02; tz = portrait ? -0.85 : -1.0;
      }
      percyHolder.rotation.set(0, 0.38, 0);
      // ตอนเพอร์ซี่เป็นผู้พูด ขยายตัวเล็กน้อย ให้รู้ว่าใครกำลังพูด (ค่อย ๆ เปลี่ยน ไม่กระโดด)
      if (talk && window.Cast && /เพอร์ซี่/.test(Cast.speaker || '')) s *= 1.08;
      var now = performance.now(), fresh = o.parent !== percyHolder || !percyHolder._t || now - percyHolder._t > 500;
      var k = fresh ? 1 : 1 - Math.exp(-(now - percyHolder._t) / 1000 * 5); percyHolder._t = now;
      var P = percyHolder.position, sc0 = percyHolder.scale.x;
      P.set(P.x + (tx - P.x) * k, P.y + (ty - P.y) * k, P.z + (tz - P.z) * k);
      sc0 += (s - sc0) * k; percyHolder.scale.set(sc0, sc0, sc0);
      percyHolder.visible = true;
      if (o.parent !== percyHolder) percyHolder.add(o);
      o.visible = true;
    } else if (percyHolder && o.parent === percyHolder) {
      home.add(o);
      percyHolder.visible = false;
    }
  }

  function hide3D() {
    try { placePercy(); } catch (e) {}
    var hideIt = flatOn && !cine();
    var csOn = !!(window.CS && CS.active);
    var list = [[UI && UI.question, hideIt], [UI && UI.msg, hideIt], [window.Assess && Assess.panel, flatOn && !csOn]];
    if (window.Assess && Assess.opts) Assess.opts.forEach(function (b) { list.push([b, hideIt]); });   // ปุ่มตัวเลือกในฉาก (มีปุ่มใหญ่บนจอแทน)
    if (window.UI) list.forEach(function (p) {
      var e = p[0]; if (!e || !e.object3D) return;
      e.object3D.children.forEach(function (c) { c.visible = !p[1]; });
    });
    requestAnimationFrame(hide3D);
  }

  // ---------- ซูม ----------
  function setZoom(f) {
    zoomFov = Math.max(FOV_MIN, Math.min(FOV0, f));
    if (Math.abs(zoomFov - FOV0) < 0.5) zoomFov = FOV0;
    zoomUI.querySelector('.lv').textContent = (FOV0 / zoomFov).toFixed(1) + '×';
    applyFov();
  }
  function applyFov() {
    var cam = $('camera'); if (!cam) return;
    var want = flatOn && !cine() ? zoomFov : FOV0;
    if (Math.abs(want - applied) < 0.01) return;
    applied = want; cam.setAttribute('camera', 'fov', want);
  }
  function blocked(t) { return !t || (t.closest && t.closest('button, input, select, a, #btnVRfloat, #pad2d, #calc2d, #zoomUI, #hud2d, #qbox .qo')); }
  function pinch() {
    var d0 = 0, f0 = FOV0, active = false;
    function dist(t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy); }
    addEventListener('touchstart', function (e) {
      if (e.touches.length === 2 && flatOn && !cine() && !blocked(e.target)) {
        active = true; d0 = dist(e.touches); f0 = zoomFov; e.preventDefault(); e.stopPropagation();
      }
    }, { capture: true, passive: false });
    addEventListener('touchmove', function (e) {
      if (!active || e.touches.length < 2) return;
      e.preventDefault(); e.stopPropagation();
      var d = dist(e.touches); if (d0 > 0 && d > 0) setZoom(f0 * d0 / d);
    }, { capture: true, passive: false });
    addEventListener('touchend', function (e) {
      if (!active) return; e.stopPropagation(); if (e.touches.length === 0) active = false;
    }, { capture: true, passive: true });
  }
  function wheel() {
    addEventListener('wheel', function (e) {
      if (!flatOn || cine() || e.ctrlKey || !e.target || e.target.tagName !== 'CANVAS') return;
      e.preventDefault(); setZoom(zoomFov * (e.deltaY > 0 ? 1.1 : 1 / 1.1));
    }, { passive: false });
  }

  // ---------- อัปเดตแผงโจทย์ ----------
  function tick() {
    var was = flatOn;
    flatOn = started() && !inXR();
    document.body.classList.toggle('flat', flatOn);
    document.body.classList.toggle('land', flatOn && innerWidth >= innerHeight);
    if (flatOn !== was && flatOn && typeof applyLayout === 'function') applyLayout();
    var pad = $('pad2d');
    document.body.classList.toggle('nopad', !pad || pad.classList.contains('hidden'));
    var padOn = pad && !pad.classList.contains('hidden');
    document.body.classList.toggle('sideq', !!(flatOn && padOn && window.S && S.answerMode && S.answerMode !== 'keypad' && S.mode !== 'test' && innerWidth >= innerHeight));
    if (fsBtn) fsBtn.hidden = !flatOn;
    zoomUI.classList.toggle('on', flatOn && !cine());
    // จอแนวตั้ง: วางปุ่มซูม (และไอคอน VR) กลางช่องว่างระหว่างกล่องโจทย์กับแป้น ไม่ทับช่องคำตอบ
    zoomUI.style.top = '';
    if (flatOn && innerWidth < innerHeight && pad && !pad.classList.contains('hidden')) {
      var qb = box.getBoundingClientRect(), pr = pad.getBoundingClientRect();
      var top = qb.bottom > 0 ? qb.bottom : 0, bot = pr.top > top ? pr.top : innerHeight;
      if (bot - top > 60) zoomUI.style.top = Math.round((top + bot) / 2) + 'px';
    }
    applyFov();

    // คำใบ้เพอร์ซี่: จอแนวนอนย้ายไปไว้ใต้โจทย์ (คอลัมน์ขวาจะได้เหลือแค่แป้น) · จอแนวตั้งอยู่บนแป้นตามเดิม
    var p2 = $('percy2d'), slot = box.querySelector('.qp'), bar = pad && pad.querySelector('.bar');
    var wantInBox = flatOn && innerWidth >= innerHeight && pad && !pad.classList.contains('hidden');
    if (p2 && wantInBox && p2.parentNode !== slot) slot.appendChild(p2);
    if (p2 && !wantInBox && bar && p2.parentNode !== bar) bar.insertBefore(p2, bar.firstChild);

    var on = flatOn && !cine(), q = window.UI && UI.question, msg = window.UI && UI.msg;
    var text = on && q && q.object3D && q.object3D.visible && visibleChain(q.object3D.parent) ? txtOf(q) : '';
    var mtext = on && msg && msg.object3D && msg.object3D.visible ? txtOf(msg).trim() : '';
    var st = on && window.UI && UI.status ? txtOf(UI.status).split('\n').join(' · ') : '';
    // บรรทัดบอกวิธีกดแป้น ("พิมพ์...บนแป้น แล้วกด ตกลง") ไม่จำเป็นบนจอ เพราะแป้นอยู่ข้าง ๆ แล้ว · เก็บไว้แค่เวลานับถอยหลัง
    text = text.split('\n').map(function (ln) {
      if (/บนแป้น/.test(ln) && /ตกลง/.test(ln)) { var m = ln.match(/⏱\s*[\d:]+/); return m ? m[0] : null; }
      return ln;
    }).filter(function (ln) { return ln !== null; }).join('\n');
    if (text !== last.t) { last.t = text; qt.innerHTML = text ? rich(text) : ''; qt.style.display = text ? '' : 'none'; }
    // แผงโฮโลแกรม (บรีฟภารกิจ / ผลของฉัน) ขึ้นระหว่างบทพูดด้วย จึงไม่ซ่อนตอนมีซับ ซ่อนเฉพาะคัตซีน
    var ap = window.Assess && Assess.panel, atext = flatOn && !(window.CS && CS.active) && ap && ap.object3D && visibleChain(ap.object3D) ? txtOf(ap) : '';
    if (atext !== last.a) { last.a = atext; qa.innerHTML = atext ? rich(atext) : ''; qa.style.display = atext ? '' : 'none'; }
    if (mtext !== last.m) { last.m = mtext; qm.innerHTML = mtext ? rich(mtext) : ''; qm.style.display = mtext ? '' : 'none'; }
    if (st !== last.s) { last.s = st; qs.textContent = st || '📜 โจทย์'; }

    var vis = [];
    if (on && window.Assess && Assess.opts) Assess.opts.forEach(function (b) {
      if (b && b.object3D && visibleChain(b.object3D)) vis.push([b, txtOf(b)]);
    });
    var sig = vis.map(function (v) { return v[1]; }).join('|');
    if (sig !== last.o) {
      last.o = sig; optSrc = vis.map(function (v) { return v[0]; });
      qo.innerHTML = vis.map(function (v, i) { return '<button type="button" data-i="' + i + '">' + rich(v[1]) + '</button>'; }).join('');
    }
    box.classList.toggle('on', !!(text.trim() || atext.trim() || vis.length || (wantInBox && p2)));

    var playing = window.S && /^(level|tutorial|test|explain)$/.test(S.mode);
    if (on && playing && innerHeight > innerWidth && innerWidth < 600) {
      var shown = false; try { shown = sessionStorage.getItem('sq_rot_tip') === '1'; } catch (e) {}
      if (!shown) {
        try { sessionStorage.setItem('sq_rot_tip', '1'); } catch (e) {}
        tip.style.display = 'block'; setTimeout(function () { tip.style.display = 'none'; }, 6000);
      }
    }
  }


  // ---------- ทางเข้า VR (แว่น Meta Quest) ----------
  // 1) ปุ่ม "เข้าสู่ VR" บนหน้าแรกรอจนห้อง 3D โหลดเสร็จ (ถ้ากดก่อน เบราว์เซอร์จะไม่ยอมเปิด VR เพราะหลุดจากการกดจริง)
  // 2) บนแว่น Quest เน้นปุ่ม VR และเปลี่ยนชื่อปุ่มจอให้ชัดว่า "ไม่เข้า VR"
  // 3) ระหว่างเล่นแบบจอ มีปุ่มลอย "🥽 เข้าสู่ VR" ให้กดเข้าห้อง 360° ได้ทุกเมื่อ
  var xrOK = false, isQuest = /OculusBrowser|Quest|Pico/i.test(navigator.userAgent);
  function scene() { return $('scene'); }
  function sceneReady() { var sc = scene(); return !!(sc && sc.hasLoaded); }
  function tryEnterVR() {
    var sc = scene(); if (!sc || !sceneReady()) return;
    var p = sc.enterVR();
    if (p && p.catch) p.catch(function () {
      var t = window.toast || function (m) { alert(m); };
      t('เข้า VR ไม่สำเร็จ: ถ้าแว่นถามสิทธิ์ ให้กด "อนุญาต" แล้วกดปุ่มเข้าสู่ VR อีกครั้ง');
    });
  }
  function vrSetup() {
    var b = $('btnVR'), b2 = $('btn2D'), note = $('deviceNote');
    var fl = document.createElement('button'); fl.type = 'button'; fl.id = 'btnVRfloat';
    fl.setAttribute('aria-label', 'เข้าสู่ VR'); fl.title = 'เข้าสู่ VR';
    fl.innerHTML = '<svg viewBox="0 0 64 40" aria-hidden="true"><defs>' +
      '<linearGradient id="sqVg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B8F8FF"/><stop offset=".55" stop-color="#3FC8F0"/><stop offset="1" stop-color="#1878C0"/></linearGradient>' +
      '<radialGradient id="sqVl" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#5B3FD9"/><stop offset="1" stop-color="#0B1026"/></radialGradient></defs>' +
      '<path d="M3 15 Q0 18 3 21" stroke="#1878C0" stroke-width="3" fill="none"/><path d="M61 15 Q64 18 61 21" stroke="#1878C0" stroke-width="3" fill="none"/>' +
      '<path transform="translate(0 3)" fill="#0E4F86" d="M10 4h44a6 6 0 0 1 6 6v15a8 8 0 0 1-8 8H42l-5-6a6 6 0 0 0-10 0l-5 6H12a8 8 0 0 1-8-8V10a6 6 0 0 1 6-6z"/>' +
      '<path fill="url(#sqVg)" d="M10 4h44a6 6 0 0 1 6 6v15a8 8 0 0 1-8 8H42l-5-6a6 6 0 0 0-10 0l-5 6H12a8 8 0 0 1-8-8V10a6 6 0 0 1 6-6z"/>' +
      '<ellipse cx="20" cy="17" rx="8" ry="7" fill="url(#sqVl)"/><ellipse cx="44" cy="17" rx="8" ry="7" fill="url(#sqVl)"/>' +
      '<ellipse cx="17" cy="14" rx="2.6" ry="1.8" fill="#fff" opacity=".8"/><ellipse cx="41" cy="14" rx="2.6" ry="1.8" fill="#fff" opacity=".8"/>' +
      '<path d="M12 7h40" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".55"/></svg><b>VR</b>';
    fl.className = 'sqvr';
    (zoomUI || document.body).appendChild(fl);

    // ----- ลากไอคอนแว่นไปวางที่ไหนก็ได้ ปล่อยแล้วเกาะขอบซ้าย/ขวา · จำตำแหน่งในเครื่อง · กดค้างนิ่ง ๆ = กลับข้างปุ่มซูม -----
    var POSK = 'sq_vr_pos', SZ = 58, M = 8, pos = null, drag = null, suppress = 0;
    try { pos = JSON.parse(localStorage.getItem(POSK) || 'null'); } catch (e) {}
    function savePos() { try { if (pos) localStorage.setItem(POSK, JSON.stringify(pos)); else localStorage.removeItem(POSK); } catch (e) {} }
    function sx(side) { return side === 'l' ? M + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sal')) || 0) : innerWidth - SZ - M; }
    function obstacles() {
      var out = [];
      ['qbox', 'pad2d', 'hud2d', 'zoomUI', 'calc2d', 'sqChoose'].forEach(function (id) {
        var el = $(id); if (!el || el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return;
        var cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.1 || cs.pointerEvents === 'none') return;
        var r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) out.push(r);
      });
      return out;
    }
    function freeY(x, want) {   // หาตำแหน่งแนวตั้งที่ไม่ทับกล่องอื่น ใกล้ตำแหน่งที่นักเรียนวางมากที่สุด
      var lo = M + 4, hi = innerHeight - SZ - M, cuts = [];
      obstacles().forEach(function (r) { if (r.right > x - 4 && r.left < x + SZ + 4) cuts.push([r.top - SZ - 6, r.bottom + 6]); });
      var best = null, cands = [Math.min(hi, Math.max(lo, want))];
      cuts.forEach(function (c) { cands.push(c[0], c[1]); });
      cands.forEach(function (y) {
        if (y < lo || y > hi) return;
        for (var i = 0; i < cuts.length; i++) if (y > cuts[i][0] && y < cuts[i][1]) return;
        if (best === null || Math.abs(y - want) < Math.abs(best - want)) best = y;
      });
      return best;
    }
    function place() {
      if (drag) return;
      if (!pos) {   // ยังไม่เคยย้าย = อยู่ข้างปุ่มซูมตามเดิม
        if (fl.parentNode !== zoomUI && zoomUI) { fl.classList.remove('free'); fl.style.left = fl.style.top = ''; zoomUI.appendChild(fl); }
        return;
      }
      if (fl.parentNode !== document.body) { document.body.appendChild(fl); fl.classList.add('free'); }
      var want = pos.y * innerHeight, side = pos.side, y = freeY(sx(side), want);
      if (y === null) { side = side === 'l' ? 'r' : 'l'; y = freeY(sx(side), want); }
      if (y === null) { side = pos.side; y = Math.min(innerHeight - SZ - M, Math.max(M, want)); }
      fl.style.left = sx(side) + 'px'; fl.style.top = Math.round(y) + 'px';
    }
    fl.addEventListener('pointerdown', function (e) {
      if (e.button > 0) return;
      var r = fl.getBoundingClientRect();
      drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false,
        hold: setTimeout(function () {   // กดค้างนิ่ง ๆ 0.8 วินาที = คืนตำแหน่งเดิม
          if (!drag || drag.moved) return;
          pos = null; savePos(); suppress = Date.now(); drag = null; fl.classList.remove('drag'); place();
          if (window.toast) toast('ย้ายไอคอนแว่น VR กลับข้างปุ่มซูมแล้ว');
        }, 800) };
      try { fl.setPointerCapture(e.pointerId); } catch (er) {}
      e.stopPropagation();
    });
    addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 12) return;
      if (!drag.moved) {
        drag.moved = true; clearTimeout(drag.hold);
        var r = fl.getBoundingClientRect();
        if (fl.parentNode !== document.body) { document.body.appendChild(fl); try { fl.setPointerCapture(e.pointerId); } catch (er) {} }
        fl.classList.add('free', 'drag'); fl.style.left = r.left + 'px'; fl.style.top = r.top + 'px';
      }
      fl.style.left = Math.min(innerWidth - SZ, Math.max(0, e.clientX - drag.dx)) + 'px';
      fl.style.top = Math.min(innerHeight - SZ, Math.max(0, e.clientY - drag.dy)) + 'px';
      e.preventDefault(); e.stopPropagation();
    });
    function endDrag(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      clearTimeout(drag.hold);
      var moved = drag.moved; drag = null; fl.classList.remove('drag');
      if (!moved) return;
      var r = fl.getBoundingClientRect();
      pos = { side: (r.left + SZ / 2) < innerWidth / 2 ? 'l' : 'r', y: Math.max(0, Math.min(1, r.top / innerHeight)) };
      savePos(); suppress = Date.now(); place();
    }
    addEventListener('pointerup', endDrag, true);
    addEventListener('pointercancel', endDrag, true);
    fl.addEventListener('click', function (e) {
      e.stopPropagation();
      if (Date.now() - suppress < 400) return;   // เพิ่งลากหรือเพิ่งคืนตำแหน่ง ไม่นับเป็นการกด
      tryEnterVR();
    });
    addEventListener('resize', function () { setTimeout(place, 120); });
    function paint() {
      if (b && xrOK) {
        var ready = sceneReady();
        b.disabled = !ready;
        if (!b.dataset.t0) b.dataset.t0 = b.textContent;
        if (!ready) b.textContent = 'กำลังโหลดห้อง VR...';
        else if (b.textContent === 'กำลังโหลดห้อง VR...') b.textContent = b.dataset.t0;
        if (isQuest) {
          b.style.fontSize = '22px'; b.style.padding = '16px'; b.style.order = '-1';
          if (b2 && !S.started) b2.textContent = 'เล่นแบบหน้าจอแบน (ไม่เข้า VR)';
          if (note) note.textContent = 'ใส่แว่นอยู่: กด "เข้าสู่ VR" เพื่อเข้าไปอยู่ในห้อง 360° (ถ้าแว่นถามสิทธิ์ ให้กด "อนุญาต")';
        }
      }
      fl.style.display = (xrOK && flatOn && sceneReady() && !(window.CS && CS.active)) ? 'flex' : 'none';
      if (fl.style.display === 'flex') place();
    }
    if (navigator.xr && navigator.xr.isSessionSupported) {
      navigator.xr.isSessionSupported('immersive-vr').then(function (ok) { xrOK = !!ok; paint(); }).catch(function () {});
    }
    var sc = scene(); if (sc) sc.addEventListener('loaded', paint);
    setInterval(paint, 500);
  }

  function boot() { if (typeof window.applyLayout !== 'function') return setTimeout(boot, 200); build(); vrSetup(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
