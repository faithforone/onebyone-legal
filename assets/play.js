/* /play/ — "Just one card". No storage, no network except the optional sign-up. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var ROUND = 40000, HOLD = 1100, SIGNUP_URL = 'https://uaiszwblgrohzwucqbdb.supabase.co/functions/v1/waitlist';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var TASKS = ['Reply to the landlord', 'Renew the passport', 'Cancel the free trial', 'Book the dentist', 'Return the shoes',
    'Call the bank', 'File the expense report', 'Back up the photos', 'Fix the résumé', 'Water the plants', 'Do the laundry',
    'Pay the parking ticket', 'Email the teacher back', 'Order printer ink', 'Renew the gym card', 'Schedule the oil change',
    'Update the budget', 'Reply to Sam’s text', 'Take out the recycling', 'Sign the permission slip', 'Buy a birthday gift',
    'Clean out the inbox', 'Fill the prescription', 'Call mom', 'Fix the leaky tap', 'Send the invoice', 'Book the flight',
    'Wash the car', 'Return the library book', 'Unsubscribe from newsletters', 'Change the air filter', 'Plan the week',
    'Update the password list', 'Mail the package', 'Reschedule the meeting', 'Finish the slides', 'Cancel the old subscription',
    'Pick up the dry cleaning', 'Write the thank-you note', 'Sort the receipts'];
  var NOTIFS = ['3 new likes', 'Your order shipped', 'Sale ends in 1 hour', 'Your streak is at risk', 'Someone viewed your profile',
    '12 people are talking about this', 'You have a new follower', 'Don’t miss today’s deal'];
  var TYPES = {
    notif: ['The Notification Catcher', 'Notifications found you first. Good news: the × is free, and so is ignoring them.'],
    list: ['The List Reader', 'You like to know what you’re up against. The list was the same size every time you looked.'],
    reorg: ['The Reorganizer', 'A tidy list feels like progress. The colors did change, to be fair.'],
    one: ['The One-Card Finisher', 'You looked at one card and did it, then the next. That’s the whole trick.']
  };

  var el = {
    game: $('game'), start: $('start'), sStart: $('screen-start'), sPlay: $('screen-play'), sEnd: $('screen-end'),
    time: $('hud-time'), done: $('hud-done'), list: $('hud-list'), stage: $('stage'), notifs: $('notifs'), card: $('card'),
    title: $('card-title'), hold: $('hold'), fill: $('hold-fill'), seeList: $('seelist'), seeN: $('seelist-n'),
    reorg: $('reorg'), lock: $('lock'), lockT: $('lock-title'), lockS: $('lock-sub'), lockL: $('lock-list'), live: $('live'),
    endTitle: $('end-title'), cNotif: $('c-notif'), cList: $('c-list'), cReorg: $('c-reorg'), typeName: $('type-name'),
    typeLine: $('type-line'), again: $('again'), share: $('share'), copied: $('copied'), form: $('signup'),
    email: $('su-email'), web: $('su-website'), consent: $('su-consent'), msg: $('su-msg'), submit: $('su-submit')
  };

  var S; // round state
  var raf = 0, last = 0, bag = [];

  function track(name, props) {
    try { if (window.posthog && window.posthog.capture) window.posthog.capture(name, props || {}); } catch (e) {}
  }
  function say(t) { el.live.textContent = ''; setTimeout(function () { el.live.textContent = t; }, 30); }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function nextTitle() {
    if (!bag.length) { bag = TASKS.slice().sort(function () { return Math.random() - .5; }); }
    return bag.pop();
  }

  function show(which) {
    el.sStart.hidden = which !== 'start'; el.sPlay.hidden = which !== 'play'; el.sEnd.hidden = which !== 'end';
    el.game.setAttribute('data-phase', which);
  }

  function newRound() {
    S = { t: 0, done: 0, queue: [], nextSpawn: 1300, nextNotif: 4200, nextReorg: rnd(9000, 12000), reorgExpire: 0,
      lockUntil: 0, lockKind: '', notifs: [], notifOpens: 0, lostMs: 0, looks: 0, reorgs: 0, tint: 0, holdStart: 0, holding: false, over: false };
    bag = [];
    for (var i = 0; i < 5; i++) S.queue.push(nextTitle());
    el.notifs.textContent = ''; el.lock.hidden = true; el.reorg.hidden = true; el.stage.removeAttribute('data-tint');
    setFill(0); renderCard(false); renderHud();
  }

  function renderHud() {
    el.time.textContent = Math.max(0, Math.ceil((ROUND - S.t) / 1000));
    el.done.textContent = S.done; el.list.textContent = S.queue.length; el.seeN.textContent = S.queue.length;
  }
  function bump(node) {
    if (reduce) return;
    var p = node.parentNode; p.classList.remove('bump'); void p.offsetWidth; p.classList.add('bump');
  }
  function renderCard(animate) {
    el.title.textContent = S.queue[0] || '';
    if (animate && !reduce) { el.card.classList.remove('arrive'); void el.card.offsetWidth; el.card.classList.add('arrive'); }
  }
  function setFill(p) { el.fill.style.transform = 'scaleX(' + p + ')'; }

  function locked() { return S.lockUntil > S.t; }
  function lock(kind, ms, title, sub, list) {
    endHold();
    S.lockUntil = S.t + ms; S.lockKind = kind;
    el.lockT.textContent = title; el.lockS.textContent = sub;
    el.lockL.textContent = '';
    (list || []).forEach(function (x) { var li = document.createElement('li'); li.textContent = x; el.lockL.appendChild(li); });
    el.lock.hidden = false; say(title);
  }

  /* Hold */
  function startHold() {
    if (S.over || locked() || S.holding) return;
    S.holding = true; S.holdStart = S.t; el.hold.classList.add('holding');
  }
  function endHold() {
    if (!S.holding) return;
    S.holding = false; el.hold.classList.remove('holding'); setFill(0);
  }
  function complete() {
    S.holding = false; el.hold.classList.remove('holding'); setFill(0);
    S.queue.shift(); S.done++;
    renderHud(); bump(el.done); say('Done: ' + S.done);
    if (!reduce) {
      el.hold.classList.remove('pop'); void el.hold.offsetWidth; el.hold.classList.add('pop');
    }
    renderCard(true);
  }

  /* Notifications */
  function addNotif() {
    if (S.notifs.length >= 5) return;
    var n = { id: Math.random(), text: NOTIFS[Math.floor(Math.random() * NOTIFS.length)] };
    var row = document.createElement('div'); row.className = 'notif'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', 'Notification: ' + n.text);
    var body = document.createElement('button'); body.type = 'button'; body.className = 'notif-body'; body.textContent = n.text;
    var x = document.createElement('button'); x.type = 'button'; x.className = 'notif-x'; x.textContent = '×'; x.setAttribute('aria-label', 'Dismiss notification: ' + n.text);
    row.appendChild(body); row.appendChild(x); n.row = row;
    body.addEventListener('click', function () { removeNotif(n); openNotif(); });
    x.addEventListener('click', function () { removeNotif(n); });
    S.notifs.push(n); el.notifs.appendChild(row);
  }
  function removeNotif(n) {
    var i = S.notifs.indexOf(n); if (i < 0) return;
    S.notifs.splice(i, 1); if (n.row.parentNode) n.row.parentNode.removeChild(n.row);
  }
  function openNotif() {
    if (S.over || locked()) return;
    S.notifOpens++; S.lostMs += 3000;
    var v = 3 + Math.floor(Math.random() * 5);
    lock('notif', 3000, 'You watched ' + v + ' videos.', 'You can’t work for 3 seconds.');
  }

  /* Whole list */
  function seeList() {
    if (S.over || locked()) return;
    S.looks++;
    lock('list', 2500, 'You read all ' + S.queue.length + '. Twice.', 'The list is exactly as long as before.', S.queue.slice(0, 24));
  }

  /* Reorganize */
  function reorgAnswer(yes) {
    el.reorg.hidden = true; S.reorgExpire = 0;
    if (!yes || S.over) return;
    S.reorgs++; S.tint = (S.tint % 3) + 1; el.stage.setAttribute('data-tint', S.tint);
    lock('reorg', 3000, 'Reorganizing…', 'New colors. Same list.');
  }

  /* Loop */
  function tick(now) {
    var dt = Math.min(100, now - last); last = now; S.t += dt;
    var t = S.t;
    while (t >= S.nextSpawn) {
      S.queue.push(nextTitle()); renderHud();
      S.nextSpawn += Math.max(820, 1300 - t * 0.012);
    }
    if (!locked() && S.lockKind) { el.lock.hidden = true; S.lockKind = ''; }
    if (!locked()) {
      if (t >= S.nextNotif) { addNotif(); S.nextNotif = t + rnd(3600, 5200); }
      if (t >= S.nextReorg && el.reorg.hidden) {
        el.reorg.hidden = false; S.reorgExpire = t + 6000; S.nextReorg = t + rnd(13000, 17000);
      }
    }
    if (S.reorgExpire && t >= S.reorgExpire) { el.reorg.hidden = true; S.reorgExpire = 0; }
    if (S.holding) {
      var p = (t - S.holdStart) / HOLD;
      if (p >= 1) { complete(); } else { setFill(p); }
    }
    el.time.textContent = Math.max(0, Math.ceil((ROUND - t) / 1000));
    if (t >= ROUND) { finish(); return; }
    raf = requestAnimationFrame(tick);
  }

  function begin() {
    cancelAnimationFrame(raf);
    newRound(); show('play'); say('Go. Hold the button to do the top card.');
    track('play_started');
    last = performance.now(); raf = requestAnimationFrame(tick);
    el.hold.focus({ preventScroll: true });
  }

  function typeOf() {
    var a = S.notifOpens, b = S.looks, c = S.reorgs;
    if (a + b + c === 0) return 'one';
    if (a >= b && a >= c) return 'notif';
    if (b >= c) return 'list';
    return 'reorg';
  }

  function finish() {
    S.over = true; endHold(); cancelAnimationFrame(raf);
    var listed = S.queue.length, type = typeOf(), secs = Math.round(S.lostMs / 1000);
    el.endTitle.textContent = 'You did ' + S.done + '. Your list grew to ' + listed + '.';
    el.cNotif.textContent = 'Time lost to notifications: ' + plural(secs, 'second', 'seconds');
    el.cList.textContent = 'Looked at the whole list: ' + plural(S.looks, 'time', 'times');
    el.cReorg.textContent = 'Reorganized the list: ' + plural(S.reorgs, 'time', 'times');
    el.typeName.textContent = TYPES[type][0]; el.typeLine.textContent = TYPES[type][1];
    el.copied.textContent = '';
    S.final = { done: S.done, listed: listed, type: TYPES[type][0] };
    show('end'); el.endTitle.focus({ preventScroll: true });
    say('Time’s up. You did ' + S.done + '. Your list grew to ' + listed + '. ' + TYPES[type][0] + '.');
    track('play_finished', S.final);
    window.scrollTo(0, 0);
  }

  /* Share */
  function shareText() {
    return 'I did ' + S.final.done + ' things. My list grew to ' + S.final.listed + '. Can you beat it? one-by.one/play/';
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

  /* Sign-up */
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
      body: JSON.stringify({ email: email, source: 'play-one-card', website: el.web.value })
    }).then(function (r) {
      if (!r.ok) return fail();
      el.form.hidden = true;
      var ok = document.createElement('p'); ok.className = 'su-msg ok'; ok.setAttribute('role', 'status'); ok.textContent = 'You’re on the list.';
      el.form.parentNode.appendChild(ok); track('play_signup', { ok: true });
    }, fail);
  }

  /* Wiring */
  el.start.addEventListener('click', begin);
  el.again.addEventListener('click', begin);
  el.share.addEventListener('click', share);
  el.form.addEventListener('submit', signup);
  el.seeList.addEventListener('click', seeList);
  $('reorg-yes').addEventListener('click', function () { reorgAnswer(true); });
  $('reorg-no').addEventListener('click', function () { reorgAnswer(false); });

  el.hold.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); try { el.hold.setPointerCapture(e.pointerId); } catch (x) {} startHold(); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { el.hold.addEventListener(n, endHold); });
  el.hold.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  el.hold.addEventListener('click', function (e) { e.preventDefault(); });
  el.hold.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) startHold(); } });
  el.hold.addEventListener('keyup', function (e) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); endHold(); } });
  el.hold.addEventListener('blur', endHold);
})();
