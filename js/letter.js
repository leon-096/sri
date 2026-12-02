/* ==========================================================================
   FOR SRI — js/letter.js
   Renders the letter from content/letter.js (via safe text nodes) and
   drives the progressive paper unfolding while reading.
   ========================================================================== */

(function () {
  'use strict';

  var paper, creasesHost, flourish, letterBody;
  var unfold = {
    active: false,
    done: false,
    fullH: 0,
    reveal: 0,
    lastY: 0,
    pending: 0,
    ticking: false,
    resizeTimer: null,
    cuts: []
  };

  /* Vertical window around a scroll target in which we may snap the fold
     edge up to the next line boundary. Larger than the widest gap between
     rest points (a paragraph margin + one line ≈ 58px), so a clean edge is
     always found; small enough that the paper never visibly leaps. */
  var SNAP_WINDOW = 60;

  /* ---- Render the letter (textContent only — never innerHTML) ---- */

  function renderLetter(data) {
    var body = document.getElementById('letter-body');
    if (!body || !data) return;

    while (body.firstChild) body.removeChild(body.firstChild);

    var greeting = document.createElement('p');
    greeting.className = 'letter-greeting';
    greeting.textContent = data.greeting || '';
    body.appendChild(greeting);

    (data.paragraphs || []).forEach(function (text) {
      var p = document.createElement('p');
      p.textContent = text;
      body.appendChild(p);
    });

    var signoff = document.createElement('div');
    signoff.className = 'letter-signoff';
    var lines = data.signoff || [];
    lines.forEach(function (line, i) {
      var p = document.createElement('p');
      p.textContent = line;
      if (lines.length > 1 && i === lines.length - 1) p.className = 'sig-name';
      signoff.appendChild(p);
    });
    body.appendChild(signoff);
  }

  /* ---- Measurement helpers ---- */

  function naturalHeight() {
    var prev = paper.style.height;
    paper.style.height = 'auto';
    var h = paper.offsetHeight;
    paper.style.height = prev;
    return h;
  }

  /* Collect y positions (from the paper's top) where a fold edge can rest
     cleanly without slicing through handwriting:
     - the bottom of every text line (a font's half-leading leaves a small
       glyph-free band exactly at each line boundary),
     - the middle of every paragraph margin (plain empty paper).
     Adjacent rest points are never more than ~58px apart. */
  function computeCutPoints() {
    unfold.cuts = [];
    if (!letterBody) return;

    var els = letterBody.querySelectorAll('p');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      var cs = window.getComputedStyle(el);
      var lh = parseFloat(cs.lineHeight) || 0;
      if (lh <= 0) continue;

      var top = el.offsetTop; /* relative to .letter-body (its offsetParent) */
      var h = el.offsetHeight;
      var lines = Math.max(1, Math.round(h / lh));

      for (var k = 1; k <= lines; k++) {
        unfold.cuts.push(letterBody.offsetTop + top + Math.round(k * lh));
      }

      var mb = parseFloat(cs.marginBottom) || 0;
      if (mb > 12) {
        unfold.cuts.push(letterBody.offsetTop + top + h + Math.round(mb / 2));
      }
    }

    unfold.cuts = unfold.cuts.filter(function (y) {
      return y > 200 && y < unfold.fullH - 90;
    });
    unfold.cuts.sort(function (a, b) { return a - b; });
  }

  /* Snap a requested height up to the next clean line boundary (within a
     small window) so the paper's fold edge never slices through a word.
     Snapping UP guarantees the revealed height is never smaller than the
     scroll that earned it, so the page can never run out of scroll room. */
  function snapReveal(px) {
    var cuts = unfold.cuts;
    for (var i = 0; i < cuts.length; i++) {
      if (cuts[i] >= px) {
        if (cuts[i] <= px + SNAP_WINDOW) return Math.min(cuts[i], unfold.fullH);
        break;
      }
    }
    return Math.min(px, unfold.fullH);
  }

  function applyReveal(px) {
    var snapped = snapReveal(Math.max(px, unfold.reveal));
    unfold.reveal = snapped;
    paper.style.height = snapped + 'px';
  }

  function placeCreases() {
    if (!creasesHost) return;
    while (creasesHost.firstChild) creasesHost.removeChild(creasesHost.firstChild);
    [0.24, 0.52, 0.8].forEach(function (ratio) {
      var top = Math.round(unfold.fullH * ratio);
      if (top < 190 || top > unfold.fullH - 150) return;
      var c = document.createElement('span');
      c.className = 'fold-crease';
      c.style.top = top + 'px';
      creasesHost.appendChild(c);
    });
  }

  function measure() {
    if (!unfold.active || unfold.done) return;
    unfold.fullH = naturalHeight();
    computeCutPoints();
    var initial = Math.min(
      unfold.fullH,
      Math.max(380, Math.round(window.innerHeight * 0.55))
    );
    if (unfold.reveal < initial) {
      applyReveal(initial);
    } else {
      applyReveal(unfold.reveal); /* re-align the edge (font swap, resize) */
    }
    placeCreases();
    if (unfold.reveal >= unfold.fullH) complete(); /* short letter: nothing to unfold */
  }

  /* ---- Scroll-driven unfolding (monotonic: never folds back) ---- */

  function onScroll() {
    if (!unfold.active || unfold.done) return;
    var y = window.scrollY || window.pageYOffset || 0;
    var delta = y - unfold.lastY;
    unfold.lastY = y;
    if (delta > 0) unfold.pending += delta;
    if (!unfold.ticking) {
      unfold.ticking = true;
      window.requestAnimationFrame(applyPending);
    }
  }

  function applyPending() {
    unfold.ticking = false;
    if (!unfold.active || unfold.done) { unfold.pending = 0; return; }
    var gain = Math.round(Math.min(unfold.pending, 900) * 1.14);
    unfold.pending = 0;
    if (gain <= 0) return;
    var target = Math.min(unfold.fullH, unfold.reveal + gain);
    applyReveal(target); /* snapped internally, never below the current reveal */
    if (unfold.reveal >= unfold.fullH) complete();
  }

  function complete() {
    unfold.done = true;
    paper.classList.add('is-fully-open');
    paper.style.height = '';
    window.removeEventListener('scroll', onScroll);
  }

  /* ---- Fallback: whatever happens, the letter stays fully readable ---- */

  function failSafe() {
    unfold.active = false;
    unfold.done = true;
    if (paper) {
      paper.style.height = '';
      paper.classList.add('is-fully-open');
    }
    window.removeEventListener('scroll', onScroll);
  }

  /* ---- Called when the envelope finishes opening ---- */

  function onReadingStart() {
    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return; /* paper stays at natural height: full letter, plain scroll */

    try {
      /* The reading view must always begin at the very top. Browsers may
         restore a previous scroll offset (reload, tab switch), which would
         leave the freshly opened letter stranded mid-page with no room to
         unfold — so take control of it. */
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      window.scrollTo(0, 0);

      unfold.active = true;
      unfold.lastY = 0;
      measure();
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', function () {
        clearTimeout(unfold.resizeTimer);
        unfold.resizeTimer = setTimeout(measure, 160);
      });
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(measure).catch(function () {});
      }
    } catch (err) {
      failSafe();
    }
  }

  /* ---- Init ---- */

  function init() {
    paper = document.getElementById('paper');
    creasesHost = document.getElementById('paper-creases');
    flourish = document.getElementById('letter-flourish');
    letterBody = document.getElementById('letter-body');

    renderLetter(window.FOR_SRI_LETTER);

    if (flourish && 'IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            flourish.classList.add('is-inview');
            io.disconnect();
          }
        });
      }, { threshold: 0.6 });
      io.observe(flourish);
    } else if (flourish) {
      flourish.classList.add('is-inview');
    }
  }

  window.ForSriLetterView = { init: init, onReadingStart: onReadingStart };
})();
