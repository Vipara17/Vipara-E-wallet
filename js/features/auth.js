"use strict";

/**
 * Login support: one-time codes (new number, forgot MPIN, unlock) and opening the signed-in session.
 * Demo app: no SMS is really sent. The code is displayed on screen (see views/login.js).
 */
const Auth = {
  timer: null,

  /** Number the login screen is for: the last one used on this device. */
  phone: () => Store.data.last || Config.owner.phone,

  /**
   * Starts a verification for `phone` (purpose: login | signup | register | reset | unlock) and issues the first code.
   * `extra.channel` is "sms" (OTP code) or "email" (Gmail code, with `extra.email`).
   */
  start(phone, purpose, extra = {}) {
    State.auth = { phone, purpose, tries: 0, channel: "sms", ...extra };
    Auth.issueCode();
  },

  issueCode() {
    Object.assign(State.auth, {
      code: Random.digits(Config.otp.length),
      expires: Date.now() + Config.otp.ttlMs,
      resendAt: Date.now() + Config.otp.resendMs,
      tries: 0,
    });
  },

  resend() {
    if (!State.auth) throw Error("Your session expired. Enter your mobile number again.");
    if (Date.now() < State.auth.resendAt) throw Error("Please wait a moment before requesting another code.");
    Auth.issueCode();
  },

  secondsUntilResend: () => Math.max(0, Math.ceil((State.auth.resendAt - Date.now()) / 1000)),

  /** Checks the typed code; on success the user is logged in. */
  verify(code) {
    const pending = State.auth;
    if (!pending) throw Error("Your session expired. Enter your mobile number again.");
    if (!new RegExp(`^\\d{${Config.otp.length}}$`).test(code)) {
      throw Error(`Enter the ${Config.otp.length}-digit code.`);
    }
    if (Date.now() > pending.expires) throw Error("That code has expired. Request a new one.");
    if (code !== pending.code) {
      pending.tries++;
      if (pending.tries >= Config.otp.maxTries) {
        Auth.cancel();
        throw Error("Too many incorrect codes. Please start again.");
      }
      throw Error("Incorrect code. Attempts left: " + (Config.otp.maxTries - pending.tries));
    }
    const { phone, purpose, email } = pending;
    Auth.cancel();
    Auth.afterOtp(phone, purpose, email);
  },

  /** Code accepted: unlock if needed, then continue to the sign-up form, creating an MPIN, or the MPIN / fingerprint login. */
  afterOtp(phone, purpose, email) {
    const user = Ledger.ensure(phone);
    Store.data.last = phone;
    if (purpose === "signup" && email && !user.email) user.email = email;
    if (purpose === "unlock" || purpose === "reset" || purpose === "login") delete user.locked; // the code just proved the number, so there is nothing left to unlock
    State.resetLogin();
    const newcomer = user.stub && !user.profileDone && phone !== Config.owner.phone && purpose !== "unlock" && purpose !== "reset";
    State.login.mode = newcomer ? "profile" : !user.pin || purpose === "reset" ? "create" : "choose";
    Store.save();
    Router.render();
  },

  /** Creates or loads the account for `phone` and opens the app. */
  complete(phone) {
    const user = Ledger.ensure(phone);
    delete user.stub;
    if (!user.name || user.name === "Alon user") {
      user.name = phone === Config.owner.phone ? Config.owner.name : Fmt.phone(phone);
    }
    Store.seedOwner(phone, user);
    Cards.ensure(user); // a new account has no cards until it is verified
    if (user.pin) Store.register(phone); // from now on this number is recorded as registered
    if (phone === Config.owner.phone && !user.openingBalanceGranted) {
      const alreadyCredited = user.tx.some((tx) => tx.type === "bonus" && tx.title === "Opening balance");
      if (!alreadyCredited) {
        Ledger.credit(phone, Config.ownerOpeningBalance, { type: "bonus", title: "Opening balance", note: "Welcome credit" });
      }
      user.openingBalanceGranted = true;
    }
    if (!user.since) user.since = Date.now();
    Store.data.me = phone;
    Store.data.last = phone;
    Store.save();
    State.view = "home";
    State.resetLogin();
    Session.resetIdle();
    Router.render();
  },

  cancel() {
    State.auth = null;
    Auth.stopTimer();
  },

  /** Keeps the "Resend code" button's countdown up to date while the OTP screen is visible. */
  startTimer() {
    Auth.stopTimer();
    if (!State.auth) return;
    const tick = () => {
      const button = Dom.$("#resend-btn");
      if (!button || !State.auth) return Auth.stopTimer();
      const seconds = Auth.secondsUntilResend();
      button.disabled = seconds > 0;
      button.textContent = seconds > 0 ? `Resend code in ${seconds}s` : "Resend code";
    };
    tick();
    Auth.timer = setInterval(tick, 1000);
  },

  stopTimer() {
    clearInterval(Auth.timer);
    Auth.timer = null;
  },

  /* ---- OTP input boxes: auto-advance, backspace, paste and SMS autofill ---- */

  boxes: (el) => [...el.closest(".otp").querySelectorAll(".otp__box")],

  onInput(event) {
    const box = event.target;
    const boxes = Auth.boxes(box);
    const digits = box.value.replace(/\D/g, "");
    box.value = "";
    if (!digits) return;

    let index = boxes.indexOf(box);
    for (const digit of digits) {
      if (!boxes[index]) break;
      boxes[index++].value = digit;
    }
    boxes[Math.min(index, boxes.length - 1)].focus();
    if (boxes.every((b) => b.value)) box.form.requestSubmit();
  },

  onKeydown(event) {
    const box = event.target;
    const boxes = Auth.boxes(box);
    const index = boxes.indexOf(box);
    if (event.key === "Backspace" && !box.value && index > 0) {
      boxes[index - 1].value = "";
      boxes[index - 1].focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      boxes[index - 1].focus();
    } else if (event.key === "ArrowRight" && index < boxes.length - 1) {
      boxes[index + 1].focus();
    }
  },
};
