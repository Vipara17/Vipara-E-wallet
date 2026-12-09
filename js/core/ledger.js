"use strict";

/**
 * Balances and transactions. All money movement goes through here.
 * Amounts are pesos with at most 2 decimals. Every calculation is done in whole centavos
 * (integers) so floating-point drift can never change a balance.
 */
const Ledger = {
  /** Pesos → whole centavos. */
  cents: (pesos) => Math.round(pesos * 100),

  /** Throws unless `amount` is a positive, finite number of pesos with at most 2 decimals. */
  assertAmount(amount) {
    const exact = Number.isFinite(amount) && Math.abs(amount * 100 - Math.round(amount * 100)) < 1e-6;
    if (!exact || Ledger.cents(amount) <= 0) throw Error("Invalid amount.");
  },

  ensure(phone) {
    return (Store.data.users[phone] ??= { name: "", balance: 0, cards: [], banks: [], tx: [], req: [], stub: true });
  },

  /** Appends one entry (signed `amt`: negative = money out) and updates the balance in the same step. */
  post(phone, entry) {
    if (!Number.isFinite(entry.amt) || Ledger.cents(entry.amt) === 0) throw Error("Invalid amount.");
    const user = Ledger.ensure(phone);
    user.balance = (Ledger.cents(user.balance) + Ledger.cents(entry.amt)) / 100;
    user.tx.unshift({ id: Random.ref(), refNo: Random.digits(13), ts: Date.now(), status: "success", ...entry, bal: user.balance });
    Store.save();
  },

  spentToday(phone) {
    const today = new Date().toDateString();
    const cents = Ledger.ensure(phone)
      .tx.filter((t) => t.amt < 0 && new Date(t.ts).toDateString() === today)
      .reduce((sum, t) => sum - Ledger.cents(t.amt), 0);
    return cents / 100;
  },

  /** Throws if `phone` cannot spend `amount` right now (balance or daily limit). */
  check(phone, amount) {
    Ledger.assertAmount(amount);
    const user = Ledger.ensure(phone);
    const limit = user.limit || Config.dailyLimit;
    if (Ledger.cents(user.balance) < Ledger.cents(amount)) throw Error("Not enough balance. Use Cash In to add money first.");
    if (Ledger.cents(Ledger.spentToday(phone)) + Ledger.cents(amount) > Ledger.cents(limit)) {
      throw Error("This passes your daily limit of " + Fmt.money(limit) + ". You can change it in My Account.");
    }
  },

  debit(phone, amount, entry) {
    Ledger.check(phone, amount);
    Ledger.post(phone, { ...entry, amt: -amount });
  },

  credit(phone, amount, entry) {
    Ledger.assertAmount(amount);
    Ledger.post(phone, { ...entry, amt: amount });
  },

  /** Receipt rows for the other side of a transfer; the number is only repeated when a name is shown. */
  partyRows(role, name, phone) {
    const number = Fmt.phone(phone);
    return name === number ? [[role, number]] : [[role, name], ["Mobile number", number]];
  },

  /** Moves money from the signed-in user to another wallet. Everything is checked before anything is posted. */
  transfer(to, amount, note) {
    const from = Store.phone();
    if (to === from) throw Error("You can’t send money to yourself.");
    Ledger.check(from, amount);
    Ledger.ensure(to);
    const sender = Store.current().name;
    Ledger.debit(from, amount, {
      type: "send",
      title: "Sent to " + Store.label(to),
      note,
      details: Ledger.partyRows("Sent to", Store.label(to), to),
    });
    Ledger.credit(to, amount, {
      type: "receive",
      title: "Received from " + sender,
      note,
      details: Ledger.partyRows("Received from", sender, from),
    });
  },
};
