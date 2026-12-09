"use strict";

/** App-wide click actions. Feature-specific actions live in controllers/. */
Object.assign(Actions, {
  go: ({ v }) => {
    Actions.closeMenu();
    Router.go(v);
  },

  backToPreviousPage() {
    Actions.closeMenu();
    Router.back();
  },

  /** The three bars: show or hide every section. */
  toggleMenu() {
    const shell = Dom.$(".shell");
    const open = shell.classList.toggle("menu-open");
    Dom.$(".section-shortcut")?.setAttribute("aria-expanded", open);
    if (open) Dom.$("#drawer .navlink")?.focus();
  },

  closeMenu() {
    Dom.$(".shell")?.classList.remove("menu-open");
    Dom.$(".section-shortcut")?.setAttribute("aria-expanded", "false");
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
