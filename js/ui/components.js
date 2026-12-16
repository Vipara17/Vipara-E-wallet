"use strict";

/** Reusable renderers backed by the HTML templates in index.html. */
Object.assign(UI, {
  /** { required: true, value: "x" } → `required value="x"` (values are escaped). */
  attrs(obj = {}) {
    return Object.entries(obj)
      .filter(([, value]) => value !== false && value != null)
      .map(([key, value]) => (value === true ? key : `${key}="${Fmt.esc(value)}"`))
      .join(" ");
  },

  field(label, name, attrs) {
    return UI.render("ui-field", { label, name, attrs: UI.attrs(attrs) });
  },

  select(label, name, options, attrs) {
    return UI.render("ui-select", { label, name, options, attrs: UI.attrs(attrs) });
  },

  options(items, selected) {
    return items.map((item) => UI.render("ui-option", {
      value: item,
      label: item,
      selected: item === selected ? "selected" : "",
    })).join("");
  },

  optgroups(groups, selected) {
    return Object.entries(groups).map(([label, items]) => UI.render("ui-optgroup", {
      label,
      options: items.map((item) => UI.render("ui-option", {
        value: item,
        label: item,
        selected: item === selected ? "selected" : "",
      })).join(""),
    })).join("");
  },

  choiceOptions(choices, selected) {
    return Object.entries(choices).map(([value, item]) => UI.render("ui-option", {
      value,
      label: Array.isArray(item) ? item[0] : item,
      selected: String(value) === String(selected) ? "selected" : "",
    })).join("");
  },

  activityList() {
    const user = Store.current();
    const result = History.query(user.tx, State.activity);
    State.activity.page = result.page;
    if (!user.tx.length) return UI.render("ui-activity-empty");
    if (!result.total) return UI.render("ui-activity-no-match");
    const pager = result.pages > 1 ? UI.render("ui-activity-pager", {
      previousDisabled: result.page === 1 ? "disabled" : "",
      page: result.page,
      pages: result.pages,
      nextDisabled: result.page === result.pages ? "disabled" : "",
    }) : "";
    return UI.render("ui-activity-count", {
      from: result.from,
      to: result.to,
      total: result.total,
      rows: result.items.map(UI.txRow).join(""),
      pager,
    });
  },

  activitySelect(label, name, choices, current) {
    return UI.render("ui-activity-select", {
      label,
      name,
      options: UI.choiceOptions(choices, current),
    });
  },

  actionButton(action, label, className = "btn") {
    return UI.render("ui-action-button", { action, label, className });
  },

  inlineNote(message, className = "mut") {
    return UI.render("ui-inline-note", { message, className });
  },

  /** Name, mobile, email, birth date and address: shared by sign-up and My Account. */
  profileFields(user, phone, { lock = false, strict = false } = {}) {
    const today = new Date().toISOString().slice(0, 10);
    return UI.render("ui-profile-fields", {
      nameField: UI.field("Full name", "name", { required: true, readonly: lock, placeholder: "First and last name", value: user.name || "" }),
      mobileField: UI.field("Mobile number", "mobile", { readonly: true, value: Fmt.phone(phone) }),
      emailField: UI.field("Email address", "email", { type: "email", placeholder: "Enter email address", value: user.email || "" }),
      birthField: UI.field("Date of birth", "birth", { type: "date", max: today, required: strict || lock, readonly: lock, value: user.birth || "" }),
      lockedNote: lock ? UI.render("ui-profile-locked-note") : "",
      addressFields: UI.addressFields(user.addr),
    });
  },

  /** Home-address block shared by My Account and bill payment. */
  addressFields(address = {}) {
    const provinces = Address.provinces(address.region);
    const custom = address.city && !Address.cities(address.region, address.province).includes(address.city);
    const cityOptions = address.province
      ? Address.cityOptions(address.region, address.province, address.city)
      : Address.options([], "", "Select city / municipality");
    return UI.render("ui-address-fields", {
      region: UI.select("Region", "region", Address.options(Catalog.regions, address.region, "Select region"), { required: true }),
      province: UI.select("Province", "province", Address.options(provinces, address.province, "Select province"), { required: true, disabled: !provinces.length }),
      city: UI.select("City / municipality", "city", cityOptions, { required: true, disabled: !address.province }),
      otherHidden: custom ? "" : "hidden",
      otherCity: custom ? address.city : "",
      otherRequired: custom ? "required" : "",
      street: UI.field("Street, house no., barangay", "street", { required: true, placeholder: "Enter street address", value: address.street || "" }),
      zip: UI.field("ZIP code", "zip", { required: true, inputmode: "numeric", pattern: "\\d{4}", maxlength: 4, placeholder: "Enter ZIP code", value: address.zip || "" }),
    });
  },

  /** One line of the activity list; tapping it opens the receipt. */
  txRow(transaction) {
    const credit = transaction.amt > 0;
    return UI.render("ui-tx-row", {
      id: transaction.id,
      title: transaction.title,
      when: Fmt.dateTime(transaction.ts),
      note: transaction.note ? ` · ${transaction.note}` : "",
      amountClass: credit ? "pos" : "neg",
      sign: credit ? "+" : "−",
      amount: Fmt.money(Math.abs(transaction.amt)),
    });
  },

  stackHint(front) {
    return `Showing your ${front} card. Tap to switch to your ${front === "physical" ? "virtual" : "physical"} card.`;
  },

  /** Realistic bank card. Number and CVV show as asterisks until `revealed`. */
  bankCard(card, holder, revealed = false, opts = {}) {
    const virtual = card.kind === "virtual";
    const stackedClass = opts.front === undefined ? "" : ` is-stacked${opts.front ? " is-front" : ""}`;
    return UI.render("ui-bank-card", {
      kind: card.kind,
      frozenClass: card.frozen ? " is-frozen" : "",
      stackedClass,
      title: virtual ? "Virtual card" : "Physical card",
      lastFour: card.num.slice(-4),
      tag: virtual ? "Virtual" : "Debit",
      chip: virtual ? "" : UI.render("ui-bank-chip"),
      contactless: UI.icon("contactless"),
      number: revealed ? Cards.group(card.num) : Cards.mask(card.num),
      holder,
      expiry: card.exp,
      cvv: revealed ? card.cvv : "***",
      frozenNotice: card.frozen ? UI.render("ui-bank-frozen", { icon: UI.icon("lock") }) : "",
    });
  },

  requestRow(request) {
    return UI.render("ui-request-row", {
      from: Store.label(request.from),
      amount: Fmt.money(request.amt),
      note: request.note || "",
      id: request.id,
    });
  },

  noCards(message, action = "", title = "No cards yet", cancelButton = "") {
    return UI.render("ui-no-cards", { icon: UI.icon("cards"), title, message, action, cancelButton });
  },

  cancelButton() {
    const showCancel = State.view === "send" ||
      State.view === "load" ||
      State.view === "receive" ||
      State.view === "scan" ||
      State.view === "bills" ||
      (State.view === "transfer" && (State.tab === "in" || State.tab === "out"));
    return showCancel ? UI.render("ui-cancel-button") : "";
  },

  homeCardStack(user) {
    if (!user.cards.length) {
      const verification = Verify.of(user);
      return UI.noCards(
        verification.pending
          ? "Your verification is under review. Your cards appear as soon as it is approved."
          : "Verify your account to get your virtual card and debit card.",
        verification.pending ? "" : UI.actionButton("startVerify", "Verify now", "btn sm"),
      );
    }
    if (!user.cards.some((card) => card.kind === State.frontCard)) State.frontCard = user.cards[0].kind;
    const two = user.cards.length > 1;
    const cards = user.cards.map((card) => UI.bankCard(card, user.name.toUpperCase(), false, {
      front: card.kind === State.frontCard,
    })).join("");
    const hint = two
      ? UI.stackHint(State.frontCard)
      : "Your virtual card. Verify with another valid ID to also get a debit card.";
    return UI.render("ui-home-card-stack", {
      singleClass: two ? "" : " is-single",
      interaction: two ? 'data-a="swapCard" role="button" tabindex="0"' : "",
      hint,
      cards,
      eyeIcon: UI.icon("eye"),
    });
  },

  homeBrand(user) {
    return UI.render("ui-home-brand", { firstName: Fmt.firstName(user.name) });
  },

  homeTile(item) {
    return UI.render("ui-home-tile", {
      action: item.action ? item.id : "go",
      target: item.action ? "" : `data-v="${Fmt.esc(item.id)}"`,
      icon: UI.icon(item.icon),
      label: item.label,
    });
  },
});
