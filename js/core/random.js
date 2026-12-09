"use strict";

/** Random helpers backed by the Web Crypto API. */
const Random = {
  int(max) {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] % max;
  },

  digits(length) {
    return Array.from({ length }, () => Random.int(10)).join("");
  },

  /** 8-character reference / id, e.g. "K7M2QX9A". */
  ref() {
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    return Array.from({ length: 8 }, () => alphabet[Random.int(alphabet.length)]).join("");
  },
};
