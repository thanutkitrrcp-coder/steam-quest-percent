/* comfort.js — ลดอาการเวียนหัวในแว่น
   - นับเวลาที่ใส่แว่นต่อเนื่อง (นับเฉพาะตอนอยู่ในโหมด VR และหน้าจอแสดงอยู่)
   - ครบ 15 นาที: เพอร์ซี่เตือนให้ถอดแว่นพักสายตา ตอนเริ่มด่านถัดไป (ไม่ขัดจังหวะกลางด่าน) แล้วเตือนซ้ำทุก 15 นาที
   - ถอดแว่น/ออกจาก VR เกิน 1 นาที = พักแล้ว เริ่มนับใหม่ */
(function () {
  var LIMIT = 15 * 60, vrSec = 0, outSec = 0, due = false, lastWarn = 0;
  function inXR() { try { var sc = document.querySelector('a-scene'); return !!(sc && sc.renderer && sc.renderer.xr && sc.renderer.xr.isPresenting); } catch (e) { return false; } }
  setInterval(function () {
    if (inXR() && !document.hidden) { vrSec += 5; outSec = 0; if (vrSec - lastWarn >= LIMIT) due = true; }
    else { outSec += 5; if (outSec >= 60) { vrSec = 0; lastWarn = 0; due = false; } }
  }, 5000);
  function remind() {
    if (!due || !inXR()) return;
    due = false; lastWarn = vrSec;
    var m = Math.round(vrSec / 60);
    setTimeout(function () {
      try { if (typeof say === 'function') say('ใส่แว่นมา ' + m + ' นาทีแล้ว ถ้าเริ่มเวียนหัว ถอดแว่นพักสายตาสัก 1–2 นาทีนะ แล้วค่อยกลับมาเล่นต่อ'); } catch (e) {}
      try { if (typeof haptic === 'function') haptic(0.2, 60); } catch (e) {}
    }, 2200);
  }
  window.addEventListener('load', function () {
    if (typeof window.startLevel !== 'function') return;
    var orig = window.startLevel;
    window.startLevel = function () { var r = orig.apply(this, arguments); remind(); return r; };
  });
  window.SQComfort = { sec: function () { return vrSec; } };
})();
