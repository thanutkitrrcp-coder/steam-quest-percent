/* STEAM QUEST · logger.js — บันทึกความคืบหน้าในเครื่อง และส่งคะแนนเข้า Google Sheets
 * ผู้ดูแล: Claude
 */
'use strict';

// ---------- บันทึกความคืบหน้า ----------
var Progress = {
  key: function () { return 'sq_progress_' + S.sid; },
  load: function () { try { return JSON.parse(localStorage.getItem(this.key())) || {}; } catch (e) { return {}; } },
  baseExp: function () { var p = this.load(); return (p.totalExp || 0) - ((p[CFG.EP] && p[CFG.EP].exp) || 0); },
  save: function (passed, ok) {
    if (S.trial) return;
    try {
      var p = this.load(), prev = p[CFG.EP] || {};
      var epExp = S.exp - this.baseExp();
      p[CFG.EP] = { best_passed: Math.max(prev.best_passed || 0, passed), done: ok || !!prev.done, exp: Math.max(prev.exp || 0, epExp), clue: (ok || prev.clue) ? CFG.CLUE : null };
      p.totalExp = this.baseExp() + p[CFG.EP].exp;
      if (ok) p.balance = Math.max(p.balance || 0, CFG.BALANCE);
      localStorage.setItem(this.key(), JSON.stringify(p));
    } catch (e) {}
  }
};

// ---------- ส่งคะแนนเข้า Google Sheets ----------
var Logger = {
  KEY: 'sq_queue_v1', sending: false, retry: 0, timer: null,
  read: function () { try { return JSON.parse(localStorage.getItem(this.KEY)) || []; } catch (e) { return []; } },
  write: function (q) { try { localStorage.setItem(this.KEY, JSON.stringify(q)); } catch (e) {} },
  add: function (ev) {
    if (S.trial) return;
    Object.keys(ev).forEach(function (k) { if (typeof ev[k] === 'string') ev[k] = fracPlain(ev[k]); });   // [[a/b]] → a/b ในชีต
    var now = new Date();
    var full = Object.assign({
      event_id: S.sid + '_' + ev.ep + '_L' + ev.level + '_' + now.getTime() + '_' + Math.random().toString(36).slice(2, 6),
      timestamp: now.toLocaleString('sv-SE', { timeZone: 'Asia/Bangkok' }),
      student_id: S.sid, device: SQ.inXR ? 'VR_QUEST' : 'WEB_2D', headset_no: S.hs,
      quality: SQ.quality, avg_fps: levelFps(), app_version: CFG.APP_VERSION
    }, ev);
    var q = this.read(); q.push(full); this.write(q);
    this.schedule(Math.random() * 5000);
  },
  schedule: function (ms) {
    var self = this, due = Date.now() + ms;
    if (this.timer && this.due <= due) return;            // มีรอบส่งที่เร็วกว่าอยู่แล้ว
    clearTimeout(this.timer); this.due = due;
    this.timer = setTimeout(function () { self.timer = null; self.flush(); }, ms);
  },
  flush: function () {
    var self = this, url = CFG.APPS_SCRIPT_URL;
    if (!url || this.sending) return;
    var q = this.read(); if (!q.length) return;
    var batch = q.slice(0, 20); this.sending = true;
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ events: batch }) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (!res || !res.ok) throw new Error((res && res.error) || 'not ok');
        var sent = {}; batch.forEach(function (e) { sent[e.event_id] = 1; });
        self.write(self.read().filter(function (e) { return !sent[e.event_id]; }));
        self.retry = 0; self.sending = false;
        if (self.read().length) self.schedule(500);
      })
      .catch(function () {
        self.sending = false;
        var wait = [5, 15, 30, 60][Math.min(self.retry, 3)] * 1000; self.retry++;
        self.schedule(wait);
      });
  }
};
window.addEventListener('online', function () { Logger.schedule(1000); });
