import { t } from "@pa/i18n";
import type { Metadata } from "next";

import { pageMetadata } from "../../seo";
import { LegalDocument } from "../legal-document";
import markdown from "../privacy.md?raw";

export const metadata: Metadata = pageMetadata({
  title: t("seo.privacy.title"),
  description: t("seo.privacy.description"),
  path: "/privacy",
});

/**
 * The Privacy Policy from the Legal and Policy Pack, as a draft until UEW's review (D25). The text is
 * bundled at build time: pages render on each request for their CSP nonce, and the server has
 * no files to read.
 */
export default function Page() {
  return <LegalDocument markdown={markdown} />;
}
