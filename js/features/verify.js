"use strict";

/**
 * Account verification (KYC) and the access rules that follow from it.
 * Levels: none (Non-verified) → semi (Student ID) → full (any other valid ID).
 * Steps: 1 number check (OTP) → 2 live face (needs a real camera) → 3 valid ID.
 * Demo app: the live photo and the ID photo are never uploaded or saved, and the face match is simulated;
 * the name, birth date and age on the ID are really compared with the account.
 */
const Verify = {
  stream: null, // camera while the face check runs
  token: 0, // bumped whenever the camera is stopped, so a late permission answer can tell it is out of date
  seq: null, // timer of the face-check instructions

  /* ---------- levels and access ---------- */

  of: (user) => (user.kyc ||= { level: "none", fails: 0, blockedUntil: 0, pending: null }),
  level: (user = Store.current()) => (user ? Verify.of(user).level : "none"),
  title: (level) => Config.kyc.titles[level],
  idDef: (id) => Catalog.ids.find((i) => i.id === id),

  /** Billers this account may pay: Semi-verified accounts get mobile load only. */
  billers: () => (Verify.level() === "semi" ? { "Mobile load": Catalog.billers["Mobile load"] } : Catalog.billers),

  allowed: (view, level = Verify.level()) => level === "full" || Config.kyc.access[level].includes(view),

  /** Throws a user-facing error when the account may not use `view` (for forms and actions). */
  assert(view) {
    if (!Verify.allowed(view)) {
      throw Error(Verify.level() === "none" ? "Verify your account to use this." : "Verify with another valid ID (not a Student ID) to use this.");
    }
  },

  /** Called before opening a screen. Returns true (and explains why) when the screen is locked. */
  gate(view) {
    if (!Store.current() || Verify.allowed(view)) return false;
    const none = Verify.level() === "none";
    const name = NAV.find((n) => n.id === view)?.label || "This feature";
    Dom.dialog(
      `<h3>${name} is locked</h3>
       <p>${none ? "Your account is Non-verified. Verify it to unlock sending money and mobile load." : "Your account is Semi-verified (Student ID): only sending money and mobile load work. Verify with another valid ID to become Fully Verified and unlock everything."}</p>
       <button class="btn" data-a="startVerify">${none ? "Verify my account" : "Verify with another ID"}</button>`,
      "Not now"
    );
    return true;
  },

  /** Home banner for accounts that are not Fully Verified yet. */
  banner(user) {
    const k = Verify.of(user);
    if (k.level === "full") return "";
    const [text, button] = k.pending
      ? ["Your verification is under review.", "View status"]
      : k.level === "semi"
        ? ["Semi-verified: only sending money and mobile load work. Verify with another ID to unlock everything.", "Verify more"]
        : ["Non-verified: verify your account to send money, pay mobile load and get your cards.", "Verify now"];
    return UI.render("ui-verify-banner", {
      shieldIcon: UI.icon("shield"),
      message: text,
      action: button,
    });
  },

  /** Right after sign-up: ask whether to verify now. Returns true when the question was shown. */
  offer() {
    if (Verify.level() !== "none") return false;
    Dom.dialog(
      `<h3>Verify your account?</h3>
       <p>Verified accounts can send money and pay mobile load, and earn their cards. It takes a code to confirm your number, a live photo and a valid ID, then about 5 to 10 minutes of review. You can also do it later in My Account.</p>
       <button class="btn" data-a="startVerify">Verify now</button>`,
      "Maybe later"
    );
    return true;
  },

  /* ---------- time and age ---------- */

  /** Milliseconds left before a new application is allowed (0 when not blocked). Clears an expired block. */
  blockedMs(user) {
    const k = Verify.of(user);
    if (k.blockedUntil && Date.now() >= k.blockedUntil) {
      k.blockedUntil = 0;
      k.fails = 0;
      Store.save();
    }
    return Math.max(0, k.blockedUntil - Date.now());
  },

  waitText(ms) {
    const minutes = Math.ceil(ms / 60000);
    return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes} min`;
  },

  age(birth) {
    const born = new Date(birth);
    if (isNaN(born)) return 0;
    const now = new Date();
    let years = now.getFullYear() - born.getFullYear();
    if (now.getMonth() < born.getMonth() || (now.getMonth() === born.getMonth() && now.getDate() < born.getDate())) years--;
    return years;
  },

  /** Same person if every word of the shorter name appears in the longer one (order and middle names don't matter). */
  sameName(a, b) {
    const words = (s) => String(s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean);
    const [x, y] = [words(a), words(b)].sort((p, q) => p.length - q.length);
    return x.length >= 2 && x.every((w) => y.includes(w));
  },

  /* ---------- the verification window ---------- */

  /** Opens the verification window (or explains why it can't be opened). */
  open() {
    Dom.closeDialog();
    const user = Store.current();
    const k = Verify.of(user);
    if (k.level === "full") return Dom.toast("Your account is already Fully Verified!");
    if (!k.pending) {
      const wait = Verify.blockedMs(user);
      if (wait) {
        return Dom.dialog(`<h3>Please come back later</h3><p>You used all ${Config.kyc.maxAttempts} attempts. Come back in ${Verify.waitText(wait)} (24 hours after the last attempt) to apply again.</p>`, "OK");
      }
      if (!user.birth) {
        Dom.toast("Add your date of birth in My Account first.", true);
        return Router.go("account");
      }
      State.resetKyc();
      Verify.issueOtp(); // the first step confirms the number with a code
    }
    State.view = "verify";
    Router.render();
    scrollTo(0, 0);
  },

  stopCamera() {
    Verify.token++;
    clearInterval(Verify.seq);
    Verify.seq = null;
    Verify.dark = false;
    document.body.classList.remove("fill-light");
    Verify.stream?.getTracks().forEach((track) => track.stop());
    Verify.stream = null;
  },

  /** Runs after the verification window is drawn: reconnects the camera and continues the active step. */
  afterRender() {
    const k = State.kyc;
    const video = Dom.$("#kyc-video");
    if (video && Verify.stream) {
      video.srcObject = Verify.stream;
      video.play?.().catch(() => {});
    }
    if (k.step === "phone") Dom.$(".otp__box")?.focus();
    if (k.step === "face" && k.live === "running") Verify.applyLight();
    if (k.step === "face" && k.live === "running" && !Verify.seq) Verify.runFaceCheck();
    if (k.step === "review") Verify.paintReview();
  },

  /* ---------- step 1: confirm the number with a code ---------- */

  /** Issues the code for this window. Demo app: the "text message" is shown on screen. */
  issueOtp() {
    State.kyc.otp = {
      code: Random.digits(Config.otp.length),
      expires: Date.now() + Config.otp.ttlMs,
      resendAt: Date.now() + Config.otp.resendMs,
      tries: 0,
    };
  },

  resendOtp() {
    const otp = State.kyc.otp;
    if (otp && Date.now() < otp.resendAt) throw Error("Please wait a moment before requesting another code.");
    Verify.issueOtp();
    Router.render();
    Dom.toast("A new code was sent.");
  },

  checkOtp(code) {
    const otp = State.kyc.otp;
    if (!otp) throw Error("Request a new code.");
    if (!new RegExp(`^\\d{${Config.otp.length}}$`).test(code)) throw Error(`Enter the ${Config.otp.length}-digit code.`);
    if (Date.now() > otp.expires) throw Error("That code has expired. Request a new one.");
    if (code !== otp.code) {
      otp.tries++;
      if (otp.tries >= Config.otp.maxTries) {
        Verify.issueOtp();
        Router.render();
        throw Error("Too many incorrect codes. We sent a new one.");
      }
      throw Error("Incorrect code. Attempts left: " + (Config.otp.maxTries - otp.tries));
    }
    Object.assign(State.kyc, { phoneOk: true, otp: null, step: "face" });
    Router.render();
  },

  /* ---------- step 2: live face check (a camera is required) ---------- */

  FACE_STEPS: [
    { text: "Hold still and look at the camera", color: "green", ms: 3000 },
    { text: "Slowly turn your head to the left", color: "blue", ms: 3500 },
    { text: "Now slowly turn to the right", color: "red", ms: 3500 },
    { text: "Hold still again", color: "green", ms: 3000 },
  ],

  /** Phones always have a camera; a computer needs one too (a laptop camera counts). Throws a user-facing message if not. */
  async requireCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw Error(Device.isMobile() ? "This browser can’t open the camera. Try another browser on your phone." : "This computer can’t open a camera. Open Vipara Wallet on your mobile phone to verify.");
    }
    if (!Device.isMobile()) {
      const devices = (await navigator.mediaDevices.enumerateDevices?.().catch(() => null)) || [];
      if (devices.length && !devices.some((d) => d.kind === "videoinput")) {
        throw Error("This computer has no camera. Open Vipara Wallet on your mobile phone (or a laptop with a camera) to verify.");
      }
    }
  },

  async startFace() {
    if (Verify.starting || State.kyc.live === "running") return;
    Verify.starting = true;
    State.kyc.camError = "";
    const token = ++Verify.token;
    try {
      await Verify.requireCamera();
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      if (token !== Verify.token || State.view !== "verify") {
        // The window was closed while the browser was asking for permission: release the camera at once.
        stream.getTracks().forEach((track) => track.stop());
        Verify.starting = false;
        return;
      }
      Verify.stream = stream;
      stream.getVideoTracks()[0]?.addEventListener("ended", Verify.cameraLost);
      State.kyc.live = "running";
    } catch (e) {
      Verify.stream = null;
      State.kyc.live = "ready";
      State.kyc.camError =
        e.name === "NotAllowedError" || e.name === "SecurityError"
          ? "Camera access is blocked. Allow the camera for this page, then try again."
          : e.name === "NotFoundError" || e.name === "OverconstrainedError"
            ? "No camera was found. Use your mobile phone, or a computer with a camera."
            : e.name === "NotReadableError"
              ? "The camera is being used by another app. Close it and try again."
              : e.message || "The camera couldn’t start. Try again.";
    }
    Verify.starting = false;
    Router.render();
  },

  /** Stops the face check and shows why, so the person can start again. */
  failFace(message) {
    Verify.stopCamera();
    Object.assign(State.kyc, { live: "ready", camError: message });
    Router.render();
  },

  /** The camera was unplugged, or the browser took it away, during the check. */
  cameraLost() {
    if (State.view === "verify" && State.kyc.live === "running") Verify.failFace("The camera stopped. Try again.");
  },

  /** The light: the screen turns bright white so it lights your face, and the phone's torch is used when the camera has one. */
  applyLight() {
    const on = State.kyc.live === "running" && State.kyc.light;
    document.body.classList.toggle("fill-light", on);
    const track = Verify.stream?.getVideoTracks?.()[0];
    if (track?.getCapabilities?.().torch) track.applyConstraints({ advanced: [{ torch: on }] }).catch(() => {});
    const button = Dom.$("#kyc-light");
    if (button) button.textContent = State.kyc.light ? "Light: On" : "Light: Off";
  },

  /** Average brightness (0-255) of the live picture, or null when there is no picture yet. */
  brightness() {
    const video = Dom.$("#kyc-video");
    if (!video || video.readyState < 2 || !video.videoWidth) return null;
    const canvas = (Verify.canvas ||= document.createElement("canvas"));
    canvas.width = canvas.height = 24;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, 24, 24);
    const px = ctx.getImageData(0, 0, 24, 24).data;
    let sum = 0;
    for (let i = 0; i < px.length; i += 4) sum += 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
    return sum / (px.length / 4);
  },

  runFaceCheck() {
    const steps = Verify.FACE_STEPS;
    const opened = Date.now();
    let index = 0;
    let started = Date.now();
    let ticks = 0;
    let picture = false; // the camera is really delivering frames
    let darkFrom = 0;
    const paint = () => {
      const ring = Dom.$("#kyc-ring");
      if (!ring) return;
      ring.dataset.color = steps[index].color;
      Dom.$("#kyc-instr").textContent = steps[index].text;
      Dom.$("#kyc-count").textContent = `${index + 1} of ${steps.length}`;
    };
    paint();
    Verify.seq = setInterval(() => {
      // Every half second: is there a picture, and is it bright enough to see a face?
      if (ticks++ % 5 === 0) {
        const light = Verify.brightness();
        picture = light !== null;
        const dark = picture && light < 55;
        if (dark && !Verify.dark) darkFrom = Date.now();
        if (dark !== Verify.dark) {
          Verify.dark = dark;
          const instr = Dom.$("#kyc-instr");
          if (dark && instr) instr.textContent = "Too dark: move to a brighter place or turn the light on";
          else paint();
        }
      }
      if (!picture && Date.now() - opened > 6000) return Verify.failFace("The camera isn’t giving a picture. Try again.");
      if (Verify.dark && Date.now() - darkFrom > 20000) return Verify.failFace("We couldn’t see your face. Find better light and try again.");
      if (!picture || Verify.dark) {
        started += 100; // paused until a face is visible
        return;
      }
      const elapsed = Date.now() - started;
      const bar = Dom.$("#kyc-prog");
      if (bar) bar.style.width = Math.min(100, (elapsed / steps[index].ms) * 100) + "%";
      if (elapsed < steps[index].ms) return;
      index++;
      started = Date.now();
      if (index >= steps.length) {
        Verify.stopCamera();
        Object.assign(State.kyc, { faceOk: true, step: "id", live: "ready" });
        return Router.render();
      }
      paint();
    }, 100);
  },

  /* ---------- step 3: valid ID ---------- */

  /** Compares the ID with the account. Wrong details use up one of the attempts. */
  submitId(f) {
    const user = Store.current();
    const k = Verify.of(user);
    const def = Verify.idDef(f.idType);
    const photo = f.photo;
    if (!def) throw Error("Choose which valid ID you will use.");
    if (def.id === "student" && k.level === "semi") throw Error("Use a different ID to become Fully Verified.");
    if (!State.kyc.phoneOk) throw Error("Confirm your number first.");
    if (!State.kyc.faceOk) throw Error("Complete the face check first.");
    if (!photo || !photo.size || !String(photo.type).startsWith("image/")) throw Error("Take or upload a photo of the front of your ID.");
    if (!/^[A-Za-z0-9\- ]{5,25}$/.test(f.number.trim())) throw Error("Enter the ID number exactly as printed on your ID.");
    if (!f.name.trim()) throw Error("Enter your full name as printed on your ID.");
    if (!f.birth) throw Error("Enter the birth date printed on your ID.");

    const problems = [];
    if (!Verify.sameName(f.name, user.name)) problems.push("name");
    if (f.birth !== user.birth) problems.push("birth");
    if (Verify.age(user.birth) < def.minAge) problems.push("age");

    if (problems.length) {
      k.fails++;
      if (k.fails >= Config.kyc.maxAttempts) k.blockedUntil = Date.now() + Config.kyc.blockMs;
      State.kyc.fail = { left: Math.max(0, Config.kyc.maxAttempts - k.fails), age: problems.includes("age") ? def : null };
      State.kyc.step = "failed";
    } else {
      const [min, max] = Config.kyc.reviewMs;
      k.pending = { idType: def.id, level: def.level, readyAt: Date.now() + min + Random.int(max - min) };
      State.kyc.step = "review";
    }
    Store.save();
    Router.render();
  },

  /* ---------- review ---------- */

  paintReview() {
    const pending = Store.current() && Verify.of(Store.current()).pending;
    const el = Dom.$("#kyc-countdown");
    if (!pending || !el) return;
    const seconds = Math.max(0, Math.ceil((pending.readyAt - Date.now()) / 1000));
    el.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  },

  /** Every 2 seconds: finishes a review whose time is up and keeps the countdown fresh. */
  tick() {
    const user = Store.current();
    if (!user) return;
    const k = Verify.of(user);
    if (!k.pending) return;
    if (Date.now() < k.pending.readyAt) return Verify.paintReview();

    k.level = k.pending.level;
    k.idType = k.pending.idType;
    k.pending = null;
    k.fails = 0;
    Cards.ensure(user); // the cards this level earns are issued now
    Store.save();
    Dom.toast(k.level === "full" ? "Verification approved: you are Fully Verified! Your cards are ready." : "Verification approved: you are Semi-verified. Your virtual card is ready.");
    if (State.view === "verify") State.kyc.step = "done";
    const typing = document.activeElement?.matches?.("input, select");
    if (["verify", "home", "account"].includes(State.view) && !typing) Router.render();
  },
};
