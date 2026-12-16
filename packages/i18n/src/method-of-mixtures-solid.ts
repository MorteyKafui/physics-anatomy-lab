// Registers the method of mixtures (hot solid) messages and those both mixtures labs share.
// Imported by the hot-solid lab and the mixtures pages.
import { enGBMethodOfMixturesSolid } from "./en-GB-method-of-mixtures-solid";
import { enGBMixturesShared } from "./en-GB-mixtures-shared";
import { addMessages } from "./index";

addMessages(enGBMixturesShared);
addMessages(enGBMethodOfMixturesSolid);

export { enGBMethodOfMixturesSolid };
