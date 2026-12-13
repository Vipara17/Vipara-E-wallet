"use strict";

/** Login: MPIN or fingerprint, plus the one-time-code detours (new number, forgot MPIN, unlock). */
(() => {
  const account = () => Store.data.users[Auth.phone()];
  const hasMpin = () => !!account()?.pin && !account().stub;

  Object.assign(Forms, {
    /**
     * First window. A registered number gets a one-time code and then the login process (MPIN or fingerprint).
     * A number that was never registered is sent to the sign-up window.
     */
    entry(f) {
      const phone = Check.phone(f.phone);
      State.login.phone = Fmt.localPhone(phone);
      if (Store.isRegistered(phone)) {
        Auth.start(phone, "login");
      } else {
        State.login.mode = "signup";
      }
      Router.render();
    },

    /** Sign-up window: the code goes out by text (OTP) or to a Gmail address. Nothing is created until the MPIN step. */
    signupStart(f) {
      const phone = Check.phone(f.phone);
      const method = f.method === "email" ? "email" : "sms";
      State.login.phone = Fmt.localPhone(phone);
      State.login.method = method;
      if (Store.isRegistered(phone)) {
        State.login.mode = "entry";
        Router.render();
        throw Error("This number is already registered. Continue to log in.");
      }
      let email = "";
      if (method === "email") {
        email = String(f.email || "").trim().toLowerCase();
        State.login.email = email;
        if (!Check.email(email) || !/@(gmail|googlemail)\.com$/.test(email)) throw Error("Enter your Gmail address, e.g. name@gmail.com.");
      }
      Auth.start(phone, "signup", { channel: method, email });
      Router.render();
    },

    otp(f, form) {
      const boxes = [...form.querySelectorAll(".otp__box")];
      try {
        Auth.verify(boxes.map((box) => box.value).join(""));
      } catch (error) {
        if (State.auth) {
          boxes.forEach((box) => (box.value = ""));
          boxes[0].focus();
        } else {
          Router.render(); // too many attempts: back to the login screen
        }
        throw error;
      }
    },

    /** Sign-up information step: same fields as My Account. The name entered here is the one shown in "Hello, …". */
    signupProfile(f) {
      Object.assign(account(), Check.profile(f, true), { profileDone: true });
      State.login.mode = "create";
      Store.save();
      Router.render();
    },

    createMpin(f) {
      const phone = Auth.phone();
      const user = account();
      const fresh = !!user.stub; // a brand-new account
      user.pin = Security.hashPin(Check.mpin(f.mpin, f.confirm));
      delete user.pinFail;
      delete user.lockUntil;
      Store.save();
      Auth.complete(phone);
      if (!(fresh && Verify.offer())) Biometric.offer(phone); // new users are asked about verification first
    },
  });

  Object.assign(Actions, {
    resend() {
      Auth.resend();
      Router.render();
      Dom.toast("A new code was sent.");
    },

    /** "Create an account": number, code (OTP or Gmail), your information, then an MPIN. */
    signup() {
      State.resetLogin();
      State.login.mode = "signup";
      Router.render();
    },

    /** Tapping the number offers to switch to another one. */
    changeNumber() {
      Dom.confirm(
        {
          title: "Use a different number?",
          message: "Proceed to log in with another mobile number. We’ll ask for a one-time code.",
          confirmText: "Proceed",
          cancelText: "Cancel",
        },
        () => {
          State.resetLogin();
          Router.render();
        }
      );
    },

    cancelLogin() {
      Auth.cancel();
      State.resetLogin();
      Router.render();
    },

    backToChoices() {
      State.resetLogin();
      State.login.mode = "choose";
      Router.render();
    },

    chooseMpin() {
      if (!hasMpin()) {
        Auth.start(Auth.phone(), "register");
        Router.render();
        return Dom.toast("First time here? Verify your number to create your MPIN.");
      }
      State.login.mode = "mpin";
      State.login.digits = "";
      Router.render();
    },

    chooseFingerprint() {
      if (!Device.isMobile()) return Dom.dialog(UI.fingerprintNotice(true), "Close");
      if (!hasMpin()) return Actions.chooseMpin();
      if (!account().bio) throw Error("Fingerprint login isn’t on yet. Log in with your MPIN, then turn it on in My Account.");
      State.login.mode = "fingerprint";
      Router.render();
    },

    useMpin() {
      Dom.closeDialog();
      Actions.chooseMpin();
    },

    mpinKey: ({ k }) => (k === "del" ? Mpin.pop() : Mpin.push(k)),

    scanFingerprint() {
      const sensor = Dom.$(".fp__sensor");
      const status = Dom.$("#fp-status");
      if (sensor.classList.contains("is-scanning")) return;
      sensor.classList.add("is-scanning");
      status.textContent = "Scanning…";
      Biometric.authenticate(account()).then(
        () => Auth.complete(Auth.phone()),
        (error) => {
          sensor.classList.remove("is-scanning");
          status.textContent = error.message;
        }
      );
    },

    lockAccount() {
      if (!hasMpin()) throw Error("There’s no account for this number yet.");
      Dom.confirm(
        {
          title: "Lock your account?",
          message: "Nobody, including you, can log in until you unlock it with a one-time code.",
          confirmText: "Lock account",
          danger: true,
        },
        () => {
          account().locked = true;
          State.resetLogin();
          State.login.mode = "choose";
          Store.save();
          Router.render();
          Dom.toast("Your account is locked.");
        }
      );
    },

    unlockAccount() {
      Auth.start(Auth.phone(), "unlock");
      Router.render();
    },

    forgotMpin() {
      Auth.start(Auth.phone(), "reset");
      Router.render();
    },

    help: () => Dom.dialog(UI.helpCenter(), "Close"),
  });

  Live.otp = { input: Auth.onInput, keydown: Auth.onKeydown };

  Live.method = {
    change(event) {
      State.login.method = event.target.value;
      const box = Dom.$("#signup-gmail");
      box.hidden = event.target.value !== "email";
      box.querySelector("input").required = !box.hidden;
      if (!box.hidden) box.querySelector("input").focus();
    },
  };

  // Physical keyboard works on the MPIN pad too.
  document.addEventListener("keydown", (event) => {
    if (Store.current() || State.auth || State.login.mode !== "mpin" || Dom.isDialogOpen()) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (/^\d$/.test(event.key)) Mpin.push(event.key);
    else if (event.key === "Backspace") Mpin.pop();
    else return;
    event.preventDefault();
  });
})();
