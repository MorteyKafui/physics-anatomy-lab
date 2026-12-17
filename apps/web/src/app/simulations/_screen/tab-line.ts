/**
 * The sliding line under the panel's tabs on a phone: one line, moved by one transform, that
 * reaches the chosen tab in 250ms and turns from wherever it is when another tab is chosen. When
 * the chosen tab is cut off, the list scrolls on the line's clock, so both arrive together.
 * Adapted from the Tab indicator study, https://microinteractions.dev/tab-indicator/ (its timing,
 * order of operations and keyboard rules are kept as the study tuned them).
 */
import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";

/** Place the line under `tab`, in the list's own (unscaled) units. */
function lineFor(list: HTMLElement, tab: HTMLElement) {
  const box = list.getBoundingClientRect();
  const at = tab.getBoundingClientRect();
  // Boxes come back scaled by any transformed ancestor (the figure viewport); the line is local.
  const scale = list.offsetWidth ? box.width / list.offsetWidth : 1;
  const x = (at.left - box.left) / scale + list.scrollLeft;
  const width = at.width / scale;
  return `translateX(${x}px) scaleX(${width})`;
}

const FADE = 32;

/**
 * Move `[data-line]` inside the tablist at `listRef` to the tab marked `aria-selected="true"`.
 * `selected` is the chosen tab's id; `instant` is true when the keyboard chose it (a held arrow
 * key repeats faster than the line travels). `shown` is false while the tabs are not on screen.
 */
export function useTabLine(
  listRef: RefObject<HTMLElement | null>,
  selected: string | null,
  instant: RefObject<boolean>,
  shown: boolean,
) {
  const tween = useRef(0);

  // Watch the list's size and its edges: place the line again when fonts load or the list
  // resizes, and fade the edge that has more tabs past it.
  useEffect(() => {
    const list = listRef.current;
    const host = list?.parentElement;
    if (!list || !host) return;
    const line = list.querySelector<HTMLElement>("[data-line]");
    const edges = () => {
      const max = list.scrollWidth - list.clientWidth;
      host.toggleAttribute("data-more-start", list.scrollLeft > 1);
      host.toggleAttribute("data-more-end", list.scrollLeft < max - 1);
    };
    const place = () => {
      const tab = list.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (!line || !tab) return;
      const transform = lineFor(list, tab);
      if (line.getAnimations().length) {
        line.style.transform = transform;
      } else {
        line.style.transition = "none";
        line.style.transform = transform;
        void line.offsetWidth;
        line.style.transition = "";
      }
      edges();
    };
    const ro = new ResizeObserver(place);
    ro.observe(list);
    for (const tab of list.querySelectorAll('[role="tab"]')) ro.observe(tab);
    const stop = new AbortController();
    list.addEventListener("scroll", edges, { passive: true, signal: stop.signal });
    // A hand on the list takes over from the scroll the script runs.
    const halt = () => {
      cancelAnimationFrame(tween.current);
      host.removeAttribute("data-scrolling");
    };
    list.addEventListener("pointerdown", halt, { signal: stop.signal });
    list.addEventListener("wheel", halt, { passive: true, signal: stop.signal });
    // Hover waits for the mouse to move once the list has scrolled under a still cursor.
    let last = { x: Number.NaN, y: Number.NaN };
    list.addEventListener(
      "pointermove",
      (e) => {
        const moved = e.movementX || e.movementY || e.clientX !== last.x || e.clientY !== last.y;
        last = { x: e.clientX, y: e.clientY };
        if (moved && e.pointerType === "mouse") host.removeAttribute("data-scrolling");
      },
      { signal: stop.signal },
    );
    place();
    host.setAttribute("data-ready", "");
    return () => {
      host.removeAttribute("data-ready");
      stop.abort();
      ro.disconnect();
      cancelAnimationFrame(tween.current);
    };
  }, [listRef, shown]);

  // A new tab: the line moves (or jumps, from the keyboard) and the list brings the tab clear of
  // its fade on the line's clock.
  useLayoutEffect(() => {
    const list = listRef.current;
    const host = list?.parentElement;
    const line = list?.querySelector<HTMLElement>("[data-line]");
    const tab = list?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
    if (!list || !host || !line || !tab || !host.hasAttribute("data-ready")) return;
    cancelAnimationFrame(tween.current);
    const jump = instant.current;
    const transform = lineFor(list, tab);
    if (jump) {
      line.style.transition = "none";
      line.style.transform = transform;
      void line.offsetWidth;
      line.style.transition = "";
    } else line.style.transform = transform;
    // Scroll the chosen tab clear of the fades, clamped to the list's range.
    const max = list.scrollWidth - list.clientWidth;
    const left = tab.offsetLeft;
    const right = left + tab.offsetWidth;
    let to = list.scrollLeft;
    if (left - FADE < list.scrollLeft) to = left - FADE;
    else if (right + FADE > list.scrollLeft + list.clientWidth)
      to = right + FADE - list.clientWidth;
    to = Math.max(0, Math.min(max, to));
    const from = list.scrollLeft;
    if (Math.abs(to - from) < 0.5) return;
    // The line's duration, from its own style: reduced motion removes the transition, so 0.
    const duration = jump ? 0 : parseFloat(getComputedStyle(line).transitionDuration) * 1000 || 0;
    if (!duration) {
      list.scrollLeft = to;
      return;
    }
    host.setAttribute("data-scrolling", "");
    let start = 0;
    const step = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / duration);
      list.scrollLeft = from + (to - from) * (1 - (1 - t) ** 5);
      if (t < 1) tween.current = requestAnimationFrame(step);
    };
    tween.current = requestAnimationFrame(step);
  }, [listRef, selected, instant]);
}
