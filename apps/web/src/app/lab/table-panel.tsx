"use client";

import {
  addRepeat,
  changeColumn,
  checkFormula,
  decimalsForResolution,
  fillDerived,
  formulaUnitFindings,
  heading,
  newColumnId,
  parseFormula,
  repeatsOf,
  toSIText,
  unitOfFormula,
  UNITS,
  type ColumnRole,
  type DesignColumn,
  type QuantityKind,
  type TableDesign,
} from "@pa/analysis";
import { type TableCommand, type TableLayout, type TableState } from "@pa/engine";
import { hasMessage, t } from "@pa/i18n";
import "@pa/i18n/desk";
import { cn } from "@pa/ui";
import { Button } from "@pa/ui/components/button";
import { Tip } from "@pa/ui/components/tip";
import {
  CheckIcon,
  PlusIcon,
  SigmaIcon,
  Trash2Icon,
  TriangleAlertIcon,
  Undo2Icon,
  ChevronDownIcon,
} from "@pa/ui/icons";
import { useEffect, useRef, useState, type ReactNode } from "react";

import { finishing } from "../enter";
import { InGuide } from "./guide-slot";
import { hasEntries, newRowId, startTable, type Flags, type TableSpec } from "./table-builder";
import { showUncertainty } from "./uncertainty-format";
import { msg } from "./message";

function roleNote(design: TableDesign, c: DesignColumn): string {
  if (c.note) return c.note;
  switch (c.role) {
    case "repeat": {
      const group = design.columns.filter((x) => x.role === "repeat" && x.group === c.group);
      return msg("lab.table.role.repeat", { n: group.indexOf(c) + 1 });
    }
    case "mean":
      return msg("lab.table.role.mean", {
        list: repeatsOf(design, c)
          .map((r) => r.symbol)
          .join(", "),
      });
    case "derived": {
      const formula = (c.formula ?? "").replace(/\s/g, "");
      // "T² = T²" says nothing: say what it is worked out from instead.
      if (formula === c.symbol.replace(/\s/g, "")) {
        const known = design.columns.filter((x) => x.id !== c.id).map((x) => x.symbol);
        const parsed = parseFormula(c.formula ?? "", known);
        if (parsed.ok)
          return msg("lab.table.role.derivedFrom", { list: parsed.symbols.join(", ") });
      }
      return msg("lab.table.role.derived", { symbol: c.symbol, formula: c.formula ?? "" });
    }
    default:
      return msg(`lab.table.role.${c.role}`);
  }
}

const KINDS = Object.keys(UNITS) as QuantityKind[];
/** Put into a formula by a press, for a student who cannot find them on the keyboard. */
const FORMULA_KEYS = ["+", "−", "×", "÷", "²", "(", ")", "π", "√"] as const;

/** One column at a time, in the guide beside the table: added, changed, moved or deleted. */
function ColumnEditor({
  design,
  editing,
  startAs,
  onSave,
  onCancel,
  onDelete,
  onMove,
  onRepeat,
  instruments,
  defaultKind,
}: {
  design: TableDesign;
  instruments: TableSpec["instruments"];
  defaultKind: QuantityKind;
  editing: DesignColumn | undefined;
  startAs: ColumnRole;
  onSave: (c: DesignColumn) => void;
  onCancel: () => void;
  onDelete: (() => void) | undefined;
  onMove: ((by: -1 | 1) => void) | undefined;
  onRepeat: (() => void) | undefined;
}) {
  const [symbol, setSymbol] = useState(editing?.symbol ?? "");
  const [kind, setKind] = useState<QuantityKind>(
    editing?.kind ?? (startAs === "notes" ? "count" : defaultKind),
  );
  const [unit, setUnit] = useState(
    editing?.unit ?? (startAs === "derived" ? "" : UNITS[defaultKind][0]!.symbol),
  );
  const [role, setRole] = useState<ColumnRole>(editing?.role ?? startAs);
  const [formula, setFormula] = useState(editing?.formula ?? "");
  /** A formula's unit is worked out for the student until they choose one. */
  const [unitChosen, setUnitChosen] = useState(editing !== undefined);
  const box = useRef<HTMLInputElement>(null);
  const fixedRole = editing?.role === "repeat" || editing?.role === "mean";

  const others = design.columns.filter((c) => c.id !== editing?.id);
  const base: DesignColumn = {
    id: editing?.id ?? newColumnId(design, symbol || "c"),
    symbol: symbol.trim(),
    kind: role === "notes" ? "count" : kind,
    unit: role === "notes" ? "" : unit,
    role,
    ...(editing?.group ? { group: editing.group } : {}),
    ...(role === "derived" ? { formula: formula.trim() } : {}),
    ...((role === "given" || role === "measured" || role === "repeat") && instruments[kind]
      ? { leastCount: instruments[kind]! }
      : {}),
  };
  const found =
    role === "derived" && !unitChosen
      ? unitOfFormula({ columns: [...others, base] }, base)
      : undefined;
  const draft: DesignColumn = found ? { ...base, ...found } : base;

  const problem = !draft.symbol
    ? t("lab.column.symbolMissing")
    : others.some((c) => c.symbol === draft.symbol)
      ? t("lab.column.symbolTaken", { symbol: draft.symbol })
      : role === "derived"
        ? (() => {
            const check = checkFormula({ columns: [...others, draft] }, draft);
            return check.ok
              ? undefined
              : msg(`table.formula.${check.problem}`, { near: check.near ?? "" });
          })()
        : undefined;

  // The dimension check, as the student writes the formula: a warning, not a block.
  const unitsWarning =
    role === "derived"
      ? formulaUnitFindings({ columns: [...others, draft] }).find((f) => f.column === draft.id)
      : undefined;
  // What the formula gives for the first row that has its numbers.
  const trial =
    role === "derived" && !problem
      ? (() => {
          const { rows } = fillDerived({ columns: [...others, draft], rows: design.rows });
          const i = rows.findIndex((r) => (r.cells[draft.id] ?? "") !== "");
          // A unit the lab has no name for cannot be worked out: it would not know what to write.
          if (i < 0 && draft.unit === "" && draft.kind !== "count") return t("table.trial.noUnit");
          return i < 0
            ? t("table.trial.none")
            : t("table.trial", {
                row: i + 1,
                value: `${rows[i]!.cells[draft.id]} ${draft.unit}`.trim(),
              });
        })()
      : undefined;
  const say = problem
    ? { text: problem, kind: "todo" }
    : unitsWarning
      ? { text: msg(`${unitsWarning.key}.title`, unitsWarning.params), kind: "warn" }
      : trial === t("table.trial.noUnit") || trial === t("table.trial.none")
        ? { text: trial, kind: "todo" }
        : { text: trial ?? t("table.headingWillRead", { heading: heading(draft) }), kind: "ok" };

  const put = (text: string) => {
    const el = box.current;
    const from = el?.selectionStart ?? formula.length;
    const to = el?.selectionEnd ?? from;
    const what = text === "√" ? "sqrt(" : text;
    setFormula(formula.slice(0, from) + what + formula.slice(to));
    // Back in the box, just after what was put in.
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(from + what.length, from + what.length);
    });
  };

  const field = "h-11 w-full border border-input bg-background px-2.5 text-base text-foreground";
  const label = "flex flex-col gap-1.5 text-sm text-soft";
  return (
    <form
      aria-label={editing ? t("lab.column.edit") : t("lab.column.new")}
      className="flex flex-col gap-3.5"
      autoComplete="off"
      onSubmit={(e) => {
        e.preventDefault();
        if (!problem) onSave(draft);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") onCancel();
      }}
    >
      <h3 className="font-display text-xl font-bold">
        {editing
          ? t("lab.column.edit")
          : role === "derived"
            ? t("table.new.derived")
            : role === "notes"
              ? t("table.new.notes")
              : t("table.new.reading")}
      </h3>
      <label className={label}>
        {role === "notes" ? t("table.notesHeading") : t("lab.column.symbol")}
        <input
          className={cn(field, role !== "notes" && "font-mono")}
          value={symbol}
          autoFocus
          maxLength={20}
          placeholder={role === "derived" ? "T²" : role === "notes" ? "" : "t"}
          onChange={(e) => setSymbol(e.target.value)}
        />
      </label>
      {!fixedRole && (
        <label className={label}>
          {t("lab.column.role")}
          <select
            className={field}
            value={role}
            onChange={(e) => setRole(e.target.value as ColumnRole)}
          >
            <option value="given">{t("lab.column.roleGiven")}</option>
            <option value="measured">{t("lab.column.roleMeasured")}</option>
            <option value="derived">{t("lab.column.roleDerived")}</option>
            <option value="notes">{t("lab.column.roleNotes")}</option>
          </select>
        </label>
      )}
      {role === "derived" && (
        <div className="flex flex-col gap-2">
          <label className={label}>
            {t("lab.column.formula")}
            <input
              ref={box}
              className={cn(field, "font-mono")}
              value={formula}
              maxLength={120}
              placeholder="t / 20"
              spellCheck={false}
              aria-describedby="formula-hint"
              onChange={(e) => setFormula(e.target.value)}
            />
          </label>
          <span id="formula-hint" className="text-xs text-muted-foreground">
            {t("lab.column.formulaHint")}
          </span>
          <div role="group" aria-label={t("table.keys")} className="flex flex-wrap gap-1">
            {[
              ...others.filter((c) => c.role !== "notes").map((c) => c.symbol),
              ...FORMULA_KEYS,
            ].map((k, i) => (
              <button
                key={`${k}-${i}`}
                type="button"
                className={cn(
                  "min-h-10 min-w-10 border bg-background px-2 font-mono text-base hover:bg-raised focus-visible:outline-2 focus-visible:outline-ring",
                  (FORMULA_KEYS as readonly string[]).includes(k)
                    ? "border-border"
                    : "border-primary",
                )}
                onClick={() => put(k)}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
      )}
      {role !== "notes" && (
        <div className="grid grid-cols-[1fr_8rem] gap-2.5">
          <label className={label}>
            {t("lab.column.quantity")}
            <select
              className={field}
              value={draft.kind}
              disabled={fixedRole}
              onChange={(e) => {
                const k = e.target.value as QuantityKind;
                setKind(k);
                setUnit(UNITS[k][0]!.symbol);
                setUnitChosen(true);
              }}
            >
              {KINDS.filter((k) => k !== "count" || role === "derived" || kind === "count").map(
                (k) => (
                  <option key={k} value={k}>
                    {msg(`quantity.${k}`)}
                  </option>
                ),
              )}
            </select>
          </label>
          <label className={label}>
            {t("lab.column.unit")}
            <select
              className={cn(field, "font-mono")}
              value={draft.unit}
              onChange={(e) => {
                setKind(draft.kind);
                setUnit(e.target.value);
                setUnitChosen(true);
              }}
            >
              {UNITS[draft.kind]
                .filter((u) => u.symbol !== "")
                .map((u) => (
                  <option key={u.symbol} value={u.symbol}>
                    {u.symbol}
                  </option>
                ))}
              <option value="">{t("lab.column.noUnit")}</option>
            </select>
            <span className="min-h-4 font-mono text-xs">
              {toSIText(draft.kind, draft.unit) ?? ""}
            </span>
          </label>
        </div>
      )}
      <p
        role="status"
        data-column-says={say.kind}
        className={cn(
          "m-0 border px-3.5 py-2.5 text-sm",
          say.kind === "ok"
            ? "border-ok"
            : say.kind === "warn"
              ? "border-warn bg-warn-wash text-warn"
              : "border-border",
        )}
      >
        {say.text}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={problem !== undefined}>
          {t("lab.column.save")}
        </Button>
        <Button type="button" variant="outline" onClick={onCancel}>
          {t("lab.column.cancel")}
        </Button>
      </div>
      {editing && (
        <div className="flex flex-wrap gap-2 border-t border-border pt-3.5">
          {onMove && (
            <>
              <Button type="button" variant="outline" size="sm" onClick={() => onMove(-1)}>
                {t("lab.column.left")}
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => onMove(1)}>
                {t("lab.column.right")}
              </Button>
            </>
          )}
          {onRepeat && (
            <Button type="button" variant="outline" size="sm" onClick={onRepeat}>
              <PlusIcon aria-hidden />
              {t("table.repeatBeside")}
            </Button>
          )}
          {onDelete && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-danger"
              onClick={onDelete}
            >
              <Trash2Icon aria-hidden />
              {t("lab.column.delete")}
            </Button>
          )}
        </div>
      )}
    </form>
  );
}

/** The commands that turn one table into another with the same rows: its columns, then its cells. */
function changes(from: TableDesign, to: TableDesign): TableCommand[] {
  const kept = new Set(to.columns.map((c) => c.id));
  return [
    { type: "set-columns", columns: to.columns },
    ...to.rows.flatMap((row) => {
      const was = from.rows.find((r) => r.id === row.id)?.cells ?? {};
      return to.columns
        .filter((c) => (row.cells[c.id] ?? "") !== (kept.has(c.id) ? (was[c.id] ?? "") : ""))
        .map((c) => ({
          type: "set-cell" as const,
          row: row.id,
          column: c.id,
          value: row.cells[c.id] ?? "",
        }));
    }),
  ];
}

/**
 * Step 4, Tabulate (redesign board): the results table fills the stage, a sheet of paper. It starts from
 * a layout, or from nothing, and the student can add any column, write any formula and change any
 * heading; every change can be undone. One column at a time is worked on in the guide beside it.
 */
export function TableBuilder({
  table,
  shown,
  assist,
  marks,
  flags,
  spec,
  onRun,
  onFillReadings,
  onWorkOut,
  onCommit,
  below,
  uncertainties,
}: {
  table: TableState;
  /** The table with worked-out cells filled in when the help level fills them. */
  shown: TableDesign;
  /** Whether worked-out cells are filled in for the student (Auto). */
  assist: boolean;
  /** Whether to tick and flag cells as the student goes (Auto and Check my work). */
  marks: boolean;
  flags: Flags;
  spec: TableSpec;
  onRun: (commands: TableCommand[]) => Promise<void>;
  /** Copies the readings from Measure into the table; not in an exam. */
  onFillReadings: (() => void | Promise<void>) | undefined;
  /** Has the lab work out the mean and formula columns, or leaves them to the student. */
  onWorkOut: ((on: boolean) => void) | undefined;
  onCommit: () => void;
  /** The coach's cards, at the top of the guide's part. */
  below: ReactNode;
  /**
   * The uncertainty layer: each row's uncertainties by column, in the column's unit
   * (docs/content/uncertainty-brief.md, decision 4). A reading's is shown under its heading, a
   * worked value's beside it.
   */
  uncertainties?: ReadonlyMap<string, Readonly<Record<string, number>>> | undefined;
}) {
  const [editor, setEditor] = useState<{ id?: string; role: ColumnRole }>();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  /** The table before each change made here, for Undo. */
  const [past, setPast] = useState<readonly TableState[]>([]);
  const editing = table.columns.find((c) => c.id === editor?.id);
  const paper = useRef<HTMLElement>(null);
  // Where the keyboard goes once the editor closes or a row goes: a place in the table as it is
  // then, so it is looked for after the change has been drawn. The first one found is taken.
  const goBack = useRef<readonly string[]>(undefined);
  useEffect(() => {
    if (!goBack.current) return;
    for (const place of goBack.current) {
      const el = paper.current?.querySelector<HTMLElement>(place);
      if (!el) continue;
      el.focus();
      break;
    }
    goBack.current = undefined;
  }, [editor, table.rows]);
  const closeEditor = (column?: string) => {
    goBack.current = [
      ...(column ? [`th[data-column="${column}"] button`] : []),
      `[data-add="${editor?.role ?? "measured"}"]`,
      '[data-add="measured"]',
    ];
    setEditor(undefined);
  };

  const keep = () => setPast((p) => [...p.slice(-39), table]);
  const change = (commands: TableCommand[]) => {
    keep();
    return onRun(commands);
  };
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast(past.slice(0, -1));
    setEditor(undefined);
    setDrafts({});
    void onRun([{ type: "restore", table: last }]);
  };
  const fill = async () => {
    keep();
    await onFillReadings?.();
  };

  const save = (c: DesignColumn) => {
    void change(
      table.columns.some((x) => x.id === c.id)
        ? changes(table, changeColumn(table, c))
        : [{ type: "set-columns", columns: [...table.columns, c] }],
    ).then(() =>
      // A new column has its heading once it is saved.
      requestAnimationFrame(() => {
        if (
          document.activeElement === document.body ||
          paper.current?.contains(document.activeElement)
        )
          paper.current?.querySelector<HTMLElement>(`th[data-column="${c.id}"] button`)?.focus();
      }),
    );
    closeEditor(c.id);
  };
  const move = (id: string, by: -1 | 1) => {
    const at = table.columns.findIndex((c) => c.id === id);
    const to = at + by;
    if (at < 0 || to < 0 || to >= table.columns.length) return;
    const columns = [...table.columns];
    [columns[at], columns[to]] = [columns[to]!, columns[at]!];
    void change([{ type: "set-columns", columns }]);
  };
  const start = async (layout: TableLayout, template?: string) => {
    setEditor(undefined);
    await change(startTable(table, layout, template, spec));
    // Led by the lab, the readings go straight into a ready-made table.
    if (assist && layout !== "own" && spec.readingsSummary !== undefined) await onFillReadings?.();
  };
  /** An empty table started from what was measured, with nothing worked out yet. */
  const startWithReadings = async () => {
    const single = spec.templates.single ?? spec.standard;
    await change([
      {
        type: "set-columns",
        columns: single.filter((c) => c.role === "given" || c.role === "measured"),
      },
    ]);
    await onFillReadings?.();
  };

  const commitCell = (row: string, column: string) => {
    const key = `${row}:${column}`;
    const value = drafts[key];
    if (value === undefined) return;
    setDrafts((d) => {
      const rest = { ...d };
      delete rest[key];
      return rest;
    });
    if (value.trim() === (table.rows.find((r) => r.id === row)?.cells[column] ?? "")) return;
    void change([{ type: "set-cell", row, column, value: value.trim() }]).then(onCommit);
  };
  const focusCell = (row: string | undefined, column: string) => {
    const el = paper.current?.querySelector<HTMLInputElement>(`[data-cell="${row}:${column}"]`);
    el?.focus();
    el?.select();
    return el;
  };
  // Enter on the last row adds one: the same column of the new row is ready to write in.
  const goTo = useRef<string>(undefined);
  useEffect(() => {
    if (!goTo.current) return;
    if (focusCell(table.rows.at(-1)?.id, goTo.current)) goTo.current = undefined;
  }, [table.rows]);

  // The ready-made tables, each once: the standard one is also among the experiment's layouts.
  const layouts = [
    { key: "standard", layout: "standard" as const, template: undefined },
    ...Object.entries(spec.templates)
      .filter(([, columns]) => columns !== spec.standard)
      .map(([key]) => ({ key, layout: "template" as const, template: key })),
    { key: "own", layout: "own" as const, template: undefined },
  ];
  const layoutName = (l: (typeof layouts)[number]) =>
    msg(l.template ? `lab.table.template.${l.template}` : `lab.table.layout.${l.layout}`);
  const problem = [...flags.column.values(), ...flags.cell.values(), ...flags.row.values()][0];
  const rowOf = (rows?: readonly string[]) => {
    const i = table.rows.findIndex((r) => r.id === rows?.[0]);
    return i < 0 ? "" : i + 1;
  };

  return (
    <section
      ref={paper}
      aria-label={t("lab.table.label")}
      data-theme="site"
      className="relative flex min-h-0 w-full min-w-0 flex-1 flex-col gap-4 bg-background p-4 text-foreground md:overflow-y-auto md:p-6"
    >
      <div className="flex flex-wrap items-center gap-2">
        <div role="group" aria-label={t("lab.table.layout")} className="flex flex-wrap gap-y-2">
          {layouts.map((l, i) => {
            const on =
              l.layout === "template"
                ? table.layout === "template" && table.template === l.template
                : table.layout === l.layout;
            const does = `table.layout.${l.key}`;
            const button = (
              <button
                type="button"
                aria-pressed={on}
                className={cn(
                  "min-h-11 border border-input px-3.5 text-sm font-medium focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-ring",
                  i > 0 && "-ml-px",
                  on ? "bg-foreground text-background" : "hover:bg-raised",
                )}
                onClick={() => void start(l.layout, l.template)}
              >
                {layoutName(l)}
              </button>
            );
            return (
              <Tip
                key={l.key}
                name={layoutName(l)}
                {...(hasMessage(does) ? { does: msg(does) } : {})}
              >
                {button}
              </Tip>
            );
          })}
        </div>
        {onFillReadings && spec.readingsSummary !== undefined && table.columns.length > 0 && (
          <Button variant="link" className="px-1" onClick={() => void fill()}>
            {t("lab.table.fillReadings")}
          </Button>
        )}
        <span className="flex-1" />
        {table.layout && (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              data-add="measured"
              onClick={() => setEditor({ role: "measured" })}
            >
              <PlusIcon aria-hidden />
              {t("lab.table.addColumn")}
            </Button>
            <Button
              variant="outline"
              data-add="derived"
              onClick={() => setEditor({ role: "derived" })}
            >
              <SigmaIcon aria-hidden />
              {t("lab.table.addFormula")}
            </Button>
            <Button variant="outline" data-add="notes" onClick={() => setEditor({ role: "notes" })}>
              <PlusIcon aria-hidden />
              {t("lab.table.addNotes")}
            </Button>
            <Button variant="outline" disabled={!past.length} onClick={undo}>
              <Undo2Icon aria-hidden />
              {t("table.undo")}
            </Button>
          </div>
        )}
      </div>

      {!table.layout ? (
        <p className="border border-dashed border-input p-6 text-soft">{t("lab.table.start")}</p>
      ) : table.columns.length === 0 ? (
        <div className="flex flex-col items-start gap-3 border border-dashed border-input p-6 md:p-10">
          <h3 className="font-display text-2xl font-bold">{t("table.empty.title")}</h3>
          <p className="max-w-[34em] text-soft">{t("table.empty.text")}</p>
          <Button variant="outline" onClick={() => void startWithReadings()}>
            {t("table.empty.start")}
          </Button>
        </div>
      ) : (
        <div>
          <div data-print className="relative overflow-x-auto border border-border bg-surface">
            <table
              aria-label={t("lab.table.label")}
              className="w-full border-collapse font-mono text-base tabular-nums md:text-lg"
            >
              <thead>
                <tr>
                  {table.columns.map((c) => {
                    const flag = flags.column.get(c.id);
                    return (
                      <th
                        key={c.id}
                        scope="col"
                        data-column={c.id}
                        className={cn(
                          "min-w-28 border-b border-l border-border p-0 text-left align-top font-normal first:border-l-0",
                          flag && "bg-warn-wash outline -outline-offset-1 outline-warn",
                          editor?.id === c.id && !flag && "bg-raised",
                        )}
                      >
                        <button
                          type="button"
                          aria-pressed={editor?.id === c.id}
                          className="flex min-h-16 w-full flex-col px-3 py-2.5 text-left hover:bg-raised focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                          onClick={() => setEditor({ id: c.id, role: c.role })}
                        >
                          <span className="font-semibold whitespace-nowrap">{heading(c)}</span>{" "}
                          <span
                            className={cn(
                              "font-sans text-xs",
                              flag ? "text-warn" : "text-muted-foreground",
                            )}
                          >
                            {flag
                              ? msg(`${flag.key}.title`, { ...flag.params, row: "" })
                              : roleNote(table, c)}
                          </span>
                          {uncertainties && (
                            <span
                              className="font-sans text-xs text-muted-foreground"
                              data-uncertainty={c.id}
                            >
                              {columnUncertainty(c, uncertainties)}
                            </span>
                          )}
                          {toSIText(c.kind, c.unit) && (
                            <span className="font-sans text-xs text-muted-foreground">
                              {toSIText(c.kind, c.unit)}
                            </span>
                          )}
                          <span className="sr-only">, {t("lab.table.editColumn")}</span>
                        </button>
                      </th>
                    );
                  })}
                  <th scope="col" className="w-12 border-b border-border">
                    <span className="sr-only">{t("lab.table.removeRow", { row: "" })}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.rows.map((row, i) => (
                  <tr key={row.id} className={cn(flags.row.has(row.id) && "bg-warn-wash")}>
                    {table.columns.map((c) => {
                      const key = `${row.id}:${c.id}`;
                      const worked = assist && (c.role === "mean" || c.role === "derived");
                      const value = drafts[key] ?? row.cells[c.id] ?? "";
                      const flag = flags.cell.get(key);
                      const tick =
                        marks &&
                        !flag &&
                        value !== "" &&
                        (c.role === "mean" || c.role === "derived");
                      const label = t("lab.table.cell", { row: i + 1, heading: heading(c) });
                      const reason =
                        flag && msg(`${flag.key}.title`, { ...flag.params, row: i + 1 });
                      return (
                        <td
                          key={c.id}
                          className={cn(
                            "border-b border-l border-border p-0 first:border-l-0",
                            worked && "bg-raised/60",
                            flag &&
                              "bg-warn-wash outline-[1.5px] -outline-offset-1 outline-warn outline",
                          )}
                        >
                          {worked ? (
                            <span
                              role="img"
                              className="flex h-12 items-center gap-1.5 px-3 text-soft"
                              aria-label={`${label}: ${value}${plusMinus(uncertainties, row.id, c.id)}`}
                            >
                              {value}
                              {value !== "" && uncertainties?.get(row.id)?.[c.id] !== undefined && (
                                <span className="text-sm text-muted-foreground">
                                  {plusMinus(uncertainties, row.id, c.id)}
                                </span>
                              )}
                            </span>
                          ) : (
                            <span className="flex items-center">
                              <input
                                data-cell={key}
                                aria-label={label}
                                aria-invalid={flag ? true : undefined}
                                aria-describedby={flag ? `why-${key}` : undefined}
                                title={reason || undefined}
                                inputMode={c.role === "notes" ? "text" : "decimal"}
                                autoComplete="off"
                                maxLength={60}
                                className={cn(
                                  "h-12 w-full min-w-20 bg-transparent px-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                                  c.role === "notes" && "min-w-48 font-sans text-base",
                                )}
                                value={value}
                                onChange={(e) =>
                                  setDrafts((d) => ({ ...d, [key]: e.target.value }))
                                }
                                onBlur={() => commitCell(row.id, c.id)}
                                onKeyDown={(e) => {
                                  const by = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }[e.key];
                                  if (!by || (e.key === "Enter" && !finishing(e))) return;
                                  e.preventDefault();
                                  commitCell(row.id, c.id);
                                  const next = shown.rows[i + by];
                                  if (next) focusCell(next.id, c.id);
                                  else if (e.key === "Enter") {
                                    goTo.current = c.id;
                                    void onRun([{ type: "add-row", id: newRowId() }]);
                                  }
                                }}
                              />
                              {tick && (
                                <CheckIcon
                                  className="mr-2 size-4 shrink-0 text-ok"
                                  aria-label={t("lab.table.checked")}
                                />
                              )}
                              {flag && (
                                <>
                                  <TriangleAlertIcon
                                    className="mr-2 size-4 shrink-0 text-warn"
                                    aria-hidden
                                  />
                                  <span id={`why-${key}`} className="sr-only">
                                    {reason}
                                  </span>
                                </>
                              )}
                            </span>
                          )}
                        </td>
                      );
                    })}
                    <td className="border-b border-border p-0 text-center">
                      <Tip
                        side="left"
                        name={t("lab.table.removeRow", { row: i + 1 })}
                        does={t("lab.tip.removeRow")}
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={t("lab.table.removeRow", { row: i + 1 })}
                          data-remove-row={row.id}
                          onClick={() => {
                            // On to the row that takes its place, or the one above the last.
                            const next = shown.rows[i + 1] ?? shown.rows[i - 1];
                            goBack.current = [
                              ...(next ? [`[data-remove-row="${next.id}"]`] : []),
                              "[data-add-row]",
                            ];
                            void change([{ type: "remove-row", id: row.id }]);
                          }}
                        >
                          <Trash2Icon aria-hidden />
                        </Button>
                      </Tip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Button
            variant="outline"
            data-add-row
            className="-mt-px"
            onClick={() => void change([{ type: "add-row", id: newRowId() }])}
          >
            <PlusIcon aria-hidden />
            {t("lab.table.addRow")}
          </Button>
        </div>
      )}

      <InGuide>
        {editor ? (
          <ColumnEditor
            key={editor.id ?? `new-${editor.role}`}
            design={table}
            instruments={spec.instruments}
            defaultKind={spec.defaultKind}
            editing={editing}
            startAs={editor.role}
            onSave={save}
            onCancel={() => closeEditor(editor.id)}
            onDelete={
              editing
                ? () => {
                    void change([
                      {
                        type: "set-columns",
                        columns: table.columns.filter((c) => c.id !== editing.id),
                      },
                    ]);
                    closeEditor();
                  }
                : undefined
            }
            onMove={editing ? (by) => move(editing.id, by) : undefined}
            onRepeat={
              editing?.role === "measured" || editing?.role === "repeat"
                ? () => {
                    void change(changes(table, addRepeat(table, editing.id)));
                    closeEditor(editing.id);
                  }
                : undefined
            }
          />
        ) : (
          <>
            {below}
            {table.columns.length > 0 && (marks || problem) && (
              <p
                role="status"
                data-table-says={problem ? "check" : hasEntries(table) ? "ready" : "empty"}
                className={cn(
                  "m-0 border px-3.5 py-2.5 text-sm",
                  problem
                    ? "border-warn bg-warn-wash"
                    : hasEntries(table)
                      ? "border-ok"
                      : "border-border",
                )}
              >
                {problem
                  ? msg(`${problem.key}.title`, { ...problem.params, row: rowOf(problem.rows) })
                  : hasEntries(table)
                    ? t("table.ready")
                    : t("lab.table.needed")}
              </p>
            )}
            <details className="group border border-border bg-background text-sm">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-3.5 font-semibold focus-visible:outline-2 focus-visible:outline-ring">
                {t("lab.table.yourReadings")}
                <ChevronDownIcon
                  aria-hidden
                  className="size-4 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <ul className="flex flex-col gap-1 px-3.5 pb-3.5 font-mono text-xs text-soft">
                {(spec.readingsSummary ?? t("lab.table.noReadings")).split(" · ").map((r, i) => (
                  <li key={`${r}-${i}`}>{r}</li>
                ))}
              </ul>
            </details>
            {onWorkOut && table.columns.length > 0 && (
              <label className="flex items-start justify-between gap-3 border border-border bg-background p-3.5 text-sm">
                <span className="flex flex-col gap-0.5">
                  <span className="font-semibold">{t("table.workOut")}</span>
                  <span className="text-muted-foreground">{t("table.workOut.does")}</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  className="mt-0.5 size-6 shrink-0 accent-[var(--pa-accent-fill)]"
                  checked={assist}
                  onChange={(e) => onWorkOut(e.target.checked)}
                />
              </label>
            )}
            {table.columns.length > 0 && (
              <p className="text-xs text-muted-foreground">{t("table.how")}</p>
            )}
          </>
        )}
      </InGuide>
    </section>
  );
}

const plusMinus = (
  uncertainties: ReadonlyMap<string, Readonly<Record<string, number>>> | undefined,
  row: string,
  column: string,
) => {
  const u = uncertainties?.get(row)?.[column];
  return u === undefined ? "" : ` ${showUncertainty(u)}`;
};

/**
 * What a column's heading says about its uncertainty: a reading's, the same in every row, as a
 * number; a mean's and a worked column's, which differ row by row, as how they are found.
 */
function columnUncertainty(
  c: DesignColumn,
  uncertainties: ReadonlyMap<string, Readonly<Record<string, number>>>,
) {
  if (c.role === "mean") return t("lab.table.uncertainty.mean");
  if (c.role === "derived") return t("lab.table.uncertainty.derived");
  for (const row of uncertainties.values()) {
    // A reading's uncertainty is given as its instrument states it (± 0.01 s), not rounded as a
    // result's is.
    const u = row[c.id];
    if (u !== undefined) return `± ${u.toFixed(decimalsForResolution(u))}`;
  }
  return "";
}
