"use strict";

/*
  Registries that features plug into. Adding a feature means adding a file that
  registers into these objects, with no changes to the router or event wiring.

  Views    name → () => HTML string for a screen
  Actions  data-a="name" → (dataset, element) => void        (clicks)
  Forms    data-f="name" → (values, form) => void            (submits)
  Live     data-live="name" → { input, change, keydown }     (field-level events)
*/
const Views = {};
const Actions = {};
const Forms = {};
const Live = {};
