"use strict";

/** Send, request, QR scanning and bill payments. */
(() => {
  Object.assign(Forms, {
    send(f) {
      const to = Check.phone(f.to);
      const amount = Check.amount(f.amt);
      if (to === Store.phone()) throw Error("You can’t send money to yourself.");
      Verify.assert("send");
      Ledger.check(Store.phone(), amount);

      // Last chance to catch a wrong number: show who will receive the money before anything is sent.
      const recipient = Store.data.users[to];
      const known = recipient && !recipient.stub && recipient.name;
      const note = (f.note || "").trim();
      TransactionOtp.request(() => Dom.confirm(
        {
          title: "Is this the right person?",
          message:
            `<span class="recip"><span class="avatar">${known ? Fmt.esc(Fmt.initials(recipient.name)) : UI.icon("user")}</span>` +
            `<span class="recip__who"><b>${Fmt.esc(known ? recipient.name : "No Vipara account yet")}</b><small>${Fmt.phone(to)}</small></span></span>` +
            `<span class="recip__amt">You are sending <b>${Fmt.money(amount)}</b>${note ? ` · “${Fmt.esc(note)}”` : ""}</span>` +
            `<span class="recip__warn">${known ? "Check the name and number. Money sent to the wrong person can’t be taken back." : "We couldn’t find an account for this number. Make sure the number is correct before you continue."}</span>`,
          confirmText: "Continue",
        },
        () => {
          Ledger.transfer(to, amount, f.note);
          Router.go("home");
          Receipt.show(Store.current().tx[0]);
        }
      ));
    },

    request(f) {
      const to = Check.phone(f.to);
      const amount = Check.amount(f.amt);
      if (to === Store.phone()) throw Error("Enter someone else’s number.");
      Ledger.ensure(to).req.push({ id: Random.ref(), from: Store.phone(), amt: amount, note: f.note });
      Store.save();
      Dom.toast("Request sent to " + Store.label(to) + ".");
    },

    billNext(f) {
      const can = f.can.trim();
      const email = f.email.trim();
      Verify.assert("bills");
      if (!Object.values(Verify.billers()).flat().includes(f.biller)) throw Error("Semi-verified accounts can only pay mobile load.");
      if (!/^[A-Za-z0-9\-]{6,20}$/.test(can)) {
        throw Error("Enter a valid Customer Account Number (6 to 20 letters, numbers or dashes).");
      }
      if (email && !Check.email(email)) throw Error("Enter a valid email address or leave it blank.");
      State.bill = {
        step: 2,
        data: { biller: f.biller, can, email, amt: Check.amount(f.amt, Config.limits.bill) },
      };
      Router.render();
    },

    bill(f) {
      const { data } = State.bill;
      const address = Check.address(f);
      const details = [
        ["Biller", data.biller],
        ["Customer Account No.", data.can],
        ...(data.email ? [["Email", data.email]] : []),
        ["Billing address", Fmt.address(address)],
      ];
      TransactionOtp.request(() => Dom.confirm(
        {
          title: "Confirm bill payment",
          message: `<span class="recip__amt">Pay <b>${Fmt.money(data.amt)}</b> to <b>${Fmt.esc(data.biller)}</b></span><span class="recip__warn">Customer account number: ${Fmt.esc(data.can)}. Review the details before paying.</span>`,
          confirmText: "Pay bill",
        },
        () => {
          Ledger.debit(Store.phone(), data.amt, { type: "bill", title: data.biller + " bill", details });
          State.resetBill();
          Router.render();
          Receipt.show(Store.current().tx[0]);
        }
      ));
    },
  });

  Object.assign(Actions, {
    payRequest({ id }) {
      Verify.assert("send");
      const user = Store.current();
      const request = user.req.find((r) => r.id === id);
      if (!request) return;
      TransactionOtp.request(() => Dom.confirm(
        {
          title: "Confirm requested payment",
          message: `<span class="recip__amt">Send <b>${Fmt.money(request.amt)}</b> to <b>${Fmt.esc(Store.label(request.from))}</b></span><span class="recip__warn">${request.note ? Fmt.esc(request.note) : "Review the payment request before continuing."}</span>`,
          confirmText: "Send money",
        },
        () => {
          const currentRequest = user.req.find((item) => item.id === id);
          if (!currentRequest) throw Error("That payment request is no longer available.");
          Ledger.transfer(currentRequest.from, currentRequest.amt, currentRequest.note);
          user.req = user.req.filter((item) => item !== currentRequest);
          Store.save();
          Router.render();
          Receipt.show(user.tx[0]);
        }
      ));
    },

    declineRequest({ id }) {
      const user = Store.current();
      user.req = user.req.filter((r) => r.id !== id);
      Store.save();
      Router.render();
    },

    billBack() {
      State.bill.step = 1;
      Router.render();
    },

    copyNumber() {
      navigator.clipboard?.writeText(Store.phone()).then(
        () => Dom.toast("Number copied."),
        () => Dom.toast("Copy failed.", true)
      );
    },

    showMyQr: () => Router.go("receive"),
    startScan: () => QR.startScan(),
    snapScan: () => QR.snapScan(),
  });

  Live.qr = {
    input(event) {
      State.qrAmount = event.target.value;
      QR.draw();
    },
  };
})();
