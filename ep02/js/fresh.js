/* fresh.js — สื่ออัปเดตตัวเองเป็นเวอร์ชันล่าสุด
   ปัญหาที่แก้: แว่นเปิดแท็บค้างไว้หลายวัน → ยังรันโค้ดรุ่นเก่า (เช่น ข้ามแบบทดสอบก่อนเรียน / ไม่มีระบบล็อกตอน)
   วิธี: อ่าน APP_VERSION จาก js/config.js บนเซิร์ฟเวอร์ (ไม่ใช้แคช) เทียบกับที่รันอยู่
   ตรวจตอน: เปิดหน้า · แท็บกลับมาแสดง/แว่นตื่นจากพัก · ทุก 3 นาที
   ถ้าใหม่กว่า: รีโหลดทันทีเมื่อไม่ได้อยู่ในแว่นหรืออยู่ช่วงปลอดภัย (ไม่ได้กำลังทำด่าน) · ระบบ "เล่นต่อจากที่ค้างไว้" พากลับมาที่เดิม */
(function () {
  var CFG = window.SQ_CONFIG || {}, mine = String(CFG.APP_VERSION || ''), pending = false, busy = false, lastCheck = 0;
  if (!mine || !window.fetch) return;
  function newer(a, b) {                                            // a > b ?
    var x = String(a).split('.').map(Number), y = String(b).split('.').map(Number);
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var p = x[i] || 0, q = y[i] || 0; if (p !== q) return p > q; }
    return false;
  }
  function inXR() { try { var sc = document.querySelector('a-scene'); return !!(sc && sc.renderer && sc.renderer.xr && sc.renderer.xr.isPresenting); } catch (e) { return false; } }
  function safe() {                                                 // ช่วงที่รีโหลดได้โดยไม่ขัดจังหวะ
    if (!inXR()) return true;
    var m = window.S && S.mode;
    return !m || m === 'result' || m === 'idle';
  }
  function note() {
    try {
      var d = document.createElement('div');
      d.textContent = 'กำลังอัปเดตสื่อเป็นเวอร์ชันใหม่…';
      d.style.cssText = 'position:fixed;left:50%;top:18px;transform:translateX(-50%);z-index:99999;background:#0e1838;color:#fff;border:1px solid #4fe3ff;border-radius:12px;padding:10px 18px;font:600 16px sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5)';
      document.body.appendChild(d);
    } catch (e) {}
  }
  function reloadNow() {
    if (busy) return; busy = true; note();
    try { sessionStorage.setItem('sq_fresh_try', window.SQ_STALE + '|' + mine); } catch (e) {}
    var go = function () { location.reload(); };
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.getRegistration) {
        navigator.serviceWorker.getRegistration().then(function (r) { return r && r.update(); }).catch(function () {}).then(function () { setTimeout(go, 900); });
        return;
      }
    } catch (e) {}
    setTimeout(go, 600);
  }
  function tryApply() { if (pending && safe()) reloadNow(); }
  function check(force) {
    var now = Date.now(); if (!force && now - lastCheck < 20000) return; lastCheck = now;
    if (navigator.onLine === false) return;
    fetch('js/config.js?fresh=' + now, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var m = /APP_VERSION\s*:\s*'([\d.]+)'/.exec(t || '');
      if (m && newer(m[1], mine)) {
        var tried = ''; try { tried = sessionStorage.getItem('sq_fresh_try') || ''; } catch (e) {}
        if (tried === m[1] + '|' + mine) return;                     // รีโหลดไปแล้วรอบหนึ่งแต่ยังได้ไฟล์เก่า (แคชระหว่างทาง) → ไม่วนรีโหลดซ้ำ
        pending = true; window.SQ_STALE = m[1]; tryApply();
      }
    }).catch(function () {});
  }
  window.SQFresh = { check: check, mine: mine };
  setTimeout(function () { check(true); }, 2500);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { check(true); setTimeout(tryApply, 1500); } });
  window.addEventListener('pageshow', function (e) { if (e.persisted) check(true); });
  window.addEventListener('focus', function () { check(false); });
  setInterval(function () { check(false); }, 180000);
  setInterval(tryApply, 10000);                                     // รอจนถึงช่วงปลอดภัยแล้วค่อยรีโหลด
  document.addEventListener('DOMContentLoaded', function () {
    var sc = document.querySelector('a-scene'); if (sc) sc.addEventListener('exit-vr', function () { setTimeout(tryApply, 300); });
  });
})();
