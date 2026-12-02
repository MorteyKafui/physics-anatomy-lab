import Link from "next/link";

// The Phase 1 3D bench spike (master plan; ADR 0036): the turnable pendulum in Anatomy 3D. The
// React Three Fiber build it was measured against is removed, as the ADR's consequences say.
// Team only; nothing here ships to students.
export default function SpikeIndex() {
  return (
    <main
      data-theme="lab"
      className="mx-auto flex min-h-dvh max-w-xl flex-col gap-4 bg-background px-4 py-8 text-foreground"
    >
      <h1 className="font-display text-3xl font-bold">3D bench spike</h1>
      <p className="text-muted-foreground">
        The simple pendulum on a bench you can turn, drawn with Anatomy 3D. The swing comes from
        the physics packages.
      </p>
      <ul className="flex flex-col gap-2">
        <li>
          <Link href="/spikes/3d-bench/anatomy" className="underline underline-offset-4">
            Anatomy 3D
          </Link>
        </li>
      </ul>
    </main>
  );
}
