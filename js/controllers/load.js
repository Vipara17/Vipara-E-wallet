"use strict";

(() => {
  const telcos = ["Globe", "TM", "GOMO", "Cherry", "Smart", "TNT", "DITO"];
  const categories = ["Mobile", "Broadband", "Non-Telco"];
  const providers = {
    Broadband: ["Globe At Home", "PLDT Home", "Converge", "Smart Bro"],
    "Non-Telco": ["Gaming credits", "Entertainment", "Digital services"],
  };
  const amountOptions = [10,15,20,30,50,100,150,500,1000];
  Forms.loadNext = (f) => {
    Verify.assert("load");
    const category=State.loadDraft?.category || "Mobile";
    if (!categories.includes(category)) throw Error("Choose a supported load category.");
    const provider=String(f.telco||"").trim();
    if (category === "Mobile" && !telcos.includes(provider)) throw Error("Select a supported mobile network.");
    if (category !== "Mobile" && !providers[category].includes(provider)) throw Error("Select a supported provider.");
    let number=String(f.number||"").replace(/[\s-]/g,"");
    if (category === "Mobile") {
      if (!/^09\d{9}$/.test(number)) throw Error("Enter an 11-digit Philippine mobile number starting with 09.");
      // Prefix/format checks cannot establish whether a SIM is active or exists in the real world.
    } else if (!/^[A-Za-z0-9-]{6,24}$/.test(number)) throw Error("Enter a valid account/reference number (6–24 letters, numbers or dashes).");
    const loadType = State.loadDraft?.loadType === "promo" ? "promo" : "regular";
    const promoId=loadType === "promo" ? String(f.promo||"") : "";
    const offer=loadType === "promo" ? (LOAD_PROMOS[provider] || []).find((item) => item.id === promoId) : null;
    if (loadType === "promo" && !offer) throw Error("Choose a valid promo for the selected network.");
    const promo=offer ? `${offer.name} · ${offer.benefit} · ${offer.validity}` : "";
    const amount=offer ? offer.price : Number(f.amount);
    if (loadType === "regular" && !amountOptions.includes(amount)) throw Error("Choose one of the available load amounts.");
    const draft={category,provider,number,amount,promo,promoId,loadType}; State.loadDraft=draft;
    const rows=[[category+" provider",provider],[category==="Mobile"?"Mobile number":"Account / reference",number],...(offer?[["Selected promo",offer.name],["Promo details",offer.benefit],["Validity",offer.validity],...(offer.originalPrice > offer.price?[["Original price",Fmt.money(offer.originalPrice)]]:[]),["Promo price",Fmt.money(offer.price)]]:[]),[offer?"Total":"Load amount",Fmt.money(amount)]];
    const content=`<div class="load-review"><p>Review the details carefully before continuing.</p>${rows.map(([k,v])=>`<div class="row"><span>${Fmt.esc(k)}</span><b>${Fmt.esc(v)}</b></div>`).join("")}<p class="mut">This is a simulated purchase. No real load will be sent.</p></div>`;
    const fee=Math.round(amount*0.03*100)/100;
    const payLater=`<div class="load-credit-note"><b>Pay Later · demo credit</b><span>3% fee: ${Fmt.money(fee)} · Repayment total: ${Fmt.money(amount+fee)}</span><small>By choosing Pay Later, you agree to record this demo fee in My Account. No real credit is provided.</small></div>`;
    Dom.dialog(`<h2>Review Load</h2>${content}${payLater}<div class="load-review-actions"><button class="btn" data-a="loadPayNow">Pay Now · ${Fmt.money(amount)}</button><button class="btn sec" data-a="loadPayLater">Pay Later · ${Fmt.money(amount+fee)} total</button><button class="link-btn" data-a="loadEdit">Cancel and edit</button></div>`, "Close");
  };
  function purchase(onCredit) {
    const d=State.loadDraft; if(!d) throw Error("Your load details expired. Please start again.");
    const user=Store.current(); const now=Date.now();
    const fee=onCredit?Math.round(d.amount*0.03*100)/100:0;
    const txDetails=[["Service",d.category],["Provider",d.provider],[d.category==="Mobile"?"Mobile number":"Account / reference",d.number],...(d.promo?[["Promo",d.promo]]:[]),["Payment method",onCredit?"Vipara Pay Later":"Vipara Wallet"],...(onCredit?[["Pay Later fee (3%)",Fmt.money(fee)],["Repayment total",Fmt.money(d.amount+fee)]]:[])];
    if(onCredit){
      Ledger.assertAmount(d.amount);
      const dailyLimit=user.limit || Config.dailyLimit;
      if (Ledger.cents(Ledger.spentToday(Store.phone())) + Ledger.cents(d.amount) > Ledger.cents(dailyLimit)) throw Error("This load would pass your daily spending limit. Change it in My Account.");
      user.loans ||= []; user.loans.push({id:Random.ref(),principal:d.amount,fee,balance:d.amount+fee,createdAt:now,status:"unpaid",details:txDetails});
      Ledger.credit(Store.phone(),d.amount,{type:"loan",title:"Vipara Pay Later credit",details:[["Load order",d.provider],["Principal",Fmt.money(d.amount)],["Demo service fee (3%)",Fmt.money(fee)]]});
    }
    Ledger.debit(Store.phone(),d.amount,{type:"load",title:"Mobile load · "+d.provider,details:txDetails});
    State.loadDraft=null; Dom.closeDialog(); Router.go("home"); Receipt.show(Store.current().tx[0]);
  }
  function confirmPurchase(onCredit) {
    const d = State.loadDraft;
    if (!d) throw Error("Load order expired.");
    if (onCredit) {
      Ledger.assertAmount(d.amount);
      const dailyLimit = Store.current().limit || Config.dailyLimit;
      if (Ledger.cents(Ledger.spentToday(Store.phone())) + Ledger.cents(d.amount) > Ledger.cents(dailyLimit)) {
        throw Error("This load would pass your daily spending limit. Change it in My Account.");
      }
    } else {
      Ledger.check(Store.phone(), d.amount);
    }

    const fee = onCredit ? Math.round(d.amount * 0.03 * 100) / 100 : 0;
    const payment = onCredit
      ? `Pay Later · 3% fee ${Fmt.money(fee)} · total ${Fmt.money(d.amount + fee)}`
      : "Pay from your Vipara wallet.";
    TransactionOtp.request(() => Dom.confirm(
      {
        title: "Confirm load purchase",
        message: `<span class="recip__amt">Load <b>${Fmt.money(d.amount)}</b> for <b>${Fmt.esc(d.number)}</b></span><span class="recip__warn">${Fmt.esc(d.provider)}${d.promo ? " · " + Fmt.esc(d.promo) : ""}<br>${payment}</span>`,
        confirmText: onCredit ? "Confirm Pay Later" : "Pay Now",
      },
      () => purchase(onCredit)
    ));
  }
  Object.assign(Actions,{
    loadPayNow(){confirmPurchase(false);},
    loadPayLater(){confirmPurchase(true);},
    loadEdit(){Dom.closeDialog();Router.go("load");}
  });
})();
