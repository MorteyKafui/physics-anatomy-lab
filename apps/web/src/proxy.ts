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
  // The hosted site is only ever secure (wrangler.jsonc): without that, browsers switch off offline use
  // and the random ids that saved work needs. A computer trying the Worker out has no certificate.
  const { protocol, hostname } = request.nextUrl;
  if (process.env.HTTPS_ONLY === "1" && protocol === "http:" && hostname !== "localhost") {
    const secure = new URL(request.url);
    secure.protocol = "https:";
    return NextResponse.redirect(secure, 308);
  }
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
  // Until launch the hosted site stays out of search results (wrangler.jsonc).
  if (process.env.NO_INDEX === "1") response.headers.set("X-Robots-Tag", "noindex");
  return response;
}

export const config = {
  // Everything but Next's own built files and the service worker, whose own policy would be this one.
  // No request may ask to be left out: a page answered to a prefetch may be the one that is shown, and
  // "not found" is a page too, whatever the address.
  matcher: ["/((?!_next/static|_next/image|sw\\.js$).*)"],
};
