"use strict";

const LOAD_PROMOS = {
  Globe: [
    { id: "globe-go-99", name: "Go+99", price: 99, benefit: "Data for browsing plus app data", validity: "7 days", tag: "Popular" },
    { id: "globe-go-149", name: "Go+149", price: 149, benefit: "More data for browsing and apps", validity: "7 days", tag: "More data" },
    { id: "globe-go-extra-99", name: "GoEXTRA 99", price: 99, benefit: "Data with calls and texts", validity: "7 days", tag: "All-in" },
    { id: "globe-go-unli-99", name: "GoUNLI 99", price: 99, benefit: "Unlimited-call style bundle with data", validity: "7 days", tag: "Calls + data" },
  ],
  TM: [
    { id: "tm-easysurf-50", name: "EasySURF 50", price: 50, benefit: "Data bundle for everyday browsing", validity: "3 days", tag: "Popular" },
    { id: "tm-easysurf-99", name: "EasySURF 99", price: 99, benefit: "Extended data bundle", validity: "7 days", tag: "More data" },
    { id: "tm-bundle-20", name: "Big Bente", price: 20, benefit: "App-focused data bundle", validity: "1 day", tag: "Social" },
    { id: "tm-fbml-15", name: "FBML 15", price: 15, benefit: "Social and gaming data bundle", validity: "1 day", tag: "Apps" },
  ],
  GOMO: [
    { id: "gomo-unli-599", name: "UNLI Data", price: 599, benefit: "Unlimited-data style bundle", validity: "30 days", tag: "Unlimited" },
    { id: "gomo-data-399", name: "No Expiry Data", price: 399, benefit: "Data bundle with no expiry demo", validity: "No expiry", tag: "No expiry" },
    { id: "gomo-mo-credits-99", name: "Mo Creds", price: 99, benefit: "Convert credits to calls and texts", validity: "No expiry", tag: "Flexible" },
  ],
  Cherry: [
    { id: "cherry-data-50", name: "Cherry Data 50", price: 50, benefit: "Prepaid data bundle", validity: "3 days", tag: "Popular" },
    { id: "cherry-combo-99", name: "Cherry Combo 99", price: 99, benefit: "Data, calls and texts bundle", validity: "7 days", tag: "All-in" },
    { id: "cherry-data-199", name: "Cherry Data 199", price: 199, benefit: "Extended prepaid data bundle", validity: "30 days", tag: "More data" },
  ],
  Smart: [
    { id: "smart-magic-99", name: "Magic Data 99", price: 99, benefit: "Data bundle with no expiry demo", validity: "No expiry", tag: "No expiry" },
    { id: "smart-power-99", name: "Power All 99", price: 99, benefit: "Data, calls and texts bundle", validity: "7 days", tag: "All-in" },
    { id: "smart-unli-5g-99", name: "Unli 5G 99", price: 99, benefit: "5G-focused data bundle", validity: "3 days", tag: "5G" },
  ],
  TNT: [
    { id: "tnt-saya-50", name: "Saya All 50", price: 50, benefit: "Data and all-network calls bundle", validity: "3 days", tag: "Popular" },
    { id: "tnt-data-99", name: "TNT Data 99", price: 99, benefit: "Prepaid data bundle", validity: "7 days", tag: "More data" },
    { id: "tnt-tiktok-50", name: "Unli TikTok 50", price: 50, benefit: "TikTok-focused data bundle", validity: "3 days", tag: "Apps" },
  ],
  DITO: [
    { id: "dito-level-up-esim-99", name: "DITO eSIM Level-Up 99", price: 89, originalPrice: 99, benefit: "9 GB data", validity: "15 days", tag: "Prepaid eSIM", artTitle: "LEVEL-UP 99" },
    { id: "dito-unli-esim-99", name: "DITO UNLI eSIM 99", price: 99, benefit: "UNLI all-access data, calls and texts", validity: "5 days", tag: "Limited-time", artTitle: "UNLI eSIM" },
    { id: "dito-unli-tiktok-esim-99", name: "DITO Level-Up 99 + UNLI TikTok", price: 99, benefit: "9 GB data with UNLI TikTok", validity: "15 days", tag: "Prepaid eSIM", artTitle: "UNLI TIKTOK" },
    { id: "dito-level-up-esim-199", name: "DITO Level-Up 199 eSIM", price: 159, originalPrice: 199, benefit: "20 GB data", validity: "15 days", tag: "Prepaid eSIM", artTitle: "LEVEL-UP 199" },
    { id: "dito-level-up-esim-299", name: "DITO Level-Up 299 eSIM", price: 299, benefit: "32 GB data", validity: "15 days", tag: "Prepaid eSIM", artTitle: "LEVEL-UP 299" },
    { id: "dito-traveler-esim-300", name: "DITO Traveler eSIM 300", price: 300, benefit: "12 GB data, local calls and texts", validity: "30 days", tag: "Traveler eSIM", artTitle: "TRAVELER 300" },
    { id: "dito-unli-esim-499", name: "DITO UNLI eSIM 499", price: 499, benefit: "UNLI all-access data, calls and texts", validity: "30 days", tag: "Limited-time", artTitle: "UNLI eSIM" },
    { id: "dito-traveler-esim-500", name: "DITO Traveler eSIM 500", price: 500, benefit: "25 GB data, local calls and texts", validity: "30 days", tag: "Traveler eSIM", artTitle: "TRAVELER 500" },
  ],
};

(() => {
  const telcos = ["Globe", "TM", "GOMO", "Cherry", "Smart", "TNT", "DITO"];
  const amounts = [10, 15, 20, 30, 50, 100, 150, 500, 1000];
  const loadDraft = () => ({
    category: "Mobile",
    telco: "Globe",
    number: "",
    amount: 50,
    promo: "",
    promoId: "",
    loadType: "regular",
    ...(State.loadDraft || {}),
  });

  const amountChoices = (draft) => amounts.map((amount) => UI.render("ui-load-amount", {
    amount,
    checked: Number(draft.amount) === amount ? "checked" : "",
    label: amount === 1000 ? "₱1k" : `₱${amount}`,
  })).join("");

  const promoChoices = (telco, selectedId) => (LOAD_PROMOS[telco] || []).map((offer) => {
    const discount = offer.originalPrice > offer.price
      ? `${Math.round((1 - offer.price / offer.originalPrice) * 100)}% OFF`
      : offer.tag;
    return UI.render("ui-load-promo-offer", {
      id: offer.id,
      checked: selectedId === offer.id ? "checked" : "",
      telco: telco.toLowerCase(),
      discount,
      artTitle: offer.artTitle || offer.name,
      benefit: offer.benefit,
      validityUpper: offer.validity.toUpperCase(),
      name: offer.name,
      tag: offer.tag,
      validity: offer.validity,
      price: Fmt.money(offer.price),
      originalPrice: offer.originalPrice > offer.price
        ? UI.render("ui-load-original-price", { price: Fmt.money(offer.originalPrice) })
        : "",
    });
  }).join("");

  Views.load = () => {
    const draft = loadDraft();
    const tabs = ["Mobile", "Broadband", "Non-Telco"].map((category) => UI.render("ui-load-tab", {
      category,
      activeClass: draft.category === category ? "on" : "",
    })).join("");

    let categoryFields;
    if (draft.category === "Mobile") {
      const telcoOptions = telcos.map((telco) => UI.render("ui-option", {
        value: telco,
        label: telco,
        selected: draft.telco === telco ? "selected" : "",
      })).join("");
      const loadTypes = ["regular", "promo"].map((type) => UI.render("ui-load-type", {
        type,
        activeClass: draft.loadType === type ? "on" : "",
        label: type === "regular" ? "Regular Load" : "Promo Load",
      })).join("");
      const offerChoices = draft.loadType === "promo"
        ? UI.render("ui-load-promo", {
          telco: draft.telco,
          offers: promoChoices(draft.telco, draft.promoId),
        })
        : UI.render("ui-load-regular", { amounts: amountChoices(draft) });
      categoryFields = UI.render("ui-load-mobile", {
        telcos: telcoOptions,
        number: draft.number,
        loadTypes,
        offerChoices,
      });
    } else {
      const providers = draft.category === "Broadband"
        ? ["Globe At Home", "PLDT Home", "Converge", "Smart Bro"]
        : ["Gaming credits", "Entertainment", "Digital services"];
      categoryFields = UI.render("ui-load-other", {
        providerLabel: draft.category === "Broadband" ? "Broadband provider" : "Service category",
        providers: UI.options(providers),
        numberLabel: draft.category === "Broadband" ? "Account / landline number" : "Account or reference number",
        amounts: amountChoices(draft),
      });
    }

    return UI.render("view-load", {
      phoneIcon: UI.icon("phone"),
      tabs,
      categoryFields,
      cancelButton: UI.cancelButton(),
    });
  };

  Live.loadTelco = {
    change(event) {
      const draft = loadDraft();
      draft.telco = event.target.value;
      draft.promoId = "";
      State.loadDraft = draft;
      Router.render();
    },
  };

  Object.assign(Actions, {
    loadCategory({ v }) {
      State.loadDraft = { ...loadDraft(), category: v };
      Router.render();
    },
    loadType({ v }) {
      State.loadDraft = { ...loadDraft(), loadType: v };
      Router.render();
    },
  });
})();
