# @pa/web

The whole site: the public pages, the experiments and the simulations (Next.js 16, React 19). The lab runs in
the browser, with no backend (ADR 0050).

```powershell
bun run dev      # from the repository root: http://localhost:3000
bun run build    # the production build, with the service worker that keeps the lab offline
```

| Path                  | Holds                                                                         |
| --------------------- | ----------------------------------------------------------------------------- |
| `src/app/_landing`    | The homepage's demos                                                          |
| `src/app/experiments` | The Experiments page and a page for each experiment                           |
| `src/app/lab`         | The lab: its room, each experiment's bench, notebook, review, report and exam |
| `src/app/simulations` | The Simulations page, the shared screen (`_screen`) and each simulation       |
| `src/app/(legal)`     | The Terms of Use and Privacy Policy, still drafts                             |
| `pwa`                 | The service worker                                                            |
| `test`                | Tests of the pages' models and words                                          |

Set `SITE_URL` to the site's address when you build it for the web: links, the sitemap and social cards
need it. It runs on Cloudflare Workers through OpenNext: see
[putting the site on the web](../../docs/ops/deploy.md).
