// @pa/analysis: units, significant figures, line fits, Student's t, the outlier test, the rule
// runner and the table checks. Graph and calculation checks come with the graph sheet. Harvested
// from Physics Bench (docs/planning/harvest-review.md).
export { findUnit, fromSI, suspectedUnitSlip, toSI, UNITS } from "./units";
export type { QuantityKind, UnitDef } from "./units";
export { decimalsForResolution, formatSigFigs, parseFigure, toSigFigs } from "./sigfigs";
export type { ParsedFigure } from "./sigfigs";
export {
  fitLine,
  fitThroughOrigin,
  interceptSum,
  mean,
  percentDifference,
  residuals,
  xIntercept,
} from "./fit";
export type { LineFit, Point } from "./fit";
export { incompleteBeta, logGamma, studentTCdf, studentTQuantile } from "./student-t";
export { deletedResiduals, findOutlier, outlierCriticalValue } from "./outliers";
export type { DeletedResidual } from "./outliers";
export {
  combineSpreads,
  leastCountSpread,
  modelCheck,
  MODEL_CHECK_FACTOR,
  MODEL_CHECK_MIN_POINTS,
} from "./model-check";
export type { ModelCheck, ModelCheckInput } from "./model-check";
export { runRules } from "./findings";
export type { Finding, Rule, Severity, Skill } from "./findings";
export { leastCountInColumnUnit, parseCell, parseTable } from "./table";
export type { ParsedCell, ParsedRow, ParsedTable, TableColumn, TableView } from "./table";
export {
  derivedArithmetic,
  headingUnits,
  inconsistentDecimals,
  meanDecimals,
  MIN_ROWS,
  narrowRange,
  precisionVsInstrument,
  readingToRepeat,
  TABLE_RULES,
  tooFewRows,
  unitSlip,
  unreadableCells,
} from "./table-rules";
export type { TableContext, TableRule } from "./table-rules";
export { evaluate, FUNCTIONS, parseFormula, renameSymbol } from "./expression";
export type { Expr, FormulaProblem, FunctionName, ParseResult } from "./expression";
export {
  addRepeat,
  changeColumn,
  checkFormula,
  deriveFor,
  expectedDecimals,
  fillDerived,
  formulaUnitFindings,
  heading,
  newColumnId,
  pointsFor,
  repeatsOf,
  subscript,
  toSIText,
  toTableView,
  unitOfFormula,
} from "./table-design";
export type { ColumnRole, DesignColumn, FormulaCheck, TableDesign, TableRow } from "./table-design";
export {
  acceptedScale,
  axisEnd,
  DIVISIONS,
  divisionsOf,
  fromMm,
  lineSlope,
  mmBetween,
  mmFromLine,
  ON_POINT_MM,
  onLineAt,
  lineToXAxis,
  lineToYAxis,
  onPaper,
  PLOT_TOLERANCE_MM,
  plotMiss,
  readingDecimals,
  referenceLine,
  scalesAround,
  SHEET,
  sheetSize,
  snapMm,
  suggestAxis,
  suggestTriangle,
  toMm,
} from "./graph";
export type { Axis, DrawnLine, PlottedPoint, Sheet, SlopeTriangle } from "./graph";
export {
  GRAPH_RULES,
  lineMissesMean,
  lineSlopeOff,
  lineUnbalanced,
  misplotted,
  offTheSheet,
  pointsMissing,
  scaleTooSmall,
  triangleOffLine,
  triangleOnPoint,
  triangleSmall,
  lineLean,
} from "./graph-rules";
export type { GraphContext, GraphRule } from "./graph-rules";
export {
  BASE_UNITS,
  calculate,
  checkAnswer,
  DIMENSIONLESS,
  dimensionless,
  formatDims,
  formatQuantity,
  parseUnit,
  sameDimension,
  UNIT_SYMBOLS,
  unitsOf,
} from "./quantity";
export type { AnswerCheck, CalcProblem, CalcResult, Dims, Quantity } from "./quantity";
export {
  checkQuote,
  derivative,
  percentUncertainty,
  quotedUncertainty,
  readingUncertainty,
  repeatsUncertainty,
  worstCase,
  worstLines,
} from "./uncertainty";
export type { BarPoint, QuoteCheck, ReadingStyle } from "./uncertainty";
export { largestPercentUncertainty, tableUncertainties } from "./table-uncertainty";
export {
  furthestPoint,
  leastCertain,
  slipInSlope,
  squareOf,
  type FurthestPoint,
  type LeastCertain,
} from "./notes";
