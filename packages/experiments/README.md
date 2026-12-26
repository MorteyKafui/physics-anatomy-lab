# @pa/experiments

One folder per experiment: definition, mistake catalogue, coach script, text, print sheets and tests.

## Changing an experiment that students have saved work in

`src/versions.ts` lists every version of every experiment (ADR 0075). When you change one:

1. **Patch or minor** if saved work gives the same results: wording, a hint, a new option. **Major** if it
   does not: the model, the apparatus a seed builds, the steps or the marks.
2. Add the version to `RELEASES`. If an event is recorded differently now, add an `Upgrade` that turns the
   old one into the new, and leaves one that is already right alone.
3. Save a finished attempt made with it, from the beginner run, then its results:

   ```powershell
   bun run build
   $env:SAVE_ATTEMPTS = "1"; bun run e2e -- beginner --project=desktop; $env:SAVE_ATTEMPTS = $null
   cd apps/web; bun test saved-attempts
   ```

   Keep only the new version's file. `apps/web/test/saved-attempts.test.ts` checks every one in CI. If an
   older one fails, the change is major: do not save it again.
