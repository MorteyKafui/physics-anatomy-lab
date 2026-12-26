import { t } from "@pa/i18n";
import "@pa/i18n/people";
import { Logo } from "@pa/ui";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: `${t("people.missing.title")} · Physics Anatomy`,
  robots: { index: false },
};

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--pa-accent)]";
const BUTTON = `border border-[var(--pa-on-paper)] px-3.5 py-2 font-medium text-[var(--pa-on-paper)] no-underline ${FOCUS}`;

/**
 * Any address with no page: said plainly, with the two ways on. Next puts whatever this page needs
 * into every other page's download, so it has no site header or footer.
 */
export default function NotFound() {
  return (
    <div className="min-h-dvh bg-[var(--pa-paper)] text-[var(--pa-on-paper)]">
      <header className="border-b border-[var(--pa-paper-line)]">
        <div className="mx-auto flex max-w-[720px] px-4 py-4 sm:px-8">
          <Link
            prefetch={false}
            href="/"
            className={`flex items-center gap-2.5 text-[var(--pa-on-paper)] no-underline ${FOCUS}`}
          >
            <Logo size={24} />
            <span className="font-display text-base font-bold">Physics Anatomy</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto flex max-w-[720px] flex-col gap-5 px-4 py-12 sm:px-8">
        <h1 className="m-0 font-display text-[clamp(40px,6vw,60px)] leading-none font-extrabold tracking-[-0.03em]">
          {t("people.missing.title")}
        </h1>
        <p className="m-0 text-lg">{t("people.missing.about")}</p>
        <div className="flex flex-wrap gap-3">
          <Link prefetch={false} href="/experiments" className={BUTTON}>
            {t("people.missing.experiments")}
          </Link>
          <Link prefetch={false} href="/simulations" className={BUTTON}>
            {t("people.missing.simulations")}
          </Link>
        </div>
      </main>
    </div>
  );
}
