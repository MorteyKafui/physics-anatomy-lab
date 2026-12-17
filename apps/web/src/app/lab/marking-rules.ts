// The table and graph marking rules (about 12 KB compressed), in a chunk of their own: a lab
// loads them from Predict on and waits for them only from Tabulate (use-marking-rules.ts), so its
// first visit stays inside the lab's JavaScript budget.
export { formulaUnitFindings, GRAPH_RULES, TABLE_RULES } from "@pa/analysis";
