import { t } from "@pa/i18n";
import "@pa/i18n/catalogue";
import "@pa/i18n/landing";
import Link from "next/link";

import { GlowWord } from "./glow-word";
import { SIMULATIONS_HREF } from "./simulations";

/**
 * The one footer on every public page (the landing page, the practicals, the simulations, about
 * and the legal pages): the copyright, the legal links and the giant wordmark, whose glow swings
 * like a pendulum and follows the pointer.
 */
export function SiteFooter() {
  return (
    <footer
      aria-label={t("landing.footer.label")}
      className="overflow-hidden bg-[var(--pa-ink-950)] text-[var(--pa-text-soft)]"
    >
      <div className="mx-auto flex max-w-[1280px] flex-wrap justify-between gap-4 px-8 pt-12 text-sm max-[520px]:px-4">
        <span>{t("practicals.footer.made", { year: new Date().getFullYear() })}</span>
        <span className="flex flex-wrap gap-x-5 gap-y-2">
          {[
            { href: "/experiments", label: t("landing.nav.practicals") },
            { href: SIMULATIONS_HREF, label: t("landing.nav.simulations") },
            { href: "/about", label: t("landing.nav.about") },
            { href: "/terms", label: t("landing.footer.terms") },
            { href: "/privacy", label: t("landing.footer.privacy") },
          ].map((l) => (
            <Link
              key={l.href}
              prefetch={false}
              href={l.href}
              className="text-[var(--pa-text-soft)] hover:text-[var(--pa-text)]"
            >
              {l.label}
            </Link>
          ))}
        </span>
      </div>
      <GlowWord word="Physics Anatomy" />
    </footer>
  );
}
