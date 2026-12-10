// Registers the messages of the Ohm's law pages (report, print sheets, exam, model check), with
// the lab's own. Imported by those pages only.
import "./ohms-law";
import { enGBOhmsLawPages } from "./en-GB-ohms-law-pages";
import { addMessages } from "./index";

addMessages(enGBOhmsLawPages);

export { enGBOhmsLawPages };
