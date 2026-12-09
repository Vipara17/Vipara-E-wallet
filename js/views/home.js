"use strict";

(() => {
  Views.home = () => {
    const user = Store.current();
    const hidden = State.balanceHidden;
    const requests = user.req.length
      ? UI.render("ui-home-requests", { rows: user.req.map(UI.requestRow).join("") })
      : "";
    const activity = user.tx.slice(0, 5).map(UI.txRow).join("") || UI.render("ui-home-activity");
    return UI.render("view-home", {
      brand: UI.homeBrand(user),
      cardStack: UI.homeCardStack(user),
      balance: hidden ? "₱ ******" : Fmt.money(user.balance),
      phone: Fmt.phone(Store.phone()),
      balanceIcon: UI.icon(hidden ? "eye" : "eyeOff"),
      balanceToggle: hidden ? "Show balance" : "Hide balance",
      tiles: QUICK_ACTIONS.map(UI.homeTile).join(""),
      verificationBanner: Verify.banner(user),
      requests,
      activity,
      promo: UI.render("ui-home-promo"),
      gallery: UI.render("ui-home-load-gallery"),
    });
  };
})();
