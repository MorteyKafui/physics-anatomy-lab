import { t } from "@pa/i18n";
import "@pa/i18n/catalogue";
import "@pa/i18n/landing";
import type { ReactNode } from "react";

import "../_landing/landing.css";
import { SiteFooter } from "../_landing/site-footer";
import { topicMenu } from "./catalogue";
import { SiteHeader } from "./site-header";

/**
 * The practicals' header and footer (Practicals.dc.html), around /experiments and each
 * experiment's page: the dark header, and the footer with its giant wordmark.
 */
export function SiteFrame({
  children,
  current = "true",
  area = "practicals",
}: {
  children: ReactNode;
  /** "page" on /experiments itself; an experiment's page is inside the practicals. */
  current?: "page" | "true";
  /** The area the page is in (ADR 0049): its header link is marked current, if it has one. */
  area?: "practicals" | "simulations" | "exam" | "about" | "other";
}) {
  return (
    <div className="bg-[var(--pa-paper)] text-[var(--pa-on-paper)]">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-[var(--pa-on-paper)] focus:px-4 focus:py-2 focus:text-[var(--pa-paper)]"
      >
        {t("landing.skip")}
      </a>
      <SiteHeader current={current} area={area} topics={topicMenu()} />
      <main id="content">{children}</main>
      <SiteFooter />
    </div>
  );
}
