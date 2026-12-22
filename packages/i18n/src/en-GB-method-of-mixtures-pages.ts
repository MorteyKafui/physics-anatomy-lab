/**
 * English (en-GB) messages for the method of mixtures pages (the reports, print sheets, exams and
 * model checks of both mixtures experiments), kept apart from the lab's own so the lab does not
 * download them (the lab's JavaScript budget). Registered by "@pa/i18n/method-of-mixtures-pages".
 */
export const enGBMethodOfMixturesPages = {
  "experiments.method-of-mixtures.report.title":
    "{experiment}: the water equivalent of a calorimeter by the method of mixtures",
  "experiments.method-of-mixtures.report.aim":
    "To find the water equivalent of a calorimeter by mixing hot and cold water in it, from a graph of V against 1/T.",
  "experiments.method-of-mixtures.report.apparatus.calorimeter":
    "A {g} g copper calorimeter with its stirrer, in a lagging jacket with a lid",
  "experiments.method-of-mixtures.report.apparatus.thermometer":
    "A thermometer reading to {celsius} °C",
  "experiments.method-of-mixtures.report.apparatus.cylinder":
    "A {capacity} cm³ measuring cylinder reading to {cm3} cm³",
  "experiments.method-of-mixtures.report.apparatus.beaker": "A beaker, a heater and tap water",
  "experiments.method-of-mixtures.report.benchCaption":
    "The calorimeter C in its lagging L, with the thermometer T and the stirrer S through its lid",
  "experiments.method-of-mixtures.report.benchAlt":
    "{caption}: a copper can of water inside a lagged jacket, with a thermometer and a stirrer through the lid.",
  "experiments.method-of-mixtures.report.letter.C": "C",
  "experiments.method-of-mixtures.report.letter.L": "L",
  "experiments.method-of-mixtures.report.letter.T": "T",
  "experiments.method-of-mixtures.report.letter.S": "S",
  "experiments.method-of-mixtures.report.legend.C": "Copper calorimeter",
  "experiments.method-of-mixtures.report.legend.L": "Lagging",
  "experiments.method-of-mixtures.report.legend.T": "Thermometer",
  "experiments.method-of-mixtures.report.legend.S": "Stirrer",
  "experiments.method-of-mixtures.report.values.bench":
    "Last mixture: {v} cm³ of cold water and {hot} cm³ of hot water, highest {highest} °C",
  "experiments.method-of-mixtures.report.theory":
    "The heat the hot water gives up is taken in by the cold water and the calorimeter. With the room at θ₀ and the calorimeter's water equivalent W, 50 (65 − θ₀ − T) = (V + W) T, so V = 50 (65 − θ₀) ⁄ T − (50 + W). A graph of V against 1/T is a straight line meeting the V axis at −(50 + W).",
  "experiments.method-of-mixtures.report.method.setUp":
    "I measured the cold water into the lagged calorimeter and the hot water into a beaker with the measuring cylinder, and put the lid on.",
  "experiments.method-of-mixtures.report.method.readings":
    "I heated the beaker to 65 °C, poured it in at once, stirred, and read the highest temperature the mixture reached, for V from {min} to {max} cm³.",
  "experiments.method-of-mixtures.report.method.repeat": "I mixed some volumes more than once.",
  "experiments.method-of-mixtures.report.method.analyse":
    "I tabulated V, T and 1/T, plotted V against 1/T, carried the line back to the V axis, and found W from where it met it.",
  "experiments.method-of-mixtures.report.method.analyseOther":
    "I tabulated my readings and plotted {y} against {x}.",
  "experiments.method-of-mixtures.report.observations.readings":
    "I took {n} readings, each temperature to {celsius} °C.",
  "experiments.method-of-mixtures.report.observations.one":
    "I took one reading, each temperature to {celsius} °C.",
  "experiments.method-of-mixtures.report.observations.trend":
    "As V rose from {vmin} to {vmax} cm³, the rise T fell from {tmax} to {tmin} °C.",
  "experiments.method-of-mixtures.report.observations.peak":
    "Each time the thermometer rose quickly, stopped about a minute after pouring, then fell slowly.",
  "experiments.method-of-mixtures.report.table": "The table shows V, T and 1/T for each mixture.",
  "experiments.method-of-mixtures.report.graph":
    "Fig. 2 {caption} The points lie on a straight line, carried back to meet the V axis below zero; the slope is found from triangle ABC.",
  "experiments.method-of-mixtures.report.calcSlope":
    "slope = CB ⁄ AC = {rise} {yu} ⁄ {run} {xu} = {slope}",
  "experiments.method-of-mixtures.report.calcIntercept":
    "V where the line meets the V axis = {intercept}",
  "experiments.method-of-mixtures.report.calcW":
    "W = −(intercept) − 50 cm³ = −({intercept}) − 50 cm³ = {W}",
  "experiments.method-of-mixtures.report.precaution.lid":
    "I kept the lid on the lagged calorimeter to reduce heat lost to the room.",
  "experiments.method-of-mixtures.report.precaution.stir": "I stirred the mixture all the time.",
  "experiments.method-of-mixtures.report.precaution.quick":
    "I poured the hot water in quickly, as soon as it reached 65 °C.",
  "experiments.method-of-mixtures.report.precaution.highest":
    "I read the highest temperature, when the thermometer stopped rising.",
  "experiments.method-of-mixtures.report.precaution.thermometerEye":
    "I read the thermometer with my eye level with the top of the mercury.",
  "experiments.method-of-mixtures.report.precaution.cylinderEye":
    "I read the measuring cylinder with my eye level with the bottom of the meniscus.",
  "experiments.method-of-mixtures.report.precaution.repeat":
    "I repeated some mixtures and checked they agreed.",
  "experiments.method-of-mixtures.report.source.early":
    "Some readings were taken before the thermometer had stopped rising, so T is too small.",
  "experiments.method-of-mixtures.report.source.unstirred":
    "Some mixtures were not stirred, so they reached their highest late and low.",
  "experiments.method-of-mixtures.report.source.uncovered":
    "Some mixtures were left without the lid, so more heat went to the room.",
  "experiments.method-of-mixtures.report.source.slow":
    "Some hot water waited before it was poured, so it went in below 65 °C.",
  "experiments.method-of-mixtures.report.source.thermometerAngle":
    "Some temperatures were read at an angle, so they are shifted by parallax.",
  "experiments.method-of-mixtures.report.source.cylinderAngle":
    "Some volumes were read at an angle, so the water measured is not what was written down.",
  "experiments.method-of-mixtures.report.source.leastCount":
    "The thermometer reads to {celsius} °C and the measuring cylinder to {cm3} cm³.",
  "experiments.method-of-mixtures.report.source.loss":
    "Even with the lid on, heat goes to the room while the thermometer catches up: at {v} cm³ the highest is about {celsius} °C below the rise with no loss.",
  "experiments.method-of-mixtures.report.conclusion":
    "The water equivalent of the calorimeter is {W}: it takes in as much heat as that much water would. The more cold water there was, the smaller the rise.",
  "experiments.method-of-mixtures.sheet.drawingTitle": "The calorimeter, explained",
  "experiments.method-of-mixtures.sheet.style": "A copper calorimeter in its lagging",
  "experiments.method-of-mixtures.sheet.question": "How much water is a calorimeter worth?",
  "experiments.method-of-mixtures.sheet.lead":
    "Hot water poured into cold shares its heat with the cold water and the can that holds it. A graph of V against 1/T finds how much water the can is worth.",
  "experiments.method-of-mixtures.sheet.n.W":
    "cm³: the water equivalent of the {g} g copper calorimeter",
  "experiments.method-of-mixtures.sheet.n.intercept":
    "cm³: where V against 1/T meets the V axis, −(50 + W)",
  "experiments.method-of-mixtures.sheet.n.rise":
    "°C: the highest rise with {v} cm³ of cold water, {lost} °C below the rise with no loss",
  "experiments.method-of-mixtures.sheet.n.at": "s after pouring, when the thermometer stops rising",
  "experiments.method-of-mixtures.sheet.n.count": "volumes the question sets",
  "experiments.method-of-mixtures.sheet.part.C":
    "The copper can that holds the water. It warms with the water, so it takes heat too: {W} cm³ of water's worth.",
  "experiments.method-of-mixtures.sheet.part.L":
    "The lagging and the lid keep the heat in, so little goes to the room.",
  "experiments.method-of-mixtures.sheet.part.T":
    "Reads to {thermometer} °C. It lags a few seconds behind the water, so wait for it to stop rising.",
  "experiments.method-of-mixtures.sheet.part.S":
    "Mixes the hot and cold water in seconds, so the bulb sits in mixed water.",
  "experiments.method-of-mixtures.sheet.spec.calorimeter": "Calorimeter",
  "experiments.method-of-mixtures.sheet.spec.calorimeterValue":
    "{g} g of copper, c = {c} J kg⁻¹ K⁻¹, in a lagging jacket with a lid",
  "experiments.method-of-mixtures.sheet.spec.volumes": "Volumes",
  "experiments.method-of-mixtures.sheet.spec.volumesValue":
    "{hot} cm³ at {hotT} °C into V = {list} cm³ at {room} °C",
  "experiments.method-of-mixtures.sheet.spec.scales": "Scales",
  "experiments.method-of-mixtures.sheet.spec.scalesValue":
    "Thermometer to {thermometer} °C, measuring cylinder to {cylinder} cm³",
  "experiments.method-of-mixtures.sheet.spec.model": "Heat loss",
  "experiments.method-of-mixtures.sheet.spec.modelValue":
    "{loss}% of the excess a minute with the lid on; mixed in {mixing} s; the thermometer {lag} s behind",
  "experiments.method-of-mixtures.sheet.spec.result": "Result",
  "experiments.method-of-mixtures.sheet.spec.resultValue":
    "W = {W} cm³; the line meets the V axis at {intercept} cm³",
  "experiments.method-of-mixtures.sheet.step.measure.title": "Measure the water",
  "experiments.method-of-mixtures.sheet.step.measure.text":
    "{v} cm³ of cold water into the calorimeter, {hot} cm³ into the beaker, eye level with the water in the cylinder.",
  "experiments.method-of-mixtures.sheet.step.pour.title": "Heat and pour",
  "experiments.method-of-mixtures.sheet.step.pour.text":
    "Heat the beaker to {hotT} °C and pour it in at once, so it has no time to cool.",
  "experiments.method-of-mixtures.sheet.step.stir.title": "Lid on, and stir",
  "experiments.method-of-mixtures.sheet.step.stir.text":
    "Stir all the time through the lid, so the water by the bulb is mixed.",
  "experiments.method-of-mixtures.sheet.step.read.title": "Read the highest",
  "experiments.method-of-mixtures.sheet.step.read.text":
    "The thermometer stops rising about {at} s after pouring, at a rise of {rise} °C for {v} cm³. Read it then.",
  "experiments.method-of-mixtures.sheet.step.plot.title": "Plot V against 1/T",
  "experiments.method-of-mixtures.sheet.step.plot.text":
    "A straight line. Carry it back to the V axis: it meets it at −(50 + W), here {intercept} cm³.",
  "experiments.method-of-mixtures.sheet.why.title": "Why V against 1/T?",
  "experiments.method-of-mixtures.sheet.why.text":
    "Heat lost by the hot water is heat gained by the cold water and the can: 50 (65 − θ₀ − T) = (V + W) T. So V = 50 (65 − θ₀) ⁄ T − (50 + W), a straight line in 1/T. Its slope here is {slope} cm³ °C, and where 1/T = 0, V = −(50 + W).",
  "experiments.method-of-mixtures.sheet.motto": "The can takes heat too.",
  "experiments.method-of-mixtures.exam.question.meta":
    "Question 1 · The method of mixtures · {minutes} minutes",
  "experiments.method-of-mixtures.exam.question.lead":
    "Find the water equivalent of the calorimeter by the method of mixtures.",
  "experiments.method-of-mixtures.exam.question.1":
    "You are given a lagged calorimeter with a stirrer and a lid, a thermometer, a measuring cylinder, a beaker and a heater. Heat {hot} cm³ of water in the beaker to {hotT} °C.",
  "experiments.method-of-mixtures.exam.question.2":
    "Measure V = {first} cm³ of cold water into the calorimeter and read its temperature θ₁.",
  "experiments.method-of-mixtures.exam.question.3":
    "Pour the hot water in quickly, stir, and read the highest temperature θ₂ the mixture reaches. Find the rise T = θ₂ − θ₁.",
  "experiments.method-of-mixtures.exam.question.4":
    "Repeat for V = {list} cm³. Tabulate V, T and 1/T.",
  "experiments.method-of-mixtures.exam.question.5":
    "Plot V against 1/T. Find its slope, and V where 1/T = 0. Hence find the water equivalent W of the calorimeter.",
  "experiments.method-of-mixtures.exam.question.6": "State two precautions you took.",
  "experiments.method-of-mixtures.exam.item.covered":
    "Lid on the lagged calorimeter for every mixture",
  "experiments.method-of-mixtures.exam.item.stirred": "Every mixture stirred",
  "experiments.method-of-mixtures.exam.item.volumes": "Four volumes mixed",
  "experiments.method-of-mixtures.exam.item.highest":
    "Each highest temperature read when the thermometer stopped rising",
  "experiments.method-of-mixtures.exam.item.decimals":
    "Temperatures to the thermometer's least count",
  "experiments.method-of-mixtures.exam.item.inverse": "1/T worked out correctly",
  "experiments.method-of-mixtures.exam.item.axes": "V plotted against 1/T, axes labelled",
  "experiments.method-of-mixtures.exam.item.intercept":
    "V where the line meets the V axis, with its unit",
  "experiments.method-of-mixtures.exam.item.W": "W = −(intercept) − 50 cm³, with its unit",
  "experiments.method-of-mixtures.exam.lost.covered": "A mixture was left without the lid.",
  "experiments.method-of-mixtures.exam.lost.stirred": "A mixture was not stirred.",
  "experiments.method-of-mixtures.exam.lost.volumes": "Volumes mixed: {n} of 4.",
  "experiments.method-of-mixtures.exam.lost.early": "Readings taken before the highest: {n}.",
  "experiments.method-of-mixtures.exam.lost.thermometerDecimals":
    "Temperatures off the thermometer's least count: {n}.",
  "experiments.method-of-mixtures.exam.lost.noInverse": "No 1/T column worked out.",
  "experiments.method-of-mixtures.exam.lost.axesMixtures": "The graph is not V against 1/T.",
  "experiments.method-of-mixtures.exam.q.one-mixing":
    "{hot} g of water at {hotT} °C is poured into {cold} g of water at {coldT} °C in a calorimeter whose water equivalent is {W} g. If no heat is lost, find the final temperature.",
  "experiments.method-of-mixtures.exam.a.one-mixing":
    "Heat lost = heat gained: {hot} (65 − θ) = ({cold} + {W}) (θ − 28). So θ = ({hot} × 65 + {coldW} × 28) ⁄ {total} = {final} °C.",
  "experiments.method-of-mixtures.exam.q.flask":
    "Explain how a vacuum flask keeps a hot drink hot.",
  "experiments.method-of-mixtures.exam.a.flask":
    "The vacuum between the double walls stops heat passing by conduction and convection. The silvered walls reflect heat back, so little goes by radiation. The stopper stops heat leaving by convection and evaporation at the top.",
  "experiments.method-of-mixtures.exam.q.clinical":
    "Why does a clinical thermometer have a constriction in its bore and a short range?",
  "experiments.method-of-mixtures.exam.a.clinical":
    "The constriction stops the mercury running back when the thermometer leaves the body, so it keeps the highest reading until it is shaken down. A short range, about 35 to 42 °C, gives a long scale for each degree, so it can be read to 0.1 °C.",
  "experiments.method-of-mixtures-solid.report.title":
    "{experiment}: the specific heat capacity of a solid by the method of mixtures",
  "experiments.method-of-mixtures-solid.report.aim":
    "To find the specific heat capacity of a solid by putting it, hot from boiling water, into water in a lagged calorimeter.",
  "experiments.method-of-mixtures-solid.report.apparatus.solid":
    "A solid S of about {grams} g on a thread",
  "experiments.method-of-mixtures-solid.report.apparatus.balance": "A balance reading to {grams} g",
  "experiments.method-of-mixtures-solid.report.apparatus.calorimeter":
    "A {grams} g copper calorimeter with its stirrer, in a lagging jacket with a lid",
  "experiments.method-of-mixtures-solid.report.apparatus.thermometer":
    "A thermometer reading to {celsius} °C",
  "experiments.method-of-mixtures-solid.report.apparatus.heater":
    "A beaker of boiling water on a tripod over a heater",
  "experiments.method-of-mixtures-solid.report.benchCaption":
    "The solid S in the water in the calorimeter C, with the thermometer T, beside the balance B",
  "experiments.method-of-mixtures-solid.report.benchAlt":
    "{caption}: a balance, a beaker of boiling water over a heater, and a lagged copper calorimeter with the solid on a thread in its water.",
  "experiments.method-of-mixtures-solid.report.letter.B": "B",
  "experiments.method-of-mixtures-solid.report.letter.S": "S",
  "experiments.method-of-mixtures-solid.report.letter.C": "C",
  "experiments.method-of-mixtures-solid.report.letter.T": "T",
  "experiments.method-of-mixtures-solid.report.legend.B": "Balance",
  "experiments.method-of-mixtures-solid.report.legend.S": "Solid",
  "experiments.method-of-mixtures-solid.report.legend.C": "Lagged calorimeter",
  "experiments.method-of-mixtures-solid.report.legend.T": "Thermometer",
  "experiments.method-of-mixtures-solid.report.values.bench":
    "Solid {solid} g into {water} g of water; highest {highest} °C",
  "experiments.method-of-mixtures-solid.report.theory":
    "The heat the solid gives up cooling from the boiling water's temperature T_s to T is the heat the water and the calorimeter take in warming from T₀ to T: m_s c_s (T_s − T) = (m_c c_c + m_w c_w)(T − T₀), if no heat goes to the room.",
  "experiments.method-of-mixtures-solid.report.method.weigh":
    "I weighed the solid, then the calorimeter with its stirrer, empty and with water about half full, and put the lid on.",
  "experiments.method-of-mixtures-solid.report.method.transfer":
    "I heated the solid in boiling water, moved it quickly into the calorimeter, stirred, and read the temperature every minute until it fell.",
  "experiments.method-of-mixtures-solid.report.method.analyse":
    "I tabulated t and θ, plotted θ against t, read the highest temperature T from the graph, and worked out c from the equation.",
  "experiments.method-of-mixtures-solid.report.method.analyseOther":
    "I tabulated my readings and plotted {y} against {x}.",
  "experiments.method-of-mixtures-solid.report.observations.readings": "I took {n} runs.",
  "experiments.method-of-mixtures-solid.report.observations.one": "I took one run.",
  "experiments.method-of-mixtures-solid.report.observations.change":
    "The water rose from {t0} °C to {T} °C, by {rise} °C, while the solid fell from 100 °C to {T} °C, by {fall} °C.",
  "experiments.method-of-mixtures-solid.report.observations.peak":
    "The thermometer rose quickly, was highest within two minutes, then fell slowly.",
  "experiments.method-of-mixtures-solid.report.table":
    "The table shows the temperature every minute after the solid went in.",
  "experiments.method-of-mixtures-solid.report.graph":
    "Fig. 2 {caption} The temperature rises to its highest, T, then falls slowly.",
  "experiments.method-of-mixtures-solid.report.calcT":
    "T, the highest temperature on the graph = {T}",
  "experiments.method-of-mixtures-solid.report.calcC":
    "c_s = (m_c c_c + m_w c_w)(T − T₀) ⁄ (m_s (100 − T)) = ({mc} × {cc} + {mw} × {cw})({t} − {t0}) ⁄ ({ms} × (100 − {t})) = {c}",
  "experiments.method-of-mixtures-solid.report.calcMetal":
    "The solid is {metal}, whose specific heat capacity is {true} J kg⁻¹ K⁻¹.",
  "experiments.method-of-mixtures-solid.report.precaution.quick":
    "I moved the solid into the calorimeter quickly, to reduce heat lost on the way.",
  "experiments.method-of-mixtures-solid.report.precaution.shake":
    "I shook the solid before moving it, so no boiling water went in with it.",
  "experiments.method-of-mixtures-solid.report.precaution.gently":
    "I lowered the solid in gently, so no water splashed out.",
  "experiments.method-of-mixtures-solid.report.precaution.stir":
    "I stirred the water all the time.",
  "experiments.method-of-mixtures-solid.report.precaution.lid":
    "I kept the lid on the lagged calorimeter to reduce heat lost to the room.",
  "experiments.method-of-mixtures-solid.report.precaution.highest":
    "I read the temperature every minute until it fell, and took the highest.",
  "experiments.method-of-mixtures-solid.report.precaution.eye":
    "I read the thermometer with my eye level with the top of the mercury.",
  "experiments.method-of-mixtures-solid.report.source.early":
    "Some readings stopped before the temperature had reached its highest, so T is too small.",
  "experiments.method-of-mixtures-solid.report.source.slow":
    "The solid took too long to move across, so it went in below 100 °C.",
  "experiments.method-of-mixtures-solid.report.source.carried":
    "Boiling water went in with the solid, so its heat was counted as the solid's.",
  "experiments.method-of-mixtures-solid.report.source.splashed":
    "Water splashed out as the solid went in, so less water took the heat than was weighed.",
  "experiments.method-of-mixtures-solid.report.source.unstirred":
    "The water was not stirred, so the solid shared its heat slowly and more went to the room.",
  "experiments.method-of-mixtures-solid.report.source.uncovered":
    "The lid was off, so more heat went to the room.",
  "experiments.method-of-mixtures-solid.report.source.angle":
    "Some temperatures were read at an angle, so they are shifted by parallax.",
  "experiments.method-of-mixtures-solid.report.source.leastCount":
    "The balance reads to {grams} g and the thermometer to {celsius} °C.",
  "experiments.method-of-mixtures-solid.report.source.air":
    "In the {seconds} s the solid was in the air, it cooled to about {entry} °C before it went in.",
  "experiments.method-of-mixtures-solid.report.source.minutes":
    "Read every minute, the highest reading can miss the true highest, which falls between two minutes, by about {celsius} °C.",
  "experiments.method-of-mixtures-solid.report.conclusion":
    "The specific heat capacity of the solid S is {c}. The solid’s temperature fell much more than the water’s rose.",
  "experiments.method-of-mixtures-solid.report.conclusionNamed":
    "The specific heat capacity of the solid S is {c}. The solid is {metal}, whose specific heat capacity is {true} J kg⁻¹ K⁻¹. Its temperature fell much more than the water’s rose.",
  "experiments.method-of-mixtures-solid.sheet.drawingTitle": "The hot solid, explained",
  "experiments.method-of-mixtures-solid.sheet.style":
    "A metal from boiling water into a lagged calorimeter",
  "experiments.method-of-mixtures-solid.sheet.question": "How much heat does a metal hold?",
  "experiments.method-of-mixtures-solid.sheet.lead":
    "A solid from boiling water gives its heat to cooler water. Weigh everything, read the highest temperature, and the heat given equals the heat taken tells you the metal's specific heat capacity.",
  "experiments.method-of-mixtures-solid.sheet.n.c":
    "J kg⁻¹ K⁻¹: c for copper, read every minute (true {cTrue})",
  "experiments.method-of-mixtures-solid.sheet.n.T":
    "°C: the highest reading for copper, from {room} °C",
  "experiments.method-of-mixtures-solid.sheet.n.at":
    "s after the solid goes in, when the temperature is highest",
  "experiments.method-of-mixtures-solid.sheet.n.al":
    "J kg⁻¹ K⁻¹: c for aluminium, with a highest of {alT} °C",
  "experiments.method-of-mixtures-solid.sheet.n.count": "metals the solid may be: {list}",
  "experiments.method-of-mixtures-solid.sheet.part.B":
    "Weighs to {balance} g: the solid, the calorimeter empty, and with its water.",
  "experiments.method-of-mixtures-solid.sheet.part.S":
    "Heated in boiling water at {boiling} °C. In the air it cools at about {air}% of its excess a minute, so move it quickly.",
  "experiments.method-of-mixtures-solid.sheet.part.C":
    "Copper, lagged and covered. Its heat capacity counts too, with c = {cc} J kg⁻¹ K⁻¹ given.",
  "experiments.method-of-mixtures-solid.sheet.part.T":
    "Reads to {thermometer} °C. Read it every minute until it falls.",
  "experiments.method-of-mixtures-solid.sheet.spec.solid": "Solid",
  "experiments.method-of-mixtures-solid.sheet.spec.solidValue":
    "{solid} g of copper, brass, iron or aluminium, named when c is found",
  "experiments.method-of-mixtures-solid.sheet.spec.masses": "Masses",
  "experiments.method-of-mixtures-solid.sheet.spec.massesValue":
    "Calorimeter {calorimeter} g; water {water} g, at {room} °C",
  "experiments.method-of-mixtures-solid.sheet.spec.scales": "Scales",
  "experiments.method-of-mixtures-solid.sheet.spec.scalesValue":
    "Balance to {balance} g, thermometer to {thermometer} °C",
  "experiments.method-of-mixtures-solid.sheet.spec.model": "Heat sharing",
  "experiments.method-of-mixtures-solid.sheet.spec.modelValue":
    "The solid shares its heat with the stirred water in {sharing} s; it cools {air}% a minute in the air",
  "experiments.method-of-mixtures-solid.sheet.spec.result": "Result",
  "experiments.method-of-mixtures-solid.sheet.spec.resultValue":
    "Copper read every minute: T = {T} °C, c = {c} J kg⁻¹ K⁻¹",
  "experiments.method-of-mixtures-solid.sheet.step.weigh.title": "Weigh everything",
  "experiments.method-of-mixtures-solid.sheet.step.weigh.text":
    "The solid, the calorimeter empty, then with {water} g of water.",
  "experiments.method-of-mixtures-solid.sheet.step.heat.title": "Heat the solid",
  "experiments.method-of-mixtures-solid.sheet.step.heat.text":
    "In boiling water at {boiling} °C, until it has been steady for some time.",
  "experiments.method-of-mixtures-solid.sheet.step.move.title": "Move it across",
  "experiments.method-of-mixtures-solid.sheet.step.move.text":
    "Shake it, carry it across in a few seconds, and lower it in. Lid on.",
  "experiments.method-of-mixtures-solid.sheet.step.read.title": "Read every minute",
  "experiments.method-of-mixtures-solid.sheet.step.read.text":
    "Stir, and read the temperature every minute until it falls. The highest is T: {T} °C for copper.",
  "experiments.method-of-mixtures-solid.sheet.step.plot.title": "Plot θ against t",
  "experiments.method-of-mixtures-solid.sheet.step.plot.text":
    "The curve rises to its highest, T, then falls slowly. No line to draw.",
  "experiments.method-of-mixtures-solid.sheet.why.title": "Why the heat balances",
  "experiments.method-of-mixtures-solid.sheet.why.text":
    "The solid gives up m_s c_s (100 − T); the water and calorimeter take in (m_c c_c + m_w c_w)(T − T₀). Set them equal and c_s is the only unknown: {c} J kg⁻¹ K⁻¹ for copper read every minute, against {cTrue}.",
  "experiments.method-of-mixtures-solid.sheet.motto": "Heat given is heat taken.",
  "experiments.method-of-mixtures-solid.exam.question.meta":
    "Question 1 · The method of mixtures: a hot solid · {minutes} minutes",
  "experiments.method-of-mixtures-solid.exam.question.lead":
    "Find the specific heat capacity of the solid S by the method of mixtures.",
  "experiments.method-of-mixtures-solid.exam.question.1":
    "Weigh the solid S, and the calorimeter with its stirrer, empty.",
  "experiments.method-of-mixtures-solid.exam.question.2":
    "Fill the calorimeter about half full of water at room temperature, weigh it again, and read the water's temperature T₀.",
  "experiments.method-of-mixtures-solid.exam.question.3":
    "Heat S in boiling water until it has been steady for some time. Record the boiling water's temperature T_s.",
  "experiments.method-of-mixtures-solid.exam.question.4":
    "Move S quickly but gently into the lagged calorimeter, cover it, stir, and read the temperature every minute until it is steady. Tabulate your readings.",
  "experiments.method-of-mixtures-solid.exam.question.5":
    "Plot the temperature against time, and find the highest temperature T. Given c_c = {cc} and c_w = {cw} J kg⁻¹ K⁻¹, find the specific heat capacity of S.",
  "experiments.method-of-mixtures-solid.exam.question.6": "State two precautions you took.",
  "experiments.method-of-mixtures-solid.exam.item.covered": "Lid on the lagged calorimeter",
  "experiments.method-of-mixtures-solid.exam.item.stirred": "Water stirred",
  "experiments.method-of-mixtures-solid.exam.item.weighed":
    "The solid and the calorimeter, empty and with water, weighed",
  "experiments.method-of-mixtures-solid.exam.item.transfer":
    "The solid moved quickly, shaken and lowered in",
  "experiments.method-of-mixtures-solid.exam.item.minutes":
    "Read every minute until the temperature fell",
  "experiments.method-of-mixtures-solid.exam.item.decimals":
    "Temperatures to the thermometer's least count",
  "experiments.method-of-mixtures-solid.exam.item.axes": "θ plotted against t, axes labelled",
  "experiments.method-of-mixtures-solid.exam.item.T": "T, the highest temperature, with its unit",
  "experiments.method-of-mixtures-solid.exam.item.c":
    "c from the equation, to 3 significant figures, with its unit",
  "experiments.method-of-mixtures-solid.exam.lost.covered": "The lid was off.",
  "experiments.method-of-mixtures-solid.exam.lost.stirred": "The water was not stirred.",
  "experiments.method-of-mixtures-solid.exam.lost.weighed": "Weighings done: {n} of 3.",
  "experiments.method-of-mixtures-solid.exam.lost.transfer":
    "Slips in moving the solid across: {n}.",
  "experiments.method-of-mixtures-solid.exam.lost.minutes": "Readings after the start: {n}.",
  "experiments.method-of-mixtures-solid.exam.lost.stoppedEarly":
    "The readings stopped before the highest temperature.",
  "experiments.method-of-mixtures-solid.exam.lost.thermometerDecimals":
    "Temperatures off the thermometer's least count: {n}.",
  "experiments.method-of-mixtures-solid.exam.lost.noRun": "No run was made.",
  "experiments.method-of-mixtures-solid.exam.lost.axesSolid": "The graph is not θ against t.",
  "experiments.method-of-mixtures-solid.exam.q.heat-capacity":
    "What is meant by the heat capacity of a body?",
  "experiments.method-of-mixtures-solid.exam.a.heat-capacity":
    "The heat energy needed to raise the temperature of the whole body by 1 K. It is its mass times its specific heat capacity, m c.",
  "experiments.method-of-mixtures-solid.exam.q.meaning":
    "The specific heat capacity of copper is {c} J kg⁻¹ K⁻¹. What does this mean?",
  "experiments.method-of-mixtures-solid.exam.a.meaning":
    "It takes {c} J of heat energy to raise the temperature of 1 kg of copper by 1 K.",
  "experiments.method-of-mixtures-solid.exam.q.aluminium":
    "How much heat energy is taken in when a piece of aluminium of mass {m} kg, specific heat capacity {c} J kg⁻¹ K⁻¹, is warmed from {from} °C to {to} °C?",
  "experiments.method-of-mixtures-solid.exam.a.aluminium":
    "Q = m c (θ₂ − θ₁) = {m} × {c} × {rise} = {q} J.",
  "experiments.method-of-mixtures.check.note":
    "Read θ₁ just before you pour and θ₂ at the highest. Change the hot water's volume and temperature if yours differ.",
  "experiments.method-of-mixtures.check.hotVolume": "Hot water volume V₀",
  "experiments.method-of-mixtures.check.hotTemperature": "Hot water temperature θₕ",
  "experiments.method-of-mixtures.check.W": "Water equivalent of the calorimeter W",
  "experiments.method-of-mixtures.check.needs":
    "Give the hot water's volume and temperature to check your readings against the model.",
  "experiments.method-of-mixtures.check.template.body":
    "Fill it in during your lab. The volumes are set as the book has them, and the hot water as 50 cm³ at 65 °C; change those if yours differ. Read θ₁ just before you pour and θ₂ at the highest. Add the calorimeter's water equivalent W if you know it.",
  "experiments.method-of-mixtures.check.table.note":
    "T = θ₂ − θ₁ and 1/T are worked out here, as in the lab.",
  "experiments.method-of-mixtures.check.graph.title":
    "Fig. 1  V against 1/T: your readings and the model",
  "experiments.method-of-mixtures.check.graph.label":
    "{n} readings of V against 1/T, your best line through them, and the model's dashed line.",
  "experiments.method-of-mixtures.check.legend.model": "The model, V₀ (θₕ − θ₁) ⁄ T − (V₀ + W)",
  "experiments.method-of-mixtures.check.shift.unmarked":
    "Add the calorimeter's water equivalent W to compare where your line meets the V axis.",
  "experiments.method-of-mixtures.check.shift.on":
    "Your line meets the V axis at −(V₀ + W), within its error.",
  "experiments.method-of-mixtures.check.shift.found":
    "Your line meets the V axis away from −(V₀ + W).",
  "experiments.method-of-mixtures.check.shift.figure": "W = {W} cm³",
  "experiments.method-of-mixtures.check.tilt.on":
    "Your slope is V₀ (θₕ − θ₁), within its error and what even a careful run loses.",
  "experiments.method-of-mixtures.check.tilt.found.lower": "Your slope is lower than V₀ (θₕ − θ₁).",
  "experiments.method-of-mixtures.check.tilt.found.higher":
    "Your slope is higher than V₀ (θₕ − θ₁).",
  "experiments.method-of-mixtures.check.tilt.figure": "{value} cm³ °C, {errors} errors",
  "experiments.method-of-mixtures.check.spread.on":
    "Your points spread as much as the cylinder and the thermometer allow, no more.",
  "experiments.method-of-mixtures.check.spread.found":
    "Your points spread {times} times more than the cylinder and the thermometer allow.",
  "experiments.method-of-mixtures.check.spread.figure": "{value} cm³, {ratio} ×",
  "experiments.method-of-mixtures.check.tilt.lower":
    "Your slope is {percent}% lower than the hot water could give: heat was lost before the highest temperature was read, so every T came out low. Heat leaves while the hot water waits to be poured, with the lid off, and while the water is not stirred.",
  "experiments.method-of-mixtures.check.tilt.lower.precaution":
    "Pour as soon as the hot water reaches its temperature, keep the lid on, and stir until you have read the highest temperature.",
  "experiments.method-of-mixtures.check.tilt.higher":
    "Your slope is {percent}% higher than the hot water could give. The hot water may have been hotter, or more of it, than you entered.",
  "experiments.method-of-mixtures.check.tilt.higher.precaution":
    "Read the hot water's temperature just before you pour, and measure its volume square-on in the cylinder.",
  "experiments.method-of-mixtures.check.shift":
    "Your line gives W = {W} cm³, not the {given} cm³ you entered.",
  "experiments.method-of-mixtures.check.shift.precaution":
    "Check the W you entered, and keep the lid on and stir, so that heat lost does not move the line.",
  "experiments.method-of-mixtures.check.spread":
    "Your points spread either side of your line by about {times} times what the cylinder and the thermometer allow.",
  "experiments.method-of-mixtures.check.spread.precaution":
    "Read the cylinder at the bottom of the meniscus and the thermometer square-on, at the highest temperature each time.",
  "experiments.method-of-mixtures.check.result":
    "From your line: slope {slope} cm³ °C, meeting the V axis at {intercept} cm³, so W = {W} cm³. Lab data is not marked.",
  "experiments.method-of-mixtures-solid.check.note":
    "Read the water's temperature as the solid goes in (t = 0), then every minute. Change the masses and the boiling water's temperature if yours differ.",
  "experiments.method-of-mixtures-solid.check.solid": "Mass of the solid",
  "experiments.method-of-mixtures-solid.check.filled": "Mass of the calorimeter with water",
  "experiments.method-of-mixtures-solid.check.boiling": "Temperature of the boiling water",
  "experiments.method-of-mixtures-solid.check.c": "Specific heat capacity of the metal c",
  "experiments.method-of-mixtures-solid.check.needs":
    "Give the masses and the boiling water's temperature to check your readings against the model.",
  "experiments.method-of-mixtures-solid.check.template.body":
    "Fill it in during your lab. The masses are set as the book has them; weigh yours and change them. Read the water's temperature as the solid goes in, then every minute until it has turned. Add the metal's specific heat capacity if you know which metal it is.",
  "experiments.method-of-mixtures-solid.check.table.note":
    "The first reading, at t = 0, is the water's temperature as the solid goes in.",
  "experiments.method-of-mixtures-solid.check.graph.title":
    "Fig. 1  θ against t: your readings and the model",
  "experiments.method-of-mixtures-solid.check.graph.label":
    "{n} readings of θ against t, and the model's dashed curve for your masses.",
  "experiments.method-of-mixtures-solid.check.legend.model": "The model, for your masses",
  "experiments.method-of-mixtures-solid.check.shift.unmarked":
    "Add the metal's specific heat capacity to compare your readings' level with the model's.",
  "experiments.method-of-mixtures-solid.check.shift.on":
    "Your readings sit on the model's curve, within their error.",
  "experiments.method-of-mixtures-solid.check.shift.found.below":
    "Your readings sit below the model's curve.",
  "experiments.method-of-mixtures-solid.check.shift.found.above":
    "Your readings sit above the model's curve.",
  "experiments.method-of-mixtures-solid.check.shift.figure": "{value} °C, {errors} errors",
  "experiments.method-of-mixtures-solid.check.tilt.on":
    "Your readings rise and fall as the model's do.",
  "experiments.method-of-mixtures-solid.check.tilt.found.falls":
    "Your readings fall away faster than the model's.",
  "experiments.method-of-mixtures-solid.check.tilt.found.late":
    "Your readings reach their highest later than the model's.",
  "experiments.method-of-mixtures-solid.check.tilt.figure": "{value} °C a minute, {errors} errors",
  "experiments.method-of-mixtures-solid.check.spread.on":
    "Your readings spread as much as the thermometer's least count gives, no more.",
  "experiments.method-of-mixtures-solid.check.spread.found":
    "Your readings spread {times} times more than the thermometer's least count gives.",
  "experiments.method-of-mixtures-solid.check.spread.figure": "{value} °C, {ratio} ×",
  "experiments.method-of-mixtures-solid.check.shift.below":
    "Your readings sit {by} °C below the model's curve for c = {given} J kg⁻¹ K⁻¹, so c from your highest reading, {c}, comes out low. Heat was lost on the way: a solid moved across slowly cools in the air.",
  "experiments.method-of-mixtures-solid.check.shift.below.precaution":
    "Move the solid from the boiling water into the calorimeter in a few seconds.",
  "experiments.method-of-mixtures-solid.check.shift.above":
    "Your readings sit {by} °C above the model's curve for c = {given} J kg⁻¹ K⁻¹, so c from your highest reading, {c}, comes out high. Boiling water carried in on the solid adds heat, and water splashed out leaves less to warm.",
  "experiments.method-of-mixtures-solid.check.shift.above.precaution":
    "Shake the solid before you move it, and lower it in gently.",
  "experiments.method-of-mixtures-solid.check.tilt.falls":
    "Your readings fall away by about {rate} °C a minute more than the model's: heat is leaving the calorimeter, as it does with the lid off.",
  "experiments.method-of-mixtures-solid.check.tilt.falls.precaution":
    "Keep the lid on from the moment the solid is in.",
  "experiments.method-of-mixtures-solid.check.tilt.late":
    "Your readings reach their highest later than the model's: the solid shared its heat slowly, as it does when the water is not stirred.",
  "experiments.method-of-mixtures-solid.check.tilt.late.precaution":
    "Stir all the time until you have read the highest temperature.",
  "experiments.method-of-mixtures-solid.check.spread":
    "Your readings spread either side of the model's curve by about {times} times what the thermometer's least count gives.",
  "experiments.method-of-mixtures-solid.check.spread.precaution":
    "Read the thermometer square-on, on the minute, each time.",
  "experiments.method-of-mixtures-solid.check.result":
    "From your highest reading, {highest} °C: c = {c} J kg⁻¹ K⁻¹ by the book's equation. Lab data is not marked.",
  "experiments.method-of-mixtures.report.uncertainty.intercept":
    "By least squares, the line meets the V axis at {a} cm³.",
  "experiments.method-of-mixtures.report.uncertainty.W":
    "W = −(intercept) − V₀ = {W} cm³: the intercept's uncertainty, and the hot water's own reading of ± {hot} cm³ on the cylinder, added.",
  "experiments.method-of-mixtures.report.uncertainty.c":
    "c = {c} J kg⁻¹ K⁻¹, worked through the book's equation from each reading's uncertainty: {percent} %.",
  // Watch both in Review (FixExperiment board): the student's way beside the right way.
  "experiments.method-of-mixtures.watch.early.yours":
    "Read at {read} °C, {celsius} °C short of the highest.",
  "experiments.method-of-mixtures.watch.early.right": "Read at the highest, {highest} °C.",
  "experiments.method-of-mixtures.watch.lid.yours": "No lid: about {celsius} °C lost to the room.",
  "experiments.method-of-mixtures.watch.lid.right": "The lid on: hardly any heat lost.",
  "experiments.method-of-mixtures-solid.watch.early.yours":
    "Read at {read} °C, {celsius} °C short of the highest.",
  "experiments.method-of-mixtures-solid.watch.early.right": "Read at the highest, {highest} °C.",
  "experiments.method-of-mixtures-solid.watch.lid.yours":
    "No lid: c comes out about {percent}% off.",
  "experiments.method-of-mixtures-solid.watch.lid.right": "The lid on: hardly any heat lost.",
  "experiments.method-of-mixtures-solid.watch.wet.yours":
    "Not shaken: {grams} g of boiling water went in with the solid.",
  "experiments.method-of-mixtures-solid.watch.wet.right": "Shaken first: only the solid goes in.",
  "experiments.method-of-mixtures-solid.watch.splash.yours":
    "Dropped in: {grams} g of water splashed out.",
  "experiments.method-of-mixtures-solid.watch.splash.right": "Lowered in gently: no water lost.",
} as const;
