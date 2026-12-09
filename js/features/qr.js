"use strict";

/** QR payment codes: generate my code, or scan someone else's with the camera. Libraries load on demand. */
const QR = {
  payload(to, amount, name) {
    return `${Config.qr.scheme}?to=${to}${amount ? "&amt=" + amount : ""}&name=${encodeURIComponent(name)}`;
  },

  /** Accepts a payment URI or a bare phone number; returns { to, amt }. */
  parse(text) {
    const value = String(text).trim();
    try {
      if (value.startsWith(Config.qr.scheme) || value.startsWith(Config.qr.legacyScheme)) {
        const query = new URLSearchParams(value.split("?")[1]);
        return { to: Check.phone(query.get("to")), amt: query.get("amt") || "" };
      }
      return { to: Check.phone(value), amt: "" };
    } catch (e) {
      throw Error(`That QR code isn’t a ${Config.brand} payment code.`);
    }
  },

  /** Renders the signed-in user's payment QR into #qr. */
  async draw() {
    try {
      await Dom.loadScript(Config.libs.qrcode);
    } catch (e) {
      const fallback = Dom.$("#qr");
      if (fallback) fallback.textContent = "QR library didn’t load. Share your number instead.";
      return;
    }
    const el = Dom.$("#qr"); // the user may have left the screen while the library loaded
    if (!el) return;
    el.innerHTML = "";
    const amount = parseFloat(State.qrAmount) > 0 ? parseFloat(State.qrAmount) : "";
    new QRCode(el, {
      text: QR.payload(Store.phone(), amount, Store.current().name),
      width: 200,
      height: 200,
      colorDark: "#0B0B10",
      colorLight: "#ffffff",
      correctLevel: QRCode.CorrectLevel.M,
    });
  },

  decode(source, width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(source, 0, 0);
    return jsQR(ctx.getImageData(0, 0, width, height).data, width, height);
  },

  stopScan() {
    cancelAnimationFrame(State.raf);
    State.stream?.getTracks().forEach((track) => track.stop());
    State.stream = null;
  },

  /** Opens the camera (the only input on the Scan screen). Reads the QR live; "Take picture" reads one frame. */
  async startScan() {
    const video = Dom.$("#cam");
    try {
      QR.stopScan();
      if (!navigator.mediaDevices?.getUserMedia) throw Error("no camera");
      try {
        await Dom.loadScript(Config.libs.jsqr);
      } catch (e) {
        return Dom.toast("The QR reader didn’t load. Check your internet connection and try again.", true);
      }
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
      if (State.view !== "scan" || !Dom.$("#cam")) {
        stream.getTracks().forEach((track) => track.stop()); // left the screen while the browser asked for permission
        return;
      }
      State.stream = stream;
      video.srcObject = State.stream;
      Dom.$("#scan-frame").hidden = false;
      Dom.$("#scan-snap").hidden = false;
      Dom.$("#scan-start").hidden = true;
      Dom.$("#scan-note").textContent = "Keep the QR code inside the frame.";
      await video.play();

      const tick = () => {
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          const result = QR.decode(video, video.videoWidth, video.videoHeight);
          if (result) {
            QR.stopScan();
            return QR.handleScan(result.data);
          }
        }
        State.raf = requestAnimationFrame(tick);
      };
      tick();
    } catch (e) {
      QR.stopScan();
      Dom.toast("Camera needed. Allow camera access (or use a device with a camera) to scan.", true);
    }
  },

  /** Takes a picture with the camera and reads the QR in it. */
  snapScan() {
    const video = Dom.$("#cam");
    if (!State.stream || !video?.videoWidth) return Dom.toast("Open the camera first.", true);
    const result = QR.decode(video, video.videoWidth, video.videoHeight);
    if (!result) return Dom.toast("No QR code found in the picture. Try again.", true);
    QR.stopScan();
    QR.handleScan(result.data);
  },

  /** Sends a scanned code to the Send screen, pre-filled. */
  handleScan(text) {
    try {
      State.prefill = QR.parse(text);
      Dom.toast("QR code read.");
      Router.go("send");
    } catch (e) {
      Dom.toast(e.message, true);
      Router.go("scan");
    }
  },
};
