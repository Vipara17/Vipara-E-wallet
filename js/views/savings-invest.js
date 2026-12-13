"use strict";

(() => {
  const amountField = (label) => UI.field(label, "amt", {
    type: "number",
    min: "0.01",
    max: Config.limits.transaction,
    step: "0.01",
    required: true,
    placeholder: "Enter amount",
  });

  Views.savings = () => {
    const user = Store.current();
    const pockets = SavingsInvest.pockets(user);
    return UI.render("view-savings", {
      walletBalance: State.balanceHidden ? "₱ ******" : Fmt.money(user.balance),
      balanceToggle: State.balanceHidden ? "Show balance" : "Hide balance",
      nameField: UI.field("Savings name", "name", {
        required: true,
        maxlength: 40,
        placeholder: "e.g. New phone",
      }),
      pockets: pockets.length
        ? pockets.map((pocket) => UI.render("ui-savings-pocket", {
          id: pocket.id,
          name: pocket.name,
          balance: Fmt.money(pocket.balance),
          depositField: amountField("Add cash (₱)"),
          withdrawField: amountField("Withdraw (₱)"),
        })).join("")
        : UI.render("ui-savings-empty"),
    });
  };

  Views.invest = () => {
    const user = Store.current();
    const account = SavingsInvest.accrue(user);
    return UI.render("view-invest", {
      walletBalance: State.balanceHidden ? "₱ ******" : Fmt.money(user.balance),
      balanceToggle: State.balanceHidden ? "Show balance" : "Hide balance",
      principal: Fmt.money(account.principal),
      interest: Fmt.money(account.interest),
      value: Fmt.money(SavingsInvest.value(account)),
      rate: (SavingsInvest.annualRate * 100).toFixed(2),
      depositField: amountField("Amount to invest (₱)"),
      withdrawField: amountField("Amount to withdraw (₱)"),
    });
  };
})();
