"use client";

import { usePluck } from "@pa/ui/lib/pluck";
import Link from "next/link";
import { useRef, type ReactNode } from "react";

/**
 * A link whose underline is plucked on hover (lib/pluck.ts,
 * https://microinteractions.dev/plucked-underline/), in the public header and footer. The current
 * page keeps its own persistent line and is not plucked: the pluck is hover feedback, not the page
 * marker.
 */
export function PluckedLink({
  href,
  current,
  className = "",
  children,
}: {
  href: string;
  current?: "page" | "true" | undefined;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLAnchorElement>(null);
  usePluck(ref, !current);
  return (
    <Link
      ref={ref}
      prefetch={false}
      href={href}
      aria-current={current}
      className={`pa-pluck ${className}`.trim()}
    >
      {children}
      {current ? null : (
        <svg
          className="pa-pluck-string"
          viewBox="0 0 100 12"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 6 Q50 16 100 6" />
        </svg>
      )}
    </Link>
  );
}
