# 0072. How search engines and AI agents find and read the site

- Status: proposed (Mortey asked for it in chat, 2026-12-24; accepted when the pull request that adds this
  record is merged)
- Date: 2026-12-24
- Changes: decision 7 of the [experiment pages brief](../content/experiment-pages-brief.md), in how the
  lab's screens are kept out of search results

## Context

The sitemap named no simulation, though simulations are now most of the site. Every simulation described
itself with its whole explanation (one with an unfilled `{g}` in it), four pages shared one description,
and a link to any page but an experiment's showed the same title when shared.

`robots.txt` disallowed `/lab/`. That stops a page being read, not being listed: Google can still list the
address of a page it may not open, and it cannot see a `noindex` there. It also stops an AI agent from
opening a lab that a visitor asked it about.

Google's [guide to generative AI search](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
says that the same good practice serves both kinds of search, and that no special file or markup is needed.

## Decision

- **One place for what a page says about itself:** `pageMetadata` in `apps/web/src/app/seo.tsx` gives a
  public page its title, description, canonical address and link preview. A simulation's page uses
  `simulationMetadata` and `SimulationData`, which read its card's words, so a new one needs none of its own.
- **Structured data says only what the page is:** the site's name and maker on the homepage, a
  `LearningResource` and its place in the site on each experiment and simulation. No ratings, FAQs or
  syllabus claims.
- **The lab's screens may be opened, and carry a `noindex` header,** so they stay out of search results.
- **Every crawler has the same rules.** Search and AI crawlers may read the public pages, including those
  that gather text to train models: the pages are free teaching material and hold nothing about a visitor.
- **`/llms.txt`** lists the experiments and simulations in plain text, from the site's own lists. It is an
  optional extra for agents that read it. Google Search does not use it, and nothing depends on it.
- **No last-changed dates in the sitemap.** Nothing records when a page's words last changed, and search
  engines ignore dates that they find to be wrong.

## Consequences

- `SITE_URL` must be set when the live site is built. Without it, every canonical address, sitemap entry
  and link preview names `localhost`.
- Being listed, and where, is for the search engines to decide. Once the site has its domain, it still has to be
  verified in Google Search Console and Bing Webmaster Tools, and its sitemap sent to both.
- To keep the pages out of model training later, disallow the training crawlers by name in `robots.ts`.
  That does not touch search.
