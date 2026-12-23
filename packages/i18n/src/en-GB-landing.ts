/**
 * English (en-GB) messages for the landing page (design/mockups/Main.dc.html;
 * docs/content/landing-page-brief.md). Kept apart from the shared file so the lab does not
 * download them; the landing page registers them by importing "@pa/i18n/landing". Copy follows
 * AGENTS.md rule 6.
 */
export const enGBLanding = {
  "landing.skip": "Skip to the content",
  "landing.home": "Physics Anatomy, home",
  "landing.menu": "Menu",
  "landing.nav.main": "Main",
  "landing.nav.small": "Main, small screens",

  "landing.hero.label": "Introduction",
  "landing.hero.title": "Physics from first principles",
  "landing.hero.practicals": "Browse the experiments",
  "landing.close.label": "Start an experiment",
  "landing.close.title": "Your bench is ready",
  "landing.close.lede":
    "Pick an experiment and start. No account and nothing to install: your work stays on your device, and your report downloads as a PDF.",
  "landing.hero.explore": "Explore the simulations",
  "landing.scene.twoSlits.aria":
    "Particles landing one at a time behind two slits, building interference stripes.",
  "landing.scene.detector.aria":
    "Particles landing with a which-slit detector on: one broad band, no stripes.",
  "landing.scene.oneSlit.aria":
    "Particles landing behind one slit: a wide central band with faint side bands.",
  "landing.scene.fourSlits.aria":
    "Particles landing behind four slits: narrow, sharp bright stripes.",

  "landing.nav.practicals": "Experiments",
  "landing.nav.simulations": "Simulations",
  "landing.nav.exam": "Exam mode",
  "landing.nav.about": "About",
  "landing.nav.topics": "Experiments by topic",
  "landing.nav.allTopic": "All {topic} experiments",
  "landing.nav.comingSoon": "Coming soon",
  "landing.nav.simulationsHeading": "Simulations",
  "landing.nav.comingNext": "Coming next",
  "landing.sim.vibrating-string.title": "Vibrating string",
  "landing.sim.resonance-tube.title": "Resonance tube",
  "landing.sim.helmholtz-resonator.title": "Singing flask",
  "landing.sim.vibrating-string.alt":
    "The Anatomy figure of a sonometer: a hollow sounding box with two sound holes and a metre scale, a hitch pin, fixed and wedge bridges, the steel wire with a paper rider, a pulley with a hanger of slotted masses, and a tuning fork",

  "landing.sims.label": "Simulations",
  "landing.sims.eyebrow": "Simulations",
  "landing.sims.title": "Or just play with the physics.",
  "landing.sims.lede":
    "Not every question needs an experiment. Open a simulation, move anything, and watch the physics answer: on apparatus that looks like the real thing, with the sound it really makes.",
  "landing.sims.reason.apparatus.title": "Real apparatus",
  "landing.sims.reason.apparatus.body":
    "A sonometer, a resonance tube, a flask, drawn part by part as you'd find them in a school lab.",
  "landing.sims.reason.invisible.title": "See the invisible",
  "landing.sims.reason.invisible.body":
    "Slow time down a thousand times and watch the standing wave on a wire, or the air moving in a tube.",
  "landing.sims.reason.hear.title": "Hear it",
  "landing.sims.reason.hear.body":
    "Every change sounds as it would in the lab: the note climbs as the wire tightens.",
  "landing.sims.reason.unmarked.title": "Nothing marked",
  "landing.sims.reason.unmarked.body":
    "No steps and no score. When you want the marked version, the experiments are a click away.",
  "landing.sims.open": "Open the simulations",
  "landing.sims.figure":
    "A sonometer: a steel wire over two bridges on a hollow sounding box, pulled tight by a hanger of slotted masses. The slider below moves the bridge; the wire's standing wave is drawn slowed down and enlarged.",
  "landing.sims.length": "Length between the bridges",
  "landing.sims.lengthValue": "{length} cm",
  "landing.sims.soundHint": "Sound plays only after you touch the slider",
  "landing.sims.readout": "f₁ = {frequency} Hz · v = {speed} m/s",

  "landing.timeIt.label": "Time a pendulum",
  "landing.timeIt.title": "Time it yourself.",
  "landing.timeIt.lede":
    "Pull the bob aside and let it go. The period and your value of g come from the same equations the lab runs. Now start the count at one instead of zero, and watch what happens to g.",
  "landing.timeIt.wassce":
    "A common mistake in the WASSCE pendulum experiment. The coach catches it every time.",
  "landing.timeIt.figure": "Fig. 1 · Drag the bob, then let go",
  "landing.timeIt.loading": "Setting up the pendulum",
  "landing.timeIt.canvas":
    "A pendulum you can pull aside and let go. With the keyboard, the left and right arrows pull it and Enter lets it go.",
  "landing.timeIt.valueText": "Swinging through {deg}°",
  "landing.timeIt.swing": "Swing",
  "landing.timeIt.period": "Period T",
  "landing.timeIt.g": "Your g",
  "landing.timeIt.countFrom": "Start the count at",
  "landing.timeIt.zero": "zero",
  "landing.timeIt.one": "one",
  "landing.timeIt.coach": "Coach:",
  "landing.timeIt.coach.fromOne":
    "You started the count at one, so you timed {timed} swings and divided by {swings}. Your g is about {percent}% too high. Start the count at zero.",
  "landing.timeIt.coach.wide":
    "That swing is {deg}°. Above about {limit}° the period grows, so g comes out low. Pull it back less.",
  "landing.timeIt.coach.good": "Good timing. Your g is within {percent}% of the accepted value.",

  "landing.anatomy.label": "Take the apparatus apart",
  "landing.anatomy.title": "Every part has a job. Learn what it is.",
  "landing.anatomy.lede":
    "Pull the apparatus apart, point at any piece, and find out what it does and how it can spoil your result. Then put it back together yourself.",
  "landing.anatomy.figure":
    "Isometric exploded view of a pendulum apparatus: base plate, retort stand rod, boss and clamp, split cork, thread, bob and stopwatch. Point at a part, or choose it in the list, to learn what it does.",
  "landing.anatomy.assembled": "Assembled",
  "landing.anatomy.apart": "Apart",
  "landing.anatomy.valueText": "{percent}% apart",
  "landing.anatomy.base": "Base plate",
  "landing.anatomy.base.note": "Heavy, so the stand cannot rock and add a swing of its own.",
  "landing.anatomy.rod": "Retort stand rod",
  "landing.anatomy.rod.note": "Holds the pivot at a fixed height above the bench.",
  "landing.anatomy.clamp": "Boss and clamp",
  "landing.anatomy.clamp.note":
    "Sets the height of the pivot. Tighten it before you measure anything.",
  "landing.anatomy.cork": "Split cork",
  "landing.anatomy.cork.note":
    "Grips the thread so the pivot cannot move. Tie the thread round the rod instead and your length is wrong.",
  "landing.anatomy.thread": "Thread",
  "landing.anatomy.thread.note":
    "Light and does not stretch. The length l runs from the cork to the centre of the bob.",
  "landing.anatomy.bob": "Bob",
  "landing.anatomy.bob.note":
    "A small, dense sphere. Its centre, not its top, is where the length ends.",
  "landing.anatomy.watch": "Stopwatch",
  "landing.anatomy.watch.note":
    "Reads to {leastCount} s, but your reaction time is about {reaction} s. That is why you time {swings} swings.",

  "landing.coach.label": "The coach",
  "landing.coach.title": "Caught the moment it happens.",
  "landing.coach.lede":
    "The coach watches every reading you take and every number you write down. It lets you make the mistake, shows you what it did to your result, and explains why, from first principles. Turn the voice on and it talks you through while your hands are busy.",
  "landing.coach.chip.voice": "Spoken steps and corrections",
  "landing.coach.chip.levels": "Auto, Check my work, On my own",
  "landing.coach.window": "Simple pendulum · Tabulate",
  "landing.coach.record": "Record reading",
  "landing.coach.figure":
    "A results table being filled in. The student writes a mean time of {slip} s; the coach points out that a mean takes one more decimal place than its readings, and it becomes {fixed} s.",
  "landing.exam.label": "Exam mode",
  "landing.exam.title": "Now do it alone, in an hour.",
  "landing.exam.lede":
    "In exam mode you get the question, the bench and the clock. The coach says nothing until you hand in. Then your script is marked, and you see where each mark went.",
  "landing.exam.figure":
    "An exam desk: a question paper, a brass clock whose face is split into the parts of the hour, an open answer script, a bell, a calculator, a ruler and a pencil. As the clock’s hand moves, the script fills in: the diagram, the table, the graph and the working. When the hour is up, it is marked.",
  "landing.exam.start": "Start the clock",
  "landing.exam.pause": "Pause",
  "landing.exam.again": "Run the hour again",
  "landing.exam.minutes": "Minutes into the exam",
  "landing.exam.valueText": "Minute {minute}: {part}",
  "landing.exam.left": "{n} min left",
  "landing.exam.over": "Time is up",
  "landing.exam.choose": "Choose an experiment",
  "landing.exam.part.reading": "Read the question before you touch anything.",
  "landing.exam.part.diagram": "Draw the set-up and label it.",
  "landing.exam.part.setup": "Build it on the bench.",
  "landing.exam.part.performing": "Take your readings.",
  "landing.exam.part.tabulation": "Headings, units and decimal places.",
  "landing.exam.part.graph": "Scales, points and one best line.",
  "landing.exam.part.part-b": "Answer the questions that follow.",
  "landing.exam.part.calculations": "Find your result. State your precautions.",

  "landing.bento.label": "Features",
  "landing.bento.title": "Everything you need for the experiment, in one tab.",
  "landing.bento.voice": "Hear the coach",
  "landing.bento.voice.about":
    "Every step and every correction read aloud, with the words on screen. Count along while you time 20 swings.",
  "landing.bento.offline": "Works offline",
  "landing.bento.offline.about":
    "Install it once. The lab, sounds and print sheets keep working when the network doesn't.",
  "landing.bento.online": "Online: your work is kept on this device",
  "landing.bento.offlineNow": "Offline: the lab keeps working",
  "landing.bento.online.short": "Online",
  "landing.bento.offline.short": "Offline",
  "landing.bento.snapshots": "Snapshots, labelled",
  "landing.bento.snapshots.about":
    "Capture any moment. Every image you export carries its figure number, caption and our mark.",
  "landing.bento.snapshots.fig": "Fig. 3",
  "landing.bento.snapshots.caption": "Set-up",
  "landing.bento.results": "Take your results with you",
  "landing.bento.results.about":
    "Download the graph in colour or black and white, the table as CSV or Excel, and the whole report as PDF. Every file keeps its labels and units.",
  "landing.bento.results.graph":
    "{colour} graph of T² against l for six lengths, with the line of best fit and a slope triangle. Slope {slope} s² m⁻¹ gives g = {g} m s⁻².",
  "landing.bento.slope": "slope {slope} s² m⁻¹",
  "landing.bento.colours": "Graph colours",
  "landing.bento.colour": "Colour",
  "landing.bento.mono": "Black and white",
  "landing.bento.sheet": "Revision sheets",
  "landing.bento.sheet.about":
    "One page for the night before: the formula, what to plot, and what each mistake does.",
  "landing.bento.sheet.formula": "T = 2π√(l ⁄ g)",
  "landing.bento.sheet.plot": "T² against l, a straight line through the origin",
  "landing.bento.sheet.precaution": "Count “0” as the bob first passes the mark.",
  "landing.whatIf.title": "What if?",
  "landing.whatIf.about": "Change one thing and see what the physics says. Nothing is marked.",
  "landing.whatIf.u": "Object distance, u",
  "landing.whatIf.figure": "An object {u} cm from a converging lens. Its image forms {v} cm away.",
  "landing.whatIf.figureNone":
    "An object {u} cm from a converging lens. No image forms on a screen.",
  "landing.whatIf.real": "Image {v} cm away,",
  "landing.whatIf.realWhy": "upside down, {size} times the size.",
  "landing.whatIf.none": "No image.",
  "landing.whatIf.noneWhy": "At the focal point the rays leave parallel.",
  "landing.whatIf.virtual": "No image on a screen.",
  "landing.whatIf.virtualWhy": "Look through the lens and it magnifies {size} times.",
  "landing.fix.title": "Fix the experiment",
  "landing.fix.about": "A result has come out wrong. Work out which mistake did it.",

  "legal.draft":
    "Draft for review by the University of Education, Winneba's legal office. It is not in force yet. Highlighted parts are still to be filled in.",
  "legal.blank": "Still to be filled in",

  "landing.footer.terms": "Terms of Use",
  "landing.footer.privacy": "Privacy",

  "landing.footer.label": "Site",
  "landing.footer.about":
    "Physics from first principles. Free, with no account. Your work stays on your device.",
  "landing.footer.explore": "Explore",
  "landing.footer.topics": "Topics",
  "landing.footer.us": "Physics Anatomy",
  "landing.footer.part": "Take part",
  "landing.footer.top": "Back to the top",
  "landing.footer.copyright": "© {year} Physics Anatomy.",
} as const;
