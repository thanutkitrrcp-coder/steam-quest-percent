// Service worker: เก็บไฟล์ไว้ในแว่น เปิดครั้งต่อไปเร็วและเล่นได้แม้เน็ตสะดุด
// เปลี่ยนเลข VERSION ทุกครั้งที่อัปไฟล์ใหม่ (ลบเฉพาะแคชของตอนนี้ ไม่ยุ่งแคชตอนอื่นบนเว็บเดียวกัน)
const VERSION = 'ep03-v1.0.35';
const PRECACHE = [
  './', 'index.html', 'manifest.webmanifest',
  'js/epoch.js', 'js/config.js', 'js/fresh.js', 'js/core.js', 'js/ui-style.js', 'js/scene-common.js', 'js/characters.js', 'js/figure.js', 'js/scene-lab.js', 'js/cutscene.js', 'js/audio.js', 'js/assess.js', 'js/logger.js', 'js/game.js', 'js/comfort.js', 'js/unlock.js', 'js/calc.js', 'js/flat.js', 'js/assess-typed.js', 'js/picker.js', 'js/visit.js', 'js/survey.js', 'js/activity.js', 'js/resume.js', 'js/help.js', 'js/challenge.js',
  'js/vendor/aframe-v1.7.1.min.js',
  'assets/voice/cs03_01.mp3', 'assets/voice/cs03_02.mp3', 'assets/voice/cs03_03.mp3', 'assets/voice/cs03_04.mp3', 'assets/voice/cs03_05.mp3',
  'assets/voice/dlg/intro_01.mp3', 'assets/voice/dlg/intro_02.mp3', 'assets/voice/dlg/intro_03.mp3', 'assets/voice/dlg/intro_04.mp3', 'assets/voice/dlg/intro_05.mp3', 'assets/voice/dlg/intro_06.mp3', 'assets/voice/dlg/intro_07.mp3', 'assets/voice/dlg/intro_08.mp3', 'assets/voice/dlg/intro_09.mp3', 'assets/voice/dlg/break_01.mp3', 'assets/voice/dlg/break_02.mp3', 'assets/voice/dlg/alarm_01.mp3', 'assets/voice/dlg/alarm_02.mp3', 'assets/voice/dlg/outro_01.mp3', 'assets/voice/dlg/outro_02.mp3', 'assets/voice/dlg/outro_03.mp3', 'assets/voice/dlg/outro_04.mp3', 'assets/voice/dlg/outro_05.mp3', 'assets/voice/dlg/outro_06.mp3', 'assets/voice/dlg/outro_07.mp3', 'assets/voice/dlg/outro_08.mp3', 'assets/voice/dlg/brief_01.mp3', 'assets/voice/dlg/brief_02.mp3', 'assets/voice/dlg/brief_03.mp3', 'assets/voice/dlg/brief_04.mp3', 'assets/voice/dlg/brief_05.mp3', 'assets/voice/dlg/brief_06.mp3', 'assets/voice/dlg/brief_07.mp3', 'assets/voice/dlg/brief_08.mp3', 'assets/voice/dlg/brief_09.mp3',
  'assets/lab/t3_wall.jpg', 'assets/lab/t3_floor.jpg', 'assets/lab/t3_ceiling.jpg', 'assets/lab/t3_hatch.jpg', 'assets/lab/t3_console.jpg', 'assets/lab/t3_conduit.jpg',
  'assets/cine/v3_window.jpg', 'assets/cine/c_wall.jpg', 'assets/cine/c3_hangar.jpg', 'assets/cine/c3_gauge.jpg', 'assets/cine/c3_engine.jpg',
  'icons/icon-192.png', 'icons/icon-512.png'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('ep03-') && k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

function cacheFirst(req) {
  return caches.match(req).then((hit) => hit || fetch(req).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }));
}
function networkFirst(req) {
  return fetch(req).then((res) => {
    if (res && res.ok) { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req).then((hit) => hit || caches.match('index.html')));
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;                       // ไม่ยุ่งกับการส่งคะแนน (POST)
  const url = new URL(req.url);
  if (/script\.google(usercontent)?\.com$/.test(url.hostname)) return;

  const sameOrigin = url.origin === self.location.origin;
  if (sameOrigin && url.pathname.includes('/assets/music/')) return;   // เพลงสตรีมเป็นช่วง (Range) ให้เบราว์เซอร์จัดการเอง
  const immutable = sameOrigin && (url.pathname.includes('/js/vendor/') || url.pathname.includes('/icons/') || (url.pathname.includes('/assets/') && !url.pathname.includes('/assets/voice/')) || url.pathname.includes('/hub/char/'));   // โมเดลตัวละคร GLB: โหลดครั้งเดียวแล้วเก็บไว้
  const thirdPartyStatic = /fonts\.(googleapis|gstatic)\.com$|cdn\.aframe\.io$/.test(url.hostname);

  if (immutable || thirdPartyStatic) { e.respondWith(cacheFirst(req)); return; }
  if (sameOrigin) { e.respondWith(networkFirst(req)); }
});
