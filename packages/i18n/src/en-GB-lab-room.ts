/**
 * English (en-GB) messages for the lab's settings window and the experiment shelf (LabRoom
 * board). Registered by importing "@pa/i18n/lab-room" where they are opened, so the lab's first
 * download does not carry them.
 */
export const enGBLabRoom = {
  "lab.settings.about":
    "How the lab works with you: the help you get, the sound and what the bench shows.",
  "lab.settings.close": "Close the settings",
  "lab.settings.help": "How much help do you want?",
  "lab.settings.help.auto": "One instruction at a time, and checks as you go.",
  "lab.settings.help.check-my-work": "You work, then ask for a check.",
  "lab.settings.help.on-my-own": "Like the exam: no help until you ask.",
  "lab.settings.perSkill": "Different help for each skill",
  "lab.settings.sound": "Sound",
  "lab.settings.soundDoes": "The coach reads each step aloud, with the sounds of the bench.",
  "lab.settings.soundCount":
    "The coach reads each step aloud and counts the swings, with the number beside the bob.",
  "lab.settings.uncertaintiesDoes": "Adds ± to every reading and error bars to the graph.",
  "lab.settings.labelsDoes": "Letters each part, as an exam diagram does.",
  "lab.settings.lite": "Lite mode",
  "lab.settings.liteDoes":
    "For a slow phone or little data: plainer drawings and fewer downloads. The physics is the same.",
  "lab.settings.share": "Share this experiment",
  "lab.settings.shareDoes": "Copy its link, for a class or a friend.",
  "lab.shelf.title": "Choose an experiment",
  "lab.shelf.close": "Close the shelf",
  "lab.shelf.search": "Search experiments",
  "lab.shelf.topics": "Topic",
  "lab.shelf.all": "All",
  "lab.shelf.new": "Not started",
  "lab.shelf.done": "Finished",
  "lab.shelf.at": "Step {n} of {total} · {step}",
  "lab.shelf.none": "No experiment matches “{find}”.",
  "lab.shelf.examTitle": "Ready to test yourself?",
  "lab.shelf.exam": "Sit this experiment as an exam: one hour, no help, then a marked script.",
} as const;
