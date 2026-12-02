/* ==========================================================================
   FOR SRI — js/main.js
   Bootstraps the experience. Nothing here persists: every fresh load
   begins from the sealed envelope.
   ========================================================================== */

(function () {
  'use strict';

  function init() {
    try { window.ForSriLetterView.init(); } catch (err) { /* keep calm */ }
    try { window.ForSriEnvelope.init(); } catch (err) { /* keep calm */ }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
