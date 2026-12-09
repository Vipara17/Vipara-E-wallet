"use strict";

/**
 * Cards are earned by verifying: none when Non-verified, a virtual Visa when Semi-verified, virtual + physical debit when Fully Verified.
 * Card holder names are not stored: they follow the account name.
 */
const Cards = {
  KINDS: ["physical", "virtual"],

  /** 16-digit Visa-style number that passes the Luhn check. */
  generateNumber() {
    const base = "4" + Random.digits(14);
    for (let check = 0; check < 10; check++) {
      if (Check.luhn(base + check)) return base + check;
    }
  },

  issue(kind) {
    const now = new Date();
    return {
      id: Random.ref(),
      kind,
      brand: "Visa",
      num: Cards.generateNumber(),
      cvv: Random.digits(3),
      exp: String(now.getMonth() + 1).padStart(2, "0") + "/" + String((now.getFullYear() + 4) % 100),
      frozen: false,
    };
  },

  /**
   * Which cards an account may hold. A new (Non-verified) account has none.
   * Semi-verified (Student ID) earns the virtual card; Fully Verified also earns the physical debit card.
   */
  allowed: (level) => ({ none: [], semi: ["virtual"], full: ["physical", "virtual"] })[level] || [],

  /** Makes `user.cards` match what the verification level allows: issues what was earned, never keeps what wasn't. */
  ensure(user) {
    const kinds = Cards.KINDS.filter((kind) => Cards.allowed(Verify.level(user)).includes(kind));
    const existing = Array.isArray(user.cards) ? user.cards : [];
    user.cards = kinds.map((kind) => existing.find((c) => c.kind === kind && c.num) || Cards.issue(kind));
  },

  /** "4111111111111111" → "4111 1111 1111 1111" */
  group: (num) => num.replace(/(\d{4})(?=\d)/g, "$1 "),

  mask: (num) => "**** **** **** " + num.slice(-4),
};
