# Gap fixes

Each gap from the final review now has a spec: what will be built, the rule it follows, and how we will know it works. First-run onboarding is built; the rest are specified for when the master plan says.

| Gap | Status |
| --- | --- |
| Legal documents | **Drafted:** the Legal and Policy Pack (terms, privacy, children and schools, cookies, AI and acceptable use, accessibility, research consent), awaiting UEW review |
| Name and brand check | **Preliminary check done** (below); formal search pending |
| Running costs and funding | **To redo for the static site: the first model assumed a server and AI** |
| All others | **Specified below**, built in the phase shown on the master plan |

## Experiment versioning for saved work (before launch)

- Every experiment has a version (major.minor.patch). Every attempt stores the experiment's id and version, the model version and the seed.
- **Patch and minor** changes (wording, a new hint, a bug fix that does not change results) open old attempts in the new version through a small, tested upgrade function.
- **Major** changes (the model or the steps change) keep the old version loadable: old attempts open read-only in the version they were made in, with a "Redo in the new version" button.
- Reports, exports and research data name the version they came from.
- **Proof:** CI keeps a saved attempt from every released version and fails if any stops loading.

## First-run onboarding (built)

A 60-second tour with five stops: the bench, the coach panel, the step strip, the camera (snapshots) and Help. It is skippable, can be replayed from Help, and is spoken aloud if voice is on. It ends at the level-and-goal picker that recommends a first experiment. **Proof:** built for every practical and simulation in Phases 8 and 9, and covered by their end-to-end tests.

## Lite mode (before launch)

- Offered automatically when the device reports 2 GB of memory or less, the connection is slow, or the first five seconds run below 30 frames per second. Always available in Settings.
- It turns off 3D, shaders and decorative motion; draws apparatus with less fine detail; and stops prefetching.
- **Proof:** the benchmark phone completes the pendulum in lite mode within the performance budgets.

## Print stylesheets (before launch)

Reports, tables, graph sheets and worksheets print on A4 or Letter, in black and white, with no table split across pages, and with the branded header and footer and page numbers. **Proof:** a print test in CI compares PDF output with approved samples.

## Search (after launch)

Ctrl+K (or the search button) finds experiments, symbols, formulas, glossary terms, help articles and settings. The index is built with the app, so search works offline, and it is built per language.

## Licences of everything we ship (Phase 0, then every release)

- CI generates a software bill of materials (CycloneDX) for npm and Python, and checks every licence against an allow-list: MIT, Apache-2.0, BSD, ISC; OFL for fonts; CC0 and CC BY for media.
- GPL and AGPL code is blocked from the shipped app. This is also why PhET's code is studied, not copied.
- An assets register lists every font, icon set (Lucide: ISC), sound, voice and drawing kit (Anatomy: MIT) with its licence and source.
- A notices page in the app is generated from the bill of materials and the assets register.

## Real-device testing (Phase 6)

| Device | Why |
| --- | --- |
| Low-cost Android phone, 2 GB of memory | The benchmark |
| Mid-range Android phone, 4 GB | The common case |
| An older iPhone | Safari's quirks |
| A Windows laptop | Teachers' machines |
| A school projector at 1024 × 768 | Classroom use, projector theme |

A cloud device lab runs a smoke test every night. Before each release, a written test script is run on the physical devices under slow-3G and offline conditions.

## Support and incident process (Phase 6)

| Kind | First response target |
| --- | --- |
| Safeguarding concern | 1 working day |
| A problem stopping a class | 1 working day |
| Other bugs and questions | 5 working days |

- Problem reports arrive by email or as GitHub issues, are labelled, and link to fixes.
- Incidents are graded by severity, from SEV1 (the lab is down for everyone) to SEV3 (one feature is degraded). The person on call (Mortey at first) follows the runbooks and updates the status page.
- Every SEV1 and SEV2 gets a written, blameless review within 5 working days.

## Name and brand check (Phase 0)

A web search on 6 November 2026 found no app, course or product called "Physics Anatomy". The similarly named results are biology apps (anatomy and physiology). That is encouraging but not a legal clearance. Before buying the domain or printing anything:

- Search Ghana's trademark register at the Registrar-General's Department, the WIPO Global Brand Database and the US Patent and Trademark Office.
- Check the domain options and social media handles.

## Running costs and funding (Phase 0)

The first cost model (6 November 2026) assumed an API, a database, live classes and AI, all removed by ADR 0050. The site is now static pages and the lab in the browser, so the running costs are Cloudflare hosting, an error tracker and an uptime monitor, plus a neural voice for scripted coach lines if one is chosen, generated once at build time. A new estimate at 1,000, 10,000 and 100,000 students is a Phase 0 item.
