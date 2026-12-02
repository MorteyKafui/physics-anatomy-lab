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

| What | Size | Evidence | Verdict |
| --- | --- | --- | --- |
| `docs/proof/lab-open/` (4 PNG) | 584 KB | No reference in the repository. PR #150 shows them from the `feat/lab-switch-share` branch, not `main`, so its description is unaffected. | Delete |
| React Three Fiber prototype: `apps/admin/src/spikes/3d-bench/r3f/bench.tsx`, the `/spikes/3d-bench/r3f` page, its link and its entry in `e2e/tests/spike-3d-bench.performance.spec.ts` | 6 KB, and `three`, `@react-three/fiber` and `@types/three` from the admin app | ADR 0036, consequences: "The React Three Fiber prototype, three and fiber are removed from the admin app once this is accepted." Accepted on 11 November (PR #26); nothing else imports `three`. The numbers it was compared on stay in the ADR. | Delete |
| Message key `runs.started` (`packages/i18n/src/en-GB.ts`) | 1 line | No literal use and no dynamic `runs.${…}` key anywhere in the apps, packages or API. | Delete |

### Kept: still used

| What | Size | Why it stays |
| --- | --- | --- |
| Hand-drawn apparatus, `packages/apparatus/src/*.tsx` | 60 KB | Every component is imported by the lab: `PendulumBench`, `Magnifier`, `CircuitBench`, `OpticalBench`, `PinsBench`, `Calorimeter`, `HotSolidBench` (lab screens, sheets, report drawings, snapshots). The pendulum, simulation and landing sessions are replacing them now. |
| `packages/ui/src/illustrations/*.tsx` | — | `landing-cards`, `practicals-figures` and `pendulum-stand` are imported by `apps/web` (home page, catalogue). |
| `packages/apparatus/kit/` | 355 KB | The vendored Anatomy kit every figure builds with. |
| `validation/fixtures/*.json` | 842 KB | Every fixture is read by tests in `packages/*` or `validation/`. |
| `design/mockups/` | 7.0 MB | The approved boards are the specification (design README). The `screens/lab-overhaul/` and `screens/simulations/board-*` PNGs have no text reference but are the renders of boards awaiting approval (PR #155 and the simulations boards). |
| `scripts/voice-spike/` | small | Referenced by `docs/planning/voice-provider-spike.md`. |
| Source files | — | Every `.ts`/`.tsx`/`.mjs` under `apps/*/src` and `packages/*/src` is imported somewhere, except Next.js convention files (`proxy.ts`, `apple-icon.tsx`, `twitter-image.tsx`, `*.d.ts`), which Next or TypeScript load by name. |
| Other message keys | — | 141 keys have no literal use, but all are built from finding codes (`findings.<experiment>.<code>`, `graph.<code>`, `analysis.<code>`), and every one of those 44 codes is still raised by the rules. |
| Unused exports (`SNAP_RADIUS`, `lensViewBox`, `jockeyPoint`, `WIRE`, `wireX`, `benchX`, `TRACE_VIEWBOX`) | bytes | Helpers inside files whose main components are in use; the figures are being replaced, so these go with them. |

### For Mortey to decide

| What | Size | Evidence | Suggestion |
| --- | --- | --- | --- |
| Built pages `helmholtz.html`, `helmholtz-light.html`, `resonance-tube.html`, `resonance-tube-light.html` | 1.87 MB | Build output of each figure's `build.mjs`; nothing imports them. The sonometer's README sets the rule "the built pages and `shots/` are not committed". | Delete and add `packages/apparatus/figures/*/*.html` to `.gitignore`, as for the sonometer. |
| `packages/apparatus/figures/helmholtz/shots/` (18 PNG) and `resonance-tube/shots/` (20 PNG) | 3.79 MB | No reference in the repository. PRs #160 and #161 show them by commit hash, so their descriptions keep working after deletion. | Delete, as for the sonometer. |
| `docs/proof/sim-sonometer/` (13 PNG) | 1.21 MB | Named by `packages/apparatus/figures/sonometer/README.md` as the figure's proof. PR #159 shows them from the `feat/sim-sonometer` branch. | Delete and point the README at PR #159, or keep. |
| The Anatomy 3D spike, `apps/admin/src/spikes/3d-bench/` and `apps/admin/src/app/spikes/` | 14 KB | ADR 0036: "The 3D bench is built from `apps/admin/src/spikes/3d-bench/anatomy` into `packages/apparatus` when its screen is designed." The screen is not designed yet. Measured by `spike-3d-bench.performance.spec.ts`. | Keep until the 3D bench is built. |
| The spike's kit copy, `apps/admin/src/spikes/anatomy-kit/` | 487 KB | An older copy of the kit (9 of its 10 files differ from, or are missing in, `packages/apparatus/kit/`). Used by the spike above and by `packages/ui/scripts/practicals-figures.mjs`. | Keep with the spike; or point the script at `packages/apparatus/kit` (check the figures come out the same) and delete it with the spike. |

## The local folder

### Worktrees

LOCAL_WORKTREES

### Build caches

LOCAL_CACHES

### Other

- `research/` (61 MB): the source scans, local only by decision D12. Kept.
- No stray downloads (archives, installers, PDFs) in the project folder.
- `.git` is 39 MB.
- `node_modules`: NODE_MODULES

## Space freed

FREED
