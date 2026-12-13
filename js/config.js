"use strict";

/* ------------------------------------------------------------------
   Application constants and static catalogs.
   Change values here instead of hunting through feature code.
------------------------------------------------------------------- */

const Config = Object.freeze({
  brand: "Vipara",

  // Legacy identifiers, kept so data and PINs saved by earlier versions still work.
  storageKey: "alon.v1",
  pinSalt: "jmb",

  ownerOpeningBalance: 50000,
  linkedBankBalance: 50000,
  dailyLimit: 200000,
  toastMs: 3800,

  limits: Object.freeze({
    transaction: 500000,
    bill: 100000,
    international: 1e7,
    minDaily: 1000,
  }),

  // The account holder. These details fill any blank profile fields at login (see Store.seedOwner).
  owner: Object.freeze({
    name: "Jorie Marc Bahag",
    phone: "639942343674",
    email: "Jorie1anhiko@gmail.com",
    birth: "2008-01-17",
    tier: "Creator",
    address: Object.freeze({
      region: "Region VII – Central Visayas",
      province: "Cebu",
      city: "City of Talisay",
      street: "Zone 6 Sitio Baybay, Dumlog",
      zip: "6045",
    }),
  }),

  pin: Object.freeze({ length: 6, maxFails: 3, lockMs: 5 * 60 * 1000 }),

  // One-time code shown on the login screen (demo: the "SMS" is displayed in the app).
  otp: Object.freeze({ length: 6, ttlMs: 5 * 60 * 1000, resendMs: 30 * 1000, maxTries: 5 }),

  // Account verification (demo): levels, which screens each level may open, review time and attempts.
  kyc: Object.freeze({
    titles: Object.freeze({ none: "Non-verified", semi: "Semi-verified", full: "Fully Verified!" }),
    access: Object.freeze({
      none: ["home", "receive", "activity", "account", "cards"],
      semi: ["home", "receive", "activity", "account", "cards", "send", "bills", "load"], // bills = mobile load only
    }),
    maxAttempts: 3,
    blockMs: 24 * 60 * 60 * 1000,
    reviewMs: [5 * 60 * 1000, 10 * 60 * 1000],
  }),

  qr: Object.freeze({ scheme: "vipara://pay", legacyScheme: "jmb://pay" }),

  // Loaded on demand, only on the screens that need them.
  libs: Object.freeze({
    qrcode: "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js",
    jsqr: "js/vendor/jsQR.js",
  }),
});

const Catalog = Object.freeze({
  banks: ["BDO Unibank", "BPI", "UnionBank", "Metrobank", "Landbank", "Security Bank", "RCBC", "PNB", "GCash", "GoTyme Bank"],
  billers: {
    "Electricity": ["Meralco", "Visayan Electric (VECO)", "Davao Light"],
    "Water": ["Manila Water", "Metro Cebu Water (MCWD)", "Maynilad"],
    "Internet": ["PLDT Home", "Converge", "Globe At Home"],
    "Mobile load": ["Globe", "Smart", "DITO"],
    "Government": ["SSS", "Pag-IBIG", "PhilHealth"],
  },
  fxRates: { USD: 58.2, EUR: 63.4, GBP: 74.1, SGD: 43.5, AUD: 37.9, AED: 15.85, SAR: 15.5, JPY: 0.385 },
  regions: [
    "NCR", "CAR", "Region I – Ilocos", "Region II – Cagayan Valley", "Region III – Central Luzon",
    "Region IV-A – CALABARZON", "MIMAROPA", "Region V – Bicol", "Region VI – Western Visayas",
    "Region VII – Central Visayas", "Region VIII – Eastern Visayas", "Region IX – Zamboanga Peninsula",
    "Region X – Northern Mindanao", "Region XI – Davao", "Region XII – SOCCSKSARGEN",
    "Region XIII – Caraga", "BARMM",
  ],
  // Valid IDs. A Student ID only gives Semi-verified; every other ID gives Fully Verified.
  ids: [
    { id: "student", label: "Student ID", note: "Valid if you are 16 years old or above", minAge: 16, level: "semi" },
    { id: "philsys", label: "PhilSys National ID", note: "Philippine Identification card", minAge: 16, level: "full" },
    { id: "passport", label: "Passport", note: "Philippine passport", minAge: 16, level: "full" },
    { id: "drivers", label: "Driver’s License", note: "LTO driver’s license", minAge: 16, level: "full" },
    { id: "umid", label: "UMID", note: "Unified Multi-Purpose ID", minAge: 16, level: "full" },
    { id: "prc", label: "PRC ID", note: "Professional Regulation Commission", minAge: 16, level: "full" },
    { id: "postal", label: "Postal ID", note: "PHLPost ID", minAge: 16, level: "full" },
    { id: "sss", label: "SSS ID", note: "Social Security System", minAge: 16, level: "full" },
  ],
  idleOptions: [[0, "Never"], [1, "After 1 minute"], [5, "After 5 minutes"], [15, "After 15 minutes"]],
});

/** App navigation entries; ids identify views or shortcut destinations. */
const NAV = Object.freeze([
  { id: "home", label: "Home", icon: "home" },
  { id: "send", label: "Send", icon: "send" },
  { id: "receive", label: "Receive", icon: "receive" },
  { id: "scan", label: "Scan", icon: "scan" },
  { id: "load", label: "Buy Load", icon: "phone" },
  { id: "bills", label: "Pay Bills", icon: "bills" },
  { id: "transfer", label: "Transfer", icon: "transfer" },
  { id: "international", label: "International", icon: "globe" },
  { id: "banks", label: "Partner Bank", icon: "bank" },
  { id: "savings", label: "Savings", icon: "savings" },
  { id: "invest", label: "Invest", icon: "invest" },
  { id: "cards", label: "Cards", icon: "cards" },
  { id: "activity", label: "Activity", icon: "activity" },
  { id: "account", label: "My Account", icon: "user" },
]);

/** Shortcut tiles on the Home screen. */
const QUICK_ACTIONS = Object.freeze([
  { id: "send", label: "Send", icon: "send" },
  { id: "openCashIn", label: "Cash In", icon: "receive", action: true },
  { id: "load", label: "Load", icon: "phone" },
  { id: "scan", label: "Scan", icon: "scan" },
  { id: "openCashOut", label: "Transfer", icon: "transfer", action: true },
  { id: "openBanks", label: "Partner Bank", icon: "bank", action: true },
  { id: "openSavings", label: "Savings", icon: "savings", action: true },
  { id: "openInvest", label: "Invest", icon: "invest", action: true },
  { id: "openInternational", label: "International", icon: "globe", action: true },
  { id: "bills", label: "Pay bills", icon: "bills" },
]);
