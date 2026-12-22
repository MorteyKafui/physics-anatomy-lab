/**
 * English (en-GB) messages for exam mode's own screens (design/mockups/redesign/exam.html,
 * ADR 0060): the page of exams, the question, the answer sheet and the marked script. Registered
 * by importing "@pa/i18n/exam". The marking scheme's words are in en-GB.ts and each experiment's.
 */
export const enGBExam = {
  "exam.page.title": "Exam mode",
  "exam.page.lead":
    "Every experiment has its own exam: the question, one hour on the clock, and a marked script at the end. Choose one.",
  "exam.page.description":
    "Sit any experiment as a WASSCE practical exam: one hour, no help, then a script marked the way an examiner marks it.",
  "exam.page.sit": "Sit this exam",
  "exam.page.list": "Exams",
  "exam.pick": "Choose an exam",
  "exam.nav": "Site",
  "exam.nav.experiments": "Experiments",
  "exam.nav.simulations": "Simulations",

  "exam.hour.reading": "Read",
  "exam.hour.diagram": "Diagram",
  "exam.hour.setup": "Set up",
  "exam.hour.performing": "Measure",
  "exam.hour.tabulation": "Table",
  "exam.hour.graph": "Graph",
  "exam.hour.part-b": "Part (b)",
  "exam.hour.calculations": "Work out",

  "exam.rules.title": "One hour. No help.",
  "exam.rules.question": "The question stays beside your bench.",
  "exam.rules.off": "Tips, formulas and checks are off until you hand in.",
  "exam.rules.clock": "Close the page and the clock keeps going, as it would in the hall.",
  "exam.rules.safe": "Your practice work is kept safe.",

  "exam.answers.title": "Precautions and part (b)",
  "exam.answers.precautions": "Two precautions you took",
  "exam.answers.precautionsHint": "Say what you did, and why. One in each box.",
  "exam.answers.precaution": "Precaution {n}",
  "exam.answers.partB": "Part (b)",
  "exam.answers.answer": "Your answer to question {n}",
  "exam.answers.saved": "Saved.",
  "exam.answers.closed": "This script is in, so nothing here can be changed.",
  "exam.answers.guide":
    "Come here at any time. The precautions are marked with your script. Part (b) you mark yourself, beside a model answer.",
  "exam.answers.handIn": "Hand in from the bar at the top when you are ready.",

  "exam.next.title": "What to do next",
  "exam.next.most":
    "You lost most on {section}: {n} of its {of} marks. That is the place to practise.",
  "exam.next.one":
    "You lost most on {section}: 1 of its {of} marks. That is the place to practise.",
  "exam.next.full": "Full marks. Sit another, or try this one faster.",
  "exam.next.none":
    "Nothing earned marks this time. Go through the experiment in practice first: the lab helps you at every step.",
  "exam.next.practise": "Practise: {step}",
  "exam.next.another": "Choose another exam",

  "exam.partB.title": "Part (b), beside a model answer",
  "exam.partB.lead": "You mark these yourself, so they are not added to the {of}.",
  "exam.partB.wrote": "You wrote",
  "exam.partB.blank": "You left this one blank.",
  "exam.partB.model": "Model answer",
  "exam.partB.had": "I had this",
  "exam.partB.missed": "I missed it",
  "exam.partB.tally": "You had {n} of {of}.",

  "exam.sittings.title": "Your exams",
  "exam.sittings.lead": "Each sitting is kept on this device, so you can see your mark rise.",
  "exam.sittings.date": "Sat on",
  "exam.sittings.mark": "Mark",
  "exam.sittings.time": "Time",
  "exam.sittings.minutes": "{n} min",
  "exam.sittings.see": "See the script",
  "exam.sittings.seeLabel": "See the script from {date}",
  "exam.sittings.shown": "Shown here",
} as const;
