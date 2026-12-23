/**
 * The thermometer's reading against time, for the method of mixtures. It draws a given state and
 * does no physics: the readings come from the heat model (packages/experiments). Colours are the
 * figure tones in packages/ui.
 */

const tone = (name: string) => `var(--pa-figure-${name})`;

/** The trace's own units. */
const TRACE_VIEWBOX = { x: 0, y: -12, width: 300, height: 162 };

export interface ThermometerTraceProps {
  /** What the thermometer showed, s after the pour and °C, as far as the student has seen. */
  points: readonly { t: number; reading: number }[];
  /** Accessible description; omit for a decorative copy. */
  label?: string;
  className?: string;
  /** The axes' words, from the caller's messages. */
  axes: { time: string; temperature: string };
}

/**
 * The thermometer against time since the pour, as on the board: 0 to 180 s along and 25 to 50 °C
 * up, drawn only as far as the student has watched it. Past 180 s the time axis doubles.
 */
export function ThermometerTrace({ points, label, className, axes }: ThermometerTraceProps) {
  const last = points.at(-1)?.t ?? 0;
  let span = 180;
  while (last > span) span *= 2;
  const tx = (s: number) => 36 + (s * 256) / span;
  const ty = (c: number) => 120 - ((Math.min(50, Math.max(25, c)) - 25) * 112) / 25;
  const xs = Array.from({ length: 7 }, (_, i) => (i * span) / 6);
  const ys = [25, 30, 35, 40, 45, 50];
  const line = points.map((p) => `${tx(p.t).toFixed(1)},${ty(p.reading).toFixed(1)}`).join(" ");
  const now = points.at(-1);
  return (
    <svg
      viewBox={`${TRACE_VIEWBOX.x} ${TRACE_VIEWBOX.y} ${TRACE_VIEWBOX.width} ${TRACE_VIEWBOX.height}`}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <rect x="36" y="8" width="256" height="112" fill={tone("floor-line")} />
      <g stroke={tone("floor-edge")} strokeWidth="1">
        {ys.map((c) => (
          <line key={`y${c}`} x1="36" y1={ty(c)} x2="292" y2={ty(c)} />
        ))}
        {xs.map((s) => (
          <line key={`x${s}`} x1={tx(s)} y1="8" x2={tx(s)} y2="120" />
        ))}
      </g>
      <g fill={tone("rod")} fontFamily="var(--pa-font-mono)" fontSize="10">
        {ys.map((c) => (
          <text key={`ly${c}`} x="30" y={ty(c) + 3} textAnchor="end">
            {c}
          </text>
        ))}
        {xs.map((s) => (
          <text key={`lx${s}`} x={tx(s)} y="134" textAnchor="middle">
            {s}
          </text>
        ))}
      </g>
      <text
        x="164"
        y="148"
        fill={tone("rod")}
        fontFamily="var(--pa-font-sans)"
        fontSize="10"
        textAnchor="middle"
      >
        {axes.time}
      </text>
      <text x="4" y="-2" fill={tone("rod")} fontFamily="var(--pa-font-sans)" fontSize="10">
        {axes.temperature}
      </text>
      {points.length > 1 && (
        <polyline points={line} fill="none" stroke={tone("light")} strokeWidth="2" />
      )}
      {now && <circle cx={tx(now.t)} cy={ty(now.reading)} r="3.5" fill={tone("light")} />}
    </svg>
  );
}
