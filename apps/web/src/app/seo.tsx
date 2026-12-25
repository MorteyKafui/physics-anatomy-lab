import { t } from "@pa/i18n";
import "@pa/i18n/seo";
import type { Metadata } from "next";

import { absolute, SITE_NAME } from "./site";

/** The site's own social card (opengraph-image.tsx). */
const SITE_CARD = "/opengraph-image";

export interface PageWords {
  /** The page's own title: the site's name is added to it. */
  title: string;
  description: string;
  /** The page's one address, without the site. */
  path: string;
  /** Its social card's path and what it shows; the site's card when it has none of its own. */
  card?: { path: string; alt: string };
  /** The title is whole as it is (the homepage). */
  whole?: boolean;
}

/**
 * Everything a public page tells a search engine or a link preview (ADR 0072). Next replaces the
 * layout's `openGraph` and `twitter` with a page's own, so each is given in full here.
 */
export function pageMetadata({ title, description, path, card, whole }: PageWords): Metadata {
  const url = absolute(path);
  const images = [
    {
      url: absolute(card?.path ?? SITE_CARD),
      width: 1200,
      height: 630,
      alt: card?.alt ?? t("seo.site.alt"),
    },
  ];
  return {
    title: whole ? title : `${title} · ${SITE_NAME}`,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_GB",
      title,
      description,
      url,
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** Who makes the site, named the same way wherever structured data points to it. */
export const organization = () => ({
  "@type": "Organization",
  "@id": absolute("/#organization"),
  name: SITE_NAME,
  url: absolute("/"),
  logo: absolute("/icons/512"),
});

/** The homepage's: the site's name for Google's results, and who makes it. */
export const site = () => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": absolute("/#website"),
      name: SITE_NAME,
      url: absolute("/"),
      description: t("seo.home.description"),
      inLanguage: "en-GB",
      publisher: { "@id": absolute("/#organization") },
    },
    organization(),
  ],
});

/** Where a page sits: each step's name and path, from the first page to this one. */
export const breadcrumbs = (steps: readonly (readonly [name: string, path: string])[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: steps.map(([name, path], i) => ({
    "@type": "ListItem",
    position: i + 1,
    name,
    item: absolute(path),
  })),
});

/** Structured data for search engines (JSON-LD). `<` is escaped so no text can close the tag. */
export function StructuredData({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
