"use strict";

/** Persistence (localStorage) plus lookups for the signed-in user. */
const Store = {
  data: { users: {}, me: null },

  load() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(Config.storageKey));
    } catch (e) {
      /* corrupt or blocked storage: start fresh */
    }
    Store.data = { users: {}, me: null, registered: {}, ...saved };
    Store.data.registered ||= {};
    Object.entries(Store.data.users).forEach(([phone, user]) => {
      if (user.stub) return;
      Store.seedOwner(phone, user);
      Cards.ensure(user); // cards follow the verification level, so this runs after the owner is seeded
      if (user.pin) Store.data.registered[phone] ||= user.since || Date.now(); // accounts from older versions
    });
  },

  save() {
    try {
      localStorage.setItem(Config.storageKey, JSON.stringify(Store.data));
    } catch (e) {
      /* storage full or unavailable: keep working in memory */
    }
  },

  /** The owner's saved details (Config.owner) fill any blank profile fields. */
  seedOwner(phone, user) {
    if (phone !== Config.owner.phone) return;
    const { email, birth, address, tier } = Config.owner;
    user.tier ||= tier;
    user.kyc ||= { level: "full", fails: 0, blockedUntil: 0, pending: null };
    user.email ||= email;
    user.birth ||= birth;
    user.addr ||= { ...address };
  },

  wipe() {
    Store.data = { users: {}, me: null, registered: {} };
    Store.save();
  },

  /** Every number that has finished creating an account is recorded here. The owner's number is always known. */
  isRegistered: (phone) => phone === Config.owner.phone || !!Store.data.registered?.[phone],

  register(phone) {
    Store.data.registered ||= {};
    Store.data.registered[phone] ||= Date.now();
  },

  /** Phone number (account id) of the signed-in user, or null. */
  phone: () => Store.data.me,

  current: () => Store.data.users[Store.data.me],

  /** Display name for any account id, falling back to the formatted number. */
  label: (phone) => Store.data.users[phone]?.name || Fmt.phone(phone),

  /** Last number used to log in (pre-fills the login form). */
  lastPhone: () => Fmt.localPhone(Store.data.last || Config.owner.phone),
};
