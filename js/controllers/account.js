"use strict";

/** Profile, security (MPIN, fingerprint, auto log-out), daily limit and data erase. */
(() => {
  function csvCell(value, protectFormula = true) {
    let text = String(value ?? "");
    if (protectFormula && /^[\t\r\n ]*[=+\-@]/.test(text)) text = "'" + text;
    return `"${text.replace(/"/g, '""')}"`;
  }

  function csvAmount(value) {
    const amount = Number(value);
    return value == null || value === "" || !Number.isFinite(amount) ? "" : amount.toFixed(2);
  }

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
    downloadStatement() {
      const user = Store.current();
      const headers = ["Date (UTC)", "Reference", "Transaction ID", "Type", "Description", "Note", "Status", "Amount (PHP)", "Balance After (PHP)"];
      const rows = [
        headers.map((value) => csvCell(value)).join(","),
        ...user.tx.map((transaction) => {
          const timestamp = transaction.ts == null || transaction.ts === "" ? NaN : Number(transaction.ts);
          const date = new Date(timestamp);
          const dateText = Number.isFinite(date.getTime()) ? date.toISOString() : "";
          return [
            csvCell(dateText),
            csvCell(transaction.refNo),
            csvCell(transaction.id),
            csvCell(transaction.type),
            csvCell(transaction.title),
            csvCell(transaction.note),
            csvCell(transaction.status),
            csvCell(csvAmount(transaction.amt), false),
            csvCell(csvAmount(transaction.bal), false),
          ].join(",");
        }),
      ];
      const csv = `\uFEFF${rows.join("\r\n")}\r\n`;
      const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `vipara-statement-${Store.phone()}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      Dom.toast("CSV statement downloaded.");
    },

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
