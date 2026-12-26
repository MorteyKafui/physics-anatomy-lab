# 0075. Saved work keeps the version of the experiment it was made with

- Status: proposed (Mortey asked for it to be started in chat, 2026-12-26; accepted when the pull request
  that adds this record is merged)
- Date: 2026-12-26
- Builds: "Experiment versioning for saved work" in the [gap fixes](../planning/master-plan-gap-fixes.md)

## Context

An attempt is a list of events, and everything a student sees is worked out from them again each time it
opens. So a change to an experiment also changes work already saved: a new model gives old readings a new
result, and a renamed event is skipped. Attempts did not say which version they were made with, so nobody
could tell. After launch, students' work would be at risk with every fix.

## Decision

- **Every experiment has a version, major.minor.patch,** listed with all the earlier ones in
  `packages/experiments/src/versions.ts`. All six start at 1.0.0.
- **An attempt records its version once and keeps it.** Reports and figures print that version, not
  today's. An attempt from before this record was made with 1.0.0. A redo is a new attempt, so it gets
  today's version.
- **Patch and minor versions open older attempts.** If the events need changing, a small function does it
  as they are read. The saved events are never rewritten. An attempt can be carried on in a newer version,
  so the function leaves events that are already right alone.
- **A change to the results is a major version:** the physics model, the apparatus a seed builds, the
  steps or the marks. There is no separate model version, because a new model always means a new major one.
- **CI holds a finished attempt from every version released.** It fails if one stops opening, if the
  numbers in its report change, or if its seed builds a different apparatus. So a major version cannot be merged until its old version still loads.

## Not built yet

Opening an old attempt read only in its old version, with "Redo in the new version", needs an old version
to open, and there is none. It is built with the first major change, which CI will not let through without
it. Until then an attempt from another major version (an old tab beside a newer one) is left untouched on
the device, and the lab starts a new one.

## Consequences

- Whoever changes an experiment decides which kind of version it is, and adds a saved attempt for it.
- Figures and the experiment pages now say "version 1.0.0", not "version 1".
- Data templates keep their own version number: it describes the file's columns, not the experiment.
