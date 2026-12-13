"use strict";

/** Thin DOM helpers: query, toast, modal dialog and on-demand script loading. */
const Dom = {
  toastTimer: null,
  scripts: {},

  $: (selector) => document.querySelector(selector),

  toast(message, isError = false) {
    const el = Dom.$("#toast");
    el.textContent = message;
    el.classList.toggle("is-error", isError);
    el.classList.add("is-visible");
    clearTimeout(Dom.toastTimer);
    Dom.toastTimer = setTimeout(() => el.classList.remove("is-visible"), Config.toastMs);
  },

  /** Opens the shared modal with `html` plus a Close button. */
  dialog(html, closeText = "Close", className = "") {
    const d = Dom.$("#dlg");
    d.className = className;
    d.innerHTML = html + `<button class="btn sec mt" data-a="close">${Fmt.esc(closeText)}</button>`;
    if (d.open) d.close();
    d.showModal();
  },

  closeDialog() {
    const d = Dom.$("#dlg");
    if (d.open) d.close();
  },

  isDialogOpen: () => Dom.$("#dlg").open,

  /** Confirmation modal. `message` is trusted HTML (escape user data before passing it in). */
  confirm({ title, message, confirmText, cancelText = "Cancel", danger = false }, onConfirm) {
    Dom.dialog(
      `<h3>${Fmt.esc(title)}</h3><p>${message}</p>` +
        `<button class="btn${danger ? " bad" : ""}" id="dlg-confirm">${Fmt.esc(confirmText)}</button>`,
      cancelText
    );
    Dom.$("#dlg-confirm").addEventListener(
      "click",
      () => {
        Dom.closeDialog();
        try {
          onConfirm();
        } catch (error) {
          Dom.toast(error.message, true);
        }
      },
      { once: true }
    );
  },

  /** Loads a script once; later calls reuse the same promise. */
  loadScript(src) {
    if (!Dom.scripts[src]) {
      Dom.scripts[src] = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = src;
        script.onload = resolve;
        script.onerror = () => {
          delete Dom.scripts[src];
          reject(new Error("Could not load " + src));
        };
        document.head.append(script);
      });
    }
    return Dom.scripts[src];
  },
};
