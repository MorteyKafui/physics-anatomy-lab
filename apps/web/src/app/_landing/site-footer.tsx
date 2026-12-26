import { t } from "@pa/i18n";
import "@pa/i18n/catalogue";
import "@pa/i18n/landing";
import "@pa/i18n/people";
import { Logo, topicHue } from "@pa/ui";
import Link from "next/link";

import { topicMenu } from "../experiments/catalogue";
import { GlowWord } from "./glow-word";
import { PluckedLink } from "./plucked-link";
import { SIMULATIONS_HREF } from "./simulations";

interface Place {
  readonly href: string;
  readonly label: string;
  /** A topic's colour, shown beside its name. */
  readonly hue?: string;
}

/**
 * The one footer on every public page (design/mockups/redesign/home.html, ADR 0062): who we are,
 * every place on the site in clear groups, the legal links, and the giant wordmark, whose glow
 * swings like a pendulum and follows the pointer. The topics come from the catalogue, so a new one
 * appears here with its first experiment or simulation.
 */
export function SiteFooter() {
  const topics = topicMenu().filter(
    (m) => m.practicals.length > 0 || m.simulations?.items.some((s) => s.href),
  );
  const groups: readonly { readonly title: string; readonly links: readonly Place[] }[] = [
    {
      title: t("landing.footer.explore"),
      links: [
        { href: "/experiments", label: t("landing.nav.practicals") },
        { href: SIMULATIONS_HREF, label: t("landing.nav.simulations") },
        { href: "/exam", label: t("landing.nav.exam") },
      ],
    },
    {
      title: t("landing.footer.topics"),
      links: topics.map((m) => ({
        href: m.all?.href ?? SIMULATIONS_HREF,
        label: m.name,
        hue: topicHue[m.topic],
      })),
    },
    {
      title: t("landing.footer.us"),
      links: [
        { href: "/about", label: t("people.footer.team") },
        { href: "/partners", label: t("people.footer.partners") },
      ],
    },
    {
      title: t("landing.footer.part"),
      links: [
        { href: "/contribute", label: t("people.footer.contribute") },
        { href: "/donate", label: t("people.footer.donate") },
      ],
    },
  ];
  return (
    <footer aria-label={t("landing.footer.label")} className="pa-foot">
      <div className="in">
        <div className="who">
          <Link prefetch={false} href="/">
            <Logo size={30} />
            Physics Anatomy
          </Link>
          <p>{t("landing.footer.about")}</p>
        </div>
        {groups.map((g) => (
          <nav key={g.title} aria-label={g.title} data-pairs={g.links[0]?.hue ? "" : undefined}>
            <h2>{g.title}</h2>
            <ul>
              {g.links.map((l) => (
                <li key={l.label}>
                  <PluckedLink href={l.href}>
                    {l.hue && <i aria-hidden="true" style={{ background: l.hue }} />}
                    {l.label}
                  </PluckedLink>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="end">
        <span>{t("landing.footer.copyright", { year: new Date().getFullYear() })}</span>
        <PluckedLink href="/terms">{t("landing.footer.terms")}</PluckedLink>
        <PluckedLink href="/privacy">{t("landing.footer.privacy")}</PluckedLink>
        <PluckedLink href="/notices.txt">{t("landing.footer.licences")}</PluckedLink>
        {/* "#top" goes to the top of any page, with or without a part of that name. */}
        <PluckedLink href="#top">{t("landing.footer.top")}</PluckedLink>
      </div>
      <GlowWord word="Physics Anatomy" />
    </footer>
  );
}
