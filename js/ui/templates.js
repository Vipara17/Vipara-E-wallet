"use strict";

/** Render trusted HTML templates from index.html; ordinary values are always escaped. */
Object.assign(UI, {
  render(templateId, data = {}) {
    const source = document.getElementById(templateId);
    if (!source || !(source instanceof HTMLTemplateElement)) {
      throw new Error(`Missing HTML template: ${templateId}`);
    }
    return source.innerHTML.replace(/\{\{\{(\w+)\}\}\}|\{\{(\w+)\}\}/g, (_match, raw, escaped) => {
      const key = raw || escaped;
      const value = data[key];
      return raw ? String(value == null ? "" : value) : Fmt.esc(value == null ? "" : value);
    });
  },
});
