// Registers the messages of the method of mixtures pages (reports, print sheets, exams, model
// checks), with the lab's own. Imported by those pages only.
import "./method-of-mixtures";
import "./method-of-mixtures-solid";
import "./method-of-mixtures-later";
import "./method-of-mixtures-solid-later";
import { enGBMethodOfMixturesPages } from "./en-GB-method-of-mixtures-pages";
import { addMessages } from "./index";

addMessages(enGBMethodOfMixturesPages);

export { enGBMethodOfMixturesPages };
