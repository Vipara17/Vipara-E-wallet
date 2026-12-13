"use strict";

/** Receipts: open one from any Activity row, or copy its details. */
(() => {
  const find = (id) => Store.current().tx.find((t) => t.id === id);

  Object.assign(Actions, {
    showReceipt({ id }) {
      const tx = find(id);
      if (tx) Receipt.show(tx);
    },

    copyReceipt({ id }) {
      const tx = find(id);
      if (!tx) return;
      navigator.clipboard?.writeText(Receipt.text(tx)).then(
        () => Dom.toast("Receipt details copied."),
        () => Dom.toast("Copy failed.", true)
      );
    },
  });
})();
