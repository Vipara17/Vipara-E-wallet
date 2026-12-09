"use strict";

(() => {
  const pinAttrs = {
    type: "password",
    inputmode: "numeric",
    maxlength: Config.pin.length,
    pattern: `\\d{${Config.pin.length}}`,
  };

  function verifyCard(user) {
    const status = Verify.of(user);
    const wait = Verify.blockedMs(user);
    const [message, button] = status.pending
      ? ["Your ID is under review. This usually takes 5 to 10 minutes.", "View status"]
      : wait
        ? [`You used all ${Config.kyc.maxAttempts} attempts. Come back in ${Verify.waitText(wait)} to apply again.`, ""]
        : status.level === "full"
          ? ["Your account is Fully Verified. Every feature is unlocked.", ""]
          : status.level === "semi"
            ? ["Verified with a Student ID: only sending money and mobile load work. Verify with another valid ID to become Fully Verified.", "Verify with another ID"]
            : ["Verify your account to send money and pay mobile load. It takes a live photo and a valid ID.", "Verify now"];
    return UI.render("ui-account-verify", {
      level: status.level,
      title: Verify.title(status.level),
      message,
      action: button ? `<button class="btn" data-a="startVerify">${button}</button>` : "",
    });
  }

  function securityForm(user) {
    const idleOptions = Catalog.idleOptions
      .map(([minutes, label]) => UI.render("ui-option", {
        value: minutes,
        label,
        selected: (user.idle || 0) === minutes ? "selected" : "",
      })).join("");
    return UI.render("ui-account-security", {
      newPin: UI.field("New MPIN", "newpin", { ...pinAttrs, placeholder: `Enter new ${Config.pin.length}-digit MPIN` }),
      confirmPin: UI.field("Confirm MPIN", "confirm", { ...pinAttrs, placeholder: "Re-enter MPIN" }),
      idle: UI.select("Auto log-out", "idle", idleOptions),
    });
  }

  function fingerprintCard(user) {
    return UI.render("ui-account-fingerprint", {
      message: user.bio ? "On: you can log in with your fingerprint." : "Off: you log in with your MPIN.",
      buttonClass: user.bio ? "sec" : "",
      buttonLabel: user.bio ? "Turn off" : "Turn on",
    });
  }

  function limitForm(user, phone) {
    const limit = user.limit || Config.dailyLimit;
    const spent = Ledger.spentToday(phone);
    return UI.render("ui-account-limit", {
      spent: Fmt.money(spent),
      left: Fmt.money(Math.max(limit - spent, 0)),
      field: UI.field("Daily limit (₱)", "limit", {
        type: "number", min: Config.limits.minDaily, max: Config.limits.transaction,
        step: 100, required: true, value: limit,
      }),
    });
  }

  Views.account = () => {
    const user = Store.current();
    const phone = Store.phone();
    const level = Verify.level(user);
    const since = Fmt.monthYear(user.since || user.tx.at(-1)?.ts || Date.now());
    const loans = user.loans?.filter((loan) => loan.status !== "paid") || [];
    return UI.render("view-account", {
      initials: Fmt.initials(user.name),
      name: user.name,
      phone,
      since,
      tier: user.tier ? `<span class="badge">${Fmt.esc(user.tier)} tier</span>` : "",
      level,
      verificationTitle: Verify.title(level),
      verification: verifyCard(user),
      profile: UI.render("ui-account-profile", {
        fields: UI.profileFields(user, phone, { lock: level !== "none" }),
        cancelButton: UI.cancelButton(),
      }),
      security: securityForm(user),
      fingerprint: fingerprintCard(user),
      limit: limitForm(user, phone),
      loans: loans.length ? UI.render("ui-account-loans", {
        rows: loans.map((loan) => UI.render("ui-account-loan-row", {
          principal: Fmt.money(loan.principal),
          fee: Fmt.money(loan.fee),
          balance: Fmt.money(loan.balance),
        })).join(""),
      }) : "",
      cardCount: user.cards.length,
      cardLabel: user.cards.length === 1 ? "card" : "cards",
      bankCount: user.banks.length,
    });
  };
})();
