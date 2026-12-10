import type { PendulumPart } from "@pa/experiments";

/**
 * The simple pendulum as an exam diagram draws it (the WASSCE guide's figure): the bench edge
 * hatched, the stand's rod, the clamp's arm, the split cork, the thread marked l, the bob. Each
 * part is a group with `data-part`, so a part card can light it and a tap on it can choose it.
 * Lines only, in the theme's ink, so it prints in black and white.
 */
export interface PendulumDiagramProps {
  /** The part to light. */
  highlight?: PendulumPart | "rule" | undefined;
  /** Letters to key the parts by, as on the bench. */
  letters?: Partial<Record<PendulumPart | "rule", string>>;
  label?: string;
  className?: string;
}

export const DIAGRAM_VIEWBOX = { width: 300, height: 260 };

const lit = (on: boolean) => (on ? "var(--pa-accent-fill)" : "currentColor");

export function PendulumDiagram({
  highlight,
  letters = {},
  label,
  className,
}: PendulumDiagramProps) {
  const part = (p: PendulumPart | "rule") => ({
    "data-part": p,
    stroke: lit(highlight === p),
    "data-lit": highlight === p ? "" : undefined,
  });
  const letter = (p: PendulumPart | "rule", x: number, y: number) =>
    letters[p] ? (
      <text x={x} y={y} fontSize={12} fill={lit(highlight === p)} stroke="none" fontWeight={600}>
        {letters[p]}
      </text>
    ) : null;
  return (
    <svg
      viewBox={`0 0 ${DIAGRAM_VIEWBOX.width} ${DIAGRAM_VIEWBOX.height}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
      fill="none"
      strokeWidth={1.6}
      strokeLinecap="square"
    >
      {/* The bench top and its edge, hatched underneath */}
      <g stroke="currentColor">
        <path d="M30 170H170V250" />
        {[40, 60, 80, 100, 120, 140, 160].map((x) => (
          <path key={x} d={`M${x} 170l-8 8`} strokeWidth={1} />
        ))}
        {[185, 205, 225, 245].map((y) => (
          <path key={y} d={`M170 ${y}l8 -8`} strokeWidth={1} />
        ))}
      </g>
      <g {...part("base")}>
        <path d="M70 170V160H130V170" />
        {letter("base", 50, 158)}
      </g>
      <g {...part("rod")}>
        <path d="M100 160V24" />
        {letter("rod", 84, 100)}
      </g>
      <g {...part("clamp")}>
        <path d="M92 44H108V56H92ZM108 50H212" />
        {letter("clamp", 150, 42)}
      </g>
      <g {...part("cork")}>
        <path d="M206 44H213V62H206ZM215 44H222V62H215Z" />
        {letter("cork", 228, 54)}
      </g>
      <g {...part("thread")}>
        <path d="M214 62V196" strokeWidth={1.1} />
        <path d="M236 64V194M232 68l4 -4 4 4M232 190l4 4 4 -4" strokeWidth={1} />
        <text
          x={242}
          y={134}
          fontSize={13}
          fontStyle="italic"
          fill={lit(highlight === "thread")}
          stroke="none"
        >
          l
        </text>
        {letter("thread", 196, 124)}
      </g>
      <g {...part("bob")}>
        <circle cx={214} cy={204} r={9} fill={lit(highlight === "bob")} />
        {letter("bob", 228, 222)}
      </g>
    </svg>
  );
}
