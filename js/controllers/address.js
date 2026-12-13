"use strict";

/** Address dropdowns: choosing a region fills the provinces, choosing a province fills the cities. */
const Address = {
  OTHER: "__other",

  provinces: (region) => Object.keys(Places[region] || {}),
  cities: (region, province) => Places[region]?.[province] || [],

  /** <option> list with a disabled placeholder; `selected` is pre-selected. */
  options(items, selected, placeholder) {
    const empty = UI.render("ui-option-placeholder", {
      label: placeholder,
      selected: selected ? "" : "selected",
    });
    const list = items.map((item) => UI.render("ui-option", {
      value: item,
      label: item,
      selected: item === selected ? "selected" : "",
    })).join("");
    return empty + list;
  },

  /** Cities of a province plus "Other", which reveals a text box for places missing from the list. */
  cityOptions(region, province, selected) {
    const cities = Address.cities(region, province);
    const custom = selected && !cities.includes(selected);
    return (
      Address.options(cities, custom ? Address.OTHER : selected, "Select city / municipality") +
      UI.render("ui-address-other", {
        value: Address.OTHER,
        selected: custom ? "selected" : "",
      })
    );
  },

  fill(select, items, placeholder) {
    select.innerHTML = Address.options(items, "", placeholder);
    select.disabled = !items.length;
  },

  toggleOtherCity(form, show) {
    form.querySelector("[data-other-city]").hidden = !show;
    form.cityOther.required = show;
    if (show) form.cityOther.focus();
    else form.cityOther.value = "";
  },
};

Live.address = {
  change(event) {
    const el = event.target;
    const form = el.form;
    if (el.name === "region") {
      Address.fill(form.province, Address.provinces(el.value), "Select province");
      Address.fill(form.city, [], "Select city / municipality");
      Address.toggleOtherCity(form, false);
    } else if (el.name === "province") {
      form.city.innerHTML = Address.cityOptions(form.region.value, el.value, "");
      form.city.disabled = false;
      Address.toggleOtherCity(form, false);
    } else if (el.name === "city") {
      Address.toggleOtherCity(form, el.value === Address.OTHER);
    }
  },
};
