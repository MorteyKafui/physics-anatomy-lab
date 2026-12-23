import { OHMS_LAW_VIEWBOX, OhmsLawFigure } from "@pa/apparatus/ohms-law-figure";

import type { BenchArt } from "./types";

/** The circuit as wired, the key open and the meters at rest. */
export const CIRCUIT_ART: BenchArt = {
  size: OHMS_LAW_VIEWBOX,
  reportWidth: 440,
  draw: (d, place) =>
    d.kind === "circuit" && (
      <svg {...place}>
        <OhmsLawFigure
          leads={d.leads}
          keyClosed={false}
          jockey={d.jockey}
          wireLength={d.wireLength}
          ammeter={0}
          voltmeter={0}
        />
      </svg>
    ),
};
