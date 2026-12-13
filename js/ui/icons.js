"use strict";

/** Reusable icon renderer. SVG paths are authored in the sprite in index.html. */
const UI = {};

UI.icon = (name, className = "") => UI.render("ui-icon", { name, className });
