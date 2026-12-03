# Clean-up findings, 2 December 2026

What in `C:\Users\morte\Desktop\physics-anatomy` is no longer used, the evidence, and what was
done with it. Sizes are bytes on disk (tracked files: as stored in `origin/main`).

Evidence was gathered with `git grep` on `origin/main` (7462ba3), `gh pr list --head`, and the
working trees of the three sessions that were working at the time (`practical-pendulum`,
`simulation-string`, `landing-page`), so nothing they are about to use is removed.

## Tracked files

All 1,226 tracked files come to 23.5 MB. The biggest are the approved boards in
`design/mockups/` (7.0 MB), the Anatomy figures in `packages/apparatus/figures/` (5.8 MB, of
which 5.7 MB is built pages and screenshots), the Noto Sans fonts (1.25 MB, served by the web
app) and `apps/api/uv.lock`.

### Deleted in this pull request

| What                                                                                                                                                                                   | Size                                                                          | Evidence                                                                                                                                                                                                                                         | Verdict |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------- |
| `docs/proof/lab-open/` (4 PNG)                                                                                                                                                         | 584 KB                                                                        | No reference in the repository. PR #150 shows them from the `feat/lab-switch-share` branch, not `main`, so its description is unaffected.                                                                                                        | Delete  |
| React Three Fiber prototype: `apps/admin/src/spikes/3d-bench/r3f/bench.tsx`, the `/spikes/3d-bench/r3f` page, its link and its entry in `e2e/tests/spike-3d-bench.performance.spec.ts` | 6 KB, and `three`, `@react-three/fiber` and `@types/three` from the admin app | ADR 0036, consequences: "The React Three Fiber prototype, three and fiber are removed from the admin app once this is accepted." Accepted on 11 November (PR #26); nothing else imports `three`. The numbers it was compared on stay in the ADR. | Delete  |
| Message key `runs.started` (`packages/i18n/src/en-GB.ts`)                                                                                                                              | 1 line                                                                        | No literal use and no dynamic `runs.${…}` key anywhere in the apps, packages or API.                                                                                                                                                             | Delete  |

### Kept: still used

| What                                                                                                     | Size   | Why it stays                                                                                                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Hand-drawn apparatus, `packages/apparatus/src/*.tsx`                                                     | 60 KB  | Every component is imported by the lab: `PendulumBench`, `Magnifier`, `CircuitBench`, `OpticalBench`, `PinsBench`, `Calorimeter`, `HotSolidBench` (lab screens, sheets, report drawings, snapshots). The pendulum, simulation and landing sessions are replacing them now. |
| `packages/ui/src/illustrations/*.tsx`                                                                    | —      | `landing-cards`, `practicals-figures` and `pendulum-stand` are imported by `apps/web` (home page, catalogue).                                                                                                                                                              |
| `packages/apparatus/kit/`                                                                                | 355 KB | The vendored Anatomy kit every figure builds with.                                                                                                                                                                                                                         |
| `validation/fixtures/*.json`                                                                             | 842 KB | Every fixture is read by tests in `packages/*` or `validation/`.                                                                                                                                                                                                           |
| `design/mockups/`                                                                                        | 7.0 MB | The approved boards are the specification (design README). The `screens/lab-overhaul/` and `screens/simulations/board-*` PNGs have no text reference but are the renders of boards awaiting approval (PR #155 and the simulations boards).                                 |
| `scripts/voice-spike/`                                                                                   | small  | Referenced by `docs/planning/voice-provider-spike.md`.                                                                                                                                                                                                                     |
| Source files                                                                                             | —      | Every `.ts`/`.tsx`/`.mjs` under `apps/*/src` and `packages/*/src` is imported somewhere, except Next.js convention files (`proxy.ts`, `apple-icon.tsx`, `twitter-image.tsx`, `*.d.ts`), which Next or TypeScript load by name.                                             |
| Other message keys                                                                                       | —      | 141 keys have no literal use, but all are built from finding codes (`findings.<experiment>.<code>`, `graph.<code>`, `analysis.<code>`), and every one of those 44 codes is still raised by the rules.                                                                      |
| Unused exports (`SNAP_RADIUS`, `lensViewBox`, `jockeyPoint`, `WIRE`, `wireX`, `benchX`, `TRACE_VIEWBOX`) | bytes  | Helpers inside files whose main components are in use; the figures are being replaced, so these go with them.                                                                                                                                                              |

### Decided by Mortey ("Yes, as recommended", 2 December)

| What                                                                                                     | Size    | Evidence                                                                                                                                                                                 | Done                                                                                   |
| -------------------------------------------------------------------------------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Built pages `helmholtz.html`, `helmholtz-light.html`, `resonance-tube.html`, `resonance-tube-light.html` | 1.87 MB | Build output of each figure's `build.mjs`; nothing imports them. The sonometer's README sets the rule "the built pages and `shots/` are not committed".                                  | Deleted; `.gitignore` now ignores `packages/apparatus/figures/*/*.html` and `*/shots/` |
| `packages/apparatus/figures/helmholtz/shots/` (18 PNG) and `resonance-tube/shots/` (20 PNG)              | 3.79 MB | No reference in the repository. PRs #160 and #161 show them by commit hash, so their descriptions keep working.                                                                          | Deleted                                                                                |
| `docs/proof/sim-sonometer/` (13 PNG)                                                                     | 1.21 MB | Named only by the sonometer's README. PR #159 shows them from its own branch.                                                                                                            | Deleted; the README points at PR #159                                                  |
| The Anatomy 3D spike, `apps/admin/src/spikes/3d-bench/` and `apps/admin/src/app/spikes/`                 | 14 KB   | ADR 0036: "The 3D bench is built from `apps/admin/src/spikes/3d-bench/anatomy` into `packages/apparatus` when its screen is designed." Measured by `spike-3d-bench.performance.spec.ts`. | Kept                                                                                   |
| The spike's kit copy, `apps/admin/src/spikes/anatomy-kit/`                                               | 487 KB  | An older copy of the kit (9 of its 10 files differ from, or are missing in, `packages/apparatus/kit/`). Used by the spike and by `packages/ui/scripts/practicals-figures.mjs`.           | Kept with the spike                                                                    |

## The local folder

The whole folder measured 21 GB before (`du -sh`, which counts each hard link once).

### Worktrees

`.claude/worktrees/` held 26 registered worktrees and one empty, unregistered folder. Each
worktree is about 1.0 to 1.6 GB, nearly all of it `node_modules` and build caches. Every one was
clean (`git status --porcelain` empty).

| Worktree                            | Branch                            | Pull request | Verdict                                                                                                        |
| ----------------------------------- | --------------------------------- | ------------ | -------------------------------------------------------------------------------------------------------------- |
| `agitated-zhukovsky-7a7483`         | `feat/pendulum-figure`            | in progress  | Keep: `practical-pendulum` is working there                                                                    |
| `recursing-meitner-9b71b2`          | `feat/sim-screen`                 | in progress  | Keep: `simulation-string`                                                                                      |
| `hopeful-thompson-eeaacc`           | `feat/landing-coach-stageshow`    | in progress  | Keep: `landing-page`                                                                                           |
| `relaxed-driscoll-0880cd`           | `chore/cleanup`                   | this one     | Keep                                                                                                           |
| The main checkout                   | the main session's branches       | —            | Keep                                                                                                           |
| `peaceful-galileo-939e23`           | `claude/peaceful-galileo-939e23`  | none         | Two commits (the vendored kit, ADR 0049) whose content is already identical on `main`. Removed on Mortey's yes |
| `accounts-off-4d2c98`               | `feat/accounts-off`               | #146 merged  | Removed                                                                                                        |
| `agitated-davinci-c07d02`           | `fix/a11y-toggle-names`           | #147 merged  | Removed                                                                                                        |
| `blissful-vaughan-fdfe8a`           | `docs/tick-ai-evals`              | #120 merged  | Removed                                                                                                        |
| `eager-meitner-f581c9`              | `docs/lab-overhaul-boards`        | #155 merged  | Removed                                                                                                        |
| `feat-admin-portal-bfe4cf`          | `feat/admin-portal`               | #92 merged   | Removed                                                                                                        |
| `feat-api-auth-c765c5`              | `chore/approvals-email-turnstile` | #95 merged   | Removed                                                                                                        |
| `feat-consent-export-delete-63e780` | `feat/privacy-screens`            | #96 merged   | Removed                                                                                                        |
| `feat-k6-load-test-326901`          | `feat/k6-load-test`               | #90 merged   | Removed                                                                                                        |
| `feat-teacher-dashboards-5307fd`    | `feat/teacher-dashboards`         | #91 merged   | Removed                                                                                                        |
| `goofy-thompson-0e031e`             | `fix/ai-test-midnight`            | #163 closed  | Removed                                                                                                        |
| `hungry-goldwasser-e38166`          | detached at 07e3034, in `main`    | #39 merged   | Removed                                                                                                        |
| `intelligent-almeida-1f50b9`        | `fix/bench-mistakes`              | #144 merged  | Removed                                                                                                        |
| `interesting-brahmagupta-a34d29`    | `fix/e2e-races-no-retries`        | #87 merged   | Removed                                                                                                        |
| `lab-switch-share-7d0ae7`           | `feat/lab-switch-share`           | #150 merged  | Removed                                                                                                        |
| `practicals-page-ee381f`            | `feat/practicals-page`            | #148 merged  | Removed                                                                                                        |
| `sim-helmholtz-f8a43a`              | `feat/sim-helmholtz`              | #160 merged  | Removed                                                                                                        |
| `sim-resonance-tube-227c74`         | `feat/sim-resonance-tube`         | #161 merged  | Removed                                                                                                        |
| `sim-sonometer-ff7d29`              | `feat/sim-sonometer`              | #159 merged  | Removed                                                                                                        |
| `sweet-kirch-ea9ac5`                | `feat/people-pages`               | #131 merged  | Removed                                                                                                        |
| `usage-counts-fa4ed3`               | `feat/anonymous-usage-counts`     | #149 merged  | Removed                                                                                                        |
| `sharp-moore-1056a8`                | not a worktree                    | —            | Empty folder, removed                                                                                          |

Removed with `git worktree remove` and `git worktree prune`. On Windows, `git worktree remove`
fails part-way on paths longer than 260 characters inside `node_modules`; it had already
unlinked `accounts-off` and `agitated-davinci` when it stopped, so their leftover files were
cleared after `git worktree prune`. The rest were removed with `git -c core.longpaths=true
worktree remove`. Branches are left in place, on GitHub and locally.

Another session's scratch worktree, `…\Temp\claude\…\scratchpad\sono-wt`, is outside the project
folder and was not touched.

### Build caches

| Cache                                                        | Size, whole folder | Where                                               |
| ------------------------------------------------------------ | ------------------ | --------------------------------------------------- |
| `.turbo`                                                     | 8.2 GB             | 8.0 GB of it is the main checkout's own `.turbo`    |
| `.next`                                                      | 6.4 GB             | 0.98 GB in the main checkout, the rest in worktrees |
| `.venv`                                                      | 3.3 GB             | one per checkout for `validation/` and `apps/api/`  |
| `test-results`                                               | 11 MB              |                                                     |
| `__pycache__`, `.pytest_cache`, `.ruff_cache`, `.hypothesis` | 3 MB               |                                                     |

Deleted in the main checkout: `.next`, `.turbo`, `test-results` and `__pycache__` (24 folders,
9.1 GB); nothing was running from it. The caches inside removed worktrees went with them. Not
touched: the caches of the four working sessions, and every `.venv` (`uv sync` rebuilds them, but
they were not on the list of folders to delete).

### Other

- `research/` (61 MB): the source scans, local only by decision D12. Kept.
- No stray downloads (archives, installers, PDFs) in the project folder.
- `.git` is 39 MB.
- `node_modules`: 1.1 GB in the main checkout and about 0.74 GB in each worktree, as `du` counts
  them one tree at a time. Bun hard-links packages from its own cache, so the disk space they
  really take is less. Kept; `bun install` manages them.

## Space freed

|                                                   | Before               | After                | Freed   |
| ------------------------------------------------- | -------------------- | -------------------- | ------- |
| Tracked files (`origin/main` against this branch) | 23.5 MB, 1,226 files | 16.1 MB, 1,166 files | 7.4 MB  |
| The whole project folder (`du -sh`)               | 21 GB                | 4.5 GB               | 16.5 GB |

Locally, 21 worktrees went (with their `node_modules`, `.next`, `.turbo` and `.venv`), and
9.1 GB of caches in the main checkout, 8.0 GB of it the turbo cache. Both sizes were measured
while other sessions were working, so they move by a few hundred megabytes as those sessions
build.

Not done here, for Mortey:

- Four sessions whose worktrees are gone are still in the sidebar, because auto mode would not
  archive them: "Phase 4: AI features", "Simulation: resonance tube", "Lab: switch practical,
  share link, hide unbuilt" and "Anonymous usage counts (ADR 0048)". Archive them from the
  sidebar.
- `.claude/worktrees/` also holds four log files (`build2.log`, `build3.log`, `check.log`,
  `osv.log`) written by another session; left in place.
