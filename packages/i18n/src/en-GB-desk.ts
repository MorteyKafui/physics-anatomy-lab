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
} as const;
