"use strict";

/** Logout and automatic log-out after inactivity. */
const Session = {
  idleTimer: null,

  logout() {
    QR.stopScan();
    Verify.stopCamera();
    clearTimeout(Session.idleTimer);
    Dom.closeDialog();
    Auth.cancel();
    State.reset();
    Store.data.me = null;
    Store.save();
    Router.render();
  },

  /** (Re)starts the inactivity countdown using the user's auto log-out setting. */
  resetIdle() {
    clearTimeout(Session.idleTimer);
    const minutes = Store.current()?.idle;
    if (!minutes) return;
    Session.idleTimer = setTimeout(() => {
      if (!Store.current()) return;
      Session.logout();
      Dom.toast("You were logged out after inactivity.");
    }, minutes * 60000);
  },
};
