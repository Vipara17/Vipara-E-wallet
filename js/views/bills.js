"use strict";

(() => {
  function summaryStep(data) {
    return UI.render("view-bills-summary", {
      biller: data.biller,
      amount: Fmt.money(data.amt),
      can: data.can,
      email: data.email ? ` · ${data.email}` : "",
      address: UI.addressFields(Store.current().addr),
      cancelButton: UI.cancelButton(),
    });
  }

  function detailsStep(data) {
    const note = Verify.level() === "semi"
      ? UI.inlineNote("Semi-verified: only mobile load can be paid. Verify with another valid ID to pay other bills.")
      : "";
    return UI.render("view-bills-details", {
      note,
      biller: UI.select("Biller", "biller", UI.optgroups(Verify.billers(), data.biller)),
      can: UI.field("Customer Account Number (CAN)", "can", {
        required: true, placeholder: "Enter CAN", pattern: "[A-Za-z0-9\\-]{6,20}",
        title: "6 to 20 letters, numbers or dashes", value: data.can || "",
      }),
      email: UI.field("Email address", "email", { type: "email", placeholder: "Enter Email Address (optional)", value: data.email || "" }),
      amount: UI.field("Amount (₱)", "amt", { type: "number", step: "0.01", min: "0.01", required: true, placeholder: "Enter amount", value: data.amt || "" }),
      cancelButton: UI.cancelButton(),
    });
  }

  Views.bills = () => State.bill.step === 2 ? summaryStep(State.bill.data) : detailsStep(State.bill.data);
})();
