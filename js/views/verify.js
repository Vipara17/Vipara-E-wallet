"use strict";

/** The verification window: live face check, valid ID, review and result. */
(() => {
  const STEP = { phone: 1, face: 2, id: 3, review: 3, failed: 3, done: 3 };

  function phoneStep(k, user) {
    const otp = k.otp || {};
    const code = otp.code || "000000";
    const half = Config.otp.length / 2;
    const boxes = Array.from({ length: Config.otp.length }, (_, index) => UI.render("ui-auth-otp-box", {
      autocomplete: index === 0 ? "one-time-code" : "off",
      number: index + 1,
      length: Config.otp.length,
      autofocus: "",
    })).join("");
    return UI.render("ui-kyc-phone", {
      phone: Fmt.phone(Store.phone()),
      messageIcon: UI.icon("message"),
      firstHalf: code.slice(0, half),
      secondHalf: code.slice(half),
      expiry: Config.otp.ttlMs / 60000,
      boxes,
    });
  }

  function faceStep(k) {
    const running = k.live === "running";
    const camera = running
      ? UI.render("ui-kyc-video")
      : UI.icon("user");
    const legend = ["green", "blue", "red", "green"].map((color, index) => UI.render("ui-kyc-legend-item", {
      dot: UI.render("ui-kyc-dot", { color }),
      label: ["Hold", "Turn left", "Turn right", "Hold again"][index],
    })).join("");
    return UI.render("ui-kyc-face", {
      intro: running
        ? "Keep your face inside the circle and follow the instructions."
        : "A live photo makes sure it’s really you. It needs your camera: a mobile phone, or a computer with a camera. Find good light and remove any mask, cap or glasses.",
      camera,
      instruction: running ? "Get ready…" : "Hold still, then turn left and right.",
      progress: running ? UI.render("ui-kyc-progress") : "",
      legend,
      error: k.camError ? UI.render("ui-kyc-error", { message: k.camError }) : "",
      lightButton: running ? UI.render("ui-kyc-light", {
        label: k.light ? "Light: On" : "Light: Off",
      }) : "",
      startButton: running ? "" : UI.render("ui-kyc-start-face", {
        label: k.camError ? "Try again" : "Start face check",
      }),
    });
  }

  function idStep(k, user) {
    const semi = Verify.level(user) === "semi";
    const ids = Catalog.ids
      .filter((id) => !(semi && id.id === "student"))
      .map((id) => UI.render("ui-kyc-id-option", {
        id: id.id,
        label: id.label,
        note: id.note,
      })).join("");
    return UI.render("ui-kyc-id", {
      intro: semi
        ? "Use a valid ID other than a Student ID to become Fully Verified."
        : "Choose the ID you will use. A Student ID gives Semi-verified; any other valid ID gives Fully Verified.",
      ids,
      number: UI.field("ID number", "number", { required: true, maxlength: 25, placeholder: "As printed on your ID" }),
      name: UI.field("Full name on ID", "name", { required: true, placeholder: "As printed on your ID" }),
      birth: UI.field("Birth date on ID", "birth", { type: "date", required: true }),
    });
  }

  function reviewStep(user) {
    const pending = Verify.of(user).pending;
    return UI.render("ui-kyc-review", { idLabel: Verify.idDef(pending.idType).label });
  }

  function failedStep(k, user) {
    const failure = k.fail || { left: 0, age: null };
    const wait = Verify.blockedMs(user);
    return UI.render("ui-kyc-failed", {
      alertIcon: UI.icon("alert"),
      ageNote: failure.age
        ? UI.render("ui-kyc-age-note", { label: failure.age.label, age: failure.age.minAge })
        : "",
      attempts: wait
        ? UI.render("ui-kyc-failed-locked", { maximum: Config.kyc.maxAttempts, wait: Verify.waitText(wait) })
        : UI.render("ui-kyc-attempts", { left: failure.left, maximum: Config.kyc.maxAttempts }),
      buttons: wait ? "" : UI.render("ui-kyc-failed-retry"),
    });
  }

  function doneStep(user) {
    const level = Verify.level(user);
    return UI.render("ui-kyc-done", {
      shieldIcon: UI.icon("shield"),
      title: Verify.title(level),
      message: level === "full"
        ? "Your ID was approved. Every feature is unlocked."
        : "Your Student ID was approved. Only sending money and mobile load work for now. Verify with another valid ID to become Fully Verified.",
      verifyAgain: level === "semi" ? UI.render("ui-kyc-verify-again") : "",
    });
  }

  Views.verify = () => {
    const user = Store.current();
    const k = State.kyc;
    if (Verify.of(user).pending && k.step !== "done") k.step = "review";
    const body = {
      phone: () => phoneStep(k, user),
      face: () => faceStep(k),
      id: () => idStep(k, user),
      review: () => reviewStep(user),
      failed: () => failedStep(k, user),
      done: () => doneStep(user),
    }[k.step]();
    const step = STEP[k.step];
    return UI.render("view-verify", {
      lightClass: k.step === "face" && k.live === "running" && k.light ? " is-lit" : "",
      header: UI.render("ui-kyc-head", {
        closeIcon: UI.icon("close"),
        step,
      }),
      body,
    });
  };
})();
