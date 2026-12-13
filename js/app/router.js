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
    const sidebarActions = { international: "openInternational", banks: "openBanks" };
    const sidebarItems = NAV.filter((item) =>
      !["send", "load", "scan", "bills", "transfer"].includes(item.id)
    );
    const navLinks = sidebarItems.map((item) => {
      const active = State.view === item.id ||
        (State.view === "transfer" &&
          ((item.id === "international" && State.tab === "intl") ||
            (item.id === "banks" && State.tab === "bank")));
      return UI.render("ui-nav-link", {
        activeClass: active ? " on" : "",
        id: item.id,
        action: sidebarActions[item.id] || "go",
        current: active ? 'aria-current="page"' : "",
        icon: UI.icon(item.icon),
        label: item.label,
      });
    }).join("");
    const mobileNavLinks = ["home", "cards", "scan", "activity", "account"]
      .map((id) => NAV.find((item) => item.id === id))
      .map((item) => {
        const active = State.view === item.id;
        return UI.render("ui-nav-link", {
          activeClass: active ? " on" : "",
          id: item.id,
          action: "go",
          current: active ? 'aria-current="page"' : "",
          icon: UI.icon(item.icon),
          label: item.id === "activity" ? "Recent Activity" : item.id === "scan" ? "Scan QR" : item.label,
        });
      })
      .join("");
    const view = (Views[State.view] || Views.home)();
    const isHome = State.view === "home";

    root.innerHTML = UI.render("ui-shell", {
      brand: Config.brand,
      sectionNav: navLinks,
      mobileNav: mobileNavLinks,
      topClass: isHome ? " top--home" : "",
      profileIcon: UI.icon("user"),
      homeNotification: isHome ? UI.render("ui-home-notification", { icon: UI.icon("bell") }) : "",
      view,
    });

    if (isHome) {
      const carousel = Dom.$(".home-load-ad-gallery");
      const compactDesktop = matchMedia("(orientation: landscape) and (min-width: 800px) and (min-height: 600px)").matches;
      const featured = compactDesktop
        ? carousel?.querySelector(".promo-ad")
        : carousel?.children[1];
      if (carousel && featured) {
        const carouselRect = carousel.getBoundingClientRect();
        const featuredRect = featured.getBoundingClientRect();
        carousel.scrollLeft = Math.max(
          0,
          featuredRect.left - carouselRect.left - (carousel.clientWidth - featuredRect.width) / 2
        );
      }
      const controls = carousel?.closest(".home-promo-panel")?.querySelectorAll(".home-load-ad-nav");
      controls?.forEach((control) => {
        control.addEventListener("click", () => {
          const slides = [...carousel.querySelectorAll(".promo-ad, .home-load-ad")];
          if (slides.length < 2) return;
          const viewportCenter = carousel.getBoundingClientRect().left + carousel.clientWidth / 2;
          const currentIndex = slides.reduce((closest, slide, index) => {
            const rect = slide.getBoundingClientRect();
            const bestRect = slides[closest].getBoundingClientRect();
            return Math.abs(rect.left + rect.width / 2 - viewportCenter) <
              Math.abs(bestRect.left + bestRect.width / 2 - viewportCenter)
              ? index
              : closest;
          }, 0);
          const direction = control.classList.contains("home-load-ad-nav--previous") ? -1 : 1;
          const nextIndex = (currentIndex + direction + slides.length) % slides.length;
          const targetRect = slides[nextIndex].getBoundingClientRect();
          const carouselRect = carousel.getBoundingClientRect();
          const left = carousel.scrollLeft + targetRect.left - carouselRect.left -
            (carousel.clientWidth - targetRect.width) / 2;
          carousel.scrollTo({ left, behavior: "smooth" });
        });
      });
    }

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
