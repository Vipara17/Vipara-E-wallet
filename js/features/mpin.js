"use strict";

/** MPIN entry on the login screen: keypad and keyboard input, the dots, and verification. */
const Mpin = {
  push(digit) {
    const login = State.login;
    if (login.digits.length >= Config.pin.length) return;
    login.digits += digit;
    Mpin.refresh();
    if (login.digits.length === Config.pin.length) Mpin.submit();
  },

  pop() {
    State.login.digits = State.login.digits.slice(0, -1);
    Mpin.refresh();
  },

  /** Updates the dots in place (no re-render, so the keypad stays responsive). */
  refresh() {
    const count = State.login.digits.length;
    document.querySelectorAll(".mpin__dot").forEach((dot, i) => dot.classList.toggle("is-filled", i < count));
    Dom.$(".mpin__dots")?.setAttribute("aria-label", `MPIN, ${count} of ${Config.pin.length} digits entered`);
  },

  submit() {
    const phone = Auth.phone();
    try {
      Security.check(Store.data.users[phone], State.login.digits);
    } catch (error) {
      State.login.digits = "";
      Mpin.refresh();
      Dom.$("#mpin-error").textContent = error.message;
      const dots = Dom.$(".mpin__dots");
      dots.classList.remove("is-error");
      void dots.offsetWidth; // restart the shake animation
      dots.classList.add("is-error");
      return;
    }
    Auth.complete(phone);
  },
};
