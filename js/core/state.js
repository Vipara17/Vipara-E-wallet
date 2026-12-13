"use strict";

/** Transient, in-memory UI state. Nothing here is persisted. */
const State = {
  view: "home",
  viewHistory: [],
  tab: "out",             // Active standalone transfer section (in | out | intl | bank)
  activity: History.defaults(), // Activity screen: search text, filters, page
  qrAmount: "",
  loadDraft: null,
  balanceHidden: true,   // balance and card numbers stay masked until "Show details"
  revealedCards: new Set(),
  frontCard: "physical", // card in front of the Home stack
  prefill: {},           // values handed from a scanned QR to the Send form
  bill: { step: 1, data: {} },
  login: { mode: "entry", digits: "" }, // login screen: entry | signup | choose | mpin | fingerprint | profile | create
  auth: null,            // pending OTP login: { phone, code, expires, resendAt, tries }
  kyc: { step: "phone", live: "ready", phoneOk: false, otp: null, light: true, camError: "", faceOk: false, fail: null }, // verification window
  stream: null,          // camera stream while scanning
  raf: 0,

  resetLogin() {
    this.login = { mode: "entry", digits: "" };
  },

  /** Verification window: 1 number check (OTP) → 2 live face → 3 valid ID. */
  resetKyc() {
    this.kyc = { step: "phone", live: "ready", phoneOk: false, otp: null, light: true, camError: "", faceOk: false, fail: null };
  },

  resetBill() {
    this.bill = { step: 1, data: {} };
  },

  takePrefill() {
    const prefill = this.prefill;
    this.prefill = {};
    return prefill;
  },

  /** Back to a clean slate (used on logout / erase). */
  reset() {
    this.view = "home";
    this.viewHistory = [];
    this.tab = "out";
    this.activity = History.defaults();
    this.qrAmount = "";
    this.loadDraft = null;
    this.prefill = {};
    this.balanceHidden = true;
    this.revealedCards.clear();
    this.frontCard = "physical";
    this.resetLogin();
    this.resetBill();
    this.resetKyc();
  },
};
