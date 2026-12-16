/**
 * English (en-GB) messages for the converging lens, kept apart from the shared file so the other
 * labs and the app shell do not download them. The lens lab registers them by importing
 * "@pa/i18n/converging-lens". Copy follows AGENTS.md rule 6.
 */
export const enGBConvergingLens = {
  "experiments.converging-lens.title": "The converging lens",
  "experiments.converging-lens.question.title": "The focal length of a converging lens",
  "experiments.converging-lens.question.text":
    "Set the illuminated ray box at a distance u = 20.0 cm from the lens. Move the screen until a sharp image of the wire gauze is formed on it, and read its distance v from the lens. Repeat for u = 25.0, 30.0, 35.0 and 40.0 cm. Plot 1/v against 1/u, and find f from the two intercepts.",
  "experiments.converging-lens.predict.title": "As the object moves away, what does the image do?",
  "experiments.converging-lens.predict.text":
    "You will move the ray box further from the lens each time. Where will the sharp image be?",
  "experiments.converging-lens.predict.rise": "It moves further from the lens",
  "experiments.converging-lens.predict.fall": "It moves closer to the lens",
  "experiments.converging-lens.predict.same": "It stays in the same place",
  "experiments.converging-lens.predict.saved": "You said: {choice}. Measure and see.",
  "experiments.converging-lens.build.title": "Set up the bench",
  "experiments.converging-lens.build.why":
    "Put the lens 20.0 cm from the ray box, and set the gauze at the height of the lens's centre, so its image falls in the middle of the screen.",
  "experiments.converging-lens.build.u": "Lens 20.0 cm from the ray box",
  "experiments.converging-lens.build.coaxial": "Gauze on the lens's axis",
  "experiments.converging-lens.build.gauze": "Gauze height",
  "experiments.converging-lens.build.gauzeAt": "{mm} mm above the axis",
  "experiments.converging-lens.build.gauzeBelow": "{mm} mm below the axis",
  "experiments.converging-lens.build.gauzeOn": "On the axis",
  "experiments.converging-lens.build.raise": "Raise the gauze",
  "experiments.converging-lens.build.lower": "Lower the gauze",
  "experiments.converging-lens.check.title": "Check the set-up",
  "experiments.converging-lens.check.right":
    "The gauze, the lens and the screen are on one axis, and the lens is 20.0 cm from the ray box.",
  "experiments.converging-lens.check.u":
    "The lens is {u} cm from the ray box. Set it 20.0 cm away for the first reading.",
  "experiments.converging-lens.check.fix": "Back to the bench",
  "experiments.converging-lens.measure.title": "Find the sharpest image",
  "experiments.converging-lens.measure.why":
    "Set u, then move the screen towards the lens and away from it. The image of the gauze is sharp at one place only. Read u and v from the holders' centre marks.",
  "experiments.converging-lens.measure.lens": "Lens position",
  "experiments.converging-lens.measure.screen": "Screen position",
  "experiments.converging-lens.measure.towards": "Towards the lens",
  "experiments.converging-lens.measure.away": "Away from the lens",
  "experiments.converging-lens.measure.step":
    "Each press moves the screen 1 mm. Read the rule at the red centre mark of each holder.",
  "experiments.converging-lens.measure.onScreen": "On the screen",
  "experiments.converging-lens.measure.sharp": "Sharp",
  "experiments.converging-lens.measure.blurred": "Blurred",
  "experiments.converging-lens.measure.noImage": "No image",
  "experiments.converging-lens.measure.take": "Take this reading",
  "experiments.converging-lens.measure.readings": "Readings so far",
  "experiments.converging-lens.measure.none":
    "None yet. The question sets u = 20.0, 25.0, 30.0, 35.0 and 40.0 cm.",
  "experiments.converging-lens.measure.reading": "u = {u} cm, v = {v} cm",
  "experiments.converging-lens.measure.cannot": "There is no image on the screen to read.",
  "experiments.converging-lens.screen.sharp": "The gauze, upside down and sharp",
  "experiments.converging-lens.screen.blurred": "The gauze, upside down and blurred",
  "experiments.converging-lens.screen.none": "A faint, even patch of light: no image",
  "experiments.converging-lens.screen.offScreen":
    "The gauze's image, running off the edge of the screen",
  "experiments.converging-lens.bench":
    "The ray box at {object} cm, the lens at {lens} cm and the screen at {screen} cm. {image}",
  "experiments.converging-lens.bench.sharp": "The light from the gauze meets on the screen.",
  "experiments.converging-lens.bench.blurred":
    "The light from the gauze does not meet on the screen.",
  "experiments.converging-lens.bench.none":
    "The light leaves the lens still spreading, so no image forms.",
  "experiments.converging-lens.refused.off-the-rule": "That is off the end of the bench.",
  "experiments.converging-lens.refused.holders-cross":
    "The holders cannot pass each other on the bench.",
  "experiments.converging-lens.refused.gauze-out-of-reach": "The gauze will not go any further.",
  "experiments.converging-lens.explain.title": "Where a lens puts the image",
  "experiments.converging-lens.explain.text":
    "A converging lens bends the light from each point of the gauze so that it meets again at one place behind the lens: the image. A screen there shows it sharp; anywhere else the light is spread into a blurred patch.",
  "experiments.converging-lens.explain.u": "object distance, gauze to lens · cm · the rule",
  "experiments.converging-lens.explain.v":
    "image distance, lens to the sharp image · cm · the rule",
  "experiments.converging-lens.explain.f": "focal length of the lens · cm · from the graph",
  "experiments.converging-lens.explain.graph":
    "Plot 1/v against 1/u: a straight line of slope −1, meeting both axes at 1/f.",
  "experiments.converging-lens.tips.title": "Precautions examiners look for",
  "experiments.converging-lens.tips.1": "I made sure the wire gauze and the lens were on one axis.",
  "experiments.converging-lens.tips.2":
    "I located only sharp images, moving the screen both ways each time.",
  "experiments.converging-lens.tips.3": "I read u and v from the centre mark of each holder.",
  "experiments.converging-lens.tips.4":
    "I read the rule with my eye directly above the mark, to avoid parallax.",
  "experiments.converging-lens.tips.5":
    "I cleaned the lens with a soft cloth to get a sharp image.",
  "experiments.converging-lens.tabulate.title": "Tabulate your readings",
  "experiments.converging-lens.tabulate.why":
    "Record u and v for each object distance as you read them on the rule, and work out 1/u and 1/v in cm⁻¹.",
  "experiments.converging-lens.plot.title": "Plot 1/v against 1/u",
  "experiments.converging-lens.plot.why":
    "Start both axes from zero. Draw the best straight line through your points and carry it on until it meets both axes: f is read from where it meets them.",
  "experiments.converging-lens.analyse.title": "Find f from the two intercepts",
  "experiments.converging-lens.analyse.why":
    "Read m₁, where your line meets the 1/v axis, and m₂, where it meets the 1/u axis. Both are 1/f, so f = 2 ⁄ (m₁ + m₂), the reciprocal of their mean.",
  "experiments.converging-lens.analyse.m1Lead": "m₁, where your line meets the 1/v axis =",
  "experiments.converging-lens.analyse.m2Lead": "m₂, where your line meets the 1/u axis =",
  "experiments.converging-lens.analyse.fLead": "f = 2 ⁄ (m₁ + m₂) = 2 ⁄ ({m1} + {m2}) =",
  "experiments.converging-lens.analyse.needLine":
    "Draw your line on the graph first: m₁ and m₂ are read where it meets the axes.",
  "experiments.converging-lens.analyse.otherGraph":
    "Your graph is {y} against {x}. The question asks for 1/v against 1/u: only that line meets both axes at 1/f. Go back to Plot to change the axes.",
  "experiments.converging-lens.conclude.text":
    "The focal length of the lens is {f}. As the object moved away from the lens, the sharp image moved closer to it.",
  "experiments.converging-lens.report.title": "{experiment}: the focal length of a converging lens",
  "experiments.converging-lens.report.aim":
    "To determine the focal length f of a converging lens by finding the image of an illuminated object on a screen.",
  "experiments.converging-lens.report.apparatus.rayBox":
    "A ray box with an illuminated wire gauze (R)",
  "experiments.converging-lens.report.apparatus.lens":
    "A converging lens {d} cm across, in a holder (L)",
  "experiments.converging-lens.report.apparatus.screen": "A white screen in a holder (S)",
  "experiments.converging-lens.report.apparatus.bench": "An optical bench with a {length} cm rule",
  "experiments.converging-lens.report.benchCaption":
    "The ray box R, the lens L and the screen S on the optical bench, with a sharp image of the gauze on the screen.",
  "experiments.converging-lens.report.benchCaptionAsLeft":
    "The ray box R, the lens L and the screen S on the optical bench, as they were left.",
  "experiments.converging-lens.report.benchAlt": "{caption}: the optical bench",
  "experiments.converging-lens.report.legend.R": "ray box with wire gauze",
  "experiments.converging-lens.report.legend.L": "converging lens",
  "experiments.converging-lens.report.legend.S": "screen",
  "experiments.converging-lens.report.values.bench": "u = {u} cm, screen {s} cm from the lens",
  "experiments.converging-lens.report.theory":
    "A thin converging lens of focal length f forms a real image of an object a distance u from it at a distance v on the other side, with 1/u + 1/v = 1/f. So 1/v = −1/u + 1/f: a graph of 1/v against 1/u is a straight line of slope −1, which meets both axes at 1/f. The vertical intercept m₁ and the horizontal intercept m₂ are each 1/f, so f = 2 ⁄ (m₁ + m₂), the reciprocal of their mean.",
  "experiments.converging-lens.report.method.setUp":
    "I set the lens and the gauze on one axis, so the image fell in the middle of the screen.",
  "experiments.converging-lens.report.method.readings":
    "For each object distance from u = {min} cm to {max} cm, I moved the screen towards the lens and away from it until the image of the gauze was sharp, and read v from the centre marks of the holders.",
  "experiments.converging-lens.report.method.repeat":
    "At some object distances I found the sharp image twice, bringing the screen in from each side, and used the mean of v.",
  "experiments.converging-lens.report.method.analyse":
    "I plotted 1/v against 1/u, drew the best straight line, and read where it meets each axis.",
  "experiments.converging-lens.report.method.analyseOther":
    "I plotted {y} against {x} and drew the best straight line.",
  "experiments.converging-lens.report.observations.readings":
    "I took {n} readings. The rule read to {cm} cm.",
  "experiments.converging-lens.report.observations.one":
    "I took one reading. The rule read to {cm} cm.",
  "experiments.converging-lens.report.observations.trend":
    "As u increased from {umin} cm to {umax} cm, v decreased from {vmax} cm to {vmin} cm.",
  "experiments.converging-lens.report.observations.image":
    "Each image was real and upside down, and sharp at one place only.",
  "experiments.converging-lens.report.observations.noImage":
    "With the lens {u} cm from the ray box, no image formed on the screen.",
  "experiments.converging-lens.report.table":
    "Table 1 The object and image distances, and their reciprocals.",
  "experiments.converging-lens.report.graph":
    "Fig. 2 {caption} m₁ and m₂ are read where the line meets the 1/v and 1/u axes.",
  "experiments.converging-lens.report.calcM1": "m₁ = 1/v where the line meets the 1/v axis: {m1}",
  "experiments.converging-lens.report.calcM2": "m₂ = 1/u where the line meets the 1/u axis: {m2}",
  "experiments.converging-lens.report.calcF": "f = 2 ⁄ (m₁ + m₂) = 2 ⁄ ({m1} + {m2}) = {f}",
  "experiments.converging-lens.report.precaution.coaxial":
    "I made sure the wire gauze and the lens were on one axis.",
  "experiments.converging-lens.report.precaution.sharp":
    "I located only sharp images, moving the screen both ways each time.",
  "experiments.converging-lens.report.precaution.centre":
    "I read u and v from the centre mark of each holder.",
  "experiments.converging-lens.report.precaution.parallax":
    "I read the rule with my eye directly above the mark, to avoid parallax.",
  "experiments.converging-lens.report.precaution.clean":
    "I cleaned the lens with a soft cloth to get a sharp image.",
  "experiments.converging-lens.report.precaution.repeat":
    "I found the sharp image from each side and used the mean of v.",
  "experiments.converging-lens.report.source.notCoaxial":
    "The gauze was off the lens's axis, so the image was off the centre of the screen and harder to judge.",
  "experiments.converging-lens.report.source.blurred":
    "A blurred image was taken as sharp, so some readings of v were off the sharpest place.",
  "experiments.converging-lens.report.source.fromEdge":
    "Some readings were taken from the edge of a holder, not its centre mark, so they are out by about {cm} cm.",
  "experiments.converging-lens.report.source.atAngle":
    "The rule was read at an angle, so some readings were shifted by parallax.",
  "experiments.converging-lens.report.source.leastCount": "The rule reads only to {cm} cm.",
  "experiments.converging-lens.report.source.sharpRange":
    "The image looks sharp over about {range} cm of the screen's travel at u = {u} cm, so the sharpest place has to be judged.",
  "experiments.converging-lens.report.source.aberration":
    "A real lens bends the light through its edge a little more than through its centre, so the sharpest image is a little nearer the lens than the thin-lens formula gives.",
  "experiments.converging-lens.report.conclusion":
    "The focal length of the lens was found to be {f}.",
  "lab.analyse.name.m1": "m₁",
  "lab.analyse.name.m2": "m₂",
  "lab.analyse.name.f": "f",
  "experiments.converging-lens.sheet.drawingTitle": "The converging lens: how the graph gives f",
  "experiments.converging-lens.sheet.style": "Find f from two intercepts",
  "experiments.converging-lens.sheet.question":
    "Where does a lens put the image, and how far is its focal point?",
  "experiments.converging-lens.sheet.lead":
    "A converging lens brings the light from each point of an object together again at one place behind it. Find that place for five object distances, plot 1/v against 1/u, and one straight line gives the focal length twice over.",
  "experiments.converging-lens.sheet.n.f": "focal length, 2 ⁄ (m₁ + m₂)",
  "experiments.converging-lens.sheet.n.m1": "m₁, where the line meets the 1/v axis",
  "experiments.converging-lens.sheet.n.m2": "m₂, where the line meets the 1/u axis",
  "experiments.converging-lens.sheet.n.v": "sharpest image at u = {u} cm",
  "experiments.converging-lens.sheet.n.shift":
    "nearer the lens than 1/u + 1/v = 1/f gives, at u = {u} cm",
  "experiments.converging-lens.sheet.part.R":
    "A lamp behind a wire gauze. The gauze is the object; its centre sits on the lens's axis.",
  "experiments.converging-lens.sheet.part.L":
    "Biconvex glass, {d} cm across, f = {f} cm. It brings the light from the gauze together again behind it.",
  "experiments.converging-lens.sheet.part.S":
    "A white screen. Move it until the image of the gauze is sharp, then read v from its centre mark.",
  "experiments.converging-lens.sheet.spec.lens": "Lens L",
  "experiments.converging-lens.sheet.spec.lensValue":
    "Biconvex glass, n = {n}, {d} cm across, f = {f} cm",
  "experiments.converging-lens.sheet.spec.distances": "Object distances",
  "experiments.converging-lens.sheet.spec.distancesValue": "u = {list} cm",
  "experiments.converging-lens.sheet.spec.rule": "Optical bench",
  "experiments.converging-lens.sheet.spec.ruleValue": "1 m rule, reads to {rule} cm",
  "experiments.converging-lens.sheet.spec.sharp": "Sharp image",
  "experiments.converging-lens.sheet.spec.sharpValue":
    "Over about {range} cm of the screen's travel at u = {u} cm",
  "experiments.converging-lens.sheet.spec.result": "From the line",
  "experiments.converging-lens.sheet.spec.resultValue":
    "m₁ = {m1} cm⁻¹, m₂ = {m2} cm⁻¹, f = {fGraph} cm",
  "experiments.converging-lens.sheet.step.setUp.title": "Set the gauze on the lens's axis",
  "experiments.converging-lens.sheet.step.setUp.text":
    "Raise or lower the gauze until its centre is level with the centre of the lens, so the image falls in the middle of the screen.",
  "experiments.converging-lens.sheet.step.distance.title": "Set u = {u} cm",
  "experiments.converging-lens.sheet.step.distance.text":
    "Put the lens {u} cm from the ray box, read between the holders' centre marks. With the screen short of the image, the image is a blurred patch.",
  "experiments.converging-lens.sheet.step.sharp.title": "Move the screen until the image is sharp",
  "experiments.converging-lens.sheet.step.sharp.text":
    "Bring the screen in from each side until the image of the gauze is sharp: here at v = {v} cm. It looks sharp over about {range} cm, so judge the middle.",
  "experiments.converging-lens.sheet.step.repeat.title": "Repeat at {count} object distances",
  "experiments.converging-lens.sheet.step.repeat.text":
    "Find v for u = {list} cm. As the object moves away from the lens, the sharp image moves closer to it.",
  "experiments.converging-lens.sheet.step.plot.title": "Plot 1/v against 1/u",
  "experiments.converging-lens.sheet.step.plot.text":
    "The line has slope −1 and meets the axes at m₁ = {m1} cm⁻¹ and m₂ = {m2} cm⁻¹. So f = 2 ⁄ (m₁ + m₂) = {fGraph} cm.",
  "experiments.converging-lens.sheet.why.title": "Why is f from the graph a little short?",
  "experiments.converging-lens.sheet.why.text":
    "A real lens bends the light through its edge a little more than through its centre, so the sharpest image forms a little nearer the lens than the thin-lens formula gives: {shift} cm nearer at u = {u} cm. That carries through the graph, and this lens's f comes out {short}% short of {f} cm.",
  "experiments.converging-lens.sheet.motto": "Sharp from both sides, read from the centre",
  "experiments.converging-lens.exam.question.meta":
    "Question 1 · The converging lens · {minutes} minutes",
  "experiments.converging-lens.exam.question.lead": "Find the focal length of the converging lens.",
  "experiments.converging-lens.exam.question.1":
    "Mount the lens L in its holder, and set the wire gauze of the ray box R on the lens's axis.",
  "experiments.converging-lens.exam.question.2":
    "Set the ray box at a distance u = {first} cm from the lens. Move the screen S until a sharp image of the gauze is formed on it, and measure its distance v from the lens.",
  "experiments.converging-lens.exam.question.3":
    "Repeat for u = {list} cm. Read u and v from the centre marks of the holders.",
  "experiments.converging-lens.exam.question.4":
    "Tabulate your readings, with 1/u and 1/v. Plot a graph of 1/v on the vertical axis against 1/u on the horizontal axis.",
  "experiments.converging-lens.exam.question.5":
    "Determine the vertical and horizontal intercepts m₁ and m₂, and evaluate f = 2 ⁄ (m₁ + m₂). State two precautions you took.",
  "experiments.converging-lens.exam.question.6":
    "Part (b): answer the questions that follow the experiment.",
  "experiments.converging-lens.exam.item.coaxial": "Gauze and lens set on one axis",
  "experiments.converging-lens.exam.item.centreMarks":
    "u and v read from the holders' centre marks",
  "experiments.converging-lens.exam.item.distances": "Readings at five object distances",
  "experiments.converging-lens.exam.item.sharp": "Each v taken at a sharp image",
  "experiments.converging-lens.exam.item.decimals": "u and v to the rule's least count",
  "experiments.converging-lens.exam.item.reciprocals": "1/u and 1/v worked out correctly",
  "experiments.converging-lens.exam.item.axes": "1/v plotted against 1/u, axes labelled",
  "experiments.converging-lens.exam.item.intercepts": "The line carried on to meet both axes",
  "experiments.converging-lens.exam.item.m1": "m₁ where the line meets the 1/v axis, with its unit",
  "experiments.converging-lens.exam.item.m2": "m₂ where the line meets the 1/u axis, with its unit",
  "experiments.converging-lens.exam.item.f": "f from 2 ⁄ (m₁ + m₂), with its unit",
  "experiments.converging-lens.exam.lost.coaxial":
    "Readings were taken with the gauze off the lens's axis.",
  "experiments.converging-lens.exam.lost.centreMarks":
    "Readings were taken from the edge of a holder.",
  "experiments.converging-lens.exam.lost.distances": "Object distances read: {n} of 5.",
  "experiments.converging-lens.exam.lost.blurred":
    "Readings taken with the image still blurred: {n}.",
  "experiments.converging-lens.exam.lost.ruleDecimals": "Readings off the rule's least count: {n}.",
  "experiments.converging-lens.exam.lost.noReciprocals": "No columns for 1/u and 1/v.",
  "experiments.converging-lens.exam.lost.axesLens": "The graph is not 1/v against 1/u.",
  "experiments.converging-lens.exam.lost.intercepts": "Intercepts on the sheet: {n} of 2.",
  "experiments.converging-lens.exam.q.one-reading":
    "A student finds a sharp image {v} cm from the lens with the object {u} cm from it. Find the focal length of the lens.",
  "experiments.converging-lens.exam.a.one-reading":
    "1/f = 1/u + 1/v = 1/{u} + 1/{v}, so f = {f} cm.",
  "experiments.converging-lens.exam.q.magnification":
    "Show that the magnification of the image is m = v ⁄ f − 1, and find m when u = {u} cm, given f = {f} cm.",
  "experiments.converging-lens.exam.a.magnification":
    "m = v ⁄ u. From 1/u + 1/v = 1/f, multiplying by v gives v ⁄ u + 1 = v ⁄ f, so m = v ⁄ f − 1. At u = {u} cm, v = {v} cm, so m = {v} ⁄ {f} − 1 = {m}.",
  "experiments.converging-lens.exam.q.no-image":
    "Why can no image be found on the screen when the object is nearer the lens than {f} cm?",
  "experiments.converging-lens.exam.a.no-image":
    "Inside the focal length the light leaves the lens still spreading, so it never meets again. The image is virtual, on the same side as the object, and cannot be caught on a screen.",
  "findings.lens.readFromEdge.title": "Readings taken from the edge of a holder",
  "findings.lens.readFromEdge.detail":
    "{count} of your distances were read from a holder's edge, which puts each about {cm} cm out. Read u and v from the centre mark of each holder.",
  "findings.lens.readFromEdge.demonstrate":
    "Look for the line on the base of each holder: the lens, the ray box and the screen all sit on it. Read the rule where that line meets it.",
  "findings.lens.notCoaxial.title": "The gauze and the lens are not on one axis",
  "findings.lens.notCoaxial.detail":
    "The gauze's centre sits {mm} mm off the lens's axis, so its image moves off the centre of the screen and can run off its edge. Set the gauze and the lens at the same height, on one line.",
  "findings.lens.notCoaxial.demonstrate":
    "Look along the bench from behind the ray box: the gauze's centre, the lens's centre and the screen's centre should line up.",
  "findings.lens.blurredImage.title": "A blurred image taken as sharp",
  "findings.lens.blurredImage.detail":
    "{count} of your readings were taken with the image still blurred, up to {cm} cm from where it is sharpest. Move the screen both ways until the image is at its sharpest before you read v.",
  "findings.lens.blurredImage.demonstrate":
    "Move the screen slowly towards the lens until the gauze's lines start to blur, then back the other way until they blur again. The sharpest image is halfway between.",
  "findings.lens.insideFocalLength.title": "No image on the screen",
  "findings.lens.insideFocalLength.detail":
    "With the object {u} cm from the lens, it is inside the focal length, so the lens makes no real image to catch on a screen. Move the ray box further from the lens.",
  "findings.lens.insideFocalLength.demonstrate":
    "Look through the lens from the screen's side: you see an upright, magnified image. It is virtual, behind the lens, so no screen can show it.",
  "findings.lens.scaleAtAngle.title": "The rule read at an angle",
  "findings.lens.scaleAtAngle.detail":
    "You read the rule about {angle}° off square-on, which shifts each reading by about {mm} mm. Read it with your eye directly above the mark.",
  "findings.lens.scaleAtAngle.demonstrate":
    "Bend down until your eye is level with the holder's mark and directly over the rule, then read it.",
  "findings.lens.wrongGraph.title": "Plot 1/v against 1/u",
  "findings.lens.wrongGraph.detail":
    "Your graph is {y} against {x}. v against u is a curve. 1/v against 1/u is a straight line of slope −1 that meets both axes at 1/f, which is how the question finds f.",
  "findings.lens.wrongGraph.demonstrate": "Choose u⁻¹ for the x axis and v⁻¹ for the y axis.",
  "experiments.converging-lens-pins.title": "The converging lens: two pins",
  "experiments.converging-lens-pins.question.title":
    "The focal length of a converging lens, with two pins",
  "experiments.converging-lens-pins.question.text":
    "Set the object pin P₁ at a distance x = 20.0 cm from the lens. Look through the lens from the other side, and move the search pin P₂ until it and the image of P₁ show no parallax. Read the distance y of P₂ from the lens. Repeat for x = 30.0, 40.0 and 50.0 cm. Plot xy against (x + y), and find f from the slope.",
  "experiments.converging-lens-pins.predict.title":
    "As the object pin moves away, where will the image be?",
  "experiments.converging-lens-pins.predict.text":
    "You will move the object pin further from the lens each time. Where will the search pin show no parallax?",
  "experiments.converging-lens-pins.predict.rise": "Further from the lens",
  "experiments.converging-lens-pins.predict.fall": "Closer to the lens",
  "experiments.converging-lens-pins.predict.same": "In the same place",
  "experiments.converging-lens-pins.predict.saved": "You said: {choice}. Measure and see.",
  "experiments.converging-lens-pins.build.title": "Set up the bench",
  "experiments.converging-lens-pins.build.why":
    "Put the lens 20.0 cm from the object pin, and set both pins' tips level with the centre of the lens, so the tip of the image can meet the tip of the search pin.",
  "experiments.converging-lens-pins.build.x": "Lens 20.0 cm from the object pin",
  "experiments.converging-lens-pins.build.level": "Both tips level with the lens's centre",
  "experiments.converging-lens-pins.build.objectTip": "Object pin's tip",
  "experiments.converging-lens-pins.build.searchTip": "Search pin's tip",
  "experiments.converging-lens-pins.build.tipAbove": "{mm} mm above the axis",
  "experiments.converging-lens-pins.build.tipBelow": "{mm} mm below the axis",
  "experiments.converging-lens-pins.build.tipOn": "On the axis",
  "experiments.converging-lens-pins.build.raise.object": "Raise the object pin",
  "experiments.converging-lens-pins.build.lower.object": "Lower the object pin",
  "experiments.converging-lens-pins.build.raise.search": "Raise the search pin",
  "experiments.converging-lens-pins.build.lower.search": "Lower the search pin",
  "experiments.converging-lens-pins.check.title": "Check the set-up",
  "experiments.converging-lens-pins.check.right":
    "Both tips are level with the lens's centre, and the lens is 20.0 cm from the object pin.",
  "experiments.converging-lens-pins.check.x":
    "The lens is {x} cm from the object pin. Set it 20.0 cm away for the first reading.",
  "experiments.converging-lens-pins.check.fix": "Back to the bench",
  "experiments.converging-lens-pins.measure.title": "Find where there is no parallax",
  "experiments.converging-lens-pins.measure.why":
    "Look through the lens at the image of the object pin. Move your head from side to side, and move the search pin until its tip and the image's tip stay together.",
  "experiments.converging-lens-pins.measure.lens": "Lens position",
  "experiments.converging-lens-pins.measure.pin": "Search pin position",
  "experiments.converging-lens-pins.measure.towards": "Towards the lens",
  "experiments.converging-lens-pins.measure.away": "Away from the lens",
  "experiments.converging-lens-pins.measure.left": "Look from the left",
  "experiments.converging-lens-pins.measure.right": "Look from the right",
  "experiments.converging-lens-pins.measure.step":
    "Each press moves the pin 1 mm. Move your head from side to side: where the tips stay together, there is no parallax.",
  "experiments.converging-lens-pins.measure.through": "Through the lens, as you move your head",
  "experiments.converging-lens-pins.measure.clear": "No parallax",
  "experiments.converging-lens-pins.measure.parallax": "Parallax",
  "experiments.converging-lens-pins.measure.noImage": "No image",
  "experiments.converging-lens-pins.measure.take": "Take this reading",
  "experiments.converging-lens-pins.measure.readings": "Readings so far",
  "experiments.converging-lens-pins.measure.none":
    "None yet. The question sets x = 20.0, 30.0, 40.0 and 50.0 cm.",
  "experiments.converging-lens-pins.measure.reading": "x = {x} cm, y = {y} cm",
  "experiments.converging-lens-pins.measure.cannot":
    "There is no real image behind the lens to find.",
  "experiments.converging-lens-pins.eye.left": "Left",
  "experiments.converging-lens-pins.eye.centre": "Centre",
  "experiments.converging-lens-pins.eye.right": "Right",
  "experiments.converging-lens-pins.eye.together":
    "{where}: the image's tip and the search pin's tip together",
  "experiments.converging-lens-pins.eye.toLeft":
    "{where}: the image's tip to the left of the search pin's",
  "experiments.converging-lens-pins.eye.toRight":
    "{where}: the image's tip to the right of the search pin's",
  "experiments.converging-lens-pins.eye.none": "{where}: no image to see",
  "experiments.converging-lens-pins.bench":
    "The object pin at {object} cm, the lens at {lens} cm and the search pin at {pin} cm. {image}",
  "experiments.converging-lens-pins.bench.clear":
    "The image of the object pin is at the search pin: no parallax.",
  "experiments.converging-lens-pins.bench.parallax":
    "The image of the object pin and the search pin are not at the same place.",
  "experiments.converging-lens-pins.bench.none":
    "The object pin is inside the focal length: there is no real image behind the lens.",
  "experiments.converging-lens-pins.explain.title": "No parallax",
  "experiments.converging-lens-pins.explain.text":
    "Two things at the same place stay together as you move your head. If the image moves against your head, it is nearer you than the pin; if it moves with your head, it is further away. Where they stay together, the search pin is at the image.",
  "experiments.converging-lens-pins.explain.x":
    "object distance, object pin to lens · cm · the rule",
  "experiments.converging-lens-pins.explain.y":
    "image distance, lens to the search pin · cm · the rule",
  "experiments.converging-lens-pins.explain.f":
    "focal length of the lens · cm · the slope of the graph",
  "experiments.converging-lens-pins.explain.graph":
    "From 1/x + 1/y = 1/f, xy = f (x + y): plot xy against (x + y), and the slope of the straight line is f.",
  "experiments.converging-lens-pins.tips.title": "Precautions examiners look for",
  "experiments.converging-lens-pins.tips.1":
    "I set the tips of the object and search pins level with the axis of the lens.",
  "experiments.converging-lens-pins.tips.2":
    "I kept my eye along the axis of the lens in locating the image of P₁.",
  "experiments.converging-lens-pins.tips.3":
    "I moved the search pin until there was no parallax between it and the image.",
  "experiments.converging-lens-pins.tips.4": "I read x and y from the centre mark of each holder.",
  "experiments.converging-lens-pins.tips.5":
    "I cleaned the lens with a soft cloth to see the image clearly.",
  "experiments.converging-lens-pins.tabulate.title": "Tabulate your readings",
  "experiments.converging-lens-pins.tabulate.why":
    "Record x and y for each object distance as you read them on the rule, and work out xy in cm² and (x + y) in cm.",
  "experiments.converging-lens-pins.plot.title": "Plot xy against (x + y)",
  "experiments.converging-lens-pins.plot.why":
    "Put (x + y) along the bottom and xy up the side. Draw the best straight line through your points, then a large triangle on it to find its slope.",
  "experiments.converging-lens-pins.analyse.title": "Find f from the slope",
  "experiments.converging-lens-pins.analyse.why":
    "From 1/x + 1/y = 1/f, xy = f (x + y), so the slope of your line is f.",
  "experiments.converging-lens-pins.analyse.slopeLead":
    "slope = CB ⁄ AC = {rise} {yu} ⁄ {run} {xu} =",
  "experiments.converging-lens-pins.analyse.fLead": "f = slope =",
  "experiments.converging-lens-pins.analyse.otherGraph":
    "Your graph is {y} against {x}. The question asks for xy against (x + y): only that line's slope is f. Go back to Plot to change the axes.",
  "experiments.converging-lens-pins.conclude.text":
    "The focal length of the lens is {f}. As the object pin moved away from the lens, the place of no parallax moved closer to it.",
  "experiments.converging-lens-pins.report.title":
    "{experiment}: the focal length of a converging lens by no parallax",
  "experiments.converging-lens-pins.report.aim":
    "To determine the focal length f of a converging lens by locating the image of an object pin with a search pin at no parallax.",
  "experiments.converging-lens-pins.report.apparatus.pins":
    "Two optical pins in holders: the object pin (P₁) and the search pin (P₂)",
  "experiments.converging-lens-pins.report.apparatus.lens":
    "A converging lens {d} cm across, in a holder (L)",
  "experiments.converging-lens-pins.report.apparatus.bench":
    "An optical bench with a {length} cm rule",
  "experiments.converging-lens-pins.report.benchCaption":
    "The object pin P₁, the lens L and the search pin P₂ on the optical bench, with the search pin at the image of P₁: no parallax.",
  "experiments.converging-lens-pins.report.benchCaptionAsLeft":
    "The object pin P₁, the lens L and the search pin P₂ on the optical bench, as they were left.",
  "experiments.converging-lens-pins.report.benchAlt": "{caption}: the optical bench with two pins",
  "experiments.converging-lens-pins.report.letter.P1": "P₁",
  "experiments.converging-lens-pins.report.letter.L": "L",
  "experiments.converging-lens-pins.report.letter.P2": "P₂",
  "experiments.converging-lens-pins.report.legend.P1": "object pin",
  "experiments.converging-lens-pins.report.legend.L": "converging lens",
  "experiments.converging-lens-pins.report.legend.P2": "search pin",
  "experiments.converging-lens-pins.report.values.bench":
    "x = {x} cm, search pin {y} cm from the lens",
  "experiments.converging-lens-pins.report.theory":
    "A thin converging lens of focal length f forms a real image of an object a distance x from it at a distance y on the other side, with 1/x + 1/y = 1/f. Multiplying through by xyf gives xy = f (x + y): a graph of xy against (x + y) is a straight line through the origin whose slope is f. The image is found with a search pin: where the pin is at the image, the two stay together as the eye moves from side to side, and there is no parallax.",
  "experiments.converging-lens-pins.report.method.setUp":
    "I set the tips of both pins level with the centre of the lens.",
  "experiments.converging-lens-pins.report.method.readings":
    "For each object distance from x = {min} cm to {max} cm, I looked through the lens at the image of the object pin and moved the search pin until there was no parallax between them, then read y from the centre marks of the holders.",
  "experiments.converging-lens-pins.report.method.repeat":
    "At some object distances I found the place of no parallax twice, bringing the search pin in from each side, and used the mean of y.",
  "experiments.converging-lens-pins.report.method.analyse":
    "I plotted xy against (x + y), drew the best straight line, and found its slope from a large triangle.",
  "experiments.converging-lens-pins.report.method.analyseOther":
    "I plotted {y} against {x} and drew the best straight line.",
  "experiments.converging-lens-pins.report.observations.readings":
    "I took {n} readings. The rule read to {cm} cm.",
  "experiments.converging-lens-pins.report.observations.one":
    "I took one reading. The rule read to {cm} cm.",
  "experiments.converging-lens-pins.report.observations.trend":
    "As x increased from {xmin} cm to {xmax} cm, y decreased from {ymax} cm to {ymin} cm.",
  "experiments.converging-lens-pins.report.observations.image":
    "Each image of the object pin was real and upside down, and seen through the lens.",
  "experiments.converging-lens-pins.report.table":
    "Table 1 The object and image distances, their product xy and their sum (x + y).",
  "experiments.converging-lens-pins.report.graph":
    "Fig. 2 {caption} The slope is found from triangle ABC.",
  "experiments.converging-lens-pins.report.calcSlope":
    "slope = CB ⁄ AC = {rise} {yu} ⁄ {run} {xu} = {slope}",
  "experiments.converging-lens-pins.report.calcF": "f = slope = {f}",
  "experiments.converging-lens-pins.report.precaution.tips":
    "I set the tips of the object and search pins level with the axis of the lens.",
  "experiments.converging-lens-pins.report.precaution.eye":
    "I kept my eye along the axis of the lens in locating the image of P₁.",
  "experiments.converging-lens-pins.report.precaution.parallax":
    "I moved the search pin until there was no parallax between it and the image.",
  "experiments.converging-lens-pins.report.precaution.centre":
    "I read x and y from the centre mark of each holder.",
  "experiments.converging-lens-pins.report.precaution.clean":
    "I cleaned the lens with a soft cloth to see the image clearly.",
  "experiments.converging-lens-pins.report.precaution.repeat":
    "I found the place of no parallax from each side and used the mean of y.",
  "experiments.converging-lens-pins.report.source.eyeOff":
    "My eye was off the lens's axis, so the light came through the outer part of the lens and some readings of y were short.",
  "experiments.converging-lens-pins.report.source.tipsOff":
    "The tips were not level, so the image's tip and the search pin's could not be brought together exactly.",
  "experiments.converging-lens-pins.report.source.parallaxLeft":
    "Some readings were taken with parallax still there, so y was off the place of no parallax.",
  "experiments.converging-lens-pins.report.source.fromEdge":
    "Some readings were taken from the edge of a holder, not its centre mark, so they are out by about {cm} cm.",
  "experiments.converging-lens-pins.report.source.leastCount": "The rule reads only to {cm} cm.",
  "experiments.converging-lens-pins.report.source.stretch":
    "The tips seem to stay together over about {range} cm of the search pin's travel at x = {x} cm, so the place of no parallax has to be judged.",
  "experiments.converging-lens-pins.report.source.aberration":
    "A real lens bends the light through its edge a little more than through its centre, so as the head moves the image seems to shift a little, and the place of no parallax is a little nearer the lens than the thin-lens formula gives.",
  "experiments.converging-lens-pins.report.conclusion":
    "The focal length of the lens was found to be {f}.",
  "experiments.converging-lens-pins.sheet.drawingTitle":
    "The converging lens with two pins: how no parallax finds the image",
  "experiments.converging-lens-pins.sheet.style": "Find f from one slope",
  "experiments.converging-lens-pins.sheet.question":
    "How can you find an image you cannot catch on a screen?",
  "experiments.converging-lens-pins.sheet.lead":
    "Look through the lens at the image of a pin, and move a second pin until the two stay together as you move your head. Where there is no parallax, the second pin is at the image. Plot xy against (x + y), and the slope is the focal length.",
  "experiments.converging-lens-pins.sheet.n.f": "focal length, the slope of xy against (x + y)",
  "experiments.converging-lens-pins.sheet.n.y": "no parallax at x = {x} cm",
  "experiments.converging-lens-pins.sheet.n.xy": "xy at x = {x} cm",
  "experiments.converging-lens-pins.sheet.n.stretch":
    "of the pin's travel with no parallax at x = {x} cm",
  "experiments.converging-lens-pins.sheet.n.count": "object distances",
  "experiments.converging-lens-pins.sheet.part.P1":
    "A pin with its tip level with the centre of the lens. It is the object; its image is upside down.",
  "experiments.converging-lens-pins.sheet.part.L":
    "Biconvex glass, {d} cm across, f = {f} cm. Look through it from the far side to see the image of P₁.",
  "experiments.converging-lens-pins.sheet.part.P2":
    "The search pin. Move it until it and the image of P₁ stay together as you move your head, then read y from its centre mark.",
  "experiments.converging-lens-pins.sheet.spec.lens": "Lens L",
  "experiments.converging-lens-pins.sheet.spec.lensValue":
    "Biconvex glass, n = {n}, {d} cm across, f = {f} cm",
  "experiments.converging-lens-pins.sheet.spec.distances": "Object distances",
  "experiments.converging-lens-pins.sheet.spec.distancesValue": "x = {list} cm",
  "experiments.converging-lens-pins.sheet.spec.rule": "Optical bench",
  "experiments.converging-lens-pins.sheet.spec.ruleValue": "1 m rule, reads to {rule} cm",
  "experiments.converging-lens-pins.sheet.spec.look": "Looking",
  "experiments.converging-lens-pins.sheet.spec.lookValue":
    "The eye {eye} cm behind the image, the head moving {head} cm either side",
  "experiments.converging-lens-pins.sheet.spec.result": "From the line",
  "experiments.converging-lens-pins.sheet.spec.resultValue": "slope = f = {slope} cm",
  "experiments.converging-lens-pins.sheet.step.level.title": "Set both tips level with the lens",
  "experiments.converging-lens-pins.sheet.step.level.text":
    "Raise or lower each pin until its tip is level with the centre of the lens, so the tip of the image can meet the tip of the search pin.",
  "experiments.converging-lens-pins.sheet.step.look.title": "Look for the image",
  "experiments.converging-lens-pins.sheet.step.look.text":
    "With the object pin x = {x} cm from the lens, look through the lens from the far side. The image of the pin is upside down, its tip pointing down at the search pin's.",
  "experiments.converging-lens-pins.sheet.step.find.title":
    "Move the search pin until there is no parallax",
  "experiments.converging-lens-pins.sheet.step.find.text":
    "If the image moves against your head, it is nearer you: move the pin away from the lens. If it moves with your head, move the pin towards the lens. Here no parallax is at y = {y} cm, over about {stretch} mm of the pin's travel.",
  "experiments.converging-lens-pins.sheet.step.repeat.title": "Repeat at {count} object distances",
  "experiments.converging-lens-pins.sheet.step.repeat.text":
    "Find y for x = {list} cm. As the object pin moves away from the lens, the place of no parallax moves closer to it.",
  "experiments.converging-lens-pins.sheet.step.plot.title": "Plot xy against (x + y)",
  "experiments.converging-lens-pins.sheet.step.plot.text":
    "At x = {x} cm, xy = {xy} cm² and x + y = {sum} cm. The line through the points has slope {slope} cm, and that is f.",
  "experiments.converging-lens-pins.sheet.why.title": "Why does the image move against your head?",
  "experiments.converging-lens-pins.sheet.why.text":
    "Things nearer you move further across your view as your head moves. If the image is nearer you than the search pin, it moves the other way from your head; if it is further away, it moves with you. At the same place they move together: no parallax.",
  "experiments.converging-lens-pins.sheet.motto": "Tips level, eye on the axis, no parallax",
  "experiments.converging-lens-pins.exam.question.meta":
    "Question 1 · The converging lens: two pins · {minutes} minutes",
  "experiments.converging-lens-pins.exam.question.lead":
    "Find the focal length of the converging lens by no parallax.",
  "experiments.converging-lens-pins.exam.question.1":
    "Mount the lens L in its holder, and set the tips of both optical pins level with the centre of the lens.",
  "experiments.converging-lens-pins.exam.question.2":
    "Set the object pin P₁ at a distance x = {first} cm from the lens. Use the other pin P₂ on the far side of the lens to locate the image of P₁ by no parallax, and measure its distance y from the lens.",
  "experiments.converging-lens-pins.exam.question.3":
    "Repeat for x = {list} cm. Read x and y from the centre marks of the holders.",
  "experiments.converging-lens-pins.exam.question.4":
    "Tabulate your readings, with xy and (x + y). Plot a graph of xy on the vertical axis against (x + y) on the horizontal axis.",
  "experiments.converging-lens-pins.exam.question.5":
    "Determine the slope of your graph, and state the focal length f of the lens. State two precautions you took.",
  "experiments.converging-lens-pins.exam.question.6":
    "Part (b): answer the questions that follow the experiment.",
  "experiments.converging-lens-pins.exam.item.tipsLevel":
    "Both pins' tips level with the lens's axis",
  "experiments.converging-lens-pins.exam.item.eyeOnAxis": "The eye kept along the lens's axis",
  "experiments.converging-lens-pins.exam.item.distances": "Readings at four object distances",
  "experiments.converging-lens-pins.exam.item.noParallax": "Each y taken at no parallax",
  "experiments.converging-lens-pins.exam.item.decimals": "x and y to the rule's least count",
  "experiments.converging-lens-pins.exam.item.products": "xy and (x + y) worked out correctly",
  "experiments.converging-lens-pins.exam.item.axes": "xy plotted against (x + y), axes labelled",
  "experiments.converging-lens-pins.exam.item.slope": "Slope from the triangle, with its unit",
  "experiments.converging-lens-pins.exam.item.f": "f, the slope, with its unit",
  "experiments.converging-lens-pins.exam.lost.tipsLevel":
    "The pins' tips were not level with the lens's axis.",
  "experiments.converging-lens-pins.exam.lost.eyeOnAxis":
    "Readings were taken with the eye off the lens's axis.",
  "experiments.converging-lens-pins.exam.lost.distances": "Object distances read: {n} of 4.",
  "experiments.converging-lens-pins.exam.lost.parallaxLeft":
    "Readings taken with parallax still there: {n}.",
  "experiments.converging-lens-pins.exam.lost.ruleDecimals":
    "Readings off the rule's least count: {n}.",
  "experiments.converging-lens-pins.exam.lost.noProducts": "No columns for xy and (x + y).",
  "experiments.converging-lens-pins.exam.lost.axesPins": "The graph is not xy against (x + y).",
  "experiments.converging-lens-pins.exam.q.from-graph":
    "The line of xy against (x + y) passes through xy = {xy} cm². Read (x + y) there and find the focal length of the lens.",
  "experiments.converging-lens-pins.exam.a.from-graph":
    "At xy = {xy} cm², (x + y) = {sum} cm. From xy = f (x + y), f = xy ⁄ (x + y) = {xy} ⁄ {sum} = {f} cm.",
  "experiments.converging-lens-pins.exam.q.focal-length":
    "Define the focal length of a converging lens.",
  "experiments.converging-lens-pins.exam.a.focal-length":
    "The distance from the centre of the lens to its principal focus: the point on the axis where rays parallel to the axis meet after passing through the lens.",
  "experiments.converging-lens-pins.exam.q.microscope":
    "Describe how this lens, of focal length {f} cm, is used as a simple microscope, and the image it forms.",
  "experiments.converging-lens-pins.exam.a.microscope":
    "The object is placed nearer the lens than its focal length, {f} cm, and the eye looks through the lens from the far side. The rays leave the lens still spreading, so the eye sees an upright, magnified, virtual image on the same side as the object, further from the lens.",
  "experiments.converging-lens-pins.refused.off-the-rule": "That is off the end of the bench.",
  "experiments.converging-lens-pins.refused.holders-cross":
    "The holders cannot pass each other on the bench.",
  "experiments.converging-lens-pins.refused.out-of-reach": "It will not go any further.",
  "findings.pins.eyeOffAxis.title": "Your eye was off the lens's axis",
  "findings.pins.eyeOffAxis.detail":
    "Your eye was {mm} mm off the axis, so the light reached you through the outer part of the lens, which brings it to a focus nearer the lens. The place you found is {cm} cm short of where it is with your eye on the axis.",
  "findings.pins.eyeOffAxis.demonstrate":
    "Bring your eye level with the tips of the pins, and look along the lens's axis as you move your head from side to side.",
  "findings.pins.tipsOffAxis.title": "The tips are not level",
  "findings.pins.tipsOffAxis.detail":
    "The image's tip and the search pin's tip are {mm} mm apart in height, so they cannot be brought together however you move the pin.",
  "findings.pins.tipsOffAxis.demonstrate":
    "Raise or lower each pin until its tip is level with the centre of the lens. The image is upside down, so its tip then meets the search pin's from above.",
  "findings.pins.parallaxLeft.title": "There was still parallax",
  "findings.pins.parallaxLeft.detail":
    "In {count} reading(s) the image's tip and the search pin's tip still moved apart as you moved your head, by up to {arcmin} minutes of arc. The search pin was {cm} cm from the place of no parallax.",
  "findings.pins.parallaxLeft.demonstrate":
    "If the image moves against your head, it is nearer you than the pin: move the pin away from the lens. If it moves with your head, it is further away: move the pin towards the lens. Stop when the tips stay together.",
  "findings.pins.readFromEdge.title": "Readings taken from the edge of a holder",
  "findings.pins.readFromEdge.detail":
    "{count} reading(s) were read at the edge of a holder, not its centre mark, so x or y is out by {cm} cm.",
  "findings.pins.readFromEdge.demonstrate": "Read the rule at the red centre mark of each holder.",
  "findings.pins.wrongGraph.title": "Plot xy against (x + y)",
  "findings.pins.wrongGraph.detail":
    "Your graph is {y} against {x}. y against x is a curve. xy against (x + y) is a straight line whose slope is f, which is how the question finds f.",
  "findings.pins.wrongGraph.demonstrate":
    "Choose x + y for the axis along the bottom and xy for the axis up the side.",
  // The model check (data templates brief, decision 4).
  "experiments.converging-lens.check.note":
    "Find the sharp image twice at each u, bringing the screen in once from each side.",
  "experiments.converging-lens.check.marked": "Marked focal length of the lens f",
  "experiments.converging-lens.check.template.body":
    "Fill it in during your lab. The object distances are set as the book has them; find the sharp image twice at each, bringing the screen in once from each side. Add the focal length marked on your lens if you know it.",
  "experiments.converging-lens.check.table.note":
    "v is worked out here as the mean of v₁ and v₂, and u⁻¹ and v⁻¹ from u and v.",
  "experiments.converging-lens.check.graph.title":
    "Fig. 1  v⁻¹ against u⁻¹: your readings and the model",
  "experiments.converging-lens.check.graph.label":
    "{n} readings of v⁻¹ against u⁻¹, your best line through them, and the model's dashed line.",
  "experiments.converging-lens.check.legend.model": "The model, 1/u + 1/v = 1/f",
  "experiments.converging-lens.check.shift.on":
    "Your line meets the axes at 1/f for the focal length marked on the lens, within its error.",
  "experiments.converging-lens.check.shift.unmarked":
    "Add the focal length marked on your lens to compare your line with it.",
  "experiments.converging-lens.check.shift.found.longer":
    "Your line gives a longer focal length than the lens is marked with.",
  "experiments.converging-lens.check.shift.found.shorter":
    "Your line gives a shorter focal length than the lens is marked with.",
  "experiments.converging-lens.check.shift.figure":
    "f = {f} cm, marked {marked} cm, {errors} errors",
  "experiments.converging-lens.check.shift.figure.unmarked": "f = {f} cm",
  "experiments.converging-lens.check.tilt.on":
    "Your slope is −1, as 1/u + 1/v = 1/f says, within its error.",
  "experiments.converging-lens.check.tilt.found.shallower": "Your line is less steep than −1.",
  "experiments.converging-lens.check.tilt.found.steeper": "Your line is steeper than −1.",
  "experiments.converging-lens.check.tilt.figure": "{value}, {errors} errors",
  "experiments.converging-lens.check.spread.on":
    "Your points spread as much as finding the sharp image carefully gives, no more.",
  "experiments.converging-lens.check.spread.found":
    "Your points spread {times} times more than finding the sharp image carefully gives.",
  "experiments.converging-lens.check.spread.figure": "{value} cm⁻¹, {ratio} ×",
  "experiments.converging-lens.check.tilt.shallower":
    "Your slope is {slope}, less steep than −1. Reading the screen at the edge of its holder farther from the lens makes every v about {half} cm too long, and the line flattens; reading u from an edge does the same to u.",
  "experiments.converging-lens.check.tilt.steeper":
    "Your slope is {slope}, steeper than −1. Reading the screen at the edge of its holder nearer the lens makes every v about {half} cm too short, and the line steepens; reading u from an edge does the same to u.",
  "experiments.converging-lens.check.tilt.precaution":
    "Read each holder at its centre mark, square-on to the rule.",
  "experiments.converging-lens.check.shift.longer":
    "Your line gives f = {f} cm, longer than the {marked} cm marked on the lens, by more than lenses differ from their marking.",
  "experiments.converging-lens.check.shift.shorter":
    "Your line gives f = {f} cm, shorter than the {marked} cm marked on the lens, by more than lenses differ from their marking.",
  "experiments.converging-lens.check.shift.precaution":
    "Check that the lens you used is the one whose marking you entered, and read u and v at the holders' centre marks.",
  "experiments.converging-lens.check.spread":
    "Your points spread either side of your line by about {times} times what finding the sharp image carefully gives.",
  "experiments.converging-lens.check.spread.precaution":
    "Bring the screen in from each side to where the image just turns sharp, and take the mean of the two.",
  "experiments.converging-lens.check.result":
    "From your line: m₁ = {m1} cm⁻¹, m₂ = {m2} cm⁻¹, and f = 2 ⁄ (m₁ + m₂) = {f} cm. Lab data is not marked.",
  "experiments.converging-lens.check.result.none":
    "Your line does not slope down, so it gives no f. Lab data is not marked.",
  // The two pins' model check (data templates brief, decision 4).
  "experiments.converging-lens-pins.check.note":
    "Find no parallax twice at each x, moving the search pin in once from each side.",
  "experiments.converging-lens-pins.check.marked": "Marked focal length of the lens f",
  "experiments.converging-lens-pins.check.template.body":
    "Fill it in during your lab. The object distances are set as the book has them; find no parallax twice at each, moving the search pin in once from each side. Add the focal length marked on your lens if you know it.",
  "experiments.converging-lens-pins.check.table.note":
    "y is worked out here as the mean of y₁ and y₂, then xy and (x + y).",
  "experiments.converging-lens-pins.check.graph.title":
    "Fig. 1  xy against (x + y): your readings and the model",
  "experiments.converging-lens-pins.check.graph.label":
    "{n} readings of xy against (x + y), your best line through them, and the model's dashed line from the origin.",
  "experiments.converging-lens-pins.check.legend.model": "The model, xy = f (x + y)",
  "experiments.converging-lens-pins.check.shift.on":
    "Your line passes through the origin, as xy = f (x + y) says, within its error.",
  "experiments.converging-lens-pins.check.shift.found": "Your line misses the origin.",
  "experiments.converging-lens-pins.check.shift.figure": "{value} cm², {errors} errors",
  "experiments.converging-lens-pins.check.tilt.unmarked":
    "Add the focal length marked on your lens to compare your slope, f, with it.",
  "experiments.converging-lens-pins.check.tilt.on":
    "Your slope, f, is the marked lens's, within its error.",
  "experiments.converging-lens-pins.check.tilt.found.longer":
    "Your slope gives a longer focal length than the lens is marked with.",
  "experiments.converging-lens-pins.check.tilt.found.shorter":
    "Your slope gives a shorter focal length than the lens is marked with.",
  "experiments.converging-lens-pins.check.tilt.figure": "f = {f} cm",
  "experiments.converging-lens-pins.check.spread.on":
    "Your points spread as much as finding no parallax carefully gives, no more.",
  "experiments.converging-lens-pins.check.spread.found":
    "Your points spread {times} times more than finding no parallax carefully gives.",
  "experiments.converging-lens-pins.check.spread.figure": "{value} cm², {ratio} ×",
  "experiments.converging-lens-pins.check.shift":
    "Your line meets the xy axis at {intercept} cm², not at the origin. Reading x and y at the holders' edges, not their centre marks, moves every point and the line with them.",
  "experiments.converging-lens-pins.check.shift.precaution":
    "Read each holder at its centre mark, square-on to the rule.",
  "experiments.converging-lens-pins.check.tilt.longer":
    "Your slope gives f = {f} cm, longer than the {marked} cm marked on the lens, by more than lenses differ from their marking.",
  "experiments.converging-lens-pins.check.tilt.shorter":
    "Your slope gives f = {f} cm, shorter than the {marked} cm marked on the lens, by more than lenses differ from their marking.",
  "experiments.converging-lens-pins.check.tilt.precaution":
    "Check that the lens you used is the one whose marking you entered, and read x and y at the holders' centre marks.",
  "experiments.converging-lens-pins.check.spread":
    "Your points spread either side of your line by about {times} times what finding no parallax carefully gives.",
  "experiments.converging-lens-pins.check.spread.precaution":
    "Move your head from side to side, and move the search pin until its tip and the image's tip move together; then read it.",
  "experiments.converging-lens-pins.check.result":
    "From your line: f = {f} cm, the slope. Lab data is not marked.",
  // Shared by both lens experiments: the bench, the part cards and the shelf (Phase 8).
  "experiments.lens.figure": "The bench",
  "experiments.lens.labels.key": "Labels",
  "experiments.lens.workspace.label": "The bench. It slides sideways: use the arrow keys.",
  "experiments.lens.workspace.slide": "Slide the bench",
  "experiments.lens.parts.rule.name": "Optical bench",
  "experiments.lens.parts.rule.what":
    "A heavy iron bed with a metre scale along its front, {length} cm long. Every holder rides on it, so the object, the lens and what you look with stay on one line, and each place is read off the scale.",
  "experiments.lens.parts.rule.handle":
    "Slide a holder by its saddle, never by its rod. Read a holder's place at the point of its index, looking straight down on it.",
  "experiments.lens.parts.rule.least": "{least} cm, on the metre scale",
  "experiments.lens.parts.rule.symbol":
    "A straight line: the principal axis, with the lens across it.",
  "experiments.lens.parts.raybox.name": "Ray box with wire gauze",
  "experiments.lens.parts.raybox.what":
    "The illuminated object: a lamp behind a window of ground glass, with a {gauze} cm square of wire gauze over it. Its image on the screen is what you focus.",
  "experiments.lens.parts.raybox.handle":
    "The lamp house gets hot: hold it by its saddle. Slide the gauze up or down until its centre is level with the lens's centre.",
  "experiments.lens.parts.raybox.least": "None: it is the object, not a scale",
  "experiments.lens.parts.raybox.symbol": "An upright arrow on the axis: the object, height h.",
  "experiments.lens.parts.lens.name": "Converging lens",
  "experiments.lens.parts.lens.what":
    "A biconvex glass lens {aperture} cm across, marked f = {f} cm: thicker at the middle than at the edge. It bends the light from each point of the object to meet again at one point: the image.",
  "experiments.lens.parts.lens.handle":
    "Hold it by its edge or its rod, never by the glass faces: a fingerprint blurs the image. Stand it square across the bench.",
  "experiments.lens.parts.lens.least": "None: read its place on the scale",
  "experiments.lens.parts.lens.symbol":
    "A line across the axis with outward arrowheads at both ends.",
  "experiments.lens.parts.screen.name": "White screen",
  "experiments.lens.parts.screen.what":
    "A matt white card {screen} cm high in a frame. Where the light from the lens meets on it, the image of the gauze is sharp; either side of that place, it blurs.",
  "experiments.lens.parts.screen.handle":
    "Move it a little at a time, both ways, and stop where the gauze's wires look thinnest.",
  "experiments.lens.parts.screen.least": "None: read its place on the scale",
  "experiments.lens.parts.screen.symbol": "A short thick line across the axis.",
  "experiments.lens.parts.pin-object.name": "Object pin",
  "experiments.lens.parts.pin-object.what":
    "An optical pin upright in a cork, its tip on the lens's axis: the object, P₁. You look at its image through the lens.",
  "experiments.lens.parts.pin-object.handle":
    "Push it into the cork straight up, its tip level with the lens's centre. Mind the point.",
  "experiments.lens.parts.pin-object.least": "None: read its place on the scale",
  "experiments.lens.parts.pin-object.symbol": "An upright arrow on the axis: the object.",
  "experiments.lens.parts.pin-search.name": "Search pin",
  "experiments.lens.parts.pin-search.what":
    "A second pin, P₂, on the far side of the lens. You move it until its tip and the image of P₁'s tip stay together as you move your head: no parallax. Then it stands where the image is.",
  "experiments.lens.parts.pin-search.handle":
    "Keep its tip level with the lens's centre, and look at it through the lens and over the lens's top at the same time.",
  "experiments.lens.parts.pin-search.least": "None: read its place on the scale",
  "experiments.lens.parts.pin-search.symbol": "An upright line where the image is found.",
  "experiments.lens.meet.fig": "Fig. 1  Meet the apparatus",
  "experiments.lens.meet.title": "The apparatus, part by part",
  "experiments.lens.meet.benchAlt": "The lens bench with the {part} lit",
  "experiments.lens.meet.real": "Real look",
  "experiments.lens.meet.apart": "Taken apart",
  "experiments.lens.meet.for": "What it is for",
  "experiments.lens.meet.handle": "How to handle it",
  "experiments.lens.meet.least": "Least count",
  "experiments.lens.meet.symbol": "In a diagram",
  "experiments.lens.meet.next": "Next part",
  "experiments.lens.meet.done": "Got it: on to Predict",
  "experiments.lens.shelf.fig": "Fig. 1  The apparatus shelf",
  "experiments.lens.shelf.title": "Take what the experiment needs",
  "experiments.lens.shelf.text.screen":
    "You will focus the image of a lit gauze on a screen. Tap each thing you need; some things here are for other experiments.",
  "experiments.lens.shelf.text.pins":
    "You will find an image with two pins, by parallax. Tap each thing you need; some things here are for other experiments.",
  "experiments.lens.shelf.bench": "On your bench",
  "experiments.lens.shelf.count": "{n} of {total} parts",
  "experiments.lens.shelf.start": "Start setting up",
  "experiments.lens.shelf.diverging.name": "Diverging lens",
  "experiments.lens.shelf.diverging.why.screen":
    "It is thinner at the middle: it spreads light out, so it never makes an image on a screen.",
  "experiments.lens.shelf.diverging.why.pins":
    "It is thinner at the middle: its image is always on the object's side, where no search pin can reach it.",
  "experiments.lens.shelf.mirror.name": "Plane mirror",
  "experiments.lens.shelf.mirror.why.screen":
    "This experiment sends the light straight through the lens to the screen; nothing is reflected.",
  "experiments.lens.shelf.mirror.why.pins":
    "This method looks straight through the lens at the image; the mirror is for a different method.",
  "experiments.lens.shelf.prism.name": "Glass prism",
  "experiments.lens.shelf.prism.why.screen":
    "A prism bends light to one side and spreads its colours; it forms no image.",
  "experiments.lens.shelf.prism.why.pins":
    "A prism bends light to one side and spreads its colours; it forms no image.",
  "experiments.lens.shelf.pin-object.why.screen":
    "Pins are for the two-pin method. Here the object is the lit gauze, and the screen finds its image.",
  "experiments.lens.shelf.screen.why.pins":
    "The image of a pin is too faint to catch on a screen: here you find it with the search pin, by parallax.",
  "experiments.lens.shelf.raybox.why.pins":
    "Here the object is a pin, lit by the room. The ray box is for the screen method.",
  "experiments.lens.coach.showMe": "Show me",
  "experiments.lens.coach.target": "The ring marks where it goes: {to} cm on the scale.",
  "experiments.lens.control.lens": "Lens, on the scale",
  "experiments.lens.control.screen": "Screen, on the scale",
  "experiments.lens.control.pin": "Search pin, on the scale",
  "experiments.lens.eye.title": "Your eye on the scale",
  "experiments.lens.eye.square": "Straight down",
  "experiments.lens.eye.angle": "From the side",
  "experiments.converging-lens.measure.next.lens":
    "Next: u = {u} cm. The ray box is at {object} cm, so put the lens at {to} cm.",
  "experiments.converging-lens.measure.next.focus":
    "Now move the screen until the gauze's image is sharp. It will be near {to} cm on the scale.",
  "experiments.converging-lens.measure.next.take": "The image is sharp. Take the reading.",
  "experiments.converging-lens.measure.next.done": "Every reading is taken. Finish measuring.",
  "experiments.converging-lens.measure.goLens": "Lens to {to} cm",
  "experiments.converging-lens.measure.closeUp.sharp": "The screen close up: the image is sharp.",
  "experiments.converging-lens.measure.closeUp.blurred":
    "The screen close up: the image is blurred. Move the screen until the wires look thinnest.",
  "experiments.converging-lens.measure.closeUp.none":
    "The screen close up: no image, only a faint glow.",
  "experiments.converging-lens.measure.table.caption": "Your readings, one row each",
  "experiments.converging-lens.measure.table.u": "u / cm",
  "experiments.converging-lens.measure.table.v": "v / cm",
  "experiments.converging-lens.build.next.gauze":
    "The image sits {mm} mm {way} the screen's centre. {action} until it is centred.",
  "experiments.converging-lens.build.next.lens":
    "Put the lens at {to} cm: 20.0 cm from the ray box.",
  "experiments.converging-lens.build.next.done": "The bench is set up. Finish building.",
  "experiments.converging-lens.build.above": "above",
  "experiments.converging-lens.build.below": "below",
  "experiments.converging-lens.build.gauzeControl": "Gauze height, above the axis",
  "experiments.converging-lens.coach.blurred.title": "The image is not sharp yet",
  "experiments.converging-lens.coach.blurred.detail":
    "Read now, v would be {cm} cm off where the image is sharpest. Move the screen a little at a time, both ways: the image is sharpest where the gauze's wires look thinnest.",
  "experiments.converging-lens.coach.blurred.demonstrate":
    "Watch the close-up as the screen moves: the wires sharpen, then blur again past the place.",
  "experiments.converging-lens.coach.noImage.title": "No image forms on the screen",
  "experiments.converging-lens.coach.noImage.detail":
    "The ray box is {u} cm from the lens: inside its focal length. The light leaves the lens still spreading, so no place for the screen catches an image. Move the lens further from the ray box.",
  "experiments.converging-lens.coach.noImage.demonstrate":
    "The question starts at u = 20.0 cm, beyond the focal length.",
  "experiments.converging-lens.coach.angle.title": "Your eye is not straight above the scale",
  "experiments.converging-lens.coach.angle.detail":
    "Seen from the side, the index point seems to sit over a different millimetre: about {mm} mm off. That is parallax. Look straight down on each holder's index point.",
  "experiments.converging-lens.coach.angle.demonstrate":
    "Bend until your eye is directly above the index: the point and its mark on the scale do not move apart as you nod.",
  "experiments.converging-lens.coach.fixed.focus":
    "The coach moved the screen to {to} cm, where the image is sharp.",
  "experiments.converging-lens.coach.fixed.lens": "The coach put the lens at {to} cm.",
  "experiments.converging-lens.coach.fixed.eye": "Your eye is now straight above the scale.",
  "experiments.converging-lens.coach.fixed.gauze": "The coach set the gauze on the axis.",
  "experiments.converging-lens-pins.measure.next.lens":
    "Next: x = {x} cm. The object pin is at {object} cm, so put the lens at {to} cm.",
  "experiments.converging-lens-pins.measure.next.eye":
    "Bring your eye level with the lens's centre.",
  "experiments.converging-lens-pins.measure.next.find":
    "Move your head from side to side and move the search pin until its tip and the image's tip stay together. It will be near {to} cm on the scale.",
  "experiments.converging-lens-pins.measure.next.take":
    "No parallax: the tips stay together. Take the reading.",
  "experiments.converging-lens-pins.measure.next.done": "Every reading is taken. Finish measuring.",
  "experiments.converging-lens-pins.measure.goLens": "Lens to {to} cm",
  "experiments.converging-lens-pins.measure.closeUp":
    "The pins close up, as your eye moves along the bench",
  "experiments.converging-lens-pins.measure.eyeLevel": "Eye height",
  "experiments.converging-lens-pins.measure.eyeOn": "Level with the lens's centre",
  "experiments.converging-lens-pins.measure.eyeOff": "{mm} mm off the lens's centre",
  "experiments.converging-lens-pins.measure.eyeCentre": "Eye level with the lens",
  "experiments.converging-lens-pins.measure.table.caption": "Your readings, one row each",
  "experiments.converging-lens-pins.measure.table.x": "x / cm",
  "experiments.converging-lens-pins.measure.table.y": "y / cm",
  "experiments.converging-lens-pins.build.next.tip":
    "The object pin's tip is {mm} mm {way} the lens's centre. {action} until it is level.",
  "experiments.converging-lens-pins.build.next.lens":
    "Put the lens at {to} cm: 20.0 cm from the object pin.",
  "experiments.converging-lens-pins.build.next.done": "The bench is set up. Finish building.",
  "experiments.converging-lens-pins.build.above": "above",
  "experiments.converging-lens-pins.build.below": "below",
  "experiments.converging-lens-pins.build.tipControl.object": "Object pin's tip, above the axis",
  "experiments.converging-lens-pins.build.tipControl.search": "Search pin's tip, above the axis",
  "experiments.converging-lens-pins.coach.parallax.title": "There is still parallax",
  "experiments.converging-lens-pins.coach.parallax.detail":
    "As your head moves, the image's tip and the search pin's tip move apart: the pin is {cm} cm {way} the image. Where they stay together, there is no parallax, and that is where the image is.",
  "experiments.converging-lens-pins.coach.parallax.demonstrate":
    "If the image's tip moves the same way as your head, the image is nearer you than the pin: move the pin towards you. If it moves the other way, move the pin away.",
  "experiments.converging-lens-pins.coach.parallax.nearer": "nearer the lens than",
  "experiments.converging-lens-pins.coach.parallax.further": "further from the lens than",
  "experiments.converging-lens-pins.coach.eye.title": "Your eye is off the lens's axis",
  "experiments.converging-lens-pins.coach.eye.detail":
    "Looking from {mm} mm above or below the lens's centre, you see the image through the lens's outer part, which brings it nearer the lens. Bring your eye level with the lens's centre.",
  "experiments.converging-lens-pins.coach.eye.demonstrate":
    "Look along the bench at the height of the pins' tips.",
  "experiments.converging-lens-pins.coach.noImage.title": "No image to find",
  "experiments.converging-lens-pins.coach.noImage.detail":
    "The object pin is {x} cm from the lens: inside its focal length. The image is on the object's side, where no search pin can reach it. Move the lens further from the object pin.",
  "experiments.converging-lens-pins.coach.noImage.demonstrate":
    "The question starts at x = 20.0 cm.",
  "experiments.converging-lens-pins.coach.fixed.find":
    "The coach moved the search pin to {to} cm: no parallax.",
  "experiments.converging-lens-pins.coach.fixed.lens": "The coach put the lens at {to} cm.",
  "experiments.converging-lens-pins.coach.fixed.eye": "Your eye is level with the lens's centre.",
  "experiments.converging-lens-pins.coach.fixed.tip": "The coach set the object pin's tip level.",
} as const;
