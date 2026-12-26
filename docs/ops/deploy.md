# Putting the site on the web

**The hosting trial has begun** (ADR 0002). The site builds as a Cloudflare Worker and passes the security, offline
and open lab browser tests in Cloudflare's runtime on a computer. It has not been checked on Cloudflare itself yet.

## Before the first deployment

Only Mortey can do these:

1. A trademark search on the name, then the domain.
2. A Cloudflare account with two-step sign-in, on the Workers paid plan (why: [costs](costs.md)), with a spending
   limit and an email alert.
3. The blanks in the Terms and Privacy pages, after UEW's review.

## The settings in Cloudflare

Workers & Pages, the site's Worker, Settings, Build. The repository is a workspace of many projects, so Cloudflare's
own defaults do not find the site.

| Setting                   | Value                                                                                           |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| Root directory            | empty: the top of the repository                                                                |
| Build command             | `bun run cf:build`                                                                              |
| Deploy command            | `bun run cf:deploy`                                                                             |
| Builds for other branches | on is safe: they are uploaded beside the live site, not on it (`apps/web/scripts/cf-deploy.ts`) |
| Build variable `SITE_URL` | the site's address, such as `https://physicsanatomy.org`                                        |

- **Not `wrangler deploy`.** It leaves out the pictures drawn during the build, and links then have no preview.
- **The Worker's name** has to be the `name` in `apps/web/wrangler.jsonc`.
- **`SITE_URL`** is fixed when the site is built. Without it a build on Cloudflare uses the trial address in
  `apps/web/next.config.ts`, so set it when the site moves to its own domain.
- **Search engines are kept out** by `NO_INDEX` in `wrangler.jsonc`, because the legal pages are drafts. Taking it
  away is part of launching.

To try it on a computer: `bun run cf:build`, then `bun run --cwd apps/web cf:preview`.

## The hosting trial

1. The setup above: `apps/web/wrangler.jsonc`, `open-next.config.ts` and `public/_headers`. The adapter calls its
   support for `src/proxy.ts`, which sets the security policy, experimental: check it again whenever the adapter or
   Next is updated.
2. Deploy, with the settings above.
3. On the `workers.dev` address, and not on a computer, check:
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
