// Registers the messages of the converging lens pages (reports, print sheets, exams, model
// checks), with the lab's own. Imported by those pages only.
import "./converging-lens";
import { enGBConvergingLensPages } from "./en-GB-converging-lens-pages";
import { addMessages } from "./index";

addMessages(enGBConvergingLensPages);

export { enGBConvergingLensPages };
