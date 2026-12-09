"use strict";

/** Card controls: freeze, reveal details, copy number, and the Home card stack. */
(() => {
  const findCard = (id) => Store.current().cards.find((c) => c.id === id);

  Object.assign(Actions, {
    freezeCard({ id }) {
      const card = findCard(id);
      card.frozen = !card.frozen;
      Store.save();
      Dom.toast(card.frozen ? "Card frozen." : "Card unfrozen.");
      Router.render();
    },

    /** Cards screen: reveals or hides one card's number and CVV. */
    toggleCard({ id }) {
      const revealed = State.revealedCards;
      revealed.has(id) ? revealed.delete(id) : revealed.add(id);
      Router.render();
    },

    copyCard({ id }) {
      navigator.clipboard?.writeText(findCard(id).num).then(
        () => Dom.toast("Card number copied."),
        () => Dom.toast("Copy failed.", true)
      );
    },

    /** Home: clicking the stack slides the front card down behind while the back card slides up. Only classes change, so CSS animates it. */
    swapCard() {
      const user = Store.current();
      if (user.cards.length < 2) return;
      State.frontCard = State.frontCard === "physical" ? "virtual" : "physical";
      const stack = Dom.$(".card-stack");
      stack.querySelectorAll(".bank-card").forEach((el) => {
        const front = el.dataset.kind === State.frontCard;
        el.classList.toggle("is-front", front);
        el.classList.remove("anim-front", "anim-back");
        void el.offsetWidth; // restart the animation if it is still running
        el.classList.add(front ? "anim-front" : "anim-back");
      });
      const hint = UI.stackHint(State.frontCard);
      stack.setAttribute("aria-label", hint);
      Dom.$(".stack-hint").textContent = hint;
    },
  });

})();
