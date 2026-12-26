"use client";

import Link from "next/link";
import { useState, type ComponentProps } from "react";

import { liteOn } from "./lite";

/**
 * A link that fetches its page when someone is about to follow it: as the pointer, a finger or the
 * keyboard reaches it. Pages render on each request (ADR 0046), so fetching every link's page up
 * front would ask for a render each; this asks for one, and the press that follows opens at once.
 * In Lite mode it fetches nothing until the press.
 */
export function WarmLink({
  onPointerEnter,
  onTouchStart,
  onFocus,
  ...link
}: Omit<ComponentProps<typeof Link>, "prefetch">) {
  const [warm, setWarm] = useState(false);
  const warmUp = () => setWarm(!liteOn());
  return (
    <Link
      {...link}
      prefetch={warm}
      onPointerEnter={(e) => {
        warmUp();
        onPointerEnter?.(e);
      }}
      onTouchStart={(e) => {
        warmUp();
        onTouchStart?.(e);
      }}
      onFocus={(e) => {
        warmUp();
        onFocus?.(e);
      }}
    />
  );
}
