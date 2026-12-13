"use strict";

/** Standalone views for wallet transfers, international receipts and partner-bank accounts. */
(() => {
  const TITLES = Object.freeze({
    in: "Cash In",
    out: "Transfer",
    intl: "International",
    bank: "Partner Bank",
  });

  const amountField = (label = "Amount (₱)") =>
    UI.field(label, "amt", { type: "number", step: "0.01", min: "0.01", required: true, placeholder: "Enter amount" });

  const accountFields = (holderLabel, holderName) =>
    UI.select("Bank", "bank", UI.options(Catalog.banks)) +
    UI.field("Account number", "acct", {
      required: true, inputmode: "numeric", pattern: "\\d{8,16}", title: "8 to 16 digits", placeholder: "Enter account number",
    }) +
    UI.field(holderLabel, holderName, { required: true, placeholder: "Enter account name" });

  const balanceNote = () => {
    const user = Store.current();
    return UI.render("ui-transfer-balance", {
      balance: State.balanceHidden ? "₱ ******" : Fmt.money(user.balance),
      limit: Fmt.money(user.limit || Config.dailyLimit),
    });
  };

  const panels = {
    in: () => UI.render("view-transfer-in", {
      accountFields: accountFields("Account name", "name"),
      amountField: amountField("Amount to cash in (₱)"),
      cancelButton: UI.cancelButton(),
    }),
    out: () => UI.render("view-transfer-out", {
      balanceNote: balanceNote(),
      accountFields: accountFields("Account name", "name"),
      amountField: amountField("Amount to cash out (₱)"),
      cancelButton: UI.cancelButton(),
    }),
    intl: () => UI.render("view-transfer-intl", {
      currency: UI.select("Currency", "cur", UI.options(Object.keys(Fx.rates))),
      amount: UI.field("Amount sent", "amt", { type: "number", step: "0.01", min: "0.01", required: true, placeholder: "Enter amount" }),
      sender: UI.field("Sender name", "sender", { required: true, placeholder: "Enter sender name" }),
      cancelButton: UI.cancelButton(),
    }),
    bank: () => {
      const linkedAccounts = Store.current().banks.map((bank) => UI.render("ui-transfer-linked", {
        id: bank.id,
        bank: bank.bank,
        lastFour: bank.acct.slice(-4),
        holder: bank.holder,
        balance: Fmt.money(bank.bal),
        amountField: amountField(),
      })).join("");
      return UI.render("view-transfer-bank", {
        linkForm: UI.render("ui-transfer-link", {
          accountFields: accountFields("Account holder name", "holder"),
          cancelButton: UI.cancelButton(),
        }),
        linkedAccounts,
      });
    },
  };

  Views.transfer = () => UI.render("view-transfer", {
    title: TITLES[State.tab] || TITLES.out,
    panel: (panels[State.tab] || panels.out)(),
  });
})();
