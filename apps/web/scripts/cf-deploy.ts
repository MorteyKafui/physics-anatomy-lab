/**
 * What Cloudflare runs after a build (docs/ops/deploy.md). Only `main` goes on the live site: a branch is
 * uploaded beside it, with an address of its own, so nobody using the site meets unfinished work.
 *
 * Cloudflare names the branch it is building in WORKERS_CI_BRANCH. Run by hand there is none, and the
 * person running it means the live site.
 */
export const commandFor = (branch: string | undefined) =>
  branch === undefined || branch === "main" ? "deploy" : "upload";

if (import.meta.main) {
  const branch = process.env.WORKERS_CI_BRANCH;
  const command = commandFor(branch);
  console.warn(`${branch ?? "by hand"}: ${command}`);
  const run = Bun.spawnSync(["bunx", "opennextjs-cloudflare", command], {
    stdio: ["inherit", "inherit", "inherit"],
  });
  process.exit(run.exitCode);
}
