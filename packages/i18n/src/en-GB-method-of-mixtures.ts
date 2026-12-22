/**
 * English (en-GB) messages for the method of mixtures, kept apart from the shared file so the
 * other labs and the app shell do not download them. The mixtures lab registers them by importing
 * "@pa/i18n/method-of-mixtures". Copy follows AGENTS.md rule 6.
 */
export const enGBMethodOfMixtures = {
  "experiments.method-of-mixtures.title": "The method of mixtures",
  "experiments.method-of-mixtures.question.title":
    "The water equivalent of a calorimeter, by the method of mixtures",
  "experiments.method-of-mixtures.question.text":
    "Heat 50 cm³ of water in a beaker to 65 °C. Meanwhile put V = 40 cm³ of cold water in the lagged calorimeter and read its temperature. Pour the hot water in quickly, stir, and read the highest temperature the mixture reaches; the rise T is that minus the starting temperature. Repeat for V = 50, 60 and 70 cm³. Plot V against 1/T, find its slope, and find V where 1/T = 0.",
  "experiments.method-of-mixtures.predict.title": "As V gets larger, what happens to the rise T?",
  "experiments.method-of-mixtures.predict.text":
    "The same 50 cm³ of hot water goes into more cold water each time. Choose what you expect, then measure and see.",
  "experiments.method-of-mixtures.predict.rise": "It gets larger",
  "experiments.method-of-mixtures.predict.fall": "It gets smaller",
  "experiments.method-of-mixtures.predict.same": "It stays the same",
  "experiments.method-of-mixtures.predict.saved": "You said: {choice}. Measure and see.",
  "experiments.method-of-mixtures.build.title": "Set up the calorimeter",
  "experiments.method-of-mixtures.build.why":
    "Measure 40 cm³ of cold water into the calorimeter and 50 cm³ of water into the beaker, with your eye level with the water in the measuring cylinder. Put the lid on, so the mixture keeps its heat.",
  "experiments.method-of-mixtures.build.cold": "40 cm³ of cold water in the calorimeter",
  "experiments.method-of-mixtures.build.hot": "50 cm³ of water in the beaker",
  "experiments.method-of-mixtures.build.lid": "The lid on the calorimeter",
  "experiments.method-of-mixtures.cylinder.title": "Measuring cylinder",
  "experiments.method-of-mixtures.cylinder.down10": "10 cm³ less",
  "experiments.method-of-mixtures.cylinder.down1": "1 cm³ less",
  "experiments.method-of-mixtures.cylinder.up1": "1 cm³ more",
  "experiments.method-of-mixtures.cylinder.up10": "10 cm³ more",
  "experiments.method-of-mixtures.cylinder.eye": "Your eye",
  "experiments.method-of-mixtures.cylinder.toCalorimeter": "Pour into the calorimeter",
  "experiments.method-of-mixtures.cylinder.toBeaker": "Pour into the beaker",
  "experiments.method-of-mixtures.eye.above": "Above",
  "experiments.method-of-mixtures.eye.level": "Level",
  "experiments.method-of-mixtures.eye.below": "Below",
  "experiments.method-of-mixtures.lid.on": "Lid on",
  "experiments.method-of-mixtures.lid.off": "Put the lid on",
  "experiments.method-of-mixtures.check.title": "Check the set-up",
  "experiments.method-of-mixtures.check.right":
    "The calorimeter holds 40 cm³ of cold water and the beaker 50 cm³, both measured with your eye level with the water, and the lid is on.",
  "experiments.method-of-mixtures.check.cold":
    "The calorimeter holds {v} cm³ by the cylinder; the question starts with 40 cm³.",
  "experiments.method-of-mixtures.check.hot":
    "The beaker holds {v} cm³ by the cylinder; the question pours in 50 cm³.",
  "experiments.method-of-mixtures.check.empty":
    "Measure the cold water into the calorimeter and the hot water into the beaker first.",
  "experiments.method-of-mixtures.check.fix": "Back to the bench",
  "experiments.method-of-mixtures.tabulate.title": "Tabulate your readings",
  "experiments.method-of-mixtures.tabulate.why":
    "Record V and the rise T for each volume, and work out 1/T in °C⁻¹.",
  "experiments.method-of-mixtures.plot.title": "Plot V against 1/T",
  "experiments.method-of-mixtures.plot.why":
    "Put 1/T along the bottom and V up the side, with room below zero for V: the line goes on to meet the V axis there. Draw the best straight line through your points, carry it back to the V axis, and draw a large triangle on it to find its slope.",
  "experiments.method-of-mixtures.analyse.title": "Find W from where the line meets the V axis",
  "experiments.method-of-mixtures.analyse.why":
    "V = 50 ({hotAt} − θ₀) ⁄ T − (50 + W). Where 1/T = 0, V = −(50 + W), so the calorimeter's water equivalent W is minus the intercept, less the 50 cm³ of hot water.",
  "experiments.method-of-mixtures.analyse.slopeLead":
    "slope = CB ⁄ AC = {rise} {yu} ⁄ {run} {xu} =",
  "experiments.method-of-mixtures.analyse.interceptLead":
    "V where your line meets the V axis, 1/T = 0, =",
  "experiments.method-of-mixtures.analyse.wLead":
    "W = −(intercept) − 50 cm³ = −({intercept}) − 50 cm³ =",
  "experiments.method-of-mixtures.analyse.needLine":
    "Draw your best straight line on the graph and carry it back to the V axis, then read where it meets it.",
  "experiments.method-of-mixtures.analyse.otherGraph":
    "Your graph is {y} against {x}. The question asks for V against 1/T: only that line meets the V axis at −(50 + W). Go back to Plot to change the axes.",
  "experiments.method-of-mixtures.conclude.text":
    "The water equivalent of the calorimeter is {W}: it takes in as much heat as that much water would. The more cold water there was, the smaller the rise.",
  "experiments.method-of-mixtures.axes.time": "t / s",
  "experiments.method-of-mixtures.axes.temperature": "θ / °C",
  "experiments.method-of-mixtures.fig.label": "Fig. 1",
  "experiments.method-of-mixtures.fig.setup": "Setting up the calorimeter",
  "experiments.method-of-mixtures.fig.mixing": "Mixing hot and cold water",
  "experiments.method-of-mixtures.fig.unstirred": "Not stirred: the hot water stays on top",
  "experiments.method-of-mixtures.bench":
    "A copper calorimeter in its lagging, {lid}, holding {cold} cm³ of water, with the thermometer and the stirrer in it. The beaker holds {hot} cm³. The thermometer reads {reading} °C.",
  "experiments.method-of-mixtures.bench.covered": "with its lid on",
  "experiments.method-of-mixtures.bench.uncovered": "with its lid off",
  "experiments.method-of-mixtures.explain.title": "Heat lost equals heat gained",
  "experiments.method-of-mixtures.explain.text":
    "The hot water cools and the cold water and the calorimeter warm, until they share one temperature. If no heat goes to the room, the heat the hot water gives up is the heat the rest take in.",
  "experiments.method-of-mixtures.explain.V": "volume of cold water · cm³ · the measuring cylinder",
  "experiments.method-of-mixtures.explain.T": "the rise in temperature · °C · the thermometer",
  "experiments.method-of-mixtures.explain.W":
    "the calorimeter's water equivalent · cm³ · from the graph",
  "experiments.method-of-mixtures.explain.graph":
    "With the room at θ₀, 50 ({hotAt} − θ₀ − T) = (V + W) T, so V = 50 ({hotAt} − θ₀) ⁄ T − (50 + W). V against 1/T is a straight line, and where it meets the V axis, V = −(50 + W).",
  "experiments.method-of-mixtures.tips.title": "Precautions examiners look for",
  "experiments.method-of-mixtures.tips.1":
    "I read the measuring cylinder with my eye level with the bottom of the meniscus.",
  "experiments.method-of-mixtures.tips.2":
    "I poured the hot water in quickly, as soon as it reached 65 °C.",
  "experiments.method-of-mixtures.tips.3": "I stirred the mixture all the time.",
  "experiments.method-of-mixtures.tips.4":
    "I read the highest temperature, when the thermometer stopped rising.",
  "experiments.method-of-mixtures.tips.5":
    "I kept the lid on the lagged calorimeter to reduce heat lost to the room.",
  "experiments.method-of-mixtures.refused.cylinder-holds":
    "The measuring cylinder holds up to 100 cm³.",
  "experiments.method-of-mixtures.refused.already-poured":
    "The hot water is already in. Empty the calorimeter to start the next mixture.",
  "experiments.method-of-mixtures.refused.fill-both":
    "Measure the cold water into the calorimeter and the hot water into the beaker first.",
  "experiments.method-of-mixtures.refused.not-a-number": "That is not something the bench can do.",
  // The model check (data templates brief, decision 4).
  // The hot solid's model check (data templates brief, decision 4).
  // The uncertainty layer's report working (docs/content/uncertainty-brief.md, decision 7).
  "experiments.method-of-mixtures.next.fill-cold":
    "Measure {v} cm³ of tap water in the cylinder, with your eye level with the water, and pour it into the calorimeter.",
  "experiments.method-of-mixtures.next.fill-hot":
    "Measure 50 cm³ of water in the cylinder and pour it into the beaker to heat.",
  "experiments.method-of-mixtures.next.lid": "Put the lid on the calorimeter.",
  "experiments.method-of-mixtures.next.stir": "Start stirring, and keep stirring.",
  "experiments.method-of-mixtures.next.heat": "Heat the beaker's water to {hotAt} °C.",
  "experiments.method-of-mixtures.next.pour": "Pour the hot water in at once, before it cools.",
  "experiments.method-of-mixtures.next.wait":
    "Watch the thermometer: it is still rising. It will stop at about {temperature} °C, {seconds} s after the pour.",
  "experiments.method-of-mixtures.next.take":
    "The thermometer has stopped rising. Take the reading.",
  "experiments.method-of-mixtures.next.empty": "Empty the calorimeter for the next run.",
  "experiments.method-of-mixtures.next.done": "Every volume is read. Finish measuring.",
  "experiments.method-of-mixtures.cylinder.control": "Measuring cylinder, cm³",
  "experiments.method-of-mixtures.coach.rising.title": "The thermometer is still rising",
  "experiments.method-of-mixtures.coach.rising.detail":
    "Read now, the highest temperature would be {celsius} °C short. Wait until the mercury stops climbing, about {seconds} s after the pour.",
  "experiments.method-of-mixtures.coach.rising.demonstrate":
    "Watch the trace: the reading you want is the top of the curve, where it levels off.",
  "experiments.method-of-mixtures.coach.eye.title": "Your eye is not level with the mercury",
  "experiments.method-of-mixtures.coach.eye.detail":
    "From above or below, the mercury seems to sit at another division: about {celsius} °C off. Bring your eye level with its top.",
  "experiments.method-of-mixtures.coach.eye.demonstrate": "Choose Eye level, then read again.",
  "experiments.method-of-mixtures.coach.unstirred.title": "The mixture is not being stirred",
  "experiments.method-of-mixtures.coach.unstirred.detail":
    "Without stirring, the hot water lies on top and the whole mixture takes minutes to reach one temperature, losing heat as it waits. Start stirring before you pour.",
  "experiments.method-of-mixtures.coach.unstirred.demonstrate": "Press Stir before Pour.",
  "experiments.method-of-mixtures.coach.uncovered.title": "The lid is off",
  "experiments.method-of-mixtures.coach.uncovered.detail":
    "With the lid off the mixture loses heat to the air eight times as fast, so the highest temperature comes out low. Put the lid on before you pour.",
  "experiments.method-of-mixtures.coach.uncovered.demonstrate": "Press Lid on before Pour.",
  "experiments.method-of-mixtures.coach.fixed.eye": "Your eye is now level with the mercury.",
  "experiments.method-of-mixtures.coach.fixed.stir": "The coach started the stirring.",
  "experiments.method-of-mixtures.coach.fixed.lid": "The coach put the lid on.",
  "experiments.method-of-mixtures.coach.fixed.wait":
    "The thermometer has stopped rising: take the reading.",
  "experiments.method-of-mixtures.closeUp": "The thermometer close up, read to 0.1 °C",
} as const;
