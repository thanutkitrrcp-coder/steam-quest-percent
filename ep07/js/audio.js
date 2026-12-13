// ===== เสียงพากย์ตัวละคร + เพลงประกอบ (ไฟล์จาก Google AI Studio) =====
// เสียงพากย์: assets/voice/dlg/<ชุด>_<ลำดับ>.mp3 เช่น intro_01.mp3 (ตรงกับบรรทัดใน INTRO/BREAK/OUTRO ของ game.js)
//   ถ้าไฟล์ไหนหายหรือเล่นไม่ได้ → ใช้เสียงสังเคราะห์ของเครื่องแทน
// เพลง: assets/music/<ชื่อ>.mp3 วนซ้ำต่อเนื่อง เฟดข้ามเมื่อเปลี่ยนช่วง และเบาลงเองตอนตัวละครพูด

// จำนวนไฟล์ของแต่ละชุด (brief = เสียงเพอร์ซี่ชุดบรีฟภารกิจ/แบบทดสอบ/บรีฟผล brief_01…09)
var DLG_SETS = { intro: 9, break: 2, ledger: 6, memory: 8, alarm: 2, outro: 9, brief: 9 };

var DlgVoice = {
  urls: {}, el: null, ready: null, playing: false,
  file: function (set, i) { return 'assets/voice/dlg/' + set + '_' + ('0' + (i + 1)).slice(-2) + '.mp3'; },
  preload: function () {
    if (this.ready) return this.ready;
    var self = this, jobs = [];
    Object.keys(DLG_SETS).forEach(function (set) {
      for (var i = 0; i < (DLG_SETS[set] || 0); i++) (function (path) {
        jobs.push(fetch(path).then(function (r) { if (!r.ok) throw 0; return r.blob(); })
          .then(function (b) { self.urls[path] = URL.createObjectURL(b); }).catch(function () {}));
      })(self.file(set, i));
    });
    this.ready = Promise.all(jobs);
    return this.ready;
  },
  // ใช้ตัวเล่นเสียงเดียวกับคัตซีน (ปลดล็อกตอนกดเริ่มแล้ว จึงเล่นได้บนมือถือ/iPhone)
  player: function () {
    if (!this.el) this.el = (window.CS && CS.audio) || new Audio();
    return this.el;
  },
  say: function (set, i, text) {
    this.stop();
    if (!CFG.VOICE || !SQ.sound) return;
    var path = set && i < (DLG_SETS[set] || 0) ? this.file(set, i) : null, url = path && (this.urls[path] || path), self = this;
    if (!url) { Voice.say(text); return; }
    var a = this.player(), token = {}, fallen = false;
    this.token = token;
    var fallback = function () {   // เล่นไฟล์ไม่ได้ → เสียงสังเคราะห์ (ครั้งเดียว และเฉพาะบรรทัดที่ยังแสดงอยู่)
      if (fallen || self.token !== token) return; fallen = true;
      self.playing = false; Music.duck(false); Voice.say(text);
    };
    a.onended = function () { if (self.token === token) { self.playing = false; Music.duck(false); } };
    a.onerror = fallback;
    a.src = url; this.playing = true; Music.duck(true);
    var p = a.play();
    if (p && p.catch) p.catch(function (e) { if (!e || e.name !== 'AbortError') fallback(); });
  },
  stop: function () {
    var a = this.el; this.token = null;
    if (a) { a.onended = null; a.onerror = null; try { a.pause(); } catch (e) {} }
    if (window.speechSynthesis) try { speechSynthesis.cancel(); } catch (e) {}
    if (this.playing) { this.playing = false; Music.duck(false); }
  }
};

var MUSIC_TRACKS = ['m11_station', 'm3_break', 'm4_puzzle_b', 'm6_result'];

var Music = {
  bus: null, cur: null, want: null, ducked: false,
  vol: function () { return SQ.sound && SQ.music && CFG.MUSIC !== false ? (CFG.MUSIC_VOLUME == null ? 0.35 : CFG.MUSIC_VOLUME) : 0; },
  ensureBus: function () {
    var ctx = Sound.ctx;
    if (!ctx || this.bus) return !!this.bus;
    try { this.bus = ctx.createGain(); this.bus.gain.value = 1; this.bus.connect(ctx.destination); } catch (e) { this.bus = null; }
    return !!this.bus;
  },
  target: function () { return this.vol() * (this.ducked ? 0.35 : 1); },
  ramp: function (tr, to, sec) {
    if (tr.g) {
      var t = Sound.ctx.currentTime, g = tr.g.gain;
      try { g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + sec); } catch (e) { g.value = to; }
    } else {
      // ไม่มี Web Audio → ค่อย ๆ ปรับ volume ของ <audio> เอง
      clearInterval(tr.iv);
      var from = tr.el.volume, n = Math.max(1, Math.round(sec * 20)), k = 0;
      tr.iv = setInterval(function () { k++; tr.el.volume = Math.max(0, Math.min(1, from + (to - from) * k / n)); if (k >= n) clearInterval(tr.iv); }, 50);
    }
  },
  // name = ชื่อเพลง หรือ null เพื่อหยุด
  play: function (name, fadeIn) {
    this.want = name;
    if (this.cur && this.cur.name === name) { this.kick(); return; }
    var old = this.cur; this.cur = null;
    if (old) this.release(old, 1.6);
    if (!name || this.vol() <= 0) return;
    var el = new Audio(), tr = { name: name, el: el, g: null };
    el.src = 'assets/music/' + name + '.mp3'; el.loop = true; el.preload = 'auto'; el.playbackRate = name === 'm12_vault' ? (this.speed || 1) : 1;
    if (this.ensureBus()) {
      try { var src = Sound.ctx.createMediaElementSource(el); tr.g = Sound.ctx.createGain(); tr.g.gain.value = 0; src.connect(tr.g); tr.g.connect(this.bus); tr.src = src; }
      catch (e) { tr.g = null; }
    }
    if (!tr.g) el.volume = 0;
    this.cur = tr;
    this.kick();
    this.ramp(tr, this.target(), fadeIn == null ? 2.2 : fadeIn);
  },
  // ปรับความเร็วเพลง (ด่าน 6 เร่งจังหวะ)
  rate: function (r) { this.speed = r || 1; if (this.cur && this.cur.el) try { this.cur.el.playbackRate = this.speed; } catch (e) {} },
  kick: function () {
    var tr = this.cur;
    if (!tr || !tr.el.paused || this.vol() <= 0 || document.hidden) return;
    if (Sound.ctx && Sound.ctx.state === 'suspended') try { Sound.ctx.resume(); } catch (e) {}
    var p = tr.el.play(); if (p && p.catch) p.catch(function () {});
  },
  release: function (tr, sec) {
    this.ramp(tr, 0, sec);
    setTimeout(function () {
      try { tr.el.pause(); tr.el.removeAttribute('src'); tr.el.load(); } catch (e) {}
      try { if (tr.src) tr.src.disconnect(); if (tr.g) tr.g.disconnect(); } catch (e) {}
    }, sec * 1000 + 150);
  },
  duck: function (on) {
    if (this.ducked === on) return;
    this.ducked = on;
    if (this.cur) this.ramp(this.cur, this.target(), on ? 0.35 : 1.2);
  },
  // เรียกเมื่อเปิด/ปิดเสียงหรือเพลง
  refresh: function () {
    if (this.vol() <= 0) { if (this.cur) { this.release(this.cur, 0.4); this.cur = null; } return; }
    if (!this.cur && this.want) { this.play(this.want, 1.2); return; }
    if (this.cur) { this.kick(); this.ramp(this.cur, this.target(), 0.5); }
  }
};

// ถอดแว่น/สลับแท็บ → หยุดเพลงชั่วคราว
document.addEventListener('visibilitychange', function () {
  if (!Music.cur) return;
  if (document.hidden) { try { Music.cur.el.pause(); } catch (e) {} } else Music.kick();
});
// ถ้าเบราว์เซอร์บล็อกการเล่นอัตโนมัติ ให้ลองใหม่ตอนผู้เล่นแตะจอครั้งถัดไป
document.addEventListener('pointerdown', function () { Music.kick(); }, true);
