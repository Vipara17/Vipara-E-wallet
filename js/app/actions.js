"use strict";

/** App-wide click actions. Feature-specific actions live in controllers/. */
Object.assign(Actions, {
  go: ({ v }) => Router.go(v),

  backToPreviousPage() {
    Router.back();
  },

  close: () => Dom.closeDialog(),

  toggleBalance() {
    State.balanceHidden = !State.balanceHidden;
    Router.render();
  },

  scrollPage() { window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "smooth" }); },

  downloadInfo() { Dom.dialog("<h3>Vipara Download Center</h3><p>This demo currently runs as a browser-based website. A verified Android or iOS installation package has not been published, so this QR opens the Download Center section of Vipara instead.</p>", "Got it"); },

  logout: () => Session.logout(),
});
