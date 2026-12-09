"use strict";

/** Renders the login screen or the app shell + current view. */
let viparaScrollBound = false;
let initialLoaderDismissed = false;
const initialLoaderStartedAt = performance.now();

function dismissInitialLoader() {
  const loader = Dom.$("#app-loading");
  if (!loader || initialLoaderDismissed) return;
  initialLoaderDismissed = true;
  const remaining = Math.max(0, 650 - (performance.now() - initialLoaderStartedAt));
  window.setTimeout(() => {
    loader.classList.add("is-exiting");
    window.setTimeout(() => loader.remove(), 350);
  }, remaining);
}

const Router = {
  render() {
    const root = Dom.$("#app");
    const user = Store.current();

    if (!user) {
      document.body.classList.remove("account-screen", "home-screen", "section-screen");
      document.body.classList.add("auth-screen");
      root.innerHTML = Views.login();
      dismissInitialLoader();
      Auth.startTimer();
      root.querySelector("[autofocus]")?.focus();
      return;
    }

    document.body.classList.remove("auth-screen");
    document.body.classList.toggle("account-screen", State.view === "account");
    document.body.classList.toggle("home-screen", State.view === "home");
    document.body.classList.toggle(
      "section-screen",
      State.view !== "home" && State.view !== "account" && State.view !== "verify"
    );
    Auth.stopTimer();
    if (State.view === "verify") {
      root.innerHTML = Views.verify(); // the verification window has no sidebar or header
      dismissInitialLoader();
      Verify.afterRender();
      return;
    }
    const navLinks = NAV.map((item) => {
      const active = State.view === item.id;
      return UI.render("ui-nav-link", {
        activeClass: active ? " on" : "",
        id: item.id,
        current: active ? 'aria-current="page"' : "",
        icon: UI.icon(item.icon),
        label: item.label,
      });
    }).join("");
    const view = (Views[State.view] || Views.home)();
    const isHome = State.view === "home";

    root.innerHTML = UI.render("ui-shell", {
      brand: Config.brand,
      menuButton: UI.render("ui-menu-button"),
      navLinks,
      topClass: isHome ? " top--home" : "",
      headerContent: isHome ? "" : UI.render("ui-shell-header", {
        firstName: Fmt.firstName(user.name),
      }),
      profileIcon: UI.icon("user"),
      view,
    });

    dismissInitialLoader();
    if (State.view === "receive") QR.draw();

    const updateRail = () => { const rail=Dom.$(".scroll-rail"); if(!rail) return; const max=document.documentElement.scrollHeight-innerHeight; const pct=max>0?(scrollY/max)*100:0; rail.style.setProperty("--scroll-progress",pct+"%"); rail.classList.toggle("scrolled",scrollY>18); };
    updateRail();
    if (!viparaScrollBound) { addEventListener("scroll", updateRail, { passive:true }); viparaScrollBound=true; }
  },

  go(view, remember = true) {
    if (Verify.gate(view)) return; // locked for this verification level
    if (State.view === "verify") {
      Verify.stopCamera();
      State.resetKyc();
    }
    QR.stopScan();
    State.revealedCards.clear(); // card numbers never stay revealed after leaving a screen
    if (remember && State.view !== view) State.viewHistory.push(State.view);
    State.view = view;
    Router.render();
    scrollTo(0, 0);
  },

  back() {
    const previous = State.viewHistory.pop();
    if (!previous) return Router.go("home", false);
    if (Verify.gate(previous)) {
      State.viewHistory.push(previous);
      return;
    }
    Router.go(previous, false);
  },
};
