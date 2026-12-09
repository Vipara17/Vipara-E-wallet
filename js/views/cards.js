"use strict";

/** Cards: one physical and one virtual Visa card. */
(() => {
  const COPY = {
    physical: {
      title: "Physical card",
      text: "Your Vipara debit card for shops and ATMs. Freeze it right away if you misplace it.",
    },
    virtual: {
      title: "Virtual card",
      text: "For online payments. Use it anywhere Visa is accepted.",
    },
  };

  function section(card, holder, cancelButton = "") {
    const revealed = State.revealedCards.has(card.id);
    const info = COPY[card.kind];
    return UI.render("ui-card-section", {
      card: UI.bankCard(card, holder, revealed),
      title: info.title,
      description: info.text,
      id: card.id,
      eyeIcon: UI.icon(revealed ? "eyeOff" : "eye"),
      revealLabel: revealed ? "Hide details" : "Show details",
      copyIcon: UI.icon("copy"),
      freezeClass: card.frozen ? "" : "sec",
      freezeIcon: UI.icon(card.frozen ? "unlock" : "lock"),
      freezeLabel: card.frozen ? "Unfreeze" : "Freeze",
      cancelButton,
    });
  }

  Views.cards = () => {
    const user = Store.current();
    const verification = Verify.of(user);
    if (!user.cards.length) {
      const message = verification.pending
        ? "Your verification is under review. Your cards appear as soon as it is approved."
        : "Cards are for verified accounts. A Student ID earns a virtual card; any other valid ID earns a virtual card and a debit card.";
      return UI.render("view-cards", {
        cards: UI.noCards(message, verification.pending ? "" : UI.actionButton("startVerify", "Verify now", "btn sm"), "No cards yet", UI.cancelButton()),
        more: "",
      });
    }

    const more = user.cards.length < Cards.KINDS.length && !verification.pending
      ? UI.noCards(
        "Verify with another valid ID (not a Student ID) to get your physical debit card.",
        UI.actionButton("startVerify", "Verify more", "btn sm"),
        "Debit card locked",
      )
      : "";
    return UI.render("view-cards", {
      cards: UI.render("ui-card-scene", {
        sections: user.cards.map((card, index) => section(
          card,
          user.name.toUpperCase(),
          index === user.cards.length - 1 ? UI.cancelButton() : "",
        )).join(""),
      }),
      more,
    });
  };
})();
