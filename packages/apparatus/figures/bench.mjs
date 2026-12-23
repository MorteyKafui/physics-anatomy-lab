// What makes a bench look like a bench, the same for every figure (ADR 0063): wood with a grain, and
// the weight of what stands on it. Every figure's build.mjs draws its worktop and its shadows with
// this, so a new apparatus stands on the same wood under the same light.
//
//   const B = benchWith(P);                      P is the figure's projection
//   B.wood(TOP, 0, { along: "y", seams: [...] }) the grain, on a wooden top
//   B.side(TOP, -14, 0)                          the grain down its edges, end grain on the ends
//   B.woodRound(x, y, r, z)                      the grain on a round board, such as a lid
//   B.brushed(PLATE, 5, { along: "x" })          hairlines on machined metal
//   B.polish(x, y, r, 0, 56)                     the light and dark bands of a polished can
//   B.shade("base", BASE, 0, 7, TOP)             the shadow of a part 7 units high, on TOP
//   B.shadeRound("beaker", x, y, r, 0, 60, TOP)  the same for a round part
//   B.gleam("cylinder", x, y, r, 0, TOP)         light gathered by a vessel of water, in its shadow
//
// The colours and the softness are in packages/ui/src/materials.css. A shadow is marked with its
// part (data-shadow), so a bench without that part drops it (src/shadows.ts).
import * as k from "../kit/iso-kit.mjs";

/** The light comes from the upper left, as the kit shades: shadows fall to the right on screen. */
const FALLS = [1, 0.16];
/** How long a shadow is for each unit of height, and the longest it is drawn. */
const SLOPE = 0.42;
const LONGEST = 74;

/** A steady stream of numbers from a seed: the same plank every time it is built. */
function numbers(seed) {
  let s = (seed * 48271) % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

function hull(points) {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const q of list) {
      while (out.length > 1 && turn(out.at(-2), out.at(-1), q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(p), ...half(p.reverse())];
}

/**
 * A part's drawing without its shadow and its surface (grain, hairlines, polish): what its box is
 * measured from. Those are drawn on the part, and their paths are written in steps, not places.
 */
export const solidOnly = (svg) => svg.replace(/<path class="pa-[a-z]+"[^>]*\/>/g, "");

export function benchWith(P) {
  const at = (x, y, z) => k.iso([x, y, z], P);
  /**
   * A path through points on the screen, each step from the one before it: a bench has some hundred
   * lines of grain, and steps are half the size of places. Rounded to a tenth without drifting.
   */
  const trace = (points, closed) => {
    let [px, py] = [0, 0];
    return (
      points
        .map(([u, v], i) => {
          const [x, y] = [Math.round(u * 10), Math.round(v * 10)];
          const [dx, dy] = [(x - px) / 10, (y - py) / 10];
          [px, py] = [x, y];
          const n = (value) => `${value}`.replace(/^(-?)0\./, "$1.");
          return `${i === 0 ? "M" : i === 1 ? "l" : dx < 0 ? "" : " "}${n(dx)}${dy < 0 ? "" : " "}${n(dy)}`;
        })
        .join("") + (closed ? "Z" : "")
    );
  };
  const path = (points, z, closed) =>
    trace(
      points.map(([x, y]) => at(x, y, z)),
      closed,
    );

  // The way the shadows fall, on the bench: the step across it that goes right on the screen.
  const [ox, oy] = at(0, 0, 0);
  const [ax, ay] = at(1, 0, 0).map((v, i) => v - [ox, oy][i]);
  const [bx, by] = at(0, 1, 0).map((v, i) => v - [ox, oy][i]);
  const det = ax * by - ay * bx;
  const way = [(FALLS[0] * by - FALLS[1] * bx) / det, (FALLS[1] * ax - FALLS[0] * ay) / det];
  const size = Math.hypot(...way);
  const fall = way.map((v) => v / size);

  /** Keeps a shadow on what it falls on. */
  const kept = (points, on) =>
    points.map(([x, y]) => [
      Math.min(on.x + on.w - 0.5, Math.max(on.x + 0.5, x)),
      Math.min(on.y + on.d - 0.5, Math.max(on.y + 0.5, y)),
    ]);
  const moved = (points, by) => points.map(([x, y]) => [x + fall[0] * by, y + fall[1] * by]);
  const grown = ({ x, y, w, d, r = 0 }, by) => ({
    x: x - by,
    y: y - by,
    w: w + 2 * by,
    d: d + 2 * by,
    r: r + by,
  });
  const ringOf = (plan) => k.roundedPlan(plan, 5);

  /** A part's shadow: dark and sharp where it touches, long and soft away from the light. */
  const shadeOf = (of, plan, z, height, on, { touch = 1 } = {}) => {
    const reach = Math.min(LONGEST, height * SLOPE);
    const foot = ringOf(plan);
    const cast = hull(kept([...foot, ...moved(foot, reach)], on));
    const near = [1.1, 2.6].map((by) => hull(kept(moved(ringOf(grown(plan, by)), by * 0.6), on)));
    return (
      `<g class="pa-shadow" data-shadow="${of}">` +
      `<path class="pa-cast" d="${path(cast, z, true)}"/>` +
      (touch
        ? near.map((ring) => `<path class="pa-touch" d="${path(ring, z, true)}"/>`).join("")
        : "") +
      `</g>`
    );
  };

  return {
    fall,

    shade: shadeOf,
    shadeRound: (of, x, y, r, z, height, on, options) =>
      shadeOf(of, { x: x - r, y: y - r, w: 2 * r, d: 2 * r, r }, z, height, on, options),

    /** Light that glass and water gather: a bright, soft patch inside the vessel's own shadow. */
    gleam(of, x, y, r, z, on) {
      const at0 = moved([[x, y]], r * 1.5)[0];
      const spot = hull(
        kept(
          Array.from({ length: 20 }, (_, i) => {
            const a = (i / 20) * Math.PI * 2;
            const [u, v] = [Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.42];
            return [at0[0] + fall[0] * u - fall[1] * v, at0[1] + fall[1] * u + fall[0] * v];
          }),
          on,
        ),
      );
      return `<g class="pa-shadow" data-shadow="${of}"><path class="pa-gleam" d="${path(spot, z, true)}"/></g>`;
    },

    /**
     * The grain of a wooden top. Each plank, between the seams, has its own: lines that run from end
     * to end, wander a little, and part round a knot. A soft sheen lies over it, as on oiled wood.
     */
    wood(plan, z, { along = "y", seams = [], seed = 1, gap = 5.2, knots = 0.5 } = {}) {
      const next = numbers(seed);
      const long = along === "x";
      const [from, to] = long ? [plan.x, plan.x + plan.w] : [plan.y, plan.y + plan.d];
      const [lo, hi] = long ? [plan.y, plan.y + plan.d] : [plan.x, plan.x + plan.w];
      const cuts = [lo, ...[...seams].sort((a, b) => a - b), hi];
      const put = (a, c) => (long ? [a, c] : [c, a]);
      const lines = { fine: "", broad: "", light: "" };
      const steps = Math.max(8, Math.round((to - from) / 38));
      for (let i = 0; i + 1 < cuts.length; i++) {
        const [c0, c1] = [cuts[i] + 1.2, cuts[i + 1] - 1.2];
        const wide = c1 - c0;
        const has = next() < knots && wide > 22;
        const knot = {
          a: from + (to - from) * (0.2 + 0.6 * next()),
          c: c0 + wide * (0.3 + 0.4 * next()),
          r: Math.min(5.5, wide * 0.1) * (0.7 + 0.5 * next()),
        };
        const bend = (to - from) / (0.8 + next());
        const start = next() * 7;
        const sway = Math.min(2.4, wide * 0.05);
        const count = Math.max(2, Math.floor(wide / gap));
        for (let n = 0; n < count; n++) {
          const c = c0 + ((n + 0.25 + next() * 0.5) / count) * wide;
          const own = next() * 6;
          const points = [];
          for (let s = 0; s <= steps; s++) {
            const a = from + 0.6 + ((to - from - 1.2) * s) / steps;
            let y = c + sway * Math.sin(start + (a - from) / bend) + 0.5 * Math.sin(own + a / 37);
            if (has) {
              const near = Math.exp(-(((a - knot.a) / (knot.r * 5)) ** 2));
              const side = y - knot.c || 0.01;
              y += Math.sign(side) * knot.r * 1.25 * near * Math.exp(-((side / (knot.r * 4)) ** 2));
            }
            points.push(put(a, Math.min(c1, Math.max(c0, y))));
          }
          const kind = next();
          lines[kind < 0.56 ? "fine" : kind < 0.82 ? "broad" : "light"] += path(points, z);
        }
        if (has) {
          // The knot itself: two rings, longer along the plank.
          for (const q of [1, 0.5]) {
            const ring = Array.from({ length: 14 }, (_, j) => {
              const t = (j / 14) * Math.PI * 2;
              return put(
                knot.a + Math.cos(t) * knot.r * 1.7 * q,
                knot.c + Math.sin(t) * knot.r * 0.7 * q,
              );
            });
            lines.broad += path(ring, z, true);
          }
        }
      }
      // The light lies on the half of the top nearer to it.
      const [mx, my] = [plan.x + plan.w / 2, plan.y + plan.d / 2];
      const [lx, ly] = [(-fall[0] * plan.w) / 6, (-fall[1] * plan.d) / 6];
      // Six ellipses, one inside the other and each very faint: soft without a blur to paint.
      const sheen = [1, 0.84, 0.69, 0.55, 0.42, 0.3].map((q) =>
        path(
          kept(
            Array.from({ length: 28 }, (_, i) => {
              const t = (i / 28) * Math.PI * 2;
              return [
                mx + lx + Math.cos(t) * plan.w * 0.52 * q,
                my + ly + Math.sin(t) * plan.d * 0.52 * q,
              ];
            }),
            plan,
          ),
          z,
          true,
        ),
      );
      return (
        sheen.map((d) => `<path class="pa-sheen" d="${d}"/>`).join("") +
        Object.entries(lines)
          .map(([kind, d]) => (d ? `<path class="pa-grain" data-grain="${kind}" d="${d}"/>` : ""))
          .join("")
      );
    },

    /**
     * The edges of a board, on the two faces towards the viewer: the grain runs along the plank and
     * shows as growth rings on its cut ends (`ends: false` for a rail that is a board on each face). `along: "z"` is a leg, its grain running up it.
     */
    side(plan, z0, z1, { along = "y", seed = 7, gap = 3.6, ends = true } = {}) {
      const next = numbers(seed);
      const line = (points) => trace(points.map((p) => k.iso(p, P)));
      const r = plan.r ?? 0;
      const faces = [
        {
          axis: "y",
          from: plan.y + r,
          to: plan.y + plan.d - r,
          p: (a, z) => [plan.x + plan.w, a, z],
        },
        {
          axis: "x",
          from: plan.x + r,
          to: plan.x + plan.w - r,
          p: (a, z) => [a, plan.y + plan.d, z],
        },
      ];
      const tall = z1 - z0;
      let d = "";
      for (const { axis, from, to, p } of faces) {
        if (along === "z") {
          for (let a = from + gap * 0.6; a < to - 0.6; a += gap * (0.7 + 0.6 * next())) {
            const own = next() * 6;
            const points = Array.from({ length: 6 }, (_, i) => {
              const z = z0 + 0.4 + ((tall - 0.8) * i) / 5;
              return p(Math.min(to, Math.max(from, a + 0.7 * Math.sin(own + z / 60))), z);
            });
            d += line(points);
          }
        } else if (axis === along || !ends) {
          const steps = Math.max(4, Math.round((to - from) / 60));
          for (let z = z0 + gap * 0.6; z < z1 - 1.2; z += gap * (0.7 + 0.6 * next())) {
            const own = next() * 6;
            const points = Array.from({ length: steps + 1 }, (_, i) => {
              const a = from + ((to - from) * i) / steps;
              return p(a, Math.min(z1 - 0.8, Math.max(z0 + 0.4, z + 0.8 * Math.sin(own + a / 55))));
            });
            d += line(points);
          }
        } else {
          // The cut end: arcs of the tree's rings, their heart below the board.
          const heart = from + (to - from) * (0.35 + 0.3 * next());
          const low = z0 - tall * 1.6;
          const far = Math.hypot(Math.max(heart - from, to - heart), z1 - low);
          for (let R = tall * 1.7; R < far; R += gap * (1 + 0.5 * next())) {
            let run = [];
            const flush = () => {
              if (run.length > 1) d += line(run);
              run = [];
            };
            for (let i = 0; i <= 40; i++) {
              const a = Math.PI * (i / 40);
              const [x, z] = [heart + R * Math.cos(a), low + R * Math.sin(a)];
              if (x > from && x < to && z > z0 + 0.4 && z < z1 - 0.6) run.push(p(x, z));
              else flush();
            }
            flush();
          }
        }
      }
      return `<path class="pa-grain" data-grain="side" d="${d}"/>`;
    },

    /** The grain on a round board: straight lines from edge to edge, one plank. */
    woodRound(x, y, r, z, { seed = 13, gap = 4.4 } = {}) {
      const next = numbers(seed);
      const lines = { fine: "", broad: "", light: "" };
      for (let c = -r + gap * 0.7; c < r - 1; c += gap * (0.7 + 0.6 * next())) {
        const half = Math.sqrt(r * r - c * c) - 0.6;
        const own = next() * 6;
        const points = Array.from({ length: 9 }, (_, i) => {
          const a = -half + (half * 2 * i) / 8;
          // It wanders in the middle and meets the edge where the edge is.
          return [x + c + 0.9 * Math.sin(own + a / 14) * (1 - (a / half) ** 2), y + a];
        });
        const kind = next();
        lines[kind < 0.56 ? "fine" : kind < 0.82 ? "broad" : "light"] += path(points, z);
      }
      return Object.entries(lines)
        .map(([kind, d]) => (d ? `<path class="pa-grain" data-grain="${kind}" d="${d}"/>` : ""))
        .join("");
    },

    /** A polished upright can: the window's bright reflection, and the room's dark beside it. */
    polish(x, y, r, z0, z1) {
      const [vx, vy] = k.towardViewer(P);
      const facing = Math.atan2(vy, vx);
      // Which way round the can is rightwards on the screen.
      const [u0] = at(x, y, 0);
      const [u1] = at(x - vy, y + vx, 0);
      const turn = u1 > u0 ? 1 : -1;
      const strip = (from, to) => {
        const arc = Array.from({ length: 5 }, (_, i) => {
          const a = facing + turn * Math.asin(from + ((to - from) * i) / 4);
          return [x + r * Math.cos(a), y + r * Math.sin(a)];
        });
        const edge = (z) => arc.map(([u, v]) => at(u, v, z));
        return trace([...edge(z0), ...edge(z1).reverse()], true);
      };
      // Each band is a few strips, one inside the other, so its edges are soft.
      const band = (mid, wide) => [1, 0.68, 0.38].map((q) => strip(mid - wide * q, mid + wide * q));
      const draw = (kind, strips) =>
        strips.map((d) => `<path class="pa-polish" data-polish="${kind}" d="${d}"/>`).join("");
      return (
        draw("light", band(-0.42, 0.2)) +
        draw("dark", band(0.36, 0.3)) +
        draw("light", band(0.86, 0.08)) +
        draw("dark", band(-0.9, 0.09))
      );
    },

    /** A brushed metal top: hairlines along it, from end to end, too fine to count. */
    brushed(plan, z, { along = "y", gap = 2.2, seed = 3 } = {}) {
      const next = numbers(seed);
      const long = along === "x";
      const [from, to] = long ? [plan.x, plan.x + plan.w] : [plan.y, plan.y + plan.d];
      const [lo, hi] = long ? [plan.y, plan.y + plan.d] : [plan.x, plan.x + plan.w];
      let [dark, light] = ["", ""];
      for (let c = lo + gap / 2; c < hi - gap / 4; c += gap * (0.6 + 0.8 * next())) {
        const ends = [from + 0.4, to - 0.4].map((a) => (long ? [a, c] : [c, a]));
        if (next() < 0.5) dark += path(ends, z);
        else light += path(ends, z);
      }
      return (
        `<path class="pa-brush" data-brush="dark" d="${dark}"/>` +
        `<path class="pa-brush" data-brush="light" d="${light}"/>`
      );
    },
  };
}
