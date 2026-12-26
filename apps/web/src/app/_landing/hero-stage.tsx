"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import { colour, topicHue } from "@pa/ui";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { canvasPainter, dotPainter, ease, type Dot } from "./hero-dots";
import { landing, SCENES, sceneAria, SIN_THETA_EDGE, type Scene } from "./scenes";
import { stillPage } from "./use-lite";

/** Drawn 30 times a second, not 60: a background needs no more, and a low-cost phone keeps the time. */
const DRAW_MS = 1000 / 30;
/** The patterns take turns in this order. */
const ORDER = ["twoSlits", "fourSlits", "oneSlit", "detector"] as const;
/** How long each pattern rests, and how long its dots take to glide to the next, ms. */
const STAY = 14_000;
const GLIDE = 4200;
/** The brightest a dot gets: a background, never a rival to the words. */
const PEAK = 0.62;
/** How far a dot's own start may lag behind the glide's, so they do not all move at once. */
const LAG = 0.28;
/** Down the page, where the dots begin under the header and where they are all there, px. */
const CLEAR = { from: 60, to: 190 } as const;
/** Places across the pattern's curve. */
const BINS = 160;

const sceneOf = (id: Scene["id"]) => SCENES.find((s) => s.id === id) ?? SCENES[0]!;
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** A pattern's intensity across the page, as a share of its brightest. */
const curveOf = (id: Scene["id"]) => {
  const scene = sceneOf(id);
  const v = Array.from({ length: BINS + 1 }, (_, i) =>
    scene.intensity(((i / BINS) * 2 - 1) * SIN_THETA_EDGE),
  );
  const top = Math.max(...v);
  return v.map((x) => x / top);
};

/** A soft round dot, drawn once and stamped, so a frame draws no gradients. */
function stampOf(colours: readonly (readonly [number, string])[], into?: HTMLCanvasElement) {
  const el = into ?? document.createElement("canvas");
  el.width = el.height = 16;
  const g = el.getContext("2d");
  if (!g) return el;
  const r = g.createRadialGradient(8, 8, 0, 8, 8, 8);
  for (const [at, c] of colours) r.addColorStop(at, c);
  g.fillStyle = r;
  g.fillRect(0, 0, 16, 16);
  return el;
}

/**
 * The hero, around its server-rendered words (design/mockups/redesign/home.html, ADR 0062). Behind
 * them is a real slit experiment, made calm: one steady set of soft dots, each placed by the
 * physics, that fade in and out slowly. The slits change by themselves, and every dot glides to
 * its place in the new pattern as the curve under the words changes with it. It starts once the
 * page has loaded and the browser is idle, pauses off screen and in a hidden tab, and in Lite mode
 * or with reduced motion draws one finished pattern and stops.
 */
export function HeroStage({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lab = useRef<HTMLDivElement>(null);
  const area = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const [scene, setScene] = useState<Scene["id"]>(ORDER[0]);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const settings = { peak: PEAK, lag: LAG, clear: CLEAR };
    let painter: NonNullable<ReturnType<typeof canvasPainter>>;
    const still = stillPage();
    let w = 0;
    let h = 0;
    let dpr = 1;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let turn = 0;
    let visible = true;
    // Something other than the dots' age has changed: the colour and the curve are drawn again.
    let fresh = true;
    let from: Scene["id"] = ORDER[0];
    let to: Scene["id"] = ORDER[0];
    let began = -2 * GLIDE;
    let was = curveOf(from);
    let is = was;
    let dots: Dot[] = [];
    const stamp = document.createElement("canvas");
    const text = rgb(colour.text).join(",");
    const pale = stampOf([
      [0, `rgba(${text},.9)`],
      [1, `rgba(${text},0)`],
    ]);

    const born = (): Dot => {
      const u = landing(sceneOf(to));
      return {
        u,
        v: u,
        y: Math.random(),
        wait: Math.random() * LAG,
        born: clock,
        life: 9000 + Math.random() * 9000,
        size: 2.2 + Math.random() * 1.6,
        pale: Math.random() < 0.14,
      };
    };

    const size = () => {
      w = el.clientWidth;
      // Soft dots look the same at one pixel to the pixel, and a phone draws half as much.
      dpr = w < 700 ? 1 : Math.min(1.5, window.devicePixelRatio || 1);
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      const count = Math.round(Math.min(6500, (w * h) / (w < 700 ? 400 : 215)));
      // Already part of the way through their lives, so the pattern is there at once.
      dots = Array.from({ length: count }, () => {
        const d = born();
        return { ...d, born: clock - Math.random() * d.life };
      });
      painter.all(dots);
      fresh = true;
    };

    const draw = () => {
      const p = (clock - began) / GLIDE;
      const k = ease(p);
      if (p <= 1.05 || fresh) {
        const a = rgb(topicHue[sceneOf(from).topic]);
        const b = rgb(topicHue[sceneOf(to).topic]);
        const c = a.map((x, i) => Math.round(x + (b[i]! - x) * k)).join(",");
        stampOf(
          [
            [0, `rgba(${c},1)`],
            [0.45, `rgba(${c},.75)`],
            [1, `rgba(${c},0)`],
          ],
          stamp,
        );
        painter.stamps(stamp, pale);
        lab.current?.style.setProperty("--pa-hue", `rgb(${c})`);
        let path = "";
        for (let i = 0; i <= BINS; i++) {
          const y = 99 - 88 * (was[i]! + (is[i]! - was[i]!) * k);
          path += `${i ? "L" : "M"}${((i / BINS) * 1000).toFixed(1)} ${y.toFixed(2)}`;
        }
        line.current?.setAttribute("d", path);
        area.current?.setAttribute("d", `${path}L1000 100L0 100Z`);
        fresh = false;
      }
      painter.draw({ clock, glide: p, width: w, height: h, dpr });
    };

    const change = () => {
      from = to;
      to = ORDER[++turn % ORDER.length]!;
      was = is;
      is = curveOf(to);
      began = clock;
      for (const d of dots) {
        d.u = d.v;
        d.v = landing(sceneOf(to));
      }
      painter.all(dots);
      setScene(to);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const gliding = clock - began <= GLIDE;
      if (now - last < Math.max(DRAW_MS, gliding ? 0 : painter.restMs) - 2) return;
      const dt = Math.min(120, Math.max(0, now - last));
      last = now;
      clock += dt;
      // One whose time runs out on the way waits, unseen, until the others have arrived.
      if (!gliding)
        for (let i = 0; i < dots.length; i++) {
          if (clock - dots[i]!.born < dots[i]!.life) continue;
          dots[i] = born();
          painter.one(i, dots[i]!);
        }
      if (clock - began > GLIDE + STAY) change();
      draw();
    };

    const sync = () => {
      cancelAnimationFrame(raf);
      if (!visible || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      sync();
    });
    const sized = new ResizeObserver(() => {
      if (el.clientWidth === w && el.clientHeight === h) return;
      size();
      draw();
    });

    // The card may take its memory back (a laptop waking): the dots are given to it again.
    const lost = (e: Event) => e.preventDefault();
    const restored = () => {
      painter = dotPainter(el, settings)?.painter() ?? painter;
      fresh = true;
      painter.all(dots);
      draw();
    };
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", restored);

    let idle = 0;
    let asking = 0;
    const start = () => {
      // One still picture is not worth starting the card for.
      const card = still ? undefined : dotPainter(el, settings);
      const paint = () => {
        if (card && !card.ready()) {
          asking = window.setTimeout(paint, 50);
          return;
        }
        const found = card?.painter() ?? canvasPainter(el, settings);
        if (!found) return;
        painter = found;
        show();
      };
      paint();
    };
    const show = () => {
      size();
      draw();
      el.dataset.ready = "true";
      sized.observe(el);
      if (still) return;
      seen.observe(el);
      document.addEventListener("visibilitychange", sync);
    };
    const begin = () => {
      const ric = window.requestIdleCallback as typeof window.requestIdleCallback | undefined;
      idle = ric ? ric(start, { timeout: 2000 }) : window.setTimeout(start, 200);
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    return () => {
      window.removeEventListener("load", begin);
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", restored);
      window.cancelIdleCallback?.(idle);
      clearTimeout(idle);
      clearTimeout(asking);
      cancelAnimationFrame(raf);
      seen.disconnect();
      sized.disconnect();
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <section
      id="top"
      aria-label={t("landing.hero.label")}
      className="pa-hero relative overflow-hidden bg-[var(--pa-ink-950)]"
    >
      <canvas
        ref={canvas}
        role="img"
        aria-label={t(sceneAria(sceneOf(scene)))}
        data-scene={scene}
        width={1}
        height={1}
      />
      {/* A veil behind the words, so the pattern never fights the headline. */}
      <div aria-hidden="true" className="pa-hero-veil" />
      <div className="pa-hero-words">{children}</div>
      {/* The pattern's own curve: how likely a dot is to land at each place. */}
      <div ref={lab} className="pa-hero-curve" aria-hidden="true">
        <svg viewBox="0 0 1000 100" preserveAspectRatio="none">
          <path ref={area} className="fill" />
          <path ref={line} className="line" />
        </svg>
      </div>
    </section>
  );
}
