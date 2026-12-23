"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/landing";
import { colour, topicHue } from "@pa/ui";
import { useEffect, useRef, useState, type ReactNode } from "react";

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
/** Slow away, slow to a stop (a quintic), so no dot starts or stops with a jerk. */
const ease = (p: number) => {
  const x = Math.min(1, Math.max(0, p));
  return x * x * x * (x * (6 * x - 15) + 10);
};
/** A pattern's intensity across the page, as a share of its brightest. */
const curveOf = (id: Scene["id"]) => {
  const scene = sceneOf(id);
  const v = Array.from({ length: BINS + 1 }, (_, i) =>
    scene.intensity(((i / BINS) * 2 - 1) * SIN_THETA_EDGE),
  );
  const top = Math.max(...v);
  return v.map((x) => x / top);
};

interface Dot {
  /** Where it is across the page in the pattern before and in this one, -1 to 1. */
  u: number;
  v: number;
  /** Down the page, 0 to 1. */
  y: number;
  wait: number;
  age: number;
  life: number;
  size: number;
  pale: boolean;
}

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
    const g = el?.getContext("2d");
    if (!el || !g) return;
    const still = stillPage();
    let w = 0;
    let h = 0;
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
        age: 0,
        life: 9000 + Math.random() * 9000,
        size: 2.2 + Math.random() * 1.6,
        pale: Math.random() < 0.14,
      };
    };

    const size = () => {
      w = el.clientWidth;
      // Soft dots look the same at one pixel to the pixel, and a phone draws half as much.
      const dpr = w < 700 ? 1 : Math.min(1.5, window.devicePixelRatio || 1);
      h = el.clientHeight;
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      const count = Math.round(Math.min(6500, (w * h) / (w < 700 ? 400 : 215)));
      // Already part of the way through their lives, so the pattern is there at once.
      dots = Array.from({ length: count }, () => {
        const d = born();
        return { ...d, age: Math.random() * d.life };
      });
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
      g.clearRect(0, 0, w, h);
      for (const d of dots) {
        const fade = Math.sin((Math.PI * d.age) / d.life);
        if (fade < 0.06) continue;
        const u = d.u + (d.v - d.u) * ease((p - d.wait) / (1 - LAG));
        const s = d.size * 2;
        const y = d.y * h;
        // Nothing behind the header, then more until the pattern is whole.
        const clear = Math.min(1, (y - CLEAR.from) / (CLEAR.to - CLEAR.from));
        if (clear <= 0) continue;
        g.globalAlpha = PEAK * fade * clear * (d.pale ? 0.8 : 1);
        g.drawImage(d.pale ? pale : stamp, w / 2 + u * w * 0.49 - s / 2, y - s / 2, s, s);
      }
      g.globalAlpha = 1;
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
      setScene(to);
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - last < DRAW_MS - 2) return;
      const dt = Math.min(100, Math.max(0, now - last));
      last = now;
      clock += dt;
      const gliding = clock - began <= GLIDE;
      dots.forEach((d, i) => {
        d.age += dt;
        if (d.age < d.life) return;
        // One whose time runs out on the way waits, unseen, until the others have arrived.
        if (gliding) d.age = d.life;
        else dots[i] = born();
      });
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

    let idle = 0;
    const start = () => {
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
      window.cancelIdleCallback?.(idle);
      clearTimeout(idle);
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
