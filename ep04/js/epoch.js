/* STEAM QUEST · epoch.js — เริ่มต้นใหม่ทั้งหมด (โหลดก่อนสคริปต์อื่น)
 * เมื่อครูเริ่มเก็บข้อมูลรอบใหม่ เปลี่ยน EPOCH แล้วทุกเครื่องจะล้างความจำเก่าของนักเรียนเองครั้งเดียว:
 * ผลการผ่านตอน, แบบทดสอบก่อน/หลังเรียน, คิวข้อมูลที่ยังไม่ส่ง, การเข้าระบบค้าง, ตั้งค่าห้องที่จำไว้, แบบประเมินที่ทำแล้ว, สถิติภารกิจท้าทาย
 * ไม่ล้าง: ห้องที่จำไว้ (sq_login), โหมดครู, ตั้งค่าภาพ/เสียง
 */
(function () {
  'use strict';
  var EPOCH = '2026-12-21';
  try {
    if (localStorage.getItem('sq_epoch') === EPOCH) return;
    var drop = /^(sq_progress_|sq_assess_|sq_survey_done_|sq_room_open_|sq_challenge_)/, kill = ['sq_queue_v1', 'sq_survey_q', 'sq_who', 'sq_login_t', 'undefined'];
    for (var i = localStorage.length - 1; i >= 0; i--) {
      var k = localStorage.key(i);
      if (k && (drop.test(k) || kill.indexOf(k) >= 0)) localStorage.removeItem(k);
    }
    try { sessionStorage.removeItem('sq_who'); sessionStorage.removeItem('sq_login_t'); } catch (e) {}
    try { var l = JSON.parse(localStorage.getItem('sq_login') || 'null'); if (l) { delete l.no; localStorage.setItem('sq_login', JSON.stringify(l)); } } catch (e) {}
    localStorage.setItem('sq_epoch', EPOCH);
  } catch (e) {}
})();
