# @pa/e2e

End-to-end, accessibility and performance gates (master plan, "Gates on every pull request").
Playwright runs every journey at desktop and phone size against a production build of
`apps/web` (port 3100), so it never collides with `bun run dev`.

```powershell
bun run build                      # build the web app once
bunx playwright install chromium   # first time only
bun run --cwd e2e e2e
```

- `tests/*.journey.spec.ts`: what a visitor sees and does.
- `tests/accessibility.spec.ts`: axe on every page; fails on a serious or critical issue.
- `tests/performance.spec.ts`: Largest Contentful Paint on the landing page over slow 4G,
  budget 2.5 s (master plan section 13), and the benchmark phone, emulated (CPU slowed 6×,
  slow 4G): the JavaScript and offline pack sizes, the swing's frame rate, memory, and
  Interaction to Next Paint for Start, Count a pass and Stop, held to 200 ms over the median of
  five rounds.

In CI six machines share the desktop and phone tests and a seventh runs the performance budgets
alone. The last job puts the parts together and fails if any test is missing (ADR 0067); its summary
lists the slowest tests.
