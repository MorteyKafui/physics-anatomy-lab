/**
 * The light of the lenses simulation, drawn from @pa/physics: the lit letter on the slide, and the
 * picture it makes on the screen. The picture is not blurred by a made-up amount: it is the letter
 * drawn once for each of many places on the lens, where that place's light really lands, so it is
 * sharp only where they all agree, and covering half the lens takes away half of the drawings.
 */
import { drawnRays, lightThrough, rayOnScreen } from "@pa/physics";

/** The bench as it stands, in cm. */
export interface LensSetup {
  readonly object: number;
  /** Negative for a diverging lens. */
  readonly focalLength: number;
  readonly screen: number;
  /** The width of lens left open. */
  readonly opening: number;
  /** A card covers its top half. */
  readonly half: boolean;
}

/** The lens is 4 cm across, the slide's letter 1.6 cm tall, the screen 8 cm by 10 cm. */
export const LENS_WIDTH = 4;
export const LETTER = { half: 0.8, slide: 1 } as const;
export const CARD = { wide: 4, half: 5 } as const;

/** An F, which is different upside down and back to front, 1.6 cm tall about the middle. */
const F = "M-.45-.8H.5V-.45H-.08V-.15H.35V.18H-.08V.8H-.45Z";

/** Places spread evenly over a lens 1 across from middle to rim: each stands for the same area. */
const places = (rings: number) => [
  [0, 0] as const,
  ...Array.from({ length: rings }, (_, k) => k + 1).flatMap((ring) =>
    Array.from({ length: 6 * ring }, (_, i) => {
      const a = (2 * Math.PI * (i + 0.5)) / (6 * ring);
      const r = ring / (rings + 0.5);
      return [r * Math.cos(a), r * Math.sin(a)] as const;
    }),
  ),
];
/** Seen straight on, and on the bench, where the whole picture is a few pixels across. */
const PLACES = { near: places(2), bench: places(1) };

/** The slide in the lamp's window, its letter lit from behind. */
export function Slide() {
  const s = LETTER.slide;
  return (
    <g transform="scale(.01)">
      <rect className="le-slide" x={-s} y={-s} width={2 * s} height={2 * s} />
      <path className="le-lit" d={F} />
    </g>
  );
}

/** What stops light at the lens: a black ring that leaves the opening, and the card. */
export function Stop({ opening, half }: Pick<LensSetup, "opening" | "half">) {
  const [r, rim] = [opening / 2, LENS_WIDTH / 2 + 0.12];
  const ring = (q: number) => `M${-q} 0A${q} ${q} 0 1 0 ${q} 0A${q} ${q} 0 1 0 ${-q} 0Z`;
  return (
    <g transform="scale(.01)">
      {opening < LENS_WIDTH && (
        <path className="le-stop" fillRule="evenodd" d={ring(rim) + ring(r)} />
      )}
      {half && <rect className="le-card" x={-2.5} y={-2.9} width={5} height={2.9} />}
    </g>
  );
}

/** The screen's card in a dark room, with the picture as it lands. Centimetres, across and down. */
export function Picture({ setup: s, bench = false }: { setup: LensSetup; bench?: boolean }) {
  // y′ = a h − b y: where light through height h of the lens lands from height y of the slide.
  const a = rayOnScreen(0, 1, s.object, s.focalLength, s.screen);
  const b = -rayOnScreen(1, 0, s.object, s.focalLength, s.screen);
  const r = s.opening / 2;
  const spread = Math.abs(a) * r;
  // Down is positive in the drawing, so the card over the top half stops the places with y < 0.
  const open = PLACES[bench ? "bench" : "near"].filter(([, y]) => !s.half || y > 0);
  const each = spread < 0.004 ? [[0, 0] as const] : open;
  // Less light, or the same light over a bigger picture, is dimmer. An eye sees that by its root.
  const bright = Math.sqrt(lightThrough(s.opening, LENS_WIDTH, s.half)) / Math.max(1, Math.sqrt(b));
  const wide = spread / (bench ? 1.5 : 2.5);
  return (
    <g data-picture={s.half ? "half" : "whole"}>
      <rect
        className="le-dark"
        x={-CARD.wide}
        y={-CARD.half}
        width={2 * CARD.wide}
        height={2 * CARD.half}
      />
      <svg
        x={-CARD.wide}
        y={-CARD.half}
        width={2 * CARD.wide}
        height={2 * CARD.half}
        viewBox={`${-CARD.wide} ${-CARD.half} ${2 * CARD.wide} ${2 * CARD.half}`}
      >
        <g className="le-sum" opacity={Math.max(0.22, Math.min(1, bright)).toFixed(3)}>
          <g style={wide > 0.02 ? { filter: `blur(${(wide / 2).toFixed(3)}px)` } : undefined}>
            {each.map(([x, y], i) => (
              <path
                key={i}
                className="le-lit"
                d={F}
                opacity={1 / each.length}
                transform={`translate(${(a * r * x).toFixed(3)} ${(a * r * y).toFixed(3)}) scale(${(-b).toFixed(4)})`}
              />
            ))}
          </g>
        </g>
      </svg>
    </g>
  );
}

/** Rays drawn from one point of the slide, by where they meet the lens, and whether they get through. */
export interface Ray {
  readonly from: number;
  readonly lens: number;
  readonly stopped: boolean;
  /** Where it ends: cm behind the lens, and its height there. */
  readonly end: number;
  readonly lands: number;
}

/** The furthest a drawn ray may cross the lens's plane from its middle, cm: the side view's edge. */
const DRAWN = 5;

/**
 * Five rays from the letter's top and five from its foot, spread over what is open of the lens. Or
 * the three drawn in exams, from its top: they only show where the picture is, so they are drawn
 * even where they pass outside the glass, or the card.
 */
export function raysOf(s: LensSetup, reach: number, drawn = false): Ray[] {
  if (drawn) {
    const { level, middle, focus } = drawnRays(LETTER.half, s.object, s.focalLength);
    return [level, middle, focus]
      .filter((h): h is number => h !== undefined && Math.abs(h) <= DRAWN)
      .map((lens) => ({
        from: LETTER.half,
        lens,
        stopped: false,
        end: reach,
        lands: rayOnScreen(LETTER.half, lens, s.object, s.focalLength, reach),
      }));
  }
  return [LETTER.half, -LETTER.half].flatMap((from) =>
    [0.94, 0.47, 0, -0.47, -0.94].map((share) => {
      const lens = (share * s.opening) / 2;
      const at = (d: number) => rayOnScreen(from, lens, s.object, s.focalLength, d);
      // One that passes the screen by goes on to the end of the bench.
      const end = Math.abs(at(s.screen)) <= CARD.half ? s.screen : reach;
      return { from, lens, stopped: s.half && lens > 0, end, lands: at(end) };
    }),
  );
}
