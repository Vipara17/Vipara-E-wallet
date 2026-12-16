"use strict";

/** Choose to show your payment QR or scan someone else's QR on a mobile phone. */
Views.scan = () => UI.render("view-scan", {
  brand: Config.brand,
  receiveIcon: UI.icon("receive"),
  scanIcon: UI.icon("scan"),
  scannerDisabled: Device.isMobile() ? "" : "disabled",
  cancelButton: UI.cancelButton(),
});
