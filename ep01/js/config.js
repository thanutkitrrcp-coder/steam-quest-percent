// ===== ตั้งค่าที่ครูแก้ได้ =====
window.SQ_CONFIG = {
  // วาง URL ของ Apps Script Web App (ลงท้ายด้วย /exec) ถ้าเว้นว่าง ระบบจะเก็บคะแนนไว้ในเครื่องอย่างเดียว
  APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycbw5JmqcCTX0XMxvlMxjEv2xXyJSfOQcRXGcLFjZUX0Sxd7TdfotFkC56jWs-GVHjLrXng/exec',
  APP_VERSION: '2.7.14',
  EP: 'EP01',
  GOAL_CODE: 'P59-1',
  PASS_LEVELS: 5,        // ต้องผ่านกี่ด่านจาก 6 ด่าน
  MAX_ATTEMPTS: 2,       // ตอบได้กี่ครั้งต่อด่าน
  VOICE: true,           // เสียงพากย์ตัวละคร (ไฟล์ใน assets/voice/dlg ถ้าไม่มีไฟล์จะใช้เสียงสังเคราะห์ของเครื่อง)
  PREPOST: true,         // แบบทดสอบก่อน/หลังเรียน 5+5 ข้อ (ทำครั้งเดียวต่อนักเรียน; false = ปิด เช่น ตอนสาธิต)
  MUSIC: true,           // เพลงประกอบในฉาก (false = ไม่มีเพลง)
  MUSIC_VOLUME: 0.35,    // ความดังเพลง 0–1 (แว่นหลายเครื่องในห้องเดียวกัน แนะนำ 0.25–0.4)
  CUTSCENE: true         // คัตซีนเปิด "คืนผลึกแตก" ก่อนเข้าห้องเก็บของ (false = ข้ามไปเริ่มที่ห้องเก็บของเลย)
};
