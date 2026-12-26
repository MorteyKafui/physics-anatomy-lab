# Architecture in one page

- **All in the browser.** Practicals, simulations, tables, graphs, snapshots and reports run in
  the browser and save to the device (IndexedDB). The lab works offline as an installable app.
- **No backend.** There is no server, database, account or API (ADR 0050). Nothing about a
  visitor leaves the device; work moves between devices as an exported attempt file.
- **Attempts.** An attempt is an append-only list of events with unique ids. Every view of it (the
  steps, the table, the graph, the report) is worked out from those events.
- **Hosting.** Not set up yet; the plan is Cloudflare Workers through OpenNext. Pages render on each
  request so each carries its own Content Security Policy nonce (ADR 0046).
- **Physics.** Models live in `packages/physics` and are cross-checked by independent Python
  models in `validation/` on every pull request.

The full design is in the master plan (docs/README.md has the link).
