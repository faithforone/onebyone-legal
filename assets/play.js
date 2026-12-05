/* /play/ — "First, I'll just…". No network except the optional sign-up; the email is never stored. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var SIGNUP_URL = 'https://uaiszwblgrohzwucqbdb.supabase.co/functions/v1/waitlist';
  var START_MIN = 9 * 60, END_MIN = 24 * 60;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var TASKS = [
    { t: 'Reply to Dana’s email', m: 4, e: '✉️', r: 'np, thanks!', who: 'Dana' },
    { t: 'Book the dentist', m: 3, e: '🦷', r: 'See you Tuesday!', who: 'Dentist' },
    { t: 'Send the invoice', m: 6, e: '🧾', r: 'Paid, thanks!', who: 'Client' },
    { t: 'Call the bank back', m: 7, e: '🏦', r: 'All sorted.', who: 'Bank' },
    { t: 'Return the shoes', m: 10, e: '👟', r: 'Refund on its way.', who: 'Shop' },
    { t: 'Fill in the form', m: 5, e: '📄', r: 'Received.', who: 'Office' },
    { t: 'Text your landlord about the sink', m: 2, e: '🚰', r: 'Plumber’s coming Monday.', who: 'Landlord' }
  ];
  // cat: B barista, D desk monk, P planner, L learner, F fresh-starter
  var TIERS = [
    [
      { id: 'coffee', e: '☕', t: 'make coffee', m: 15, a: 'Now it’s a coffee AND the email.', c: 'B' },
      { id: 'water', e: '🚰', t: 'get some water first', m: 5, a: 'Hydrated. Still not started.', c: 'B' },
      { id: 'phone', e: '📱', t: 'check my phone real quick', m: 25, a: 'Real quick took 25 minutes.', c: 'B' },
      { id: 'playlist', e: '🎧', t: 'find the right playlist', m: 20, a: 'Lo-fi beats to not reply to.', c: 'B' },
      { id: 'window', e: '🪟', t: 'open a window', m: 5, a: 'Fresh air. Fresh excuses.', c: 'D' },
      { id: 'desk', e: '🧹', t: 'clear my desk', m: 25, a: 'A clear desk for a clear mind. Mind still not clear.', c: 'D' }
    ],
    [
      { id: 'color', e: '🎨', t: 'color-code the to-do list', m: 45, a: 'Dana’s email is now light blue.', c: 'P' },
      { id: 'rewrite', e: '📝', t: 'rewrite the list neatly', m: 40, a: 'Same list. Better handwriting.', c: 'P' },
      { id: 'easy', e: '📧', t: 'answer the easy emails', m: 50, a: 'Inbox: 2 fewer. Dana: still waiting.', c: 'P' },
      { id: 'laundry', e: '🧺', t: 'one load of laundry', m: 35, a: 'Basically multitasking.', c: 'D' },
      { id: 'video', e: '📺', t: 'one video on how to stop procrastinating', m: 70, a: 'One video became four.', c: 'L' },
      { id: 'app', e: '🔍', t: 'find the best to-do app', m: 60, a: 'Downloaded 3. Made an account on 2.', c: 'P' }
    ],
    [
      { id: 'planner', e: '📒', t: 'buy a new planner', m: 90, a: 'Arrives in 3–5 business days. The real start date.', c: 'P' },
      { id: 'notion', e: '🧱', t: 'rebuild my whole Notion', m: 160, a: 'There’s a dashboard for the dashboard now.', c: 'P' },
      { id: 'fridge', e: '🧽', t: 'deep-clean the fridge', m: 80, a: 'The fridge has never been this ready.', c: 'D' },
      { id: 'files', e: '🗂️', t: 'sort the files from 2019', m: 120, a: 'Found the email from 2019 you never answered either.', c: 'D' },
      { id: 'meal', e: '🍝', t: 'cook a proper meal', m: 90, a: 'Can’t write emails hungry. Science.', c: 'D' },
      { id: 'standing', e: '🛒', t: 'order a standing desk', m: 55, a: 'Standing desk ordered. Sitting to celebrate.', c: 'P' }
    ],
    [
      { id: 'japanese', e: '🇯🇵', t: 'start learning Japanese', m: 180, a: 'Konnichiwa. Dana’s email is still in English.', c: 'L' },
      { id: 'history', e: '📚', t: 'read the history of email', m: 140, a: 'Email was invented in 1971. So was this delay.', c: 'L' },
      { id: 'run', e: '🏃', t: 'go for a run to clear my head', m: 105, a: 'Head: cleared. Email: also cleared from memory.', c: 'F' },
      { id: 'plants', e: '🪴', t: 'repot every plant', m: 110, a: 'The plants are thriving. The email is not.', c: 'D' },
      { id: 'buildesk', e: '🔨', t: 'build a desk from scratch', m: 240, a: 'It wobbles. Like your resolve.', c: 'F' },
      { id: 'city', e: '🏙️', t: 'move to a new city for a fresh start', m: 300, a: 'New city. Same email.', c: 'F' }
    ]
  ];
  var RARE = [
    { id: 'taxes', e: '🧾', t: 'do my taxes instead', m: 150, a: 'You did your taxes to avoid a 4-minute email. Respect.', c: 'P' },
    { id: 'raccoon', e: '🦝', t: 'make friends with the balcony raccoon', m: 60, a: 'His name is Gary. He doesn’t reply to emails either.', c: 'F' },
    { id: 'spice', e: '🕯️', t: 'alphabetize the spice rack', m: 35, a: 'Cumin is now after cardamom. Dana is after everything.', c: 'D' }
  ];
  var TOTAL_OPTS = 24 + RARE.length;
  var LABELS = {
    B: ['The Barista', 'Always one sip away from starting.'],
    D: ['The Desk Monk', 'Your space has never been so calm.'],
    P: ['The Planner Collector', 'Every plan was beautiful. Planning is a real skill.'],
    L: ['The Lifelong Learner', 'You now know a lot. Some of it is even about email.'],
    F: ['The Fresh-Starter', 'Big energy for beginnings. Just aimed at a different one.'],
    S: ['The Speedrunner', 'Wait, you just… did it? Teach us.'],
    M: ['The Midnight Sender', 'Tomorrow’s you gets a fresh start. They love those.']
  };
  var EMOJI_FLY = true;

  var el = {
    game: $('game'), live: $('live'), clock: $('clock'), clockPanel: $('clock-panel'), clockSr: $('clock-sr'), day: $('day'),
    meter: $('meter'), meterPanel: $('meter-panel'), meterEmoji: $('meter-emoji'), board: $('board'), stickers: $('stickers'),
    task: $('task'), taskTitle: $('task-title'), taskIco: $('task-ico'), taskMin: $('task-min'), startBtn: $('startbtn'),
    after: $('after'), opts: $('opts'), result: $('result'), resHead: $('res-head'), resSub: $('res-sub'), bubble: $('bubble'),
    bubbleWho: $('bubble-who'), bubbleText: $('bubble-text'), labelName: $('label-name'), labelLine: $('label-line'),
    strip: $('strip'), found: $('found'), again: $('again'), share: $('share'), copied: $('copied'), mode: $('mode'),
    modeWrap: $('mode-wrap'), mute: $('mute'), muteIco: $('mute-ico'), form: $('signup'), email: $('su-email'),
    web: $('su-website'), consent: $('su-consent'), msg: $('su-msg'), submit: $('su-submit')
  };

  var S, timers = [], played = 0, randomRound = false;

  /* ---------- helpers ---------- */
  function track(name, props) {
    try { if (window.posthog && window.posthog.capture) window.posthog.capture(name, props || {}); } catch (e) {}
  }
  function say(t) { el.live.textContent = ''; setTimeout(function () { el.live.textContent = t; }, 30); }
  function later(fn, ms) { if (reduce) ms = 0; var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function parts(min) {
    var m = Math.min(END_MIN, Math.max(0, Math.round(min)));
    var h24 = Math.floor(m / 60) % 24, mm = m % 60, ap = h24 < 12 ? 'AM' : 'PM', h = h24 % 12; if (h === 0) h = 12;
    return { h: '' + h, m: pad(mm), ap: ap };
  }
  function fmt(min) { var p = parts(min); return p.h + ':' + p.m + ' ' + p.ap; }
  function cost(m) {
    if (m < 60) return '+' + m + ' min';
    var h = Math.floor(m / 60), r = m % 60; return '+' + h + ' h' + (r ? ' ' + r + ' min' : '');
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }

  /* seeded random (xmur3 + mulberry32) */
  function hashSeed(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return (h ^= h >>> 16) >>> 0; };
  }
  function prng(seedStr) {
    var a = hashSeed(seedStr)();
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function shuffle(arr, r) { var a = arr.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; } return a; }
  function localDate() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayNumber() {
    var d = new Date(); var utc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.max(1, Math.round((utc - Date.UTC(2026, 11, 5)) / 86400000) + 1);
  }

  /* ---------- sound ---------- */
  var actx = null, muted = store('fij-mute') === '1';
  function audio() {
    if (muted) return null;
    try {
      if (!actx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; actx = new AC(); }
      if (actx.state === 'suspended') actx.resume();
      return actx;
    } catch (e) { return null; }
  }
  function blip(freq, dur, type, vol, delay, slideTo) {
    var c = audio(); if (!c) return;
    try {
      var t0 = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
      o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.12, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function sndTap(tier) { var f = 420 + tier * 70; blip(f, 0.09, 'triangle', 0.14, 0, f * 1.5); blip(f * 2, 0.06, 'sine', 0.05, 0.03); }
  function sndStart() { [523, 659, 784, 1047].forEach(function (f, i) { blip(f, 0.22, 'triangle', 0.13, i * 0.08); }); }
  function sndMidnight() { [392, 330, 262, 196].forEach(function (f, i) { blip(f, 0.34, 'sawtooth', 0.06, i * 0.18); }); }
  function sndPop() { blip(760, 0.07, 'sine', 0.09, 0, 1100); }
  function setMute(m) {
    muted = m; store('fij-mute', m ? '1' : '0');
    el.mute.setAttribute('aria-pressed', m ? 'true' : 'false'); el.mute.setAttribute('aria-label', m ? 'Sound off' : 'Sound on');
    el.muteIco.textContent = m ? '🔇' : '🔊';
  }

  /* ---------- confetti ---------- */
  var cv = null, cx = null, parts_ = [], cRaf = 0, COLORS = ['#c6ef4e', '#ff8fb3', '#6cc4ff', '#ffd23f', '#a98bff', '#ff9a62'];
  function fxInit() {
    if (cv) return;
    cv = document.createElement('canvas'); cv.className = 'fx'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv);
    cx = cv.getContext('2d'); sizeFx(); window.addEventListener('resize', sizeFx);
  }
  function sizeFx() { var d = Math.min(2, window.devicePixelRatio || 1); cv.width = innerWidth * d; cv.height = innerHeight * d; cx.setTransform(d, 0, 0, d, 0, 0); }
  function confetti(x, y, n, power) {
    if (reduce) return; fxInit();
    for (var i = 0; i < n; i++) {
      var a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.2, v = (3 + Math.random() * 6) * (power || 1);
      parts_.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: Math.random() * 6, vr: (Math.random() - .5) * .4,
        w: 5 + Math.random() * 5, h: 3 + Math.random() * 4, c: COLORS[i % COLORS.length], life: 1 });
    }
    if (!cRaf) cRaf = requestAnimationFrame(fxTick);
  }
  function fxTick() {
    cx.clearRect(0, 0, innerWidth, innerHeight);
    parts_ = parts_.filter(function (p) {
      p.vy += .22; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; p.life -= .014;
      if (p.life <= 0 || p.y > innerHeight + 20) return false;
      cx.save(); cx.globalAlpha = Math.min(1, p.life * 2); cx.translate(p.x, p.y); cx.rotate(p.r); cx.fillStyle = p.c;
      cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore(); return true;
    });
    cRaf = parts_.length ? requestAnimationFrame(fxTick) : 0;
    if (!cRaf) cx.clearRect(0, 0, innerWidth, innerHeight);
  }

  /* ---------- rolling numbers ---------- */
  function ease(t) { return t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  function tween(from, to, dur, step, done) {
    if (reduce || dur <= 0) { step(to); if (done) done(); return { cancel: function () {} }; }
    var t0 = performance.now(), id = 0, dead = false;
    (function f(now) {
      if (dead) return;
      var k = Math.min(1, (now - t0) / dur); step(from + (to - from) * ease(k));
      if (k < 1) id = requestAnimationFrame(f); else if (done) done();
    })(t0);
    return { cancel: function () { dead = true; cancelAnimationFrame(id); } };
  }
  var clockSpans = null;
  function clockBuild() {
    el.clock.textContent = ''; clockSpans = {};
    ['h', 'c', 'm1', 'm2', 'ap'].forEach(function (k) {
      var s = document.createElement('span'); if (k === 'ap') s.className = 'ap'; if (k === 'c') s.textContent = ':';
      el.clock.appendChild(s); clockSpans[k] = s;
    });
  }
  function clockPaint(min) {
    var p = parts(min), v = { h: p.h, m1: p.m.charAt(0), m2: p.m.charAt(1), ap: p.ap };
    Object.keys(v).forEach(function (k) {
      var s = clockSpans[k];
      if (s.textContent !== v[k]) {
        s.textContent = v[k];
        if (!reduce && k !== 'ap' && s.animate) s.animate([{ transform: 'translateY(55%)', opacity: .15 }, { transform: 'none', opacity: 1 }], { duration: 130, easing: 'ease-out' });
      }
    });
    var h = Math.floor(min / 60), cls = h < 12 ? 'tod-am' : h < 17 ? 'tod-day' : h < 21 ? 'tod-eve' : h < 23 ? 'tod-night' : 'tod-late';
    if (!el.clockPanel.classList.contains(cls)) el.clockPanel.className = 'clock ' + cls;
  }
  function meterEmoji(v) { return v < 30 ? '😐' : v < 60 ? '🙂' : v < 100 ? '😄' : v < 160 ? '🤩' : '🚀'; }
  function meterPaint(v) { v = Math.round(v); el.meter.textContent = v; el.meterEmoji.textContent = meterEmoji(v); }
  function retrigger(node, cls) { node.classList.remove(cls); void node.offsetWidth; node.classList.add(cls); }

  /* ---------- round setup ---------- */
  function newRound() {
    clearTimers();
    var seedStr = randomRound ? 'r' + Math.random() + Date.now() : 'd' + localDate();
    var r = prng(seedStr);
    var dayIdx = Math.floor(Date.UTC(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()) / 86400000);
    var task = randomRound ? TASKS[Math.floor(r() * TASKS.length)] : TASKS[dayIdx % TASKS.length];
    r(); // keep the sequence the same either way
    var order = TIERS.map(function (t) { return shuffle(t, r); });
    if (r() < 0.15) { // a rare one slips into tier 3 or 4
      var rare = RARE[Math.floor(r() * RARE.length)], ti = 2 + Math.floor(r() * 2);
      order[ti].splice(Math.floor(r() * 3), 0, rare);
    }
    S = { task: task, order: order, ptr: [0, 0, 0, 0], used: {}, picks: [], taps: 0, min: START_MIN, shown: START_MIN, meter: 12,
      meterShown: 12, over: false, started: false, slots: [], stickers: 0, tw: null, mtw: null, scores: {}, order2: [] };
    el.game.setAttribute('data-phase', 'play'); el.game.setAttribute('data-tier', '1');
    el.result.hidden = true; el.result.querySelectorAll('.rv').forEach(function (n) { n.classList.remove('pop', 'pre'); });
    [el.resHead, el.resSub, el.bubble].forEach(function (n) { n.classList.remove('pop'); });
    el.bubble.hidden = true; el.copied.textContent = '';
    el.task.className = 'task'; el.taskTitle.textContent = task.t; el.taskIco.textContent = task.e; el.taskMin.textContent = task.m;
    el.startBtn.disabled = false; el.stickers.textContent = ''; el.opts.textContent = '';
    el.after.textContent = 'Go on. Pick one.'; el.after.classList.remove('pop');
    el.day.textContent = dayNumber(); clockBuild(); clockPaint(START_MIN); el.clockPanel.className = 'clock tod-am';
    meterPaint(12);
    el.clockSr.textContent = 'It is ' + fmt(START_MIN) + '.';
    for (var i = 0; i < 3; i++) addSlot(true);
  }

  function nextOption(tier) {
    var t = tier - 1, o;
    for (var k = 0; k < 4; k++) {
      var ti = Math.min(3, t + k);
      while (S.ptr[ti] < S.order[ti].length) {
        o = S.order[ti][S.ptr[ti]++]; if (!S.used[o.id]) { S.used[o.id] = 1; return o; }
      }
    }
    for (ti = 3; ti >= 0; ti--) { for (var j = 0; j < S.order[ti].length; j++) { o = S.order[ti][j]; if (!shown(o)) return o; } }
    return S.order[0][0];
  }
  function shown(o) { return S.slots.some(function (s) { return s.opt && s.opt.id === o.id; }); }
  function tierFor(taps) { return Math.min(4, 1 + Math.floor(taps / 2)); }

  function fillSlot(slot, o, animate) {
    slot.opt = o;
    var b = slot.btn;
    b.className = 'opt c' + ((S.taps + slot.idx) % 6);
    b.textContent = '';
    var e = document.createElement('span'); e.className = 'opt-e'; e.setAttribute('aria-hidden', 'true'); e.textContent = o.e;
    var t = document.createElement('span'); t.className = 'opt-t'; t.textContent = o.t;
    var c = document.createElement('span'); c.className = 'opt-c'; c.textContent = cost(o.m);
    b.appendChild(e); b.appendChild(t); b.appendChild(c);
    if (animate && !reduce) { b.classList.add('in'); b.addEventListener('animationend', function f() { b.classList.remove('in'); b.removeEventListener('animationend', f); }); }
  }
  function addSlot(initial) {
    var b = document.createElement('button'); b.type = 'button';
    var slot = { btn: b, idx: S.slots.length, opt: null };
    S.slots.push(slot);
    fillSlot(slot, nextOption(tierFor(S.taps)), true);
    b.addEventListener('click', function () { pick(slot); });
    el.opts.appendChild(b);
    if (!initial) sndPop();
  }

  /* ---------- sticker ---------- */
  function placeSticker(emoji, fromRect) {
    var n = S.stickers++, W = el.board.clientWidth, H = el.board.clientHeight, x, y, band = Math.random();
    if (band < .42) { x = Math.random() * (W - 30); y = Math.random() * (n > 12 ? 40 : 12); }
    else if (band < .84) { x = Math.random() * (W - 30); y = H - 40 - (n > 12 ? 8 : 0) + Math.random() * (n > 12 ? 10 : 6); }
    else if (band < .92) { x = -8 + Math.random() * 12; y = 40 + Math.random() * Math.max(10, H - 110); }
    else { x = W - 28 - Math.random() * 10; y = 40 + Math.random() * Math.max(10, H - 110); }
    var s = document.createElement('span'); s.className = 'sticker'; s.textContent = emoji;
    s.style.left = x + 'px'; s.style.top = y + 'px'; s.style.setProperty('--r', Math.round(Math.random() * 50 - 25) + 'deg');
    if (reduce || !fromRect || !EMOJI_FLY) { el.stickers.appendChild(s); return; }
    s.style.visibility = 'hidden'; el.stickers.appendChild(s);
    var br = el.board.getBoundingClientRect(), tx = br.left + x, ty = br.top + y;
    var f = document.createElement('span'); f.className = 'fly'; f.textContent = emoji; document.body.appendChild(f);
    var sx = fromRect.left, sy = fromRect.top;
    var anim = f.animate([
      { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(1)', offset: 0 },
      { transform: 'translate(' + ((sx + tx) / 2) + 'px,' + (Math.min(sy, ty) - 60) + 'px) scale(1.5) rotate(160deg)', offset: .5 },
      { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.9) rotate(360deg)', offset: 1 }
    ], { duration: 520, easing: 'cubic-bezier(.3,.6,.4,1)' });
    var landed = false;
    function land() { if (landed) return; landed = true; if (f.parentNode) f.parentNode.removeChild(f); s.style.visibility = ''; }
    anim.onfinish = land; setTimeout(land, 700);
  }

  /* ---------- play ---------- */
  function begin() { // first interaction
    if (S.began) return; S.began = true; track('play_started');
  }
  function pick(slot) {
    if (S.over) return;
    audio(); begin();
    var o = slot.opt, tier = tierFor(S.taps), btn = slot.btn, r = btn.getBoundingClientRect(), er = btn.firstChild.getBoundingClientRect();
    S.taps++; S.picks.push(o); S.scores[o.c] = (S.scores[o.c] || 0) + 1; S.order2.push(o.c);
    track('play_option', { id: o.id, tier: tierOf(o) });
    markSeen(o.id);
    sndTap(tier);
    retrigger(btn, 'hit');
    confetti(r.left + r.width / 2, r.top + r.height / 2, 14 + tier * 4, 1);
    placeSticker(o.e, { left: er.left, top: er.top });
    // aftermath
    el.after.textContent = o.a; retrigger(el.after, 'pop');
    // clock
    var from = S.shown, target = Math.min(END_MIN, S.min + o.m); S.min = target;
    var dur = Math.round(Math.max(380, 1050 - tier * 170 - Math.min(o.m, 200) * 0.0));
    if (S.tw) S.tw.cancel();
    var hitMidnight = target >= END_MIN;
    S.tw = tween(from, target, dur, function (v) { S.shown = v; clockPaint(v); }, function () {
      S.shown = target; el.clockSr.textContent = 'It is ' + fmt(target) + '. ' + o.a;
      if (hitMidnight && !S.finished) { S.finished = true; finish('midnight'); }
    });
    if (hitMidnight) S.over = true;
    // meter
    var mFrom = S.meterShown, mTo = S.meter + 8 + tier * 6 + Math.floor(Math.random() * 10); S.meter = mTo;
    if (S.mtw) S.mtw.cancel();
    S.mtw = tween(mFrom, mTo, 520, function (v) { S.meterShown = v; meterPaint(v); });
    retrigger(el.meterPanel, 'bump');
    // escalation
    el.game.setAttribute('data-tier', '' + tierFor(S.taps));
    if (!hitMidnight) {
      fillSlot(slot, nextOption(tierFor(S.taps)), true);
      if (S.taps === 6 && S.slots.length < 4) addSlot(false);
    }
  }
  function tierOf(o) { for (var i = 0; i < TIERS.length; i++) { if (TIERS[i].indexOf(o) > -1) return i + 1; } return 'rare'; }

  function markSeen(id) {
    var seen = []; try { seen = JSON.parse(store('fij-seen') || '[]'); } catch (e) { seen = []; }
    if (!Array.isArray(seen)) seen = [];
    S.newSeen = S.newSeen || 0;
    if (seen.indexOf(id) < 0) { seen.push(id); S.newSeen++; store('fij-seen', JSON.stringify(seen)); }
    S.seenTotal = seen.length;
  }

  /* ---------- endings ---------- */
  function labelKey(ending) {
    if (ending === 'midnight') return 'M';
    if (S.min < START_MIN + 10) return 'S';
    var best = null, bestN = 0;
    Object.keys(S.scores).forEach(function (k) {
      var n = S.scores[k];
      if (n > bestN) { best = k; bestN = n; }
      else if (n === bestN) { // tie: whichever was picked most recently wins
        if (S.order2.lastIndexOf(k) > S.order2.lastIndexOf(best)) best = k;
      }
    });
    return best || 'S';
  }
  function startTask() {
    if (S.over) return;
    audio(); begin(); S.over = true; S.started = true; el.startBtn.disabled = true;
    if (S.tw) S.tw.cancel(); S.tw = null; S.shown = S.min; clockPaint(S.min);
    el.clockSr.textContent = 'It is ' + fmt(S.min) + '.';
    el.game.setAttribute('data-phase', 'ending');
    sndStart();
    var r = el.startBtn.getBoundingClientRect();
    confetti(r.left + r.width / 2, r.top, 70, 1.5);
    el.task.classList.add('writing');
    var full = S.task.t, i = 0;
    el.taskTitle.textContent = '';
    (function type() {
      i += reduce ? full.length : 1; el.taskTitle.textContent = full.slice(0, i);
      if (i < full.length) { later(type, 34); return; }
      later(function () {
        el.task.classList.remove('writing'); el.task.classList.add('written'); sndStart();
        var b = el.task.getBoundingClientRect(); confetti(b.left + b.width / 2, b.top + b.height / 2, 90, 1.7);
        reveal('started');
      }, 250);
    })();
  }
  function finish(ending) {
    S.over = true; clearTimers();
    el.game.setAttribute('data-phase', 'ending');
    if (ending === 'midnight') {
      sndMidnight(); el.task.classList.add('sad');
      if (!reduce) retrigger(el.clockPanel, 'shake');
      later(function () { reveal('midnight'); }, 700);
    }
  }

  function reveal(ending) {
    var key = labelKey(ending), lab = LABELS[key], task = S.task, timeStr = fmt(S.min);
    S.final = { ending: ending, time: timeStr, label: lab[0], taps: S.taps };
    el.game.setAttribute('data-phase', 'over');
    el.result.hidden = false;
    el.resHead.textContent = ending === 'started' ? 'It took ' + task.m + ' minutes.' : 'It’s midnight. You didn’t start.';
    el.resSub.textContent = ending === 'started' ? 'You started at ' + timeStr + '.' : '';
    el.bubbleWho.textContent = task.who;
    el.bubbleText.textContent = ending === 'started' ? task.r : 'hey, still need this?';
    el.labelName.textContent = lab[0]; el.labelLine.textContent = lab[1];
    var strip = S.picks.map(function (o) { return o.e; }).join('');
    el.strip.textContent = (strip ? strip + ' → ' : '') + task.e + ' ' + task.m + ' min';
    el.strip.setAttribute('aria-label', 'What you did first: ' + (S.picks.map(function (o) { return o.t; }).join(', ') || 'nothing') + '. Then ' + task.t + ', ' + task.m + ' minutes.');
    var nn = S.newSeen || 0, tot = S.seenTotal || (function () { try { return JSON.parse(store('fij-seen') || '[]').length; } catch (e) { return 0; } })();
    el.found.textContent = (nn ? nn + ' new excuse' + (nn === 1 ? '' : 's') + '. ' : 'No new excuses. ') + 'You’ve found ' + tot + ' of ' + TOTAL_OPTS + '.';
    played++; el.modeWrap.hidden = false;
    el.copied.textContent = '';
    var rvs = el.result.querySelectorAll('.rv');
    rvs.forEach(function (n, i) { n.style.setProperty('--i', i); });
    var sub = ending === 'started';
    if (!reduce) {
      [el.resHead, el.resSub, el.bubble].forEach(function (n) { n.classList.remove('pop'); });
      el.bubble.hidden = true; rvs.forEach(function (n) { n.classList.add('pre'); });
      retrigger(el.resHead, 'pop');
      if (sub) { later(function () { retrigger(el.resSub, 'pop'); sndPop(); }, 380); }
      later(function () { el.bubble.hidden = false; retrigger(el.bubble, 'pop'); sndPop(); }, sub ? 900 : 700);
      later(function () { rvs.forEach(function (n) { n.classList.remove('pre'); n.classList.add('pop'); }); sndPop(); }, sub ? 1500 : 1300);
    } else {
      el.bubble.hidden = false;
    }
    say(el.resHead.textContent + ' ' + el.resSub.textContent + ' ' + el.bubbleText.textContent + ' ' + lab[0] + '.');
    var rr = el.result.getBoundingClientRect(), sy = window.scrollY + el.clockPanel.getBoundingClientRect().top - 80;
    window.scrollTo({ top: Math.max(0, sy), behavior: reduce ? 'auto' : 'smooth' });
    track('play_finished', S.final);
    try { el.resHead.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ---------- share ---------- */
  function shareText() {
    var f = S.final, picks = S.picks.map(function (o) { return o.e; }).join('');
    return 'First, I’ll just… 🫠\n' + (f.ending === 'started' ? 'Started at ' + f.time : 'Never started. It was midnight.') + '\n' +
      (picks ? picks + ' → ' : '') + S.task.e + ' ' + S.task.m + ' min\nI’m "' + f.label + '". one-by.one/play/';
  }
  function share() {
    var text = shareText(); track('play_shared');
    function fallback() {
      var done = function (ok) { el.copied.textContent = ok ? 'Copied' : text; };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
      else done(false);
    }
    if (navigator.share) {
      navigator.share({ text: text }).catch(function (e) { if (!e || e.name !== 'AbortError') fallback(); });
    } else fallback();
  }

  /* ---------- sign-up ---------- */
  function signup(ev) {
    ev.preventDefault();
    var email = el.email.value.trim();
    el.msg.className = 'su-msg';
    if (!email || !el.email.checkValidity()) { el.msg.textContent = 'Enter a valid email address.'; el.email.focus(); return; }
    if (!el.consent.checked) { el.msg.textContent = 'Please tick the box to sign up.'; el.consent.focus(); return; }
    el.submit.disabled = true; el.msg.textContent = '';
    function fail() { el.submit.disabled = false; el.msg.textContent = 'Couldn’t sign you up just now. Try again later.'; track('play_signup', { ok: false }); }
    fetch(SIGNUP_URL, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: email, source: 'play-first-ill-just', website: el.web.value })
    }).then(function (r) {
      if (!r.ok) return fail();
      el.form.hidden = true;
      var ok = document.createElement('p'); ok.className = 'su-msg ok'; ok.setAttribute('role', 'status'); ok.textContent = 'You’re on the list.';
      el.form.parentNode.appendChild(ok); track('play_signup', { ok: true });
    }, fail);
  }

  /* ---------- wiring ---------- */
  function again() {
    window.scrollTo({ top: 0, behavior: 'auto' });
    newRound();
    var first = el.opts.firstChild; if (first) { try { first.focus({ preventScroll: true }); } catch (e) {} }
  }
  el.startBtn.addEventListener('click', startTask);
  el.again.addEventListener('click', again);
  el.share.addEventListener('click', share);
  el.form.addEventListener('submit', signup);
  el.mute.addEventListener('click', function () { setMute(!muted); if (!muted) sndPop(); });
  el.mode.addEventListener('click', function () {
    randomRound = !randomRound; el.mode.setAttribute('aria-pressed', randomRound ? 'true' : 'false');
    el.mode.textContent = 'Random round: ' + (randomRound ? 'on' : 'off');
  });
  setMute(muted);
  newRound();
})();
