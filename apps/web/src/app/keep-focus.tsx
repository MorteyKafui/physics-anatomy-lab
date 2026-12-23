"use client";

import { useEffect } from "react";

/** Where focus goes when what held it is gone: the part of the screen that took its place. */
const HOME = "[data-focus-home]";
/** How long the page is given to finish drawing round it, ms. */
const SETTLE_MS = 3000;
const seen = (el: Element) => el.checkVisibility() && !el.closest("[inert]");

/**
 * Keeps the keyboard's place on every page. A press often takes its own button away (a step is
 * finished, an offer is turned down, a card is closed), and the browser then drops focus to the
 * page itself: the ring vanishes, and the next Tab starts again from the top. Here it goes on to
 * the screen's home, which each screen names with `data-focus-home`, or else to the page's title.
 *
 * Only focus that was lost this way is moved. A press on empty space, a dialog that hands focus
 * back, and a screen that places it itself are all left alone.
 */
export function KeepFocus() {
  useEffect(() => {
    let held: Element | undefined;
    let waiting = 0;
    let keyed = false;
    let followed: HTMLElement | undefined;
    let settled = 0;
    const take = (e: FocusEvent) => {
      held = e.target instanceof Element ? e.target : undefined;
    };
    // Pressing on nothing lets go of it on purpose.
    const letGo = (e: PointerEvent) => {
      if (e.target instanceof Element && !held?.contains(e.target)) held = undefined;
    };
    // What the new part of the screen draws may arrive after it and push it away: for a moment, it is
    // brought back each time the page grows, until the next press.
    const settling = new ResizeObserver(() => {
      if (followed && document.activeElement === followed)
        followed.scrollIntoView({ block: "nearest" });
    });
    const unfollow = () => {
      followed = undefined;
      settling.disconnect();
      clearTimeout(settled);
    };
    const follow = (el: HTMLElement) => {
      followed = el;
      settling.observe(document.body);
      settled = window.setTimeout(unfollow, SETTLE_MS);
    };
    const check = () => {
      waiting = 0;
      if (!held || held.isConnected || document.activeElement !== document.body) return;
      // A window still open keeps focus to itself.
      if (document.querySelector('[aria-modal="true"]')) return;
      const home =
        [...document.querySelectorAll<HTMLElement>(HOME)].find(seen) ??
        [...document.querySelectorAll<HTMLElement>("main h1, h1")].find(seen);
      // What takes its place may still be loading: it is looked for again as the page changes.
      if (!home) return;
      if (home.tabIndex < 0 && !home.hasAttribute("tabindex")) home.tabIndex = -1;
      held = undefined;
      // Brought into sight for the keyboard; a press by hand must not scroll the page away.
      home.focus({ preventScroll: !keyed });
      if (keyed) follow(home);
    };
    const byKey = () => {
      keyed = true;
      unfollow();
    };
    const byHand = () => {
      keyed = false;
      unfollow();
    };
    // After whatever the screen itself does about focus, which it does in a frame's time.
    const changed = new MutationObserver(() => {
      if (!held || held.isConnected || waiting) return;
      waiting = window.setTimeout(check, 60);
    });
    changed.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("focusin", take);
    document.addEventListener("pointerdown", letGo, true);
    document.addEventListener("pointerdown", byHand, true);
    document.addEventListener("keydown", byKey, true);
    return () => {
      changed.disconnect();
      unfollow();
      clearTimeout(waiting);
      document.removeEventListener("focusin", take);
      document.removeEventListener("pointerdown", letGo, true);
      document.removeEventListener("pointerdown", byHand, true);
      document.removeEventListener("keydown", byKey, true);
    };
  }, []);
  return null;
}
