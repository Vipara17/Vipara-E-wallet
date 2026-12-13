"use strict";

/**
 * Transaction history queries: type filter, date range, text search and pagination.
 * Pure logic (no DOM), so the Activity screen and the tests share the same code.
 */
const History = {
  perPage: 8,

  /** Filter choices shown on the Activity screen: id → [label, ledger types it covers]. */
  types: {
    all: ["All types", null],
    cashin: ["Cash In", ["bank-in", "intl"]],
    cashout: ["Cash Out", ["bank-out"]],
    send: ["Sent", ["send"]],
    receive: ["Received", ["receive"]],
    bill: ["Bills", ["bill"]],
    savings: ["Savings", ["savings-deposit", "savings-withdrawal"]],
    invest: ["Invest", ["invest-deposit", "invest-withdrawal"]],
  },

  ranges: { all: "Any date", today: "Today", 7: "Last 7 days", 30: "Last 30 days" },

  defaults: () => ({ q: "", type: "all", range: "all", page: 1 }),

  /** Lower-case text a search is matched against: title, note, reference, amount and receipt rows. */
  haystack: (tx) =>
    [tx.title, tx.note, tx.refNo, tx.id, Math.abs(tx.amt).toFixed(2), ...(tx.details || []).map((row) => row[1])]
      .filter(Boolean)
      .join(" ")
      .toLowerCase(),

  matches(tx, { q, type, range }, now = Date.now()) {
    const types = History.types[type]?.[1];
    if (types && !types.includes(tx.type)) return false;
    if (range !== "all") {
      const start = new Date(now);
      start.setHours(0, 0, 0, 0);
      if (range !== "today") start.setDate(start.getDate() - (Number(range) - 1));
      if (tx.ts < start.getTime()) return false;
    }
    const words = String(q || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
    return words.every((word) => History.haystack(tx).includes(word));
  },

  /** Returns { items, total, page, pages, from, to } for the requested page (clamped to a valid one). */
  query(list, filters, now = Date.now()) {
    const found = list.filter((tx) => History.matches(tx, filters, now));
    const pages = Math.max(1, Math.ceil(found.length / History.perPage));
    const page = Math.min(Math.max(1, Number(filters.page) || 1), pages);
    const start = (page - 1) * History.perPage;
    const items = found.slice(start, start + History.perPage);
    return { items, total: found.length, page, pages, from: found.length ? start + 1 : 0, to: start + items.length };
  },
};
