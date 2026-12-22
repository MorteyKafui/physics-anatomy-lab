/**
 * English (en-GB) messages for the Your notes step (design/mockups/redesign/lab.html, step 7,
 * ADR 0059). Registered by importing "@pa/i18n/notes", so the lab's first download does not carry
 * them. Every number is worked out from the student's own readings and filled in.
 */
export const enGBNotes = {
  "notes.title": "Your notes",
  "notes.lead":
    "Your own readings, read back to you: what went well, what cost you accuracy, and what is worth taking again.",
  "notes.numbers": "Every number in these notes is worked out from your readings.",
  "notes.sheet": "What your work shows",
  "notes.write": "Write the report",
  "notes.back": "Go back to {step}",

  "notes.result.title": "Your value of {symbols}",
  "notes.result.titles": "Your values of {symbols}",
  "notes.result.line":
    "The spread of your points about the line makes it {quoted}. The closer your points lie to one line, the smaller the ±.",
  "notes.result.lines":
    "The spread of your points about the line makes them {quoted}. The closer your points lie to one line, the smaller the ±.",
  "notes.result.readings": "The ± in each of your readings makes it {quoted}.",
  "notes.result.few":
    "A line through two points misses neither, however good the readings were. With three or more, these notes can say how sure of it you are.",
  "notes.result.plain": "Give it with its unit when you quote it.",
  "notes.result.accepted": "The accepted value here is {accepted}. Yours is {off}% away.",
  "notes.result.named": "That is closest to {name}, which has {accepted}. Yours is {off}% away.",
  "notes.result.inside":
    "Your readings allow about {allowed}%, so this is as close as they can be expected to bring you.",
  "notes.result.outside":
    "Your readings allow about {allowed}%, so something else moved it too. The notes below say what to look at.",
  "notes.result.same":
    "Your readings allow about {allowed}%, so something moved every reading the same way. That can hide on a graph: look at how you took them, from where you started to where you stopped.",
  "notes.result.run":
    "Your readings allow about {allowed}%, so something more than reading the scales moved it. Doing it again shows whether it was this run.",
  "notes.result.none.title": "No result yet",
  "notes.result.otherGraph":
    "The question asks for a different graph, so this one cannot give the answer. Change what is plotted, and the result follows.",
  "notes.result.unfinished":
    "The result comes from your line and your calculation. Finish them, and it is written here.",

  "notes.swings.title": "Timing {n} swings protected you",
  "notes.swings.text":
    "If your thumb was {slip} s late at l = {l} m, that is {share}% of your {t} s. Timing one swing, the same slip would have been {one}%.",
  "notes.spread.title": "Spreading your readings out protected you",
  "notes.spread.text":
    "One cross put a small square too high would change your slope by at most {p}%. The same readings in half the space would have made it {double}%.",
  "notes.close.title": "Your readings are close together",
  "notes.close.text":
    "One cross put a small square too high would change your slope by {p}%. Readings further apart would bring that down.",
  "notes.rise.title": "A large rise in temperature protected you",
  "notes.rise.text":
    "The water warmed by {rise} °C. Your two temperatures are good to ± {u} °C between them, which is {p}% of that. Had it warmed by half as much, it would have been {double}%.",
  "notes.not": "not {value}",

  "notes.certain.title": "{symbol} was your least certain reading",
  "notes.certain.reading":
    "At {text} it is good to ± {u}, which is {p}% of it. The same ± matters less in a larger reading.",
  "notes.certain.mean":
    "Your repeats make it {quoted}: the ± is {p}% of it. The closer your repeats agree, the smaller the ±.",
  "notes.certain.of": "{p}% of {text}",

  "notes.again.title": "One reading is worth taking again",
  "notes.again.high": "At {setting} the cross is {n} above the best line through your points.",
  "notes.again.low": "At {setting} the cross is {n} below the best line through your points.",
  "notes.again.more": "That is more than careful reading gives.",
  "notes.again.allowed": "Your readings allow {allowed}, so something slipped there.",
  "notes.again.do": "Take it again",
  "notes.again.then":
    "Take it again, press Fill in my readings in your table, then move its cross on your graph.",
  "notes.fine.title": "Every point sits close to your line",
  "notes.fine.near":
    "The furthest is at {setting}, less than one small square away. Nothing needs taking again, but you can.",
  "notes.fine.allowed":
    "The furthest is at {setting}, {n} away. Your readings allow {allowed}, so nothing needs taking again, but you can.",
  "notes.more.title": "More readings would tell you more",
  "notes.more.text":
    "You have {n}. With three or more, one that is out of line shows itself. Five or more is what an examiner looks for.",
  "notes.more.do": "Take more readings",
  "notes.twice.title": "One run gives one value of {symbol}",
  "notes.twice.text":
    "Do it again and see how close the second value comes. That tells you more than any single reading can.",
  "notes.twice.do": "Do it again",
  "notes.square.one": "1 small square",
  "notes.square.many": "{n} small squares",
  "notes.off": "{n} off the line",

  "notes.right.title": "What you put right on the way",
  "notes.right.text": "The lab pointed these out, and they are not in your result:",

  "notes.own.title": "In your own words",
  "notes.own.text": "Change this as you like. It becomes the conclusion of your report.",
  "notes.own.label": "Your conclusion",
  "notes.own.empty": "What did you find, and how sure of it are you?",
  "notes.own.reset": "Use the lab’s sentence",
  "notes.own.saved": "Saved in your report.",

  "notes.exam.title": "Nothing is said about your work yet",
  "notes.exam.text":
    "Hand in when you are ready. Your script is then marked, with what each mark was for.",
} as const;
