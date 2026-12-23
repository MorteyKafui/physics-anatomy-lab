"use client";

import { t } from "@pa/i18n";
import "@pa/i18n/catalogue";
import "@pa/i18n/landing";
import { Logo } from "@pa/ui";
import { usePluck } from "@pa/ui/lib/pluck";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

import { SIMULATIONS_HREF } from "../_landing/simulations";
import { type MenuTopic, TopicBar, TopicList } from "../_landing/topic-menu";

const focus =
  "focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-[var(--pa-accent)]";

/**
 * A main link whose underline is plucked on hover (lib/pluck.ts,
 * https://microinteractions.dev/plucked-underline/). The current page keeps its own persistent
 * line and is not plucked: the pluck is hover feedback, not the page marker.
 */
function MainLink({
  href,
  current,
  className,
  children,
}: {
  href: string;
  current: "page" | "true" | undefined;
  className: string;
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
      className={`pa-pluck ${className}`}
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

/**
 * The public pages' dark header (Practicals.dc.html): the practicals, the simulations
 * (LandingSimulations.dc.html), and about,
 * with a second row of topic menus (after oPhysics). Below 1024px all of it is in the menu. No account links (ADR 0047). `current` is "page" on /experiments itself and
 * "true" on an experiment's page, which is inside the practicals. `area` says which of the two
 * areas (ADR 0049) the page is in, so its link is the one marked current.
 */
export function SiteHeader({
  current,
  topics,
  area = "practicals",
}: {
  current: "page" | "true";
  topics: MenuTopic[];
  area?: "practicals" | "simulations" | "exam" | "about" | "other";
}) {
  const [open, setOpen] = useState(false);
  const menu = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  // Escape closes the menu, wherever in it the keyboard is, and gives focus back to its button.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);
  const links = [
    {
      href: "/experiments",
      label: t("practicals.nav.practicals"),
      current: area === "practicals" ? current : undefined,
    },
    {
      href: SIMULATIONS_HREF,
      label: t("practicals.nav.simulations"),
      current: area === "simulations" ? current : undefined,
    },
    {
      href: "/exam",
      label: t("practicals.nav.exam"),
      current: area === "exam" ? current : undefined,
    },
    {
      href: "/about",
      label: t("practicals.nav.about"),
      current: area === "about" ? current : undefined,
    },
  ];
  const linkClass = (l: (typeof links)[number], small: boolean) =>
    `${small ? "p-3" : "px-3 py-2"} no-underline hover:text-[var(--pa-text)] ${
      l.current
        ? "text-[var(--pa-text)] shadow-[inset_0_-2px_0_var(--pa-accent)]"
        : "text-[var(--pa-text-soft)]"
    } ${focus}`;
  const link = (l: (typeof links)[number], small = false) =>
    small ? (
      <Link
        key={l.href}
        prefetch={false}
        href={l.href}
        aria-current={l.current}
        onClick={() => setOpen(false)}
        className={linkClass(l, true)}
      >
        {l.label}
      </Link>
    ) : (
      <MainLink key={l.href} href={l.href} current={l.current} className={linkClass(l, false)}>
        {l.label}
      </MainLink>
    );

  return (
    <header className="bg-[var(--pa-ink-950)] text-[var(--pa-text)]">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-8 py-3.5 max-[520px]:gap-2 max-[520px]:px-4">
        <Link
          prefetch={false}
          href="/"
          aria-label={t("landing.home")}
          className={`flex min-w-0 items-center gap-2.5 text-[var(--pa-text)] no-underline max-[400px]:gap-2 [&>svg]:shrink-0 ${focus}`}
        >
          <Logo size={28} />
          <span className="whitespace-nowrap font-display text-lg font-bold max-[400px]:text-[15px] max-[359px]:hidden">
            Physics Anatomy
          </span>
        </Link>
        <nav
          aria-label={t("practicals.nav.main")}
          className="hidden items-center gap-1 text-[15px] min-[1024px]:flex"
        >
          {links.map((l) => link(l))}
        </nav>
        <div className="flex items-center gap-1.5">
          <button
            ref={toggle}
            type="button"
            aria-expanded={open}
            aria-controls={menu}
            aria-label={t("landing.menu")}
            onClick={() => setOpen((o) => !o)}
            className={`inline-flex size-10 items-center justify-center border border-[var(--pa-line-strong)] bg-transparent text-[var(--pa-text)] min-[1024px]:hidden ${focus}`}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
        </div>
      </div>
      <div className="mx-auto hidden max-w-[1280px] border-t border-[var(--pa-line)] px-[22px] py-1 min-[1024px]:block">
        <TopicBar topics={topics} label={t("landing.nav.topics")} />
      </div>
      {open && (
        <nav
          id={menu}
          aria-label={t("landing.nav.small")}
          className="flex flex-col border-t border-[var(--pa-line)] px-4 pb-3 text-[15px] min-[1024px]:hidden"
        >
          {link(links[0]!, true)}
          <TopicList topics={topics} onPick={() => setOpen(false)} />
          {links.slice(1).map((l) => link(l, true))}
        </nav>
      )}
    </header>
  );
}
