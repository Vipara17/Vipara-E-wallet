"use strict";

/**
 * Login. The home screen of a logged-out visitor shows the saved number, login choices,
 * account locking, Help Center and MPIN recovery.
 */
(() => {
  const mpinAttrs = {
    type: "password",
    inputmode: "numeric",
    maxlength: Config.pin.length,
    pattern: `\\d{${Config.pin.length}}`,
    required: true,
    autocomplete: "new-password",
  };
  const OTP_INTRO = {
    login: "Enter the code to continue to log in.",
    register: "Verify your number to create your MPIN.",
    device: "Verify this number to log in with it.",
    reset: "Verify your number to reset your MPIN.",
    unlock: "Verify your number to unlock your account.",
    signup: "Verify your number to create your account.",
  };
  const mark = () => UI.render("ui-auth-mark");

  function entryStep() {
    return UI.render("ui-auth-entry", {
      mark: mark(),
      brand: Config.brand,
      phoneField: UI.field("Mobile number", "phone", {
        inputmode: "tel", autocomplete: "tel", required: true, autofocus: true,
        placeholder: "09XX XXX XXXX", value: State.login.phone || "",
      }),
    });
  }

  function signupStep() {
    const login = State.login;
    const method = login.method || "sms";
    const methods = [
      ["sms", "OTP code", "A 6-digit code by text message to your number"],
      ["email", "Gmail code", "A 6-digit code sent to your Gmail address"],
    ].map(([value, title, note]) => UI.render("ui-auth-signup-option", {
      value,
      title,
      note,
      checked: method === value ? "checked" : "",
    })).join("");
    return UI.render("ui-auth-signup", {
      mark: mark(),
      phoneField: UI.field("Mobile number", "phone", {
        inputmode: "tel", autocomplete: "tel", required: true,
        placeholder: "09XX XXX XXXX", value: login.phone || "",
      }),
      methods,
      gmailHidden: method === "email" ? "" : "hidden",
      gmailField: UI.field("Gmail address", "email", {
        type: "email", autocomplete: "email", placeholder: "you@gmail.com", value: login.email || "",
      }),
    });
  }

  function otpStep() {
    const { phone, code, purpose, channel, email } = State.auth;
    const viaEmail = channel === "email";
    const wait = Auth.secondsUntilResend();
    const half = Config.otp.length / 2;
    const messageName = viaEmail ? "Gmail" : "Messages";
    const channelName = viaEmail ? "Gmail" : "OTP";
    const boxes = Array.from({ length: Config.otp.length }, (_, index) => UI.render("ui-auth-otp-box", {
      autocomplete: index === 0 ? "one-time-code" : "off",
      number: index + 1,
      length: Config.otp.length,
      autofocus: index === 0 ? "autofocus" : "",
    })).join("");
    return UI.render("ui-auth-otp", {
      mark: mark(),
      intro: OTP_INTRO[purpose],
      length: Config.otp.length,
      channelName,
      destination: viaEmail ? email : Fmt.phone(phone),
      messageName,
      messageIcon: UI.icon("message"),
      codeLabel: viaEmail ? "Gmail" : "one-time",
      firstHalf: code.slice(0, half),
      secondHalf: code.slice(half),
      expiry: Config.otp.ttlMs / 60000,
      boxes,
      resendDisabled: wait > 0 ? "disabled" : "",
      resendLabel: wait > 0 ? `Resend code in ${wait}s` : "Resend code",
    });
  }

  function profileStep() {
    const phone = Auth.phone();
    return UI.render("ui-auth-profile", {
      mark: mark(),
      fields: UI.profileFields(Store.data.users[phone], phone, { strict: true }),
    });
  }

  function createStep() {
    return UI.render("ui-auth-create", {
      mark: mark(),
      length: Config.pin.length,
      newPin: UI.field("New MPIN", "mpin", {
        ...mpinAttrs, autofocus: true, placeholder: `Enter ${Config.pin.length}-digit MPIN`,
      }),
      confirmPin: UI.field("Confirm MPIN", "confirm", {
        ...mpinAttrs, placeholder: "Re-enter MPIN",
      }),
    });
  }

  function choices() {
    return UI.render("ui-auth-choices", {
      keypadIcon: UI.icon("keypad"),
      fingerprintIcon: UI.icon("fingerprint"),
    });
  }

  function mpinPanel() {
    const filled = State.login.digits.length;
    const dots = Array.from({ length: Config.pin.length }, (_, index) => UI.render("ui-auth-mpin-dot", {
      class: index < filled ? " is-filled" : "",
    })).join("");
    const keys = [..."123456789"].map((key) => UI.render("ui-auth-key", { key })).join("");
    const zeroKey = UI.render("ui-auth-key", { key: 0 });
    return UI.render("ui-auth-mpin", {
      filled,
      length: Config.pin.length,
      dots,
      keys,
      zeroKey,
      deleteIcon: UI.icon("backspace"),
    });
  }

  function fingerprintPanel() {
    return UI.render("ui-auth-fingerprint", {
      fingerprintIcon: UI.icon("fingerprint"),
      demoNote: Biometric.real ? "" : UI.render("ui-demo-note", {
        message: "Demo mode: this browser can’t reach a fingerprint sensor, so the scan is simulated.",
      }),
    });
  }

  function lockedPanel() {
    return UI.render("ui-auth-locked", { lockIcon: UI.icon("lock") });
  }

  function loginStep() {
    const phone = Auth.phone();
    const locked = Store.data.users[phone]?.locked;
    const panels = { choose: choices, mpin: mpinPanel, fingerprint: fingerprintPanel };
    const panel = locked ? lockedPanel() : (panels[State.login.mode] || choices)();
    return UI.render("ui-auth-login", {
      mark: mark(),
      brand: Config.brand,
      phone: Fmt.phone(phone),
      phoneIcon: UI.icon("phone"),
      panel,
      lockAction: locked ? "" : UI.render("ui-auth-lock-action"),
    });
  }

  UI.helpCenter = () => UI.render("ui-help-center");
  UI.fingerprintNotice = (offerMpin) => UI.render("ui-fingerprint-notice", {
    brand: Config.brand,
    mpinButton: offerMpin ? UI.render("ui-fingerprint-mpin") : "",
  });

  Views.login = () => {
    if (State.auth) return otpStep();
    const steps = { entry: entryStep, signup: signupStep, profile: profileStep, create: createStep };
    const mode = State.login.mode;
    return steps[mode]?.() || (["choose", "mpin", "fingerprint"].includes(mode) ? loginStep() : entryStep());
  };
})();
