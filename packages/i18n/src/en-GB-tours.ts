/**
 * English (en-GB) words for each practical's step tours (apps/web/src/app/lab/step-tours.ts).
 * Kept apart from the shared file so no page downloads them until a student opens a step's tour;
 * the lab registers them then, by importing "@pa/i18n/tours". Copy follows AGENTS.md rule 6.
 */
export const enGBTours = {
  "tour.simple-pendulum.question.meet.title": "Meet the apparatus",
  "tour.simple-pendulum.question.meet.text":
    "Choose a part from the chips, on the bench or in the diagram to see its real look, what it is for, how to handle it and its least count. The part you choose lights in both places.",
  "tour.simple-pendulum.question.coach.title": "Your instructions",
  "tour.simple-pendulum.question.coach.text":
    "What to do at each step is here, and Read aloud says it. Continue when you have met the parts.",
  "tour.simple-pendulum.predict.predict.title": "Make a prediction",
  "tour.simple-pendulum.predict.predict.text":
    "Choose what you think happens to the time of one swing when the thread is made longer. There is no wrong guess: your readings will tell you.",
  "tour.simple-pendulum.predict.bench.title": "Look closely",
  "tour.simple-pendulum.predict.bench.text":
    "Zoom in on any part of the apparatus, drag to look around, or switch to the line drawing. 100% shows the whole bench again.",
  "tour.simple-pendulum.build.shelf.title": "Pick from the shelf",
  "tour.simple-pendulum.build.shelf.text":
    "Choose only what this practical needs. Some things on the shelf are not needed; pick one and the coach says why.",
  "tour.simple-pendulum.build.tray.title": "Place each part",
  "tour.simple-pendulum.build.tray.text":
    "Take a part from the tray, then choose where it goes on the bench. On Auto the right place is marked.",
  "tour.simple-pendulum.build.zoom.title": "Zoom in for small parts",
  "tour.simple-pendulum.build.zoom.text":
    "Zoom in to see the cork and the clamp's jaws while you place them; 100% shows the whole bench.",
  "tour.simple-pendulum.check.checks.title": "Check the set-up",
  "tour.simple-pendulum.check.checks.text":
    "Each line is something that spoils the result if it is wrong. Put right anything not ticked before you measure.",
  "tour.simple-pendulum.measure.drill.title": "Practise first",
  "tour.simple-pendulum.measure.drill.text":
    "A short drill on reading the stopwatch before your first timing. It comes once.",
  "tour.simple-pendulum.measure.next.title": "Your next reading",
  "tour.simple-pendulum.measure.next.text":
    "The coach names the length to set next and how many timings are left at it.",
  "tour.simple-pendulum.measure.length.title": "Set the length",
  "tour.simple-pendulum.measure.length.text":
    "Type a length or use the buttons and arrow keys; it snaps to the metre rule's least count. Keep the pull aside small.",
  "tour.simple-pendulum.measure.timing.title": "Time the swings",
  "tour.simple-pendulum.measure.timing.text":
    "Start the stopwatch as the bob passes the mark, count each time it passes, and stop on the last swing. S starts and stops; Space counts a pass.",
  "tour.simple-pendulum.measure.readout.title": "The stopwatch",
  "tour.simple-pendulum.measure.readout.text":
    "It reads finer than your reaction time. Timing many swings makes your reaction time small beside the total.",
  "tour.simple-pendulum.tabulate.table.title": "Build your table",
  "tour.simple-pendulum.tabulate.table.text":
    "Choose the columns and their units, then fill a row for each length. On Auto the coach can fill it from your readings and marks anything to fix.",
  "tour.simple-pendulum.plot.graph.title": "Plot the graph",
  "tour.simple-pendulum.plot.graph.text":
    "Choose the quantity and scale for each axis, plot each point, then draw the line of best fit.",
  "tour.simple-pendulum.analyse.analyse.title": "Find g from the slope",
  "tour.simple-pendulum.analyse.analyse.text":
    "Take two points far apart on your line, work out its slope, and use it to find g, with its unit.",
  "tour.simple-pendulum.conclude.coach.title": "Your conclusion",
  "tour.simple-pendulum.conclude.coach.text":
    "Your conclusion, precautions and sources of error are written into the report from what you did. Read them there, and change any you would put differently.",
  "tour.simple-pendulum.report.report.title": "Your report",
  "tour.simple-pendulum.report.report.text":
    "Open the report: it is written from this attempt in the WASSCE format. Edit any section, then download it as PDF or Word.",
} as const;
