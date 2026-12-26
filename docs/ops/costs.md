# What the site costs to run

- Date: 26 December 2026. Prices from Cloudflare's own page that day:
  [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/).
- Replaces the first cost model, which had a server, a database and AI (ADR 0050).
- An estimate. Check it against the first month's bill.

## In short

| Students in a month | Pages served | Hosting a month |
| ------------------- | ------------ | --------------- |
| 1,000               | 0.4 million  | $5              |
| 10,000              | 4 million    | $6 to $8        |
| 100,000             | 38 million   | $28 to $51      |

The domain name is extra, paid each year. So are an error tracker and an uptime monitor if their free plans
turn out too small. A neural voice, if one is chosen, is paid for once, when its lines are made.

## Why it is so little

The physics runs on the student's own device. Cloudflare charges for the pages its computers draw and for the
time that takes. Files (scripts, fonts, pictures) are free however often they are fetched, and so is the data
sent.

## How it was worked out

- **The offline pack is most of it.** On a first visit the service worker fetches 64 pages, so that the lab works
  with no connection. It fetches them again after each release, because pages are versioned by the build.
- **A student in a month:** the first visit, a return after each of four releases, and 60 more pages. That is
  64 × 5 + 60 = 380 pages. The releases and the 60 are assumptions.
- **Time to draw a page:** 9 ms on this computer once warm, 21 ms cold. The table's two figures use 20 ms and
  50 ms, because a Worker may be slower. The hosting trial will measure it.
- **Prices:** $5 a month includes 10 million pages and 30 million milliseconds. After that, $0.30 for each million
  pages and $0.02 for each million milliseconds.

## The free plan is not enough

It allows 100,000 pages a day, and 10 ms for each. A page may take longer than that. And 64 pages for each new
visitor means about 1,500 new visitors in a day would use it up: one large launch, or a few schools at once.
Take the paid plan before launch, and set a spending limit and an email alert.

## To spend less

Release less often once students are using it, or in one release a week. Keeping only the pages that changed would
save more, and is worth building only if the bill asks for it.
