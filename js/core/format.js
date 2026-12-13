"use strict";

/** Pure formatting helpers. Everything user-supplied goes through `Fmt.esc` before it reaches HTML. */
const Fmt = (() => {
  const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

  return {
    esc: (value) => String(value ?? "").replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]),

    money: (n) =>
      "₱" + Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),

    /** 639171234567 → "+63 917 123 4567" */
    phone: (p) => (p ? `+${p.slice(0, 2)} ${p.slice(2, 5)} ${p.slice(5, 8)} ${p.slice(8)}` : ""),

    /** 639171234567 → "09171234567" */
    localPhone: (p) => (p ? "0" + p.slice(2) : ""),

    dateTime: (ts) =>
      new Date(ts).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),

    /** Receipt stamp in the device's local time, e.g. "Dec 05, 2026 03:42:10 PM". */
    receiptTime(ts) {
      const d = new Date(ts);
      return (
        d.toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) + " " +
        d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", second: "2-digit" })
      );
    },

    monthYear: (ts) => new Date(ts).toLocaleDateString("en-PH", { year: "numeric", month: "long" }),

    initials: (name) =>
      String(name).split(" ").filter(Boolean).map((w) => w[0]).join("").slice(0, 2).toUpperCase(),

    /** First word of a name; accounts still named after their number ("+63 917 …") keep the whole number. */
    firstName: (name) => (String(name).startsWith("+") ? String(name) : String(name).split(" ")[0]),

    address: (a) => (a ? [a.street, a.city, a.province, a.region, a.zip].filter(Boolean).join(", ") : ""),

    bankTag: (bank, acct) => `${bank} **${acct.slice(-4)}`,
  };
})();
