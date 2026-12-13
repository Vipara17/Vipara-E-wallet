"use strict";

Views.receive = () => UI.render("view-receive", {
  name: Store.current().name,
  phone: Fmt.phone(Store.phone()),
  fixedAmount: UI.field("Fixed amount (optional)", "qa", {
    type: "number", step: "0.01", min: "0", "data-live": "qr", value: State.qrAmount,
  }),
  copyIcon: UI.icon("copy"),
  from: UI.field("From (mobile number)", "to", { inputmode: "tel", required: true }),
  amount: UI.field("Amount (₱)", "amt", { type: "number", step: "0.01", min: "0.01", required: true }),
  note: UI.field("Note", "note", { maxlength: 60 }),
  cancelButton: UI.cancelButton(),
});
