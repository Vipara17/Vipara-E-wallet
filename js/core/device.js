"use strict";

/** Device checks. */
const Device = {
  /** True on phones and tablets. iPadOS reports itself as a Mac, so touch support is checked too. */
  isMobile() {
    if (navigator.userAgentData?.mobile !== undefined) return navigator.userAgentData.mobile;
    return (
      /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent || "") ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    );
  },
};
