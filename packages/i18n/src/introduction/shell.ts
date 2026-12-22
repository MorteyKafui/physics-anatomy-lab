// The words every experiment's Introduction shares (LabRoom board). Loaded with the Introduction,
// not with the lab. Each experiment's own words are in the file named after it, beside this one.
import { addMessages } from "../index";

export const words = {
  "intro.part": "Part {n} of {of}",
  "intro.back": "Back",
  "intro.next": "Next",
  "intro.start": "Start building",
  "intro.matters": "Why it matters",
  "intro.know": "What you need to know first",
  "intro.stage": "The bench",
  "intro.reset": "Start this again",
  "intro.parts.title": "What is on your bench",
  "intro.parts.text": "Choose a part and it lights up on the bench. You can tap it there too.",
  "intro.parts.list": "Parts",
  "intro.parts.for": "What it is for",
  "intro.parts.handle": "How to handle it",
  "intro.parts.least": "Smallest thing it can read",
  "intro.parts.look": "How it looks",
  "intro.parts.real": "Whole",
  "intro.parts.apart": "Taken apart",
  "intro.parts.diagram": "How an exam diagram draws it",
  "intro.parts.benchAlt": "The bench, set up. {part} is lit.",
  "intro.plan.title": "What you will do",
  "intro.plan.exam": "Done this before?",
  "intro.plan.examLink": "Sit it as an exam",
  "intro.plan.examText": "with the clock running and no help.",
  "intro.words": "Words you will meet",
  "intro.exam.text":
    "Everything you need is on the bench. Start building when you have read the question.",
} as const;

addMessages(words);
