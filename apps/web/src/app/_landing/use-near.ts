"use client";

import { useEffect, useRef, useState } from "react";

/** Whether the box has come within a screen of view yet: what is heavy waits until then. */
export function useNear() {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const seen = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          seen.disconnect();
        }
      },
      { rootMargin: "100% 0px" },
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  return { box, near };
}
