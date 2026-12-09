"use strict";

Views.activity = () => {
  const filters = State.activity;
  return UI.render("view-activity", {
    search: UI.field("Search", "q", {
      type: "search",
      placeholder: "Name, note, reference no. or amount",
      value: filters.q,
      autocomplete: "off",
      "aria-controls": "tx-list",
    }),
    type: UI.activitySelect("Type", "type", History.types, filters.type),
    range: UI.activitySelect("Date", "range", History.ranges, filters.range),
    list: UI.activityList(),
    cancelButton: UI.cancelButton(),
  });
};
