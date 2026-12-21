/**
 * English (en-GB) messages for the revision sheet (design/mockups/RevisionSheet.dc.html, approved
 * 18 December 2026). Registered by importing "@pa/i18n/revision" on the sheets pages only. Every
 * number is a parameter, worked out by packages/experiments (revision-<id>.ts); the causes, fixes,
 * precautions and sources of error are the lab's own messages. Copy follows AGENTS.md rule 6.
 */
export const enGBRevision = {
  "revision.kicker": "Revision sheet",
  "revision.motto": "Physics from first principles.",
  "revision.formula": "The formula",
  "revision.bench": "The bench",
  "revision.plot": "What to plot",
  "revision.numbers": "Numbers to remember",
  "revision.table": "If you see this → likely cause → fix",
  "revision.col.see": "If you see this",
  "revision.col.cause": "Likely cause",
  "revision.col.fix": "Fix",
  "revision.col.practise": "Practise it",
  "revision.nil": "Changes nothing, so it is never the cause",
  "revision.see.high": "{name} comes out {amount} high",
  "revision.see.low": "{name} comes out {amount} low",
  "revision.see.same": "{name} does not change",
  "revision.detail.moved": "{value}, not {right}",
  "revision.detail.same": "{value}, as before",
  "revision.seeIt": "See it ▶ step {n}, {step}",
  "revision.precautions": "Precautions",
  "revision.precautionsNote": "write them like this",
  "revision.sources": "Sources of error",
  "revision.page": "{number} · page 1 of 1",
  "revision.preview":
    "Revision sheet, on screen in colour: each “See it” opens the lab at that step",
  "revision.previewSize": "{paper} · 1 page",
  "revision.prints":
    "The PDF prints in black and white, and each “See it” in it is a link to the lab at that step.",
  "revision.pageLabel": "{name}, revision sheet",

  // The simple pendulum.
  "revision.simple-pendulum.subtitle":
    "Find g, the acceleration of free fall, from how long a pendulum takes to swing.",
  "revision.simple-pendulum.formula": "T = 2π √(l ⁄ g)",
  "revision.simple-pendulum.formula2": "T² = (4π² ⁄ g) l",
  "revision.simple-pendulum.symbol.1.k": "T",
  "revision.simple-pendulum.symbol.1.v": "the period, the time for one complete swing · s",
  "revision.simple-pendulum.symbol.2.k": "l",
  "revision.simple-pendulum.symbol.2.v":
    "length, pivot to the centre of the bob · m · you measure it",
  "revision.simple-pendulum.symbol.3.k": "g",
  "revision.simple-pendulum.symbol.3.v": "acceleration of free fall · m s⁻² · what you are finding",
  "revision.simple-pendulum.plot.1.k": "Plot",
  "revision.simple-pendulum.plot.1.v": "T² up the page, l across.",
  "revision.simple-pendulum.plot.2.k": "Slope",
  "revision.simple-pendulum.plot.2.v": "4π² ⁄ g. Here it is {slope} s² m⁻¹, so g = 4π² ⁄ slope.",
  "revision.simple-pendulum.plot.3.k": "Intercept",
  "revision.simple-pendulum.plot.3.v":
    "The line passes through the origin. If it misses, every length was measured to the wrong point: measure from the point of suspension to the centre of the bob.",
  "revision.simple-pendulum.plot.4.k": "Points",
  "revision.simple-pendulum.plot.4.v":
    "Five lengths, {first} to {last} m, each timed for {swings} swings.",
  "revision.simple-pendulum.bench":
    "The lab’s own bench: l = {length} m from the point of suspension to the centre of the bob, {swings} swings timed from the centre mark.",
  "revision.simple-pendulum.foot":
    "Worked out from the physics for g = {g} m s⁻²; a careful run on this bench, at its {angle}° swing, gives g = {careful} m s⁻².",
  "revision.simple-pendulum.result.g": "g",
  "revision.simple-pendulum.number.period.label": "T at l = {length} m",
  "revision.simple-pendulum.number.period.note": "worked out from T = 2π√(l ⁄ g)",
  "revision.simple-pendulum.number.slope.label": "the slope of T² against l",
  "revision.simple-pendulum.number.slope.note": "4π² ⁄ g, for g = {g} m s⁻²",
  "revision.simple-pendulum.number.countFromOne.label":
    "how far g comes out high if you count from “1”",
  "revision.simple-pendulum.number.countFromOne.note": "{timed} swings timed, {swings} divided by",
  "revision.simple-pendulum.number.wideSwing.label": "how far g comes out low at a {angle}° swing",
  "revision.simple-pendulum.number.wideSwing.note": "keep it under 10°",
  "revision.simple-pendulum.number.reaction.label": "a typical reaction time on a stopwatch",
  "revision.simple-pendulum.number.reaction.note": "shared over {swings} swings: {share}% of t",
  "revision.simple-pendulum.number.leastCounts.label":
    "least counts: the stopwatch and the metre rule",
  "revision.simple-pendulum.number.leastCounts.note": "the lab’s instruments",

  // Ohm's law and the potentiometer.
  "revision.ohms-law.subtitle":
    "Find a cell’s e.m.f. E and internal resistance r from how its terminal p.d. falls as the current rises.",
  "revision.ohms-law.formula": "E = V + I r",
  "revision.ohms-law.formula2": "I = (E − V) ⁄ r",
  "revision.ohms-law.symbol.1.k": "E",
  "revision.ohms-law.symbol.1.v": "the cells’ e.m.f. · V · what you are finding",
  "revision.ohms-law.symbol.2.k": "r",
  "revision.ohms-law.symbol.2.v": "the cells’ internal resistance · Ω · what you are finding",
  "revision.ohms-law.symbol.3.k": "V, I",
  "revision.ohms-law.symbol.3.v": "the voltmeter and ammeter readings at each jockey place · V, A",
  "revision.ohms-law.plot.1.k": "Plot",
  "revision.ohms-law.plot.1.v": "I up the page, V across.",
  "revision.ohms-law.plot.2.k": "Slope",
  "revision.ohms-law.plot.2.v": "−1 ⁄ r. Here it is {slope} A V⁻¹, so r = −1 ⁄ slope.",
  "revision.ohms-law.plot.3.k": "Intercept",
  "revision.ohms-law.plot.3.v":
    "Carry the line to the V axis: it meets it where I = 0, at E. Here {intercept} V, a little below E, because the voltmeter takes a small current.",
  "revision.ohms-law.plot.4.k": "Points",
  "revision.ohms-law.plot.4.v": "{count} jockey places, PJ = {first} to {last} cm.",
  "revision.ohms-law.bench":
    "The lab’s own circuit: two dry cells, the key, R = {R} Ω, the wire PQ and the jockey, with the ammeter in series and the voltmeter across the cells.",
  "revision.ohms-law.foot":
    "Worked out by the circuit solver on the lab’s bench, with the meters’ own resistances in.",
  "revision.ohms-law.result.r": "r",
  "revision.ohms-law.result.E": "E",
  "revision.ohms-law.number.E.label": "E, where the line meets the V axis",
  "revision.ohms-law.number.E.note": "two dry cells in series",
  "revision.ohms-law.number.r.label": "r = −1 ⁄ slope",
  "revision.ohms-law.number.r.note": "slope {slope} A V⁻¹",
  "revision.ohms-law.number.lost.label": "volts lost inside the cells at PJ = {pj} cm",
  "revision.ohms-law.number.lost.note": "I r, with I = {I} A",
  "revision.ohms-law.number.keyClosed.label": "how far r comes out high with the key left closed",
  "revision.ohms-law.number.keyClosed.note": "the cells polarise",
  "revision.ohms-law.number.leastCounts.label": "least counts: the ammeter and the voltmeter",
  "revision.ohms-law.number.leastCounts.note": "the lab’s meters",
  "revision.ohms-law.number.noContact.label": "V with the key closed and the jockey off the wire",
  "revision.ohms-law.number.noContact.note": "I = {I} A through R alone",

  // The converging lens, with a screen.
  "revision.converging-lens.subtitle":
    "Find the focal length f of a converging lens from where it forms sharp images on a screen.",
  "revision.converging-lens.formula": "1 ⁄ u + 1 ⁄ v = 1 ⁄ f",
  "revision.converging-lens.formula2": "1 ⁄ v = −1 ⁄ u + 1 ⁄ f",
  "revision.converging-lens.symbol.1.k": "u",
  "revision.converging-lens.symbol.1.v": "object distance, gauze to lens · cm · you set it",
  "revision.converging-lens.symbol.2.k": "v",
  "revision.converging-lens.symbol.2.v": "image distance, lens to screen · cm · you measure it",
  "revision.converging-lens.symbol.3.k": "f",
  "revision.converging-lens.symbol.3.v": "the lens’s focal length · cm · what you are finding",
  "revision.converging-lens.plot.1.k": "Plot",
  "revision.converging-lens.plot.1.v": "1 ⁄ v up the page, 1 ⁄ u across.",
  "revision.converging-lens.plot.2.k": "Slope",
  "revision.converging-lens.plot.2.v": "−1: the line runs down at 45° on equal scales.",
  "revision.converging-lens.plot.3.k": "Intercepts",
  "revision.converging-lens.plot.3.v":
    "It meets both axes at 1 ⁄ f: here m₁ = {m1} cm⁻¹ and m₂ = {m2} cm⁻¹, so f = 2 ⁄ (m₁ + m₂) = {f} cm.",
  "revision.converging-lens.plot.4.k": "Points",
  "revision.converging-lens.plot.4.v": "{count} object distances, u = {first} to {last} cm.",
  "revision.converging-lens.bench":
    "The lab’s own optical bench: the lit wire gauze, the lens and the screen on a metre rule, each read from its holder’s centre mark.",
  "revision.converging-lens.foot":
    "The numbers come from the exact model of the lab’s lens. The table makes one mistake at a time in the thin-lens formula, with f = {lens} cm.",
  "revision.converging-lens.result.f": "f",
  "revision.converging-lens.number.f.label": "f from the graph",
  "revision.converging-lens.number.f.note": "the lens’s own is {lens} cm",
  "revision.converging-lens.number.intercepts.label": "m₁ and m₂, where the line meets the axes",
  "revision.converging-lens.number.intercepts.note": "each is 1 ⁄ f",
  "revision.converging-lens.number.sharpRange.label":
    "how far the screen can move with the image still sharp, at u = {u} cm",
  "revision.converging-lens.number.sharpRange.note": "move it both ways, and take the middle",
  "revision.converging-lens.number.edges.label":
    "how far f comes out long, reading u and v from the holders’ far edges",
  "revision.converging-lens.number.edges.note": "each edge is {cm} cm from the centre mark",
  "revision.converging-lens.number.halfWidth.label": "a holder’s half-width",
  "revision.converging-lens.number.halfWidth.note": "read from the centre mark",
  "revision.converging-lens.number.leastCount.label": "least count: the metre rule",
  "revision.converging-lens.number.leastCount.note": "the lab’s rule",

  // The converging lens, with two pins.
  "revision.converging-lens-pins.subtitle":
    "Find the focal length f of a converging lens by placing a search pin where its image shows no parallax.",
  "revision.converging-lens-pins.formula": "1 ⁄ x + 1 ⁄ y = 1 ⁄ f",
  "revision.converging-lens-pins.formula2": "x y = f (x + y)",
  "revision.converging-lens-pins.symbol.1.k": "x",
  "revision.converging-lens-pins.symbol.1.v": "object pin to lens · cm · you set it",
  "revision.converging-lens-pins.symbol.2.k": "y",
  "revision.converging-lens-pins.symbol.2.v":
    "lens to search pin, at no parallax · cm · you find it",
  "revision.converging-lens-pins.symbol.3.k": "f",
  "revision.converging-lens-pins.symbol.3.v": "the lens’s focal length · cm · what you are finding",
  "revision.converging-lens-pins.plot.1.k": "Plot",
  "revision.converging-lens-pins.plot.1.v": "x y up the page, (x + y) across.",
  "revision.converging-lens-pins.plot.2.k": "Slope",
  "revision.converging-lens-pins.plot.2.v": "f itself. Here it is {f} cm.",
  "revision.converging-lens-pins.plot.3.k": "Intercept",
  "revision.converging-lens-pins.plot.3.v": "The line passes through the origin.",
  "revision.converging-lens-pins.plot.4.k": "Points",
  "revision.converging-lens-pins.plot.4.v": "{count} object distances, x = {first} to {last} cm.",
  "revision.converging-lens-pins.bench":
    "The lab’s own bench: the object pin, the lens and the search pin on a metre rule, each read from its holder’s centre mark.",
  "revision.converging-lens-pins.foot":
    "The numbers come from the exact model of the lab’s lens. The table makes one mistake at a time in the thin-lens formula, with f = {lens} cm.",
  "revision.converging-lens-pins.result.f": "f",
  "revision.converging-lens-pins.cause.far-edges":
    "Read x and y at the holders’ far edges, not their centre marks",
  "revision.converging-lens-pins.cause.near-edges": "Read x and y at the holders’ near edges",
  "revision.converging-lens-pins.cause.far-edge-v": "Read only y at its holder’s far edge",
  "revision.converging-lens-pins.number.f.label": "f, the slope of x y against (x + y)",
  "revision.converging-lens-pins.number.f.note": "the lens’s own is {lens} cm",
  "revision.converging-lens-pins.number.stretch.label":
    "how far the search pin can move with no parallax seen, at x = {x} cm",
  "revision.converging-lens-pins.number.stretch.note": "find it from each side, and take the mean",
  "revision.converging-lens-pins.number.parallaxLeft.label":
    "how far f comes out long with the pin left {cm} cm past no parallax",
  "revision.converging-lens-pins.number.parallaxLeft.note":
    "move your head until the tips stay together",
  "revision.converging-lens-pins.number.edges.label":
    "how far f comes out long, reading x and y from the holders’ far edges",
  "revision.converging-lens-pins.number.edges.note": "each edge is {cm} cm from the centre mark",
  "revision.converging-lens-pins.number.eye.label": "your eye, behind the image",
  "revision.converging-lens-pins.number.eye.note": "along the axis of the lens",
  "revision.converging-lens-pins.number.leastCount.label": "least count: the metre rule",
  "revision.converging-lens-pins.number.leastCount.note": "the lab’s rule",

  // The method of mixtures: hot water into cold.
  "revision.method-of-mixtures.subtitle":
    "Find the water equivalent W of a calorimeter by pouring hot water into cold water in it.",
  "revision.method-of-mixtures.formula": "{hot} ({hotT} − θ₀ − T) = (V + W) T",
  "revision.method-of-mixtures.formula2": "V = {hot} ({hotT} − θ₀) ⁄ T − ({hot} + W)",
  "revision.method-of-mixtures.symbol.1.k": "V",
  "revision.method-of-mixtures.symbol.1.v": "the cold water · cm³ · you measure it",
  "revision.method-of-mixtures.symbol.2.k": "T",
  "revision.method-of-mixtures.symbol.2.v":
    "the rise in temperature, at its highest · °C · you read it",
  "revision.method-of-mixtures.symbol.3.k": "W",
  "revision.method-of-mixtures.symbol.3.v":
    "the calorimeter’s water equivalent · g · what you are finding",
  "revision.method-of-mixtures.plot.1.k": "Plot",
  "revision.method-of-mixtures.plot.1.v": "V up the page, 1 ⁄ T across.",
  "revision.method-of-mixtures.plot.2.k": "Slope",
  "revision.method-of-mixtures.plot.2.v":
    "{hot} ({hotT} − θ₀). Here it is {slope} cm³ °C, with the room at {room} °C.",
  "revision.method-of-mixtures.plot.3.k": "Intercept",
  "revision.method-of-mixtures.plot.3.v":
    "Carry the line back to the V axis: where 1 ⁄ T = 0, V = −({hot} + W). Here {intercept} cm³, so W = {W} g.",
  "revision.method-of-mixtures.plot.4.k": "Points",
  "revision.method-of-mixtures.plot.4.v": "{count} volumes of cold water, {first} to {last} cm³.",
  "revision.method-of-mixtures.bench":
    "The lab’s own bench: the lagged copper calorimeter with its lid, the stirrer, the thermometer and the measuring cylinder.",
  "revision.method-of-mixtures.foot":
    "The numbers come from the heat model of the lab’s bench. The table makes one mistake at a time, with no other heat lost.",
  "revision.method-of-mixtures.result.W": "W",
  "revision.method-of-mixtures.number.W.label": "W, the calorimeter’s water equivalent",
  "revision.method-of-mixtures.number.W.note": "the can itself is worth {model} g",
  "revision.method-of-mixtures.number.intercept.label": "where the line meets the V axis",
  "revision.method-of-mixtures.number.intercept.note": "−({hot} + W)",
  "revision.method-of-mixtures.number.slope.label": "the slope of V against 1 ⁄ T",
  "revision.method-of-mixtures.number.slope.note": "{hot} ({hotT} − {room})",
  "revision.method-of-mixtures.number.readEarly.label":
    "how far W comes out low if you read the thermometer {celsius} °C before its highest",
  "revision.method-of-mixtures.number.readEarly.note": "wait until it stops rising",
  "revision.method-of-mixtures.number.hot.label": "the hot water the question sets",
  "revision.method-of-mixtures.number.hot.note": "pour it in as soon as it is ready",
  "revision.method-of-mixtures.number.leastCounts.label":
    "least counts: the thermometer and the measuring cylinder",
  "revision.method-of-mixtures.number.leastCounts.note": "the lab’s instruments",

  // The method of mixtures: a hot solid.
  "revision.method-of-mixtures-solid.subtitle":
    "Find the specific heat capacity c of a metal by dropping it hot into water in a calorimeter.",
  "revision.method-of-mixtures-solid.formula":
    "m_s c_s ({boiling} − T) = (m_c c_c + m_w c_w)(T − T₀)",
  "revision.method-of-mixtures-solid.formula2":
    "c_s = (m_c c_c + m_w c_w)(T − T₀) ⁄ (m_s ({boiling} − T))",
  "revision.method-of-mixtures-solid.symbol.1.k": "m_s, m_w, m_c",
  "revision.method-of-mixtures-solid.symbol.1.v":
    "the solid, the water and the calorimeter · g · you weigh them: {solid}, {water} and {calorimeter} g",
  "revision.method-of-mixtures-solid.symbol.2.k": "T, T₀",
  "revision.method-of-mixtures-solid.symbol.2.v":
    "the highest temperature, and the water’s at the start · °C · you read them",
  "revision.method-of-mixtures-solid.symbol.3.k": "c_s",
  "revision.method-of-mixtures-solid.symbol.3.v":
    "the solid’s specific heat capacity · J kg⁻¹ K⁻¹ · what you are finding",
  "revision.method-of-mixtures-solid.plot.1.k": "Plot",
  "revision.method-of-mixtures-solid.plot.1.v": "θ up the page, t across, read every minute.",
  "revision.method-of-mixtures-solid.plot.2.k": "Read",
  "revision.method-of-mixtures-solid.plot.2.v":
    "the highest temperature T from the curve, not the last reading.",
  "revision.method-of-mixtures-solid.plot.3.k": "Given",
  "revision.method-of-mixtures-solid.plot.3.v":
    "c_c = {cc} and c_w = {cw} J kg⁻¹ K⁻¹, with the room at {room} °C.",
  "revision.method-of-mixtures-solid.plot.4.k": "Points",
  "revision.method-of-mixtures-solid.plot.4.v":
    "θ at the start, then every minute for {minutes} minutes.",
  "revision.method-of-mixtures-solid.bench":
    "The lab’s own bench: the solid in boiling water, then in the lagged calorimeter with its lid, stirrer and thermometer.",
  "revision.method-of-mixtures-solid.foot":
    "The numbers come from the heat model of the lab’s bench, for copper. The table makes one mistake at a time, with no other heat lost.",
  "revision.method-of-mixtures-solid.result.c": "c_s",
  "revision.method-of-mixtures-solid.number.c.label": "c_s for copper, read every minute",
  "revision.method-of-mixtures-solid.number.c.note":
    "with T = {T} °C; copper’s own is {own}, but some heat is lost",
  "revision.method-of-mixtures-solid.number.peak.label":
    "when the highest comes, after the solid goes in",
  "revision.method-of-mixtures-solid.number.peak.note": "at {T} °C, so keep reading every minute",
  "revision.method-of-mixtures-solid.number.carried.label":
    "how far c_s comes out high with {g} g of boiling water carried in",
  "revision.method-of-mixtures-solid.number.carried.note": "shake the solid first",
  "revision.method-of-mixtures-solid.number.readEarly.label":
    "how far c_s comes out low if you read T before its highest",
  "revision.method-of-mixtures-solid.number.readEarly.note": "read until it falls",
  "revision.method-of-mixtures-solid.number.air.label":
    "how fast the solid cools in the air, of its excess over the room",
  "revision.method-of-mixtures-solid.number.air.note": "move it across quickly",
  "revision.method-of-mixtures-solid.number.leastCounts.label":
    "least counts: the balance and the thermometer",
  "revision.method-of-mixtures-solid.number.leastCounts.note": "the lab’s instruments",
} as const;
