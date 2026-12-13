"use strict";

/** Verification clicks and the ID form. */
Object.assign(Actions, {
  startVerify: () => Verify.open(),
  kycRetry: () => Verify.open(),
  kycStartFace: () => Verify.startFace(),
  kycResend: () => Verify.resendOtp(),

  /** Turns the face-check light on or off. */
  kycLight() {
    State.kyc.light = !State.kyc.light;
    Verify.applyLight();
  },

  kycExit() {
    Verify.stopCamera();
    State.resetKyc();
    State.view = "home";
    Router.render();
    scrollTo(0, 0);
  },

  /** Demo only: finish the review right away instead of waiting 5 to 10 minutes. */
  kycSkip() {
    const pending = Verify.of(Store.current()).pending;
    if (pending) pending.readyAt = Date.now();
    Verify.tick();
  },
});

Forms.kycId = (f) => Verify.submitId(f);

Forms.kycOtp = (f, form) => {
  const boxes = [...form.querySelectorAll(".otp__box")];
  try {
    Verify.checkOtp(boxes.map((box) => box.value).join(""));
  } catch (error) {
    boxes.forEach((box) => (box.value = ""));
    boxes[0]?.focus();
    throw error;
  }
};
