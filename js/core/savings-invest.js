"use strict";

const SavingsInvest = Object.freeze({
  annualRate: 0.045,
  dayMs: 24 * 60 * 60 * 1000,

  cents(value) {
    const amount = Number(value);
    const cents = Math.round(amount * 100);
    if (!Number.isFinite(amount) || amount < 0 || !Number.isSafeInteger(cents)) {
      throw Error("Savings or investment balance data is invalid.");
    }
    return cents;
  },

  pockets(user) {
    if (user.savingsPockets == null) user.savingsPockets = [];
    if (!Array.isArray(user.savingsPockets)) throw Error("Savings account data is invalid.");
    user.savingsPockets.forEach((pocket) => {
      if (!pocket || typeof pocket.id !== "string" || typeof pocket.name !== "string") {
        throw Error("Savings account data is invalid.");
      }
      SavingsInvest.cents(pocket.balance);
    });
    return user.savingsPockets;
  },

  investment(user) {
    user.investmentAccount ||= { principal: 0, interest: 0, lastAccruedAt: Date.now() };
    const account = user.investmentAccount;
    SavingsInvest.cents(account.principal);
    SavingsInvest.cents(account.interest);
    if (!Number.isFinite(account.lastAccruedAt)) throw Error("Investment accrual data is invalid.");
    return account;
  },

  value(account) {
    const total = SavingsInvest.cents(account.principal) + SavingsInvest.cents(account.interest);
    if (!Number.isSafeInteger(total)) throw Error("Investment balance is too large to calculate.");
    return total / 100;
  },

  accrue(user, now = Date.now()) {
    const account = SavingsInvest.investment(user);
    if (!Number.isFinite(now) || account.lastAccruedAt > now) {
      throw Error("Investment accrual date is invalid.");
    }
    const days = Math.floor((now - account.lastAccruedAt) / SavingsInvest.dayMs);
    if (days < 1) return account;

    const principal = SavingsInvest.cents(account.principal) / 100;
    const interest = Number(account.interest);
    const startingValue = principal + interest;
    const updatedValue = startingValue * Math.pow(1 + SavingsInvest.annualRate / 365, days);
    if (!Number.isFinite(updatedValue) || !Number.isSafeInteger(Math.round(updatedValue * 100)) || updatedValue < startingValue) {
      throw Error("Investment interest could not be calculated.");
    }

    account.interest = Number((interest + updatedValue - startingValue).toFixed(8));
    account.lastAccruedAt += days * SavingsInvest.dayMs;
    Store.save();
    return account;
  },
});
