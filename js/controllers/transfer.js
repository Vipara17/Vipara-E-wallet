"use strict";

/** Bank transfers, international receipts and partner-bank accounts. */
(() => {
  /** Shared by Cash In and Cash Out: validate, show a review dialog, then post one ledger entry and a receipt. */
  function bankMove(f, dir) {
    Verify.assert("transfer");
    const amount = Check.amount(f.amt);
    const acct = Check.account(f.acct);
    const name = (f.name || "").trim();
    if (!name) throw Error("Enter the account name.");
    if (!Catalog.banks.includes(f.bank)) throw Error("Choose a bank from the list.");
    const out = dir === "out";
    if (out) Ledger.check(Store.phone(), amount); // fail early, before the review dialog
    const tag = Fmt.bankTag(f.bank, acct);
    const details = [["Bank", f.bank], ["Account no.", acct], ["Account name", name]];

    TransactionOtp.request(() => Dom.confirm(
      {
        title: out ? "Confirm cash out" : "Confirm cash in",
        message:
          `<span class="recip__amt">${out ? "Withdraw" : "Add"} <b>${Fmt.money(amount)}</b> ${out ? "to" : "from"} <b>${Fmt.esc(tag)}</b></span>` +
          `<span class="recip__warn">Account name: ${Fmt.esc(name)}. ${out ? "Check the account number: money sent to the wrong account can’t be taken back." : "This is a simulated top-up. No real money moves."}</span>`,
        confirmText: out ? "Cash out" : "Cash in",
      },
      () => {
        const entry = out
          ? { type: "bank-out", title: "Cash out to " + tag, details }
          : { type: "bank-in", title: "Cash in from " + tag, details };
        if (out) Ledger.debit(Store.phone(), amount, entry);
        else Ledger.credit(Store.phone(), amount, entry);
        Router.render();
        Receipt.show(Store.current().tx[0]);
      }
    ));
  }

  Object.assign(Forms, {
    /** Cash In: bank / e-wallet → this wallet. Reviewed first, then posted once. */
    cashin: (f) => bankMove(f, "in"),

    /** Cash Out: this wallet → bank / e-wallet. Reviewed first, then posted once. */
    cashout: (f) => bankMove(f, "out"),

    intl(f) {
      Verify.assert("transfer");
      const amount = Check.amount(f.amt, Config.limits.international);
      const { fee, net } = Fx.quote(f.cur, amount);
      if (net <= 0) throw Error("Amount is too small to cover the fee.");
      const entry = {
        type: "intl",
        title: `${f.cur} ${amount.toLocaleString()} from ${f.sender}`,
        note: `Rate ${Fx.rates[f.cur]}, fee ${Fmt.money(fee)}`,
      };
      TransactionOtp.request(() => Dom.confirm(
        {
          title: "Confirm international transfer",
          message: `<span class="recip__amt">Receive <b>${Fmt.money(net)}</b> from <b>${Fmt.esc(f.sender)}</b></span><span class="recip__warn">${Fmt.esc(f.cur)} ${Fmt.esc(amount.toLocaleString())} · Fee ${Fmt.money(fee)} · Rate ₱${Fx.rates[f.cur]} per ${Fmt.esc(f.cur)}.</span>`,
          confirmText: "Confirm transfer",
        },
        () => {
          Ledger.credit(Store.phone(), +net.toFixed(2), entry);
          Router.render();
          Receipt.show(Store.current().tx[0]);
        }
      ));
    },

    link(f) {
      Verify.assert("transfer");
      const user = Store.current();
      const acct = Check.account(f.acct);
      const holder = f.holder.trim();
      if (!holder) throw Error("Enter the account holder name.");
      if (user.banks.some((b) => b.bank === f.bank && b.acct === acct)) throw Error("That account is already linked.");

      const bal = user.bankMem?.[f.bank + acct] ?? Config.linkedBankBalance;
      user.banks.push({ id: Random.ref(), bank: f.bank, acct, holder, bal });
      Store.save();
      Dom.toast(`${f.bank} linked. Balance: ${Fmt.money(bal)}.`);
      Router.render();
    },

    move(f, form) {
      Verify.assert("transfer");
      const bank = Store.current().banks.find((b) => b.id === form.dataset.id);
      if (!bank) throw Error("That account is no longer linked.");
      const bankId = bank.id;
      const amount = Check.amount(f.amt);
      const tag = Fmt.bankTag(bank.bank, bank.acct);
      const details = [["Bank", bank.bank], ["Account no.", bank.acct], ["Account name", bank.holder]];
      const finish = () => {
        Store.save();
        Router.render();
        Receipt.show(Store.current().tx[0]);
      };
      const cents = (n) => Math.round(n * 100);

      if (f.dir === "in") {
        if (cents(bank.bal) < cents(amount)) throw Error("Not enough funds in the bank account.");
      }
      const cashIn = f.dir === "in";
      TransactionOtp.request(() => Dom.confirm(
        {
          title: cashIn ? "Confirm cash in" : "Confirm cash out",
          message: `<span class="recip__amt">${cashIn ? "Add" : "Withdraw"} <b>${Fmt.money(amount)}</b> ${cashIn ? "from" : "to"} <b>${Fmt.esc(tag)}</b></span><span class="recip__warn">Linked account: ${Fmt.esc(bank.holder)}. Review the amount before continuing.</span>`,
          confirmText: cashIn ? "Cash in" : "Cash out",
        },
        () => {
          const currentBank = Store.current().banks.find((item) => item.id === bankId);
          if (!currentBank) throw Error("That account is no longer linked.");
          if (cashIn) {
            if (cents(currentBank.bal) < cents(amount)) throw Error("Not enough funds in the bank account.");
            Ledger.credit(Store.phone(), amount, { type: "bank-in", title: "Cash in from " + tag, details });
            currentBank.bal = (cents(currentBank.bal) - cents(amount)) / 100;
          } else {
            Ledger.debit(Store.phone(), amount, { type: "bank-out", title: "Cash out to " + tag, details });
            currentBank.bal = (cents(currentBank.bal) + cents(amount)) / 100;
          }
          finish();
        }
      ));
    },
  });

  Object.assign(Actions, {
    /** Home shortcuts open their matching panel directly. */
    openCashOut() {
      State.tab = "out";
      Router.go("transfer");
    },

    openCashIn() {
      State.tab = "in";
      Router.go("transfer");
    },

    openInternational() {
      State.tab = "intl";
      Router.go("transfer");
    },

    /** Remembers the balance so re-linking the same account restores it. */
    unlink({ id }) {
      const user = Store.current();
      const bank = user.banks.find((b) => b.id === id);
      if (!bank) return;
      (user.bankMem ??= {})[bank.bank + bank.acct] = bank.bal;
      user.banks = user.banks.filter((b) => b !== bank);
      Store.save();
      Router.render();
    },

    openBanks() {
      State.tab = "bank";
      Router.go("transfer");
    },
  });

  /** Live preview under the international form. */
  Live.intl = {
    input(event) {
      const form = event.target.form;
      const amount = parseFloat(form.amt.value);
      const preview = Dom.$("#prev");
      if (!(amount > 0)) {
        preview.textContent = "Enter an amount to preview.";
        return;
      }
      const { gross, fee, net } = Fx.quote(form.cur.value, amount);
      preview.textContent = `≈ ${Fmt.money(gross)} at ₱${Fx.rates[form.cur.value]} · fee ${Fmt.money(fee)} · you receive ${Fmt.money(net)}`;
    },
  };
})();
