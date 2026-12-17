/**
 * A link's underline that bends where the pointer enters and rings out like a plucked string,
 * slower for a longer link. From the Plucked underline study,
 * https://microinteractions.dev/plucked-underline/: the event order, the 13ms a pixel (400 to
 * 1200ms) and the damped linear() curve in styles.css are the study's, wired here as a React hook
 * in place of its custom element. The link holds `.pa-pluck-text` and an `svg.pa-pluck-string`.
 */
import { useEffect, type RefObject } from "react";

const MS_PER_PX = 13;
const MIN_MS = 400;
const MAX_MS = 1200;
const TOUCH_GRACE_MS = 50;
/** One timestamp shared by every link: iOS follows a tap with emulated mouse events. */
let touchedAt = Number.NEGATIVE_INFINITY;
/** The last pointer position on the page, shared by every link. */
let last: { x: number; y: number } | undefined;
let watching = 0;
const remember = (event: PointerEvent) => {
  last = { x: event.clientX, y: event.clientY };
};

export function usePluck(ref: RefObject<HTMLElement | null>, enabled = true) {
  useEffect(() => {
    const link = ref.current;
    const string = link?.querySelector<SVGSVGElement>("svg.pa-pluck-string");
    const path = string?.querySelector("path");
    if (!enabled || !link || !string || !path) return;
    const stop = new AbortController();
    const { signal } = stop;
    if (watching++ === 0) {
      document.addEventListener("pointermove", remember, { passive: true });
      document.addEventListener("pointerdown", remember, { passive: true });
    }
    let quiet = 0;
    let armed = false;
    let keyboardFocus = false;

    const resize = new ResizeObserver(() => {
      const width = string.getBoundingClientRect().width;
      const ms = Math.min(Math.max(width * MS_PER_PX, MIN_MS), MAX_MS);
      link.style.setProperty("--pluck-duration", `${Math.round(ms)}ms`);
    });
    resize.observe(link);

    const pluck = (clientX: number) => {
      const box = string.getBoundingClientRect();
      const x = Math.min(Math.max(((clientX - box.left) / box.width) * 100, 15), 85);
      const bend = Math.min(Math.max(box.width / 18, 2), 5);
      link.removeAttribute("data-plucked");
      link.removeAttribute("data-ringing");
      string.style.transition = path.style.transition = "none";
      link.style.setProperty("--pluck-x", `${x}%`);
      path.setAttribute("d", `M0 6 Q${x.toFixed(1)} ${(6 + bend * 2).toFixed(1)} 100 6`);
      void getComputedStyle(string).clipPath;
      void getComputedStyle(path).transform;
      string.style.transition = path.style.transition = "";
      link.setAttribute("data-plucked", "");
      link.setAttribute("data-ringing", "");
    };
    const settle = () => {
      if (!link.hasAttribute("data-plucked") && !string.getAnimations().length)
        link.removeAttribute("data-ringing");
    };
    const release = () => {
      link.removeAttribute("data-plucked");
      settle();
    };
    for (const type of ["transitionend", "transitioncancel"])
      string.addEventListener(
        type,
        (event) => {
          if (event.target === string) settle();
        },
        { signal },
      );
    const touchedRecently = () => performance.now() - touchedAt < TOUCH_GRACE_MS;
    const moved = (event: PointerEvent) =>
      event.movementX !== 0 ||
      event.movementY !== 0 ||
      !last ||
      last.x !== event.clientX ||
      last.y !== event.clientY;

    link.addEventListener(
      "pointerenter",
      (event) => {
        if (event.pointerType === "mouse" && !touchedRecently()) armed = true;
      },
      { signal },
    );
    link.addEventListener(
      "pointermove",
      (event) => {
        if (!armed || event.pointerType !== "mouse" || touchedRecently() || !moved(event)) return;
        armed = false;
        pluck(event.clientX);
      },
      { signal },
    );
    link.addEventListener(
      "pointerleave",
      (event) => {
        if (event.pointerType !== "mouse") return;
        armed = false;
        release();
      },
      { signal },
    );
    link.addEventListener(
      "pointerdown",
      (event) => {
        if (event.pointerType === "mouse") return;
        pluck(event.clientX);
        clearTimeout(quiet);
        const ms = parseFloat(link.style.getPropertyValue("--pluck-duration")) || MAX_MS;
        quiet = window.setTimeout(release, ms + 400);
      },
      { signal },
    );
    link.addEventListener(
      "pointerup",
      (event) => {
        if (event.pointerType !== "mouse") touchedAt = performance.now();
      },
      { signal },
    );
    link.addEventListener(
      "pointercancel",
      (event) => {
        if (event.pointerType === "mouse") return;
        touchedAt = performance.now();
        clearTimeout(quiet);
        release();
      },
      { signal },
    );
    link.addEventListener(
      "focus",
      () => {
        keyboardFocus = link.matches(":focus-visible");
      },
      { signal },
    );
    link.addEventListener(
      "blur",
      () => {
        const fromKeyboard = keyboardFocus;
        keyboardFocus = false;
        if (!fromKeyboard || link.hasAttribute("data-plucked")) return;
        string.style.transition = path.style.transition = "none";
        settle();
        void getComputedStyle(string).clipPath;
        void getComputedStyle(path).transform;
        string.style.transition = path.style.transition = "";
      },
      { signal },
    );
    return () => {
      stop.abort();
      resize.disconnect();
      clearTimeout(quiet);
      if (--watching === 0) {
        document.removeEventListener("pointermove", remember);
        document.removeEventListener("pointerdown", remember);
      }
    };
  }, [ref, enabled]);
}
