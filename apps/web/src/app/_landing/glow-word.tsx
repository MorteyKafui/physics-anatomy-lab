"use client";

import { useEffect, useRef } from "react";

/**
 * The footer's giant wordmark. Decoration only: the word is generated content, so it is not text a
 * screen reader or a contrast check reads. A soft red-orange glow swings across the letters like
 * the logo's bob; when the pointer is over the word the glow follows it instead. Reduced motion
 * keeps the glow still in the middle (landing.css). It swings only while it is on screen: moving
 * light through letters is redrawn every frame, a sixth of a low-cost phone's time.
 */
export function GlowWord({ word }: { word: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const seen = new IntersectionObserver(([entry]) =>
      el.toggleAttribute("data-seen", entry?.isIntersecting ?? false),
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--gx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--gy", `${((e.clientY - r.top) / r.height) * 100}%`);
  };
  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-word={word}
      onPointerEnter={() => ref.current?.setAttribute("data-follow", "")}
      onPointerMove={move}
      onPointerLeave={() => ref.current?.removeAttribute("data-follow")}
      className="pa-glow-word mb-[-0.12em] select-none whitespace-nowrap pt-8 text-center font-display text-[clamp(56px,12.6vw,182px)] font-extrabold leading-[0.78] tracking-[-0.05em] before:content-[attr(data-word)]"
    />
  );
}
