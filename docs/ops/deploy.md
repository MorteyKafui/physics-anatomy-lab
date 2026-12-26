# Putting the site on the web

**Not tried yet.** The site has no host. These are the steps agreed in the plan (ADR 0002 and "Software factory"),
checked against the tools' own pages on 26 December 2026. The hosting trial in the plan's Phase 0 proves or
corrects them.

## Before the first deployment

Only Mortey can do these:

1. A trademark search on the name, then the domain.
2. A Cloudflare account with two-step sign-in, on the Workers paid plan (why: [costs](costs.md)), with a spending
   limit and an email alert.
3. The blanks in the Terms and Privacy pages, after UEW's review.

## The hosting trial

On a branch, with nothing public:

1. Add `@opennextjs/cloudflare` (1.21 supports the Next 16.5 we use) and `wrangler`, and a `wrangler` config with
   the Worker's name, its files, and a CPU limit for each page.
2. Build with `SITE_URL` set to the staging address. Without it links, the sitemap and social cards point at
   `localhost`.
3. Deploy to a `workers.dev` address and check, there and not on this computer:
   - [ ] Every page has the Content Security Policy with a new nonce each time. It is set in `src/proxy.ts`, the
         part most likely to behave differently on Workers.
   - [ ] `e2e/tests/security-headers.spec.ts`, `offline.spec.ts` and one beginner run pass against that address.
   - [ ] `/sw.js` and pages are never cached by Cloudflare; files under `/_next/static` are, for good.
   - [ ] Cloudflare adds no script of its own to a page. Its web analytics must stay off (ADR 0050).
   - [ ] The time each page takes, for the cost estimate.
   - [ ] The low-cost phone opens the lab, then works in aeroplane mode.

## Each release, once that works

1. Everything on `main` has passed CI. A merge puts it on staging.
2. Open staging on a phone: do one experiment to its report, and open one simulation.
3. Tag the version, approve it, and it goes to production.
4. Open the real address, then watch the error tracker for an hour.
5. If something is wrong, go back first and find out why after: [when something breaks](incidents.md).

## What a visitor notices

Someone with the site open keeps the version they have. The new one is fetched in the background, takes over once
it is complete, and is used from the next page they open. Saved work is kept: each attempt remembers the version it
was made with (ADR 0075).
