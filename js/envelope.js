/* ==========================================================================
   FOR SRI — js/envelope.js
   The opening sequence: seal lifts, flap unfolds, letter rises, the scene
   gently hands over to the reading view. One-way state machine: repeated
   taps are ignored while the sequence runs.
   ========================================================================== */

(function () {
  'use strict';

  var opened = false;
  var timers = [];
  var envelopeButton, hintEl;

  function later(fn, ms) {
    timers.push(setTimeout(fn, ms));
  }

  function startReading(instant) {
    /* Take control of scroll before the reading view unlocks: browsers can
       restore an old scroll offset here (reload, tab switch) and strand the
       letter mid-page with no room to unfold. */
    try {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
    } catch (err) { /* older browsers: fine */ }
    window.scrollTo(0, 0);

    document.body.classList.remove('is-opening');
    document.body.classList.add('is-reading');

    if (window.ForSriLetterView && typeof window.ForSriLetterView.onReadingStart === 'function') {
      window.ForSriLetterView.onReadingStart();
    }

    later(function () {
      document.body.classList.add('is-open-complete');
      var paper = document.getElementById('paper');
      if (paper) paper.focus({ preventScroll: true });
    }, instant ? 80 : 780);
  }

  function open() {
    if (opened) return; /* guard: no repeated or overlapping activation */
    opened = true;

    var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    document.body.classList.remove('is-sealed');
    document.body.classList.add('is-opening');
    envelopeButton.classList.add('is-opening');
    envelopeButton.setAttribute('aria-disabled', 'true');

    if (reduced) {
      /* Simple, quick hand-over: letter immediately complete and readable. */
      later(function () { startReading(true); }, 160);
      return;
    }

    /* Phase 1 — activation: seal lifts (0.26s, CSS) */
    /* Phase 2 — flap opens (0.72s, CSS) */
    later(function () { envelopeButton.classList.add('is-flap-open'); }, 240);

    /* Phase 3 — letter rises out of the envelope (0.68s, CSS) */
    later(function () { envelopeButton.classList.add('is-letter-rising'); }, 1030);

    /* Phase 4 — transition into the reading view (0.72–0.8s, CSS) */
    later(function () { startReading(false); }, 1760);
  }

  function init() {
    envelopeButton = document.getElementById('envelope');
    hintEl = document.getElementById('page-hint');
    if (!envelopeButton) return;

    envelopeButton.addEventListener('click', open);

    /* The hint is purely visual; the button itself is the accessible control. */
    if (hintEl) hintEl.setAttribute('aria-hidden', 'true');
  }

  window.ForSriEnvelope = { init: init };
})();
