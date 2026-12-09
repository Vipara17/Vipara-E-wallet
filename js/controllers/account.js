"use strict";

/** Profile, security (MPIN, fingerprint, auto log-out), daily limit and data erase. */
(() => {
  Object.assign(Forms, {
    profile(f) {
      const user = Store.current();
      const locked = Verify.level(user) !== "none"; // name and birth date can’t change after verifying
      Object.assign(user, Check.profile(locked ? { ...f, name: user.name, birth: user.birth } : f));
      Store.save();
      Dom.toast("Profile saved.");
      Router.render();
    },

    security(f) {
      const user = Store.current();
      if (f.newpin) Check.mpin(f.newpin, f.confirm);
      if (f.newpin) user.pin = Security.hashPin(f.newpin);
      user.idle = +f.idle;
      Store.save();
      Session.resetIdle();
      Dom.toast("Security settings saved.");
      Router.render();
    },

    limit(f) {
      const value = Check.amount(f.limit, Config.limits.transaction);
      if (value < Config.limits.minDaily) throw Error("The daily limit must be at least " + Fmt.money(Config.limits.minDaily) + ".");
      Store.current().limit = value;
      Store.save();
      Dom.toast("Daily limit updated.");
      Router.render();
    },
  });

  Object.assign(Actions, {
    toggleFingerprint() {
      const user = Store.current();
      if (!user.bio && !Device.isMobile()) return Dom.dialog(UI.fingerprintNotice(false), "Close");
      if (user.bio) {
        delete user.bio;
        Store.save();
        Dom.toast("Fingerprint login turned off.");
        return Router.render();
      }
      Biometric.enroll(user, Store.phone()).then(
        () => {
          Store.save();
          Dom.toast("Fingerprint login turned on.");
          Router.render();
        },
        (error) => Dom.toast(error.message, true)
      );
    },

    erase() {
      Dom.confirm(
        {
          title: "Erase all data?",
          message: "This removes your wallet, balance and settings from this device.",
          confirmText: "Erase everything",
          danger: true,
        },
        () => {
          Auth.cancel();
          Store.wipe();
          State.reset();
          Session.resetIdle();
          Router.render();
          Dom.toast("Data erased.");
        }
      );
    },
  });
})();
