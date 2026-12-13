"use strict";

(() => {
  const maximumPockets = 20;

  function pocketFor(user, id) {
    const pocket = SavingsInvest.pockets(user).find((item) => item.id === id);
    if (!pocket) throw Error("That savings pocket no longer exists.");
    return pocket;
  }

  function confirmMove({ title, amount, description, warning, confirmText, commit }) {
    TransactionOtp.request(() => Dom.confirm(
      {
        title,
        message:
          `<span class="recip__amt">${Fmt.esc(description)} <b>${Fmt.money(amount)}</b></span>` +
          `<span class="recip__warn">${Fmt.esc(warning)}</span>`,
        confirmText,
      },
      () => {
        commit();
        Router.render();
        Receipt.show(Store.current().tx[0]);
      }
    ));
  }

  Object.assign(Actions, {
    openSavings() {
      Router.go("savings");
    },

    openInvest() {
      Router.go("invest");
    },
  });

  Object.assign(Forms, {
    savingsCreate(fields) {
      Verify.assert("savings");
      const name = String(fields.name || "").trim().replace(/\s+/g, " ");
      if (!name) throw Error("Enter a name for your savings pocket.");
      if (name.length > 40) throw Error("Savings names must be 40 characters or fewer.");
      const user = Store.current();
      const pockets = SavingsInvest.pockets(user);
      if (pockets.length >= maximumPockets) throw Error("You can create up to 20 savings pockets.");
      if (pockets.some((pocket) => pocket.name.toLowerCase() === name.toLowerCase())) {
        throw Error("A savings pocket with that name already exists.");
      }

      pockets.push({ id: Random.ref(), name, balance: 0 });
      Store.save();
      Dom.toast("Savings pocket created.");
      Router.render();
    },

    savingsDeposit(fields, form) {
      Verify.assert("savings");
      const amount = Check.amount(fields.amt);
      Ledger.check(Store.phone(), amount);
      const pocketId = form.dataset.id;
      const pocket = pocketFor(Store.current(), pocketId);

      confirmMove({
        title: "Confirm savings deposit",
        amount,
        description: `Move from your wallet to “${pocket.name}”`,
        warning: "This demo deposit deducts the amount from your wallet and adds it to the savings pocket.",
        confirmText: "Add to savings",
        commit() {
          const currentPocket = pocketFor(Store.current(), pocketId);
          const currentCents = SavingsInvest.cents(currentPocket.balance);
          const nextCents = currentCents + Ledger.cents(amount);
          if (!Number.isSafeInteger(nextCents)) throw Error("That savings balance is too large.");

          Ledger.debit(Store.phone(), amount, {
            type: "savings-deposit",
            title: "Added to savings: " + currentPocket.name,
            details: [["Savings pocket", currentPocket.name]],
          });
          currentPocket.balance = nextCents / 100;
          Store.save();
        },
      });
    },

    savingsWithdraw(fields, form) {
      Verify.assert("savings");
      const amount = Check.amount(fields.amt);
      const pocketId = form.dataset.id;
      const pocket = pocketFor(Store.current(), pocketId);
      if (SavingsInvest.cents(pocket.balance) < Ledger.cents(amount)) {
        throw Error("That savings pocket does not have enough money.");
      }

      confirmMove({
        title: "Confirm savings withdrawal",
        amount,
        description: `Move from “${pocket.name}” to your wallet`,
        warning: "This demo withdrawal returns money from the savings pocket to your wallet.",
        confirmText: "Withdraw to wallet",
        commit() {
          const currentPocket = pocketFor(Store.current(), pocketId);
          const currentCents = SavingsInvest.cents(currentPocket.balance);
          const amountCents = Ledger.cents(amount);
          if (currentCents < amountCents) throw Error("That savings pocket no longer has enough money.");

          Ledger.credit(Store.phone(), amount, {
            type: "savings-withdrawal",
            title: "Withdrawn from savings: " + currentPocket.name,
            details: [["Savings pocket", currentPocket.name]],
          });
          currentPocket.balance = (currentCents - amountCents) / 100;
          Store.save();
        },
      });
    },

    investDeposit(fields) {
      Verify.assert("invest");
      const amount = Check.amount(fields.amt);
      Ledger.check(Store.phone(), amount);

      confirmMove({
        title: "Confirm investment deposit",
        amount,
        description: "Move from your wallet to Invest",
        warning: "This demo investment deposit is deducted from your wallet. The 4.50% p.a. return is simulated.",
        confirmText: "Invest cash",
        commit() {
          const account = SavingsInvest.accrue(Store.current());
          const nextPrincipalCents = SavingsInvest.cents(account.principal) + Ledger.cents(amount);
          if (!Number.isSafeInteger(nextPrincipalCents)) throw Error("That investment balance is too large.");

          Ledger.debit(Store.phone(), amount, {
            type: "invest-deposit",
            title: "Added to Invest",
            details: [["Investment account", "Vipara Invest"]],
          });
          account.principal = nextPrincipalCents / 100;
          account.lastAccruedAt = Date.now();
          Store.save();
        },
      });
    },

    investWithdraw(fields) {
      Verify.assert("invest");
      const amount = Check.amount(fields.amt);
      const account = SavingsInvest.accrue(Store.current());
      if (SavingsInvest.cents(SavingsInvest.value(account)) < Ledger.cents(amount)) {
        throw Error("Your Invest balance is not enough for this withdrawal.");
      }

      confirmMove({
        title: "Confirm investment withdrawal",
        amount,
        description: "Move from Invest to your wallet",
        warning: "This demo withdrawal returns invested funds and any accrued demo interest to your wallet.",
        confirmText: "Withdraw to wallet",
        commit() {
          const currentAccount = SavingsInvest.accrue(Store.current());
          const interestCents = SavingsInvest.cents(currentAccount.interest);
          const principalCents = SavingsInvest.cents(currentAccount.principal);
          const amountCents = Ledger.cents(amount);
          if (interestCents + principalCents < amountCents) {
            throw Error("Your Invest balance changed and is no longer enough for this withdrawal.");
          }

          Ledger.credit(Store.phone(), amount, {
            type: "invest-withdrawal",
            title: "Withdrawn from Invest",
            details: [["Investment account", "Vipara Invest"]],
          });
          const interestUsed = Math.min(interestCents, amountCents);
          currentAccount.interest = (interestCents - interestUsed) / 100;
          currentAccount.principal = (principalCents - amountCents + interestUsed) / 100;
          Store.save();
        },
      });
    },
  });
})();
