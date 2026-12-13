"use strict";

/** MPIN protection for the login screen only. Wrong MPINs lock logging in for a few minutes. */
const Security = {
  /** Lightweight demo hash (not suitable for production secrets). */
  hashPin(pin) {
    let h = 5381;
    for (const c of pin + Config.pinSalt) h = (h * 33) ^ c.charCodeAt(0);
    return String(h >>> 0);
  },

  /** Minutes left on the lock, or 0 when the MPIN may be tried. */
  waitMinutes: (user) => Math.max(0, Math.ceil(((user.lockUntil || 0) - Date.now()) / 60000)),

  /** Throws unless `pin` is the user's MPIN. Counts wrong tries and locks after too many. */
  check(user, pin) {
    const wait = Security.waitMinutes(user);
    if (wait > 0) throw Error(`Too many wrong attempts. Try again in ${wait} min.`);
    if (Security.hashPin(pin) !== user.pin) {
      user.pinFail = (user.pinFail || 0) + 1;
      if (user.pinFail >= Config.pin.maxFails) {
        user.pinFail = 0;
        user.lockUntil = Date.now() + Config.pin.lockMs;
        Store.save();
        throw Error("Too many wrong attempts. Locked for 5 minutes.");
      }
      Store.save();
      throw Error("Incorrect MPIN. Attempts left: " + (Config.pin.maxFails - user.pinFail));
    }
    user.pinFail = 0;
    Store.save();
  },
};
