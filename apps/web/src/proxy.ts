import { NextResponse, type NextRequest } from "next/server";

import { contentSecurityPolicy, cspHeaderName, cspMode, newNonce } from "@pa/security";

/** The pages that were for accounts and classes; each now redirects to `/` with a 307. */
const OLD_ACCOUNT_PAGES = /^\/(sign-in|join|account|teach)(\/|$)/;

/**
 * Every page gets a new nonce and a Content Security Policy that names it (ASVS brief, option A).
 * Next reads the policy from the request, adds the nonce to its own scripts, and the response
 * carries the same policy to the browser. It is enforced;
 * `CSP_MODE=report` turns it back to Report-Only (ADR 0046).
 */
export function proxy(request: NextRequest) {
  // The account and class pages are gone (ADR 0050): old links and bookmarks land home.
  if (OLD_ACCOUNT_PAGES.test(request.nextUrl.pathname)) {
    return NextResponse.redirect(new URL("/", request.url), 307);
  }
  const nonce = newNonce();
  const policy = contentSecurityPolicy({
    nonce,
    dev: process.env.NODE_ENV === "development",
    https: request.nextUrl.protocol === "https:",
    // The print sheets preview their PDF in an <object> (src/app/lab/sheets/screen.tsx).
    objects: ["blob:"],
  });
  const header = cspHeaderName(cspMode(process.env.CSP_MODE));

  const headers = new Headers(request.headers);
  headers.set(header, policy);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set(header, policy);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: not the API, Next's static files, the service worker, icons or fonts, and
      // not the router's prefetches, which carry no scripts.
      source:
        "/((?!api/|_next/static|_next/image|sw\\.js|favicon\\.ico|icon\\.svg|icons/|fonts/|manifest\\.webmanifest).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
