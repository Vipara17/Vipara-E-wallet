"use strict";

/**
 * Event delegation: one listener per event type dispatches to the registries,
 * so views can be re-rendered freely without re-binding handlers.
 */
(() => {
  /** Runs a handler and shows any thrown message as an error toast. */
  const run = (fn) => {
    try {
      fn();
      return true;
    } catch (error) {
      Dom.toast(error.message, true);
      return false;
    }
  };

  document.addEventListener("click", (event) => {
    const el = event.target.closest("[data-a]");
    if (!el) return;
    event.preventDefault();
    run(() => Actions[el.dataset.a]?.(el.dataset, el));
  });

  document.addEventListener("submit", (event) => {
    const form = event.target.closest("[data-f]");
    if (!form) return;
    event.preventDefault();
    // Double-submit guard: a second submit of the same form within a moment (double tap, Enter + click) is ignored.
    // A failed validation releases the form straight away so the user can correct it and try again.
    if (form.dataset.busy) return;
    form.dataset.busy = "1";
    setTimeout(() => delete form.dataset.busy, 700);
    const values = Object.fromEntries(new FormData(form, event.submitter));
    if (!run(() => Forms[form.dataset.f]?.(values, form))) delete form.dataset.busy;
  });

  // Elements acting as buttons (role="button") respond to Enter and Space like a real button.
  document.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && event.target.matches?.('[role="button"][data-a]')) {
      event.preventDefault();
      event.target.click();
    }
  });

  // Field-level hooks: <… data-live="name"> routes input / change / keydown to Live[name].
  ["input", "change", "keydown"].forEach((type) =>
    document.addEventListener(type, (event) => {
      const key = event.target.closest?.("[data-live]")?.dataset.live;
      if (key) run(() => Live[key]?.[type]?.(event));
    })
  );

  // Another tab changed the saved data: reload it, unless the user is mid-dialog or mid-login.
  addEventListener("storage", (event) => {
    if (event.key === Config.storageKey && !Dom.isDialogOpen() && !State.auth) {
      Store.load();
      Router.render();
    }
  });

  // Escape closes the section menu.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") Actions.closeMenu();
  });

  // Any activity postpones the inactivity log-out.
  ["click", "keydown", "input", "touchstart"].forEach((type) =>
    document.addEventListener(type, () => Session.resetIdle(), { passive: true })
  );
})();
