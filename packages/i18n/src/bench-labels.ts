// Registers the messages for right and wrong on the bench, Tricky steps and step times. Imported
// by the lab's labels only, which load after the bench.
import { enGBBenchLabels } from "./en-GB-bench-labels";
import { addMessages } from "./index";

addMessages(enGBBenchLabels);

export { enGBBenchLabels };
