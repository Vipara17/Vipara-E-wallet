"use strict";

/** Demo transaction OTP challenge. No SMS is actually sent. */
const TransactionOtp = (() => {
  let pending = null;

  function request(onVerified) {
    if (typeof onVerified !== "function") throw Error("The transaction could not be verified.");
    const challenge = {
      code: Random.digits(Config.otp.length),
      expires: Date.now() + Config.otp.ttlMs,
      tries: 0,
      onVerified,
    };
    pending = challenge;
    const half = Config.otp.length / 2;
    const html = `<h2>Verify this transaction</h2>
      <p class="mut">Enter the ${Config.otp.length}-digit code for ${Fmt.phone(Store.phone())} before reviewing the confirmation.</p>
      <div class="sms" role="note" aria-label="Demo text message">
        <div class="sms__head">${UI.icon("message")}<span>Messages · now</span></div>
        <p><b>VIPARA</b>: Your transaction code is <strong class="sms__code">${challenge.code.slice(0, half)} ${challenge.code.slice(half)}</strong>.</p>
        <small>Demo mode: no real SMS is sent. The code expires in ${Config.otp.ttlMs / 60000} minutes.</small>
      </div>
      <form class="card" data-f="transactionOtp" autocomplete="off">
        ${UI.field("One-time code", "code", {
          inputmode: "numeric",
          autocomplete: "one-time-code",
          pattern: `\\d{${Config.otp.length}}`,
          maxlength: Config.otp.length,
          required: true,
          autofocus: true,
        })}
        <button class="btn">Verify and continue</button>
      </form>`;
    Dom.dialog(html, "Cancel", "transaction-otp");
    const dialog = Dom.$("#dlg");
    dialog.addEventListener("close", () => {
      if (pending === challenge) pending = null;
    }, { once: true });
  }

  function verify(value) {
    const challenge = pending;
    if (!challenge) throw Error("Your verification expired. Start the transaction again.");
    const code = String(value || "").trim();
    if (!new RegExp(`^\\d{${Config.otp.length}}$`).test(code)) {
      throw Error(`Enter the ${Config.otp.length}-digit code.`);
    }
    if (Date.now() > challenge.expires) {
      pending = null;
      Dom.closeDialog();
      throw Error("That code expired. Start the transaction again.");
    }
    if (code !== challenge.code) {
      challenge.tries++;
      if (challenge.tries >= Config.otp.maxTries) {
        pending = null;
        Dom.closeDialog();
        throw Error("Too many incorrect codes. Start the transaction again.");
      }
      throw Error(`Incorrect code. Attempts left: ${Config.otp.maxTries - challenge.tries}`);
    }

    pending = null;
    Dom.closeDialog();
    challenge.onVerified();
  }

  return Object.freeze({ request, verify });
})();

Forms.transactionOtp = (f) => TransactionOtp.verify(f.code);
