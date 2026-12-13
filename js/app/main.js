"use strict";

/** Entry point: runs once every other script has loaded. */
(async () => {
  try {
    Store.load();
    Biometric.detect();
    Router.render();
    Session.resetIdle();
    setInterval(Verify.tick, 2000); // finishes reviews when their time is up
  } catch (error) {
    console.error("Vipara startup failed.", error);
    const message = error instanceof Error ? error.message : String(error);
    if (typeof window.viparaStartupFailure === "function") {
      window.viparaStartupFailure(`Unable to start Vipara: ${message}`);
    }
  }
})();
