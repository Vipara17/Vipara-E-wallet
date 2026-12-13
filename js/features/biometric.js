"use strict";

/**
 * Fingerprint login. Uses the device's own sensor through WebAuthn (Touch ID, Android fingerprint, Windows Hello).
 * Where the browser can't reach a sensor, a short simulated scan keeps the flow working.
 * Demo app: there is no server, so the credential is only checked on this device.
 */
const Biometric = {
  real: false, // true when the device offers a built-in authenticator

  async detect() {
    try {
      Biometric.real = !!window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
    } catch (e) {
      Biometric.real = false;
    }
  },

  encode: (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))),
  decode: (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0)),

  /** Registers the device's fingerprint for `user` (stores `user.bio`; the caller saves). */
  async enroll(user, phone) {
    if (!Biometric.real) {
      user.bio = { demo: true };
      return;
    }
    try {
      const credential = await navigator.credentials.create({
        publicKey: {
          challenge: crypto.getRandomValues(new Uint8Array(32)),
          rp: { name: Config.brand },
          user: { id: new TextEncoder().encode(phone), name: phone, displayName: user.name },
          pubKeyCredParams: [{ type: "public-key", alg: -7 }, { type: "public-key", alg: -257 }],
          authenticatorSelection: { authenticatorAttachment: "platform", userVerification: "required" },
          timeout: 60000,
        },
      });
      user.bio = { id: Biometric.encode(credential.rawId) };
    } catch (error) {
      if (error.name === "SecurityError") {
        user.bio = { demo: true }; // embedded page: the browser blocks WebAuthn
        return;
      }
      throw Error("Fingerprint setup was cancelled.");
    }
  },

  /** Resolves when the fingerprint is accepted, rejects otherwise. */
  async authenticate(user) {
    if (user.bio?.id) {
      try {
        await navigator.credentials.get({
          publicKey: {
            challenge: crypto.getRandomValues(new Uint8Array(32)),
            allowCredentials: [{ type: "public-key", id: Biometric.decode(user.bio.id), transports: ["internal"] }],
            userVerification: "required",
            timeout: 60000,
          },
        });
      } catch (e) {
        throw Error("Fingerprint not recognised. Try again or use your MPIN.");
      }
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 1200)); // simulated sensor
  },

  /** Asks right after the MPIN is created. */
  offer(phone) {
    if (!Device.isMobile()) return;
    Dom.confirm(
      {
        title: "Enable fingerprint login?",
        message: "Log in faster with your fingerprint. You can change this later in My Account.",
        confirmText: "Enable",
        cancelText: "Not now",
      },
      () => {
        const user = Store.data.users[phone];
        Biometric.enroll(user, phone).then(
          () => {
            Store.save();
            Dom.toast("Fingerprint login turned on.");
            Router.render();
          },
          (error) => Dom.toast(error.message, true)
        );
      }
    );
  },
};
