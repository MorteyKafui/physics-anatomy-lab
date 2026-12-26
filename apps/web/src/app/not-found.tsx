import { t } from "@pa/i18n";
import "@pa/i18n/people";
import type { Metadata } from "next";
import Link from "next/link";

import { BUTTON, PeoplePage } from "./_people/people-page";

export const metadata: Metadata = {
  title: `${t("people.missing.title")} · Physics Anatomy`,
  robots: { index: false },
};

/** Any address with no page: said plainly, with the two ways on. */
export default function NotFound() {
  return (
    <PeoplePage title={t("people.missing.title")}>
      <p className="m-0 text-lg">{t("people.missing.about")}</p>
      <div className="flex flex-wrap gap-3">
        <Link prefetch={false} href="/experiments" className={BUTTON}>
          {t("people.missing.experiments")}
        </Link>
        <Link prefetch={false} href="/simulations" className={BUTTON}>
          {t("people.missing.simulations")}
        </Link>
      </div>
    </PeoplePage>
  );
}
