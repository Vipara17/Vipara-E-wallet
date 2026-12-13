"use strict";

/** Scan QR: the camera is the only way in. */
Views.scan = () => UI.render("view-scan", {
  brand: Config.brand,
  scanIcon: UI.icon("scan"),
  cancelButton: UI.cancelButton(),
});
