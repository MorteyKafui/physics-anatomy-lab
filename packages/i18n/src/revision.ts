// Registers the revision sheet's messages, and Fix the experiment's (its causes and fixes).
// Imported by the sheets pages only.
import "./fix";
import { enGBRevision } from "./en-GB-revision";
import { addMessages } from "./index";

addMessages(enGBRevision);

export { enGBRevision };
