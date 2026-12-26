/* هدية رأس السنة — app.js
   الرسالة بتتحفظ جوه اللينك نفسه (base64url لـ UTF-8)، مفيش سيرفر ولا داتابيز. */
(function () {
  'use strict';

  /* ١ يناير ٢٠٢٧ الساعة ١٢:٠٠ بالليل بتوقيت القاهرة (UTC+2) */
  var UNLOCK = Date.UTC(2026, 11, 31, 22, 0, 0);

  var $ = function (id) { return document.getElementById(id); };
  var builder = $('builder'), gift = $('gift'), locked = $('locked'), opened = $('opened');

  /* ---------- base64url <-> UTF-8 ---------- */
  function enc(str) {
    var bytes = new TextEncoder().encode(str), bin = '';
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function dec(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
  }

  /* ---------- قراءة الهدية من اللينك ---------- */
  function readGift() {
    var raw = (location.hash || '').replace(/^#/, '') + '&' + (location.search || '').replace(/^\?/, '');
    var m = /(?:^|&)g=([A-Za-z0-9_-]+)/.exec(raw);
    if (!m) return null;
    try {
      var d = JSON.parse(dec(m[1]));
      if (!d || typeof d !== 'object') return null;
      return d;
    } catch (e) { return { broken: true }; }
  }

  /* ---------- النجمة في الخلفية + الألعاب النارية ---------- */
  var cv = $('spark'), ctx = cv && cv.getContext ? cv.getContext('2d') : null;
  var stars = [], parts = [], raf = 0, lastFrame = 0, dpr = 1;
  var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function sizeCanvas() {
    if (!cv) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.floor(cv.clientWidth * dpr);
    cv.height = Math.floor(cv.clientHeight * dpr);
  }
  function seedStars() {
    stars = [];
    if (!cv) return;
    var n = Math.round(cv.clientWidth / 9);
    for (var i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * cv.clientWidth, y: Math.random() * cv.clientHeight * 0.85,
        r: Math.random() * 1.25 + 0.35, p: Math.random() * 6.28, sp: 0.0006 + Math.random() * 0.0012
      });
    }
  }
  function draw(t) {
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
    var i, s;
    for (i = 0; i < stars.length; i++) {
      s = stars[i];
      var a = still ? 0.5 : 0.28 + 0.5 * (0.5 + 0.5 * Math.sin(t * s.sp + s.p));
      ctx.beginPath();
      ctx.fillStyle = 'rgba(247,240,227,' + a.toFixed(3) + ')';
      ctx.arc(s.x, s.y, s.r, 0, 6.2832);
      ctx.fill();
    }
    for (i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.x += p.vx; p.y += p.vy; p.vy += 0.016; p.vx *= 0.992; p.vy *= 0.992; p.life -= 1;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      var k = p.life / p.max;
      ctx.globalAlpha = Math.max(0, k);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * k + 0.4, 0, 6.2832);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (!still && (parts.length || Date.now() - lastFrame < 4000)) {
      raf = requestAnimationFrame(draw);
    } else {
      raf = 0;
      if (!parts.length) ctx.clearRect(0, 0, cv.clientWidth, cv.clientHeight);
    }
  }
  function startStars() {
    if (!cv || still || raf) return;
    lastFrame = Date.now();
    raf = requestAnimationFrame(draw);
  }
  function burst(cx, cy, count) {
    if (!cv || still) return;
    var cols = ['#f7dcaa', '#efc383', '#ffffff', '#e8a9a0', '#cfe0ff'];
    for (var i = 0; i < count; i++) {
      var a = Math.random() * 6.2832, v = Math.random() * 2.2 + 1.0, life = 95 + Math.random() * 55;
      parts.push({
        x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 0.55,
        r: Math.random() * 1.3 + 0.5, life: life, max: life,
        c: cols[(Math.random() * cols.length) | 0]
      });
    }
    if (!raf) { lastFrame = Date.now(); raf = requestAnimationFrame(draw); }
  }
  function fireworks() {
    if (!cv) return;
    var w = cv.clientWidth, h = cv.clientHeight;
    burst(w * 0.5, h * 0.2, 70);
    setTimeout(function () { burst(w * 0.22, h * 0.14, 45); }, 340);
    setTimeout(function () { burst(w * 0.8, h * 0.17, 45); }, 700);
  }
  if (cv) {
    sizeCanvas(); seedStars(); startStars();
    var rt;
    window.addEventListener('resize', function () {
      clearTimeout(rt);
      rt = setTimeout(function () { sizeCanvas(); seedStars(); startStars(); }, 180);
    });
  }

  /* ---------- العدّاد ---------- */
  var el = { d: $('d'), h: $('h'), m: $('m'), s: $('s') };
  function two(n) { return n < 10 ? '0' + n : '' + n; }
  function tick() {
    var left = UNLOCK - Date.now();
    if (left <= 0) { reveal(); return; }
    var s = Math.floor(left / 1000);
    var d = Math.floor(s / 86400); s -= d * 86400;
    var h = Math.floor(s / 3600); s -= h * 3600;
    var m = Math.floor(s / 60); s -= m * 60;
    el.d.textContent = d;
    el.h.textContent = two(h);
    el.m.textContent = two(m);
    el.s.textContent = two(s);
  }

  /* ---------- عرض الهدية ---------- */
  var timer = 0, shown = false;
  function renderGift(d) {
    if (timer) { clearInterval(timer); timer = 0; }
    shown = false;
    builder.hidden = true; gift.hidden = false;
    opened.hidden = true; locked.hidden = false;
    var to = (d.to || '').trim() || 'صاحبي';
    var from = (d.from || '').trim() || 'حد بيحبك';
    $('l-to').textContent = to;
    $('l-from').textContent = from;
    $('o-to').textContent = to;
    $('o-from').textContent = from;
    $('o-msg').textContent = (d.msg || '').trim();

    if (Date.now() >= UNLOCK) reveal();
    else { timer = setInterval(tick, 1000); tick(); }
    window.scrollTo(0, 0);
  }
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !shown && !gift.hidden) tick();
  });
  window.addEventListener('hashchange', function () {
    var h = readGift();
    if (h && !h.broken) renderGift(h);
  });
  function reveal() {
    if (shown) return;
    shown = true;
    if (timer) { clearInterval(timer); timer = 0; }
    locked.hidden = true;
    opened.hidden = false;
    window.scrollTo(0, 0);
    document.title = 'كل سنة وانت طيب 🎁';
    fireworks();
    setTimeout(fireworks, 1600);
  }

  /* ---------- الفورم ---------- */
  var form = $('form'), err = $('err'), count = $('count');
  var fTo = $('to'), fFrom = $('from'), fMsg = $('msg');
  var result = $('result'), linkIn = $('link'), wa = $('wa'), preview = $('preview');

  function updateCount() {
    count.textContent = fMsg.value.length + ' / 500';
  }
  fMsg.addEventListener('input', updateCount);
  updateCount();

  function fail(msg, node) {
    err.textContent = msg;
    err.hidden = false;
    if (node) node.focus();
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    err.hidden = true;
    var to = fTo.value.trim(), from = fFrom.value.trim(), msg = fMsg.value.trim();
    if (!to) return fail('اكتب اسم اللي هتبعتله.', fTo);
    if (!from) return fail('اكتب اسمك انت.', fFrom);
    if (!msg) return fail('اكتب رسالتك.', fMsg);
    if (msg.length > 500) return fail('الرسالة أطول من ٥٠٠ حرف.', fMsg);

    var data = { v: 1, to: to, from: from, msg: msg };
    var url = location.origin + location.pathname + '#g=' + enc(JSON.stringify(data));

    linkIn.value = url;
    preview.href = url;
    wa.href = 'https://wa.me/?text=' + encodeURIComponent(
      'كل سنة وانت طيب يا ' + to + ' 🎁\nفي حاجة مستنياك تفتحها ليلة رأس السنة:\n' + url
    );
    result.hidden = false;
    result.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  $('copy').addEventListener('click', function () {
    var btn = this, txt = linkIn.value;
    function done() {
      var old = btn.textContent;
      btn.textContent = 'اتنسخ ✓';
      setTimeout(function () { btn.textContent = old; }, 1600);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(done, function () { linkIn.select(); });
    } else {
      linkIn.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
    }
  });

  /* ---------- تشغيل ---------- */
  var d = readGift();
  if (d && !d.broken) {
    renderGift(d);
  } else {
    builder.hidden = false;
    if (d && d.broken) {
      err.textContent = 'اللينك ده مش مظبوط، جرّب تعمله تاني من الفورم.';
      err.hidden = false;
    }
    document.title = 'ابعت هدية رأس السنة 🎁';
  }
})();
