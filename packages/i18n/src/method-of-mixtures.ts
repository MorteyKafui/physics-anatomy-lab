// Registers the method of mixtures (water) messages and those both mixtures labs share. Imported by
// the water lab and the mixtures pages.
import { enGBMethodOfMixtures } from "./en-GB-method-of-mixtures";
import { enGBMixturesShared } from "./en-GB-mixtures-shared";
import { addMessages } from "./index";

addMessages(enGBMixturesShared);
addMessages(enGBMethodOfMixtures);

export { enGBMethodOfMixtures, enGBMixturesShared };
