
(function () {
  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* reveal on scroll */
  var revealEls = [].slice.call(document.querySelectorAll('.reveal'));
  function revealNow(el){ el.classList.add('in'); }
  if ('IntersectionObserver' in window && !reduced) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { revealNow(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function (el) { io.observe(el); });
    /* failsafe: reveal anything at/above the fold shortly after load, in case the
       observer misses its first callback (keeps below-fold scroll animations intact) */
    var failsafe = function () {
      var vh = window.innerHeight || 800;
      revealEls.forEach(function (el) {
        if (el.classList.contains('in')) return;
        if (el.getBoundingClientRect().top < vh + 120) { revealNow(el); io.unobserve(el); }
      });
    };
    setTimeout(failsafe, 250);
    window.addEventListener('load', failsafe);
  } else {
    revealEls.forEach(revealNow);
  }

  /* animated counters */
  function animateCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10);
    var prefix = el.getAttribute('data-prefix') || '';
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduced) { el.textContent = prefix + target.toLocaleString() + suffix; return; }
    var start = null, dur = 2800; /* gentle, unhurried count-up */
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 4); /* ease-out quart: quick lead-in, soft landing */
      el.textContent = prefix + Math.round(target * eased).toLocaleString() + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var counters = document.querySelectorAll('[data-count]');
  if ('IntersectionObserver' in window) {
    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { animateCount(e.target); cio.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    counters.forEach(function (el) { cio.observe(el); });
  } else {
    counters.forEach(animateCount);
  }

  /* Tiny Beats buildout road (home page): when the track scrolls into view the
     little trailer rolls in at the first stop, drives stop to stop with a short
     rest at each one, and parks on the current phase (.is-now). Advancing the
     buildout is just moving that class in index.html. */
  var route = document.getElementById('tb-route');
  if (route) {
    var stops = route.querySelectorAll('.tb-step');
    var target = 0;
    for (var si = 0; si < stops.length; si++) {
      if (stops[si].classList.contains('is-now')) { target = si; break; }
      if (stops[si].classList.contains('is-done')) target = si;
    }
    var setAt = function (i) { route.style.setProperty('--at', i); };
    var park = function () { route.classList.add('is-parked'); };

    if (reduced || !('IntersectionObserver' in window)) {
      setAt(target); route.classList.add('is-live'); park();
    } else {
      var hopMs = (parseFloat(getComputedStyle(route).getPropertyValue('--tb-hop')) || 2.3) * 1000;
      var at = 0;
      var brake = function () {
        route.classList.remove('is-braking');
        void route.offsetWidth; /* restart the settle animation */
        route.classList.add('is-braking');
      };
      var nextLeg = function () {
        if (at >= target) { park(); return; }
        at += 1;
        route.classList.add('is-driving');
        setAt(at);
        setTimeout(function () {
          route.classList.remove('is-driving');
          brake();
          if (at < target) setTimeout(nextLeg, 750); else setTimeout(park, 250);
        }, hopMs);
      };
      var rio = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        rio.disconnect();
        setTimeout(function () { route.classList.add('is-live'); }, 350);
        setTimeout(nextLeg, 1300);
      }, { threshold: 0.6 });
      rio.observe(route);
    }
  }

  /* progress bar */
  var bar = document.getElementById('fundbar');
  if (bar) {
    setTimeout(function () { bar.style.width = bar.getAttribute('data-width'); }, 350);
  }

  /* mobile nav */
  var toggle = document.getElementById('navtoggle');
  var links = document.getElementById('navlinks');
  toggle.addEventListener('click', function () {
    var open = links.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  links.addEventListener('click', function (e) {
    if (e.target.tagName === 'A') { links.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); }
  });

  /* partner marquee — duplicate the strip for a seamless infinite loop */
  var track = document.getElementById('ptrack');
  if (track && !reduced) {
    var kids = Array.prototype.slice.call(track.children);
    kids.forEach(function (k) {
      var c = k.cloneNode(true);
      c.setAttribute('aria-hidden', 'true');
      track.appendChild(c);
    });
  }

  /* gallery filters */
  var filterBtns = document.querySelectorAll('.filters button');
  filterBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      filterBtns.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      btn.setAttribute('aria-pressed', 'true');
      var f = btn.getAttribute('data-filter');
      document.querySelectorAll('.gal figure').forEach(function (fig) {
        fig.classList.toggle('hidden', f !== 'all' && fig.getAttribute('data-cat') !== f);
      });
    });
  });

  /* lightbox (gallery page only) */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = document.getElementById('lb-img');
    var lbClose = document.getElementById('lb-close');
    var lbTrigger = null;
    var openLb = function (img) {
      lbTrigger = document.activeElement;
      lbImg.src = img.src; lbImg.alt = img.alt;
      lb.classList.add('open');
      document.body.style.overflow = 'hidden';
      lbClose.focus();
    };
    document.querySelectorAll('.gal figure, .mphoto').forEach(function (fig) {
      var img = fig.querySelector('img');
      fig.setAttribute('tabindex', '0');
      fig.setAttribute('role', 'button');
      fig.setAttribute('aria-label', 'View image: ' + img.alt);
      fig.addEventListener('click', function () { openLb(img); });
      fig.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openLb(img); }
      });
    });
    var closeLb = function () {
      lb.classList.remove('open'); lbImg.src = '';
      document.body.style.overflow = '';
      if (lbTrigger && lbTrigger.focus) lbTrigger.focus();
    };
    lbClose.addEventListener('click', closeLb);
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLb(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && lb.classList.contains('open')) closeLb(); });
  }

  /* interest deep-link (Request a screening →) */
  document.querySelectorAll('[data-interest="screening"]').forEach(function (a) {
    a.addEventListener('click', function () {
      var sel = document.getElementById('f-interest');
      if (sel) sel.value = 'Requesting a cardiac screening';
    });
  });

  /* volunteer interest checkboxes: shown when "Volunteering" is chosen */
  var viSel = document.getElementById('f-interest');
  var vi = document.getElementById('volunteer-interest');
  if (viSel && vi) {
    var viOther = document.getElementById('vi-other');
    var viOtherWrap = document.getElementById('vi-other-wrap');
    var syncVi = function () { vi.hidden = viSel.value !== 'Volunteering'; };
    viSel.addEventListener('change', syncVi);
    viOther.addEventListener('change', function () {
      viOtherWrap.hidden = !viOther.checked;
      if (viOther.checked) document.getElementById('vi-other-text').focus();
    });
    var pickVolunteer = function () { viSel.value = 'Volunteering'; syncVi(); };
    document.querySelectorAll('[data-interest="volunteer"]').forEach(function (a) { a.addEventListener('click', pickVolunteer); });
    if (/^#volunteer/.test(location.hash) || /[?&]interest=volunteer/.test(location.search)) pickVolunteer();
    syncVi();
  }

  /* lead form -> mailto (contact page only) */
  var form = document.getElementById('leadform');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('f-name');
    var email = document.getElementById('f-email');
    var okName = name.value.trim().length > 1;
    var okEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value.trim());
    document.getElementById('e-name').style.display = okName ? 'none' : 'block';
    document.getElementById('e-email').style.display = okEmail ? 'none' : 'block';
    if (!okName) { name.focus(); return; }
    if (!okEmail) { email.focus(); return; }
    var org = document.getElementById('f-org').value.trim();
    var interest = document.getElementById('f-interest').value;
    var msg = document.getElementById('f-msg').value.trim();
    var vols = [];
    if (interest === 'Volunteering') form.querySelectorAll('input[name="volunteer"]:checked').forEach(function (c) {
      var other = document.getElementById('vi-other-text').value.trim();
      vols.push(c.value === 'Other' && other ? 'Other: ' + other : c.value);
    });
    var subject = encodeURIComponent('[Website] ' + interest + ' — ' + name.value.trim());
    var body = encodeURIComponent(
      'Name: ' + name.value.trim() + '\nEmail: ' + email.value.trim() +
      (org ? '\nOrganization: ' + org : '') +
      '\nInterest: ' + interest +
      (vols.length ? '\nVolunteer interests: ' + vols.join(', ') : '') +
      (msg ? '\n\n' + msg : '')
    );
    window.location.href = 'mailto:admin@trueamorfoundation.com?subject=' + subject + '&body=' + body;
    document.getElementById('formok').style.display = 'block';
  });

  /* Pink Friday pop-up (Tierra, 11/21 "Website Add"): shows once per visit on
     any page, through Nov 29 2026 Eastern (Giving Tuesday pop-up takes Nov 30-Dec 1). Copy is hers, verbatim. */
  (function () {
    if (Date.now() >= Date.parse('2026-11-30T00:00:00-05:00')) return;
    try { if (sessionStorage.getItem('taf-pinkfri-seen') === '1') return; } catch (e) {}
    var wish = 'https://www.amazon.com/registries/gl/guest-view/25I8TWD1GPICF';
    var wrap = document.createElement('div');
    wrap.className = 'promo-pop';
    wrap.innerHTML =
      '<div class="promo-card" role="dialog" aria-modal="true" aria-labelledby="promo-title">' +
        '<button type="button" class="promo-x" aria-label="Close">&times;</button>' +
        '<a class="promo-art" href="' + wish + '" target="_blank" rel="noopener">' +
          '<img src="/img/pink-friday-2026.jpg" width="900" height="900" alt="Pink Friday: This Black Friday, shop with purpose. True Amor Foundation">' +
        '</a>' +
        '<div class="promo-body">' +
          '<h2 id="promo-title">🚨🩷 CAUTION: BLACK FRIDAY HAS OFFICIALLY GONE PINK!</h2>' +
          '<p>This year, we’re changing the meaning of Black Friday! Instead of just shopping for deals, we’re inviting you to shop with purpose and make a difference that lasts beyond the holiday season.</p>' +
          '<p>True Amor Foundation is turning everyday purchases into meaningful impact, and we need YOUR help!</p>' +
          '<p>🩺 <b>Equip Tiny Beats Mobile:</b> Help us stock our Pediatric Cardiac Screening Unit with essential supplies and everyday items needed to bring early detection and lifesaving screenings into our communities.</p>' +
          '<p>💗 <b>Fill Tiny Beats Love Kits:</b> Help us provide comfort, care, and encouragement to families waiting alongside their hospitalized children.</p>' +
          '<p>Every item purchased from our Amazon Wish List supports a mission rooted in love and dedicated to protecting little hearts.</p>' +
          '<p>🛒 <b>This Pink Friday, don’t just fill your shopping cart. Help us fill little hearts with HOPE!</b></p>' +
          '<a class="btn btn-primary promo-cta" href="' + wish + '" target="_blank" rel="noopener">🩷 Shop Our Amazon Wish List</a>' +
          '<p class="promo-sign">For little hearts on the road. For families at the bedside.<br><b>Because Every Child Deserves a Healthy Heart.</b> 🩷</p>' +
          '<p class="promo-tags">#PinkFriday #ShopWithPurpose #TinyBeatsMobile #TinyBeatsLoveKits #ForeverTrueAmor</p>' +
        '</div>' +
      '</div>';
    var lastFocus = null;
    function close() {
      wrap.classList.remove('open');
      document.documentElement.classList.remove('promo-lock');
      document.removeEventListener('keydown', onKey);
      setTimeout(function () { wrap.remove(); }, 250);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('.promo-x').addEventListener('click', close);
    function open() {
      try { sessionStorage.setItem('taf-pinkfri-seen', '1'); } catch (e) {}
      lastFocus = document.activeElement;
      document.body.appendChild(wrap);
      document.documentElement.classList.add('promo-lock');
      document.addEventListener('keydown', onKey);
      requestAnimationFrame(function () { wrap.classList.add('open'); wrap.querySelector('.promo-x').focus({ preventScroll: true }); });
    }
    setTimeout(open, reduced ? 0 : 900);
  })();

  /* SEASONAL · December 2026: gentle snow over the home hero (remove in January). */
  (function () {
    var cv = document.querySelector('.hero-snow');
    if (!cv || reduced || !cv.getContext) return;
    var ctx = cv.getContext('2d'), w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), flakes = [];
    var colors = ['#ffffff', '#ffffff', '#ffffff', '#F9C6D4', '#F3A3BB'];
    function size() {
      w = cv.clientWidth; h = cv.clientHeight;
      cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function make(y) {
      var heart = Math.random() < .12;
      return { x: Math.random() * w, y: y == null ? Math.random() * h : y, r: heart ? 5 + Math.random() * 3 : 1.4 + Math.random() * 2.6,
        s: .35 + Math.random() * .7, d: Math.random() * Math.PI * 2, heart: heart,
        c: heart ? '#F3A3BB' : colors[Math.floor(Math.random() * colors.length)], a: .55 + Math.random() * .4 };
    }
    function heartPath(x, y, r) {
      ctx.beginPath(); ctx.moveTo(x, y + r * .35);
      ctx.bezierCurveTo(x - r * 1.1, y - r * .5, x - r * .45, y - r * 1.15, x, y - r * .45);
      ctx.bezierCurveTo(x + r * .45, y - r * 1.15, x + r * 1.1, y - r * .5, x, y + r * .35);
      ctx.fill();
    }
    size();
    var n = Math.round(Math.min(70, Math.max(28, w / 22)));
    for (var i = 0; i < n; i++) flakes.push(make());
    window.addEventListener('resize', size);
    var visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(cv);
    function tick() {
      if (visible && !document.hidden) {
        ctx.clearRect(0, 0, w, h);
        for (var i = 0; i < flakes.length; i++) {
          var f = flakes[i];
          f.y += f.s; f.d += .012; f.x += Math.sin(f.d) * .35;
          if (f.y - f.r > h) flakes[i] = f = make(-10);
          ctx.globalAlpha = f.a; ctx.fillStyle = f.c;
          ctx.shadowColor = 'rgba(217,105,138,.35)'; ctx.shadowBlur = 3;
          if (f.heart) heartPath(f.x, f.y, f.r);
          else { ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill(); }
        }
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  })();

  /* Giving Tuesday pop-up (Tierra, 11/23 + 11/25 "Website Add"): her graphic
     carries the campaign message; the text below repeats it so it reads on
     phones. "Donate Today" goes to the donate page (her ask). Shows once per
     visit, Nov 30 - Dec 1 2026 Eastern. */
  (function () {
    var now = Date.now();
    if (now < Date.parse('2026-11-30T00:00:00-05:00') || now >= Date.parse('2026-12-02T00:00:00-05:00')) {
      if (!/[?&]givingtuesday\b/.test(location.search)) return;
    }
    try { if (sessionStorage.getItem('taf-gt-seen') === '1') return; } catch (e) {}
    var wrap = document.createElement('div');
    wrap.className = 'promo-pop';
    wrap.innerHTML =
      '<div class="promo-card is-wide" role="dialog" aria-modal="true" aria-labelledby="gt-title">' +
        '<button type="button" class="promo-x" aria-label="Close">&times;</button>' +
        '<a class="promo-art" href="/donate">' +
          '<img src="/img/giving-tuesday-2026.jpg" width="1600" height="901" alt="Giving Tuesday, Dec 1st. True Amor Foundation: Donate Today. #ForeverTrueAmor">' +
        '</a>' +
        '<div class="promo-body">' +
          '<h2 id="gt-title">This Giving Tuesday, give with your heart to protect theirs!</h2>' +
          '<p>Your generosity helps us provide lifesaving pediatric cardiac screenings, support families, and advance our mission to ensure no child suffers or loses their life to an undetected or untreated heart condition.</p>' +
          '<a class="btn btn-primary promo-cta" href="/donate">Donate Today 🩷</a>' +
          '<p class="promo-tags">#ForeverTrueAmor</p>' +
        '</div>' +
      '</div>';
    var lastFocus = null;
    function close() {
      wrap.classList.remove('open');
      document.documentElement.classList.remove('promo-lock');
      document.removeEventListener('keydown', onKey);
      setTimeout(function () { wrap.remove(); }, 250);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function onKey(e) { if (e.key === 'Escape') close(); }
    wrap.addEventListener('click', function (e) { if (e.target === wrap) close(); });
    wrap.querySelector('.promo-x').addEventListener('click', close);
    function open() {
      try { sessionStorage.setItem('taf-gt-seen', '1'); } catch (e) {}
      lastFocus = document.activeElement;
      document.body.appendChild(wrap);
      document.documentElement.classList.add('promo-lock');
      document.addEventListener('keydown', onKey);
      requestAnimationFrame(function () { wrap.classList.add('open'); wrap.querySelector('.promo-x').focus({ preventScroll: true }); });
    }
    setTimeout(open, reduced ? 0 : 900);
  })();

  /* site music — every page. Browsers require a user gesture before sound can
     start: we try autoplay, fall back to the first tap/click/key, and float a
     ♪ button so visitors can pause it. The track resumes where it left off as
     visitors move between pages, and a pause sticks for the whole visit. */
  (function () {
    var audio = new Audio('/audio/anniversary.m4a');
    audio.loop = true;
    audio.volume = 0.55;
    audio.preload = 'auto';

    var off = false, saved = 0;
    try {
      off = sessionStorage.getItem('taf-music-off') === '1';
      saved = parseFloat(sessionStorage.getItem('taf-music-t')) || 0;
    } catch (e) {}
    if (saved > 0) audio.addEventListener('loadedmetadata', function () {
      try { audio.currentTime = saved; } catch (e) {}
    });
    var lastSave = 0;
    function saveTime() { try { sessionStorage.setItem('taf-music-t', audio.currentTime); } catch (e) {} }
    audio.addEventListener('timeupdate', function () {
      var now = Date.now();
      if (now - lastSave > 2000) { lastSave = now; saveTime(); }
    });
    window.addEventListener('pagehide', saveTime);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'music-toggle paused';
    btn.setAttribute('aria-label', 'Play music');
    btn.textContent = '♪';
    document.body.appendChild(btn);

    function setUI(playing) {
      btn.classList.toggle('paused', !playing);
      btn.setAttribute('aria-label', playing ? 'Pause music' : 'Play music');
    }
    function tryPlay() {
      audio.play().then(function () { setUI(true); disarm(); }).catch(function () { setUI(false); });
    }
    function onFirst(e) {
      if (btn.contains(e.target)) return;
      if (!off && audio.paused) tryPlay();
    }
    function arm() {
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) {
        document.addEventListener(t, onFirst, { passive: true });
      });
    }
    function disarm() {
      ['pointerdown', 'keydown', 'touchstart'].forEach(function (t) {
        document.removeEventListener(t, onFirst);
      });
    }
    btn.addEventListener('click', function () {
      if (audio.paused) {
        off = false;
        try { sessionStorage.removeItem('taf-music-off'); } catch (e) {}
        tryPlay();
      } else {
        audio.pause(); setUI(false); disarm();
        off = true;
        try { sessionStorage.setItem('taf-music-off', '1'); } catch (e) {}
      }
    });
    arm();
    if (!off) tryPlay(); else setUI(false);
  })();
})();
