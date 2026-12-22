/**
 * English (en-GB) messages for the graph and the table when they take the stage
 * (design/mockups/redesign/lab.html, steps 4 and 5, ADR 0058). Registered by importing
 * "@pa/i18n/desk" in their panels, so the lab's first download does not carry them.
 */
export const enGBDesk = {
  "graph.task.point": "Point {n} of {of}. Go along to {x}, then up to {y}. Put a cross there.",
  "graph.task.line":
    "Drag the two ends of the line until it runs through the middle of your crosses.",
  "graph.task.good": "Your line is balanced, with points close to it on both sides.",
  "graph.task.triangle": "The triangle on it gives the slope.",
  "graph.task.curve":
    "Every reading is plotted. This graph is a curve, so there is no straight line to draw.",
  "graph.right": "Right.",
  "graph.allRight": "All {n} are right.",
  "graph.miss": "Not quite: {how}. Count again from the nearest thick line.",
  "graph.miss.half": "half a small square",
  "graph.miss.one": "1 small square",
  "graph.miss.many": "{n} small squares",
  "graph.miss.right": "{n} too far right",
  "graph.miss.left": "{n} too far left",
  "graph.miss.high": "{n} too high",
  "graph.miss.low": "{n} too low",
  "graph.miss.and": "{a} and {b}",
  "graph.lean.left.high": "The left end is too high.",
  "graph.lean.left.low": "The left end is too low.",
  "graph.lean.right.high": "The right end is too high.",
  "graph.lean.right.low": "The right end is too low.",
  "graph.show": "Show me where",
  "graph.hide": "Hide the guide lines",
  "graph.forMe": "Draw it for me",
  "graph.byLab":
    "The lab drew part of this graph because you asked. Rub it out to draw it yourself.",
  "graph.square": "Each small square is {x} across and {y} up.",
  "graph.paper": "Your paper",
  "graph.turn": "Turn the paper",
  "graph.magnifier": "Magnifier",
  "graph.end.left": "Left end of the line",
  "graph.end.right": "Right end of the line",
  "graph.end.at": "{y} at {x}",
  "graph.keys":
    "Keys: arrows move the cross by half a small square (with Shift, by 1 cm), and Enter puts it down. Tab reaches the ends of the line, and arrows move them.",

  "lab.table.template.temperatures": "Both temperatures",
  "table.layout.standard": "The table a WASSCE marker expects.",
  "table.layout.single": "One reading at each setting: the shortest table that works.",
  "table.layout.two-repeats": "Two readings at each setting, and their mean.",
  "table.layout.three-repeats": "More repeats, for a steadier mean.",
  "table.layout.temperatures": "The start and the highest temperature, with the rise worked out.",
  "table.layout.own": "Starts empty: you add every column.",
  "table.undo": "Undo",
  "table.empty.title": "An empty page",
  "table.empty.text":
    "Add columns with the buttons above, in any order. Or start with what you measured, and your readings fill in.",
  "table.empty.start": "Start with my readings",
  "table.new.reading": "Add a column",
  "table.new.derived": "Add a formula",
  "table.new.notes": "Add notes",
  "table.notesHeading": "Heading",
  "table.keys": "Put into the formula",
  "table.trial": "Row {row} gives {value}.",
  "table.trial.none": "It fills in once the other columns have numbers.",
  "table.trial.noUnit":
    "The lab cannot name what this gives, so it cannot fill the column in. Choose a quantity and unit if you know them.",
  "table.headingWillRead": "The heading will read {heading}.",
  "table.repeatBeside": "Add a repeat beside it",
  "table.ready": "Your table is ready to plot.",
  "table.workOut": "Work out the formula columns",
  "table.workOut.does": "Turn this off to do the sums yourself. Your answers are still checked.",
  "table.how":
    "Press a heading to rename it, change its unit or formula, move it or delete it. In a cell, Enter goes down a row, and adds one at the end.",
} as const;
