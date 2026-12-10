import type { OhmsLawPart } from "@pa/apparatus/ohms-law-figure";
import { t } from "@pa/i18n";
import { cn } from "@pa/ui";

const P = "experiments.ohms-law";

/**
 * The circuit diagram from the question, as on the board. Each symbol carries its part, so a tap
 * on it chooses that part's card, and the part being looked at is drawn in the accent.
 */
export function OhmsLawDiagram({
  highlight,
  letters,
  className,
}: {
  highlight?: OhmsLawPart;
  /** Letters keying the parts, as on the bench (Meet the apparatus). */
  letters?: Partial<Record<OhmsLawPart, string>>;
  className?: string;
}) {
  const part = (p: OhmsLawPart) => ({
    "data-part": p,
    className: cn(highlight === p && "text-primary"),
    stroke: "currentColor",
  });
  const tag = (p: OhmsLawPart, x: number, y: number) =>
    letters?.[p] ? (
      <text x={x} y={y} fontSize={9} className="fill-muted-foreground font-mono">
        {letters[p]}
      </text>
    ) : null;
  return (
    <div className={cn("border border-border bg-background p-3.5", className)}>
      <svg
        viewBox="0 0 300 150"
        role="img"
        aria-label={t(`${P}.build.diagram`)}
        className="block w-full"
      >
        <g strokeWidth={1.5} fill="none">
          <g {...part("leads")}>
            <path d="M30,30 H110" />
            <path d="M118,30 H180" />
            <path d="M216,30 H236" />
            <path d="M264,30 H280 V120 H262" />
            <path d="M30,30 V72" />
            <path d="M30,88 V120 H40" />
            <path d="M90,30 V60 H104" />
            <path d="M124,60 H140 V30" />
          </g>
          <g {...part("cells")}>
            <path d="M110,18 V42" />
            <path d="M118,24 V36" />
          </g>
          <g {...part("resistor")}>
            <rect x={180} y={22} width={36} height={16} />
          </g>
          <g {...part("ammeter")}>
            <circle cx={250} cy={30} r={14} />
          </g>
          <g {...part("voltmeter")}>
            <circle cx={114} cy={60} r={10} />
          </g>
          <g {...part("key")}>
            <circle cx={30} cy={74} r={2} />
            <circle cx={30} cy={86} r={2} />
          </g>
          <g {...part("wire")}>
            <path d="M40,120 H262" strokeWidth={2.2} />
          </g>
          <g {...part("jockey")}>
            <path d="M40,120 C70,140 150,140 170,126" />
          </g>
        </g>
        <g data-part="jockey" className={cn(highlight === "jockey" && "text-primary")}>
          <polygon points="170,120 165,130 175,130" fill="currentColor" />
        </g>
        <g fill="currentColor" fontSize={11}>
          <text x={114} y={14} textAnchor="middle">
            E
          </text>
          <text x={198} y={16} textAnchor="middle">
            R
          </text>
          <text x={250} y={34} textAnchor="middle">
            A
          </text>
          <text x={114} y={64} textAnchor="middle">
            V
          </text>
          <text x={38} y={114}>
            P
          </text>
          <text x={266} y={114}>
            Q
          </text>
          <text x={172} y={146} textAnchor="middle">
            J
          </text>
          <text x={16} y={84}>
            K
          </text>
        </g>
        {tag("cells", 124, 14)}
        {tag("resistor", 220, 18)}
        {tag("ammeter", 268, 18)}
        {tag("voltmeter", 128, 76)}
        {tag("key", 36, 84)}
        {tag("wire", 140, 116)}
        {tag("jockey", 182, 146)}
      </svg>
    </div>
  );
}
