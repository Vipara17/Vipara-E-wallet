"use strict";

/** Indicative foreign-exchange quotes for incoming international transfers. */
const Fx = {
  rates: Catalog.fxRates,

  /** 1% fee, min ₱50, max ₱1,500. */
  fee: (pesos) => Math.min(Math.max(pesos * 0.01, 50), 1500),

  quote(currency, amount) {
    const gross = amount * Fx.rates[currency];
    const fee = Fx.fee(gross);
    return { gross, fee, net: Math.max(gross - fee, 0) };
  },
};
