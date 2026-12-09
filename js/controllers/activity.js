"use strict";

/** Activity screen: live search, filters and paging. Only the result list is redrawn, so typing never loses focus. */
(() => {
  const refresh = () => {
    const list = Dom.$("#tx-list");
    if (list) list.innerHTML = UI.activityList();
  };

  Live.activity = {
    input(event) {
      if (event.target.name !== "q") return;
      Object.assign(State.activity, { q: event.target.value, page: 1 });
      refresh();
    },
    change(event) {
      const { name, value } = event.target;
      if (name !== "type" && name !== "range") return;
      State.activity[name] = value;
      State.activity.page = 1;
      refresh();
    },
  };

  Object.assign(Actions, {
    txPage({ d }) {
      State.activity.page += Number(d);
      refresh();
    },

    txClear() {
      State.activity = History.defaults();
      Router.render();
    },
  });
})();
