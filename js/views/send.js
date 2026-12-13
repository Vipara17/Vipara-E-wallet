"use strict";

Views.send = () => {
  const prefill = State.takePrefill();
  return UI.render("view-send", {
    recipient: UI.field("Recipient mobile number", "to", {
        inputmode: "tel", required: true, placeholder: "0917 123 4567", value: prefill.to ? Fmt.localPhone(prefill.to) : "",
      }),
    amount: UI.field("Amount (₱)", "amt", { type: "number", step: "0.01", min: "0.01", required: true, value: prefill.amt || "" }),
    note: UI.field("Note (optional)", "note", { maxlength: 60 }),
    cancelButton: UI.cancelButton(),
  });
};
