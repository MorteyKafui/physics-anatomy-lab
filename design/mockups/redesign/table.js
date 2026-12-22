/* The results table: the lab's own table engine (packages/analysis) and pendulum layouts
   (packages/experiments), given the whole bench. A student starts from a layout or from nothing,
   then adds readings, repeats, formula columns, notes and rows. */
function makeTable({ host, panel, say, now, onDone }) {
  const A = ANALYSIS, esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const LAYOUTS = [["standard", "Standard", "Two timings and their mean, as WASSCE asks"], ["single", "One timing", "The shortest table that works"], ["three-repeats", "Three timings", "More repeats, a steadier mean"], ["own", "My own", "Starts empty: you add every column"]];
  const KINDS = ["length", "time", "time-squared", "mass", "angle", "temperature", "frequency", "force", "current", "voltage"];
  const NEW = { measured: "Add a reading", derived: "Add a formula", notes: "Add notes", given: "Add a setting" };
  let s = { layout: "standard", columns: [], rows: [] }, runs = [], sig = "", auto = true, edit = null, flagged = null, undo = [], n = 0, open_ = false;
  const id = () => `r${++n}`;
  const blank = (k) => Array.from({ length: k }, () => ({ id: id(), cells: {} }));
  const keep = () => { undo.push(JSON.stringify(s)); if (undo.length > 40) undo.shift(); };

  /** Put the readings from Measure into whatever columns can hold them. */
  function fill() {
    if (s.layout !== "own") s = { ...s, ...TABLES.tableForReadings(s, runs) };
    const cells = TABLES.readingsIntoTable(s, runs, id);
    for (const c of cells) {
      let r = s.rows.find((x) => x.id === c.row);
      if (!r) s.rows.push((r = { id: c.row, cells: {} }));
      r.cells[c.column] = c.value;
    }
  }
  function start(layout) {
    keep();
    const lengths = new Set(runs.map((r) => r.l)).size;
    s = { layout, columns: layout === "own" ? [] : [...(layout === "standard" ? TABLES.PENDULUM_STANDARD_TABLE : TABLES.PENDULUM_TEMPLATES[layout])], rows: blank(Math.max(5, lengths)) };
    edit = null;
    if (layout !== "own") fill();
  }

  /** Worked-out cells: a mean to one place more than its readings, a formula to four figures. */
  function shown() {
    if (!auto) return s;
    const rows = s.rows.map((r) => {
      const cells = { ...r.cells };
      // As many passes as there are columns, so T is found even when it stands before t.
      for (const c of s.columns.flatMap(() => s.columns)) {
        const f = A.deriveFor(s, c);
        if (!f) continue;
        const si = {};
        for (const k of s.columns) { const v = A.parseFigure(cells[k.id] ?? ""), u = A.findUnit(k.kind, k.unit), w = !u && A.parseUnit(k.unit); if (v && u) si[k.id] = A.toSI(v.value, k.kind, k.unit); else if (v && w) si[k.id] = v.value * w.value; else if (v && !k.unit) si[k.id] = v.value; }
        const v = f(si), u = A.findUnit(c.kind, c.unit), w = A.parseUnit(c.unit || "1");
        if (!Number.isFinite(v)) { cells[c.id] = ""; continue; }
        const out = u ? A.fromSI(v, c.kind, c.unit) : v / (w?.value ?? 1);
        cells[c.id] = c.role === "mean" ? out.toFixed(Math.max(0, ...A.repeatsOf(s, c).map((k) => A.parseFigure(cells[k.id] ?? "")?.decimals ?? 0)) + 1) : A.formatSigFigs(out, 4);
      }
      return { ...r, cells };
    });
    return { ...s, rows };
  }
  const SAID = (f, part) => { try { return MSG(`${f.key}.${part}`, f.params); } catch { return ""; } };
  function findings(view) {
    // A column in a unit the lab has no conversion for (g in m s⁻²) is worked out, but not marked.
    const known = { ...view, rows: view.rows.filter((r) => Object.values(r.cells).some(Boolean)), columns: view.columns.filter((c) => c.role === "notes" || !c.unit || A.findUnit(c.kind, c.unit)) };
    let out = [];
    try { out = A.runRules(A.TABLE_RULES, { table: A.parseTable(A.toTableView(known)), plot: TABLES.PENDULUM_PLOT }); } catch { /* a table too bare to judge */ }
    for (const c of s.columns) if (c.role === "derived") { const k = A.checkFormula(s, c); if (!k.ok) out.unshift({ key: `table.formula.${k.problem}`, params: { near: k.near ?? "" }, column: c.id, severity: "error", plain: true }); }
    return [...A.formulaUnitFindings(s), ...out].filter((f) => f.severity === "error" || f.severity === "warning");
  }
  const role = (c) => c.role === "derived" ? `= ${c.formula}` : c.role === "mean" ? `mean of ${A.repeatsOf(s, c).map((r) => r.symbol).join(", ")}` : c.role === "repeat" ? "timing" : c.role === "given" ? "you set this" : c.role === "notes" ? "notes" : "reading";
  const head = (c) => (c.unit ? `${esc(c.symbol)} / ${esc(c.unit)}` : esc(c.symbol));

  // ---------- drawing ----------
  function draw(focus) {
    // A cell still being saved as the student moves on must not redraw over the next step.
    if (!open_) return;
    const view = shown(), F = s.columns.length ? findings(view) : [], bad = new Set(), cols = new Set();
    for (const f of F) { if (f.rows && f.column) f.rows.forEach((r) => bad.add(`${r}:${f.column}`)); else if (f.column) cols.add(f.column); }
    const at = host.querySelector(".tb-wrap")?.scrollLeft ?? 0;
    document.querySelector("#app").classList.toggle("editing", !!edit);
    host.innerHTML = `<div class="tb-top"><h1>Your table</h1><span></span><button class="tb-b" data-tb="undo" ${undo.length ? "" : "disabled"}>Undo</button></div>
      <div class="tb-bar"><div class="tb-seg" role="group" aria-label="Start from">${LAYOUTS.map(([k, t, w]) => `<button data-layout="${k}" aria-pressed="${s.layout === k}" data-tip="${t}|${w}">${t}</button>`).join("")}</div>
      <div class="tb-add"><button class="tb-b" data-add="measured">+ Reading</button><button class="tb-b" data-add="derived">+ Formula</button><button class="tb-b" data-add="notes">+ Notes</button></div></div>
      ${s.columns.length ? `<div class="tb-wrap"><table class="tb"><thead><tr><th class="n"><span class="sr">Row</span></th>${s.columns.map((c) => `<th scope="col" class="${cols.has(c.id) ? "bad" : ""}"><button data-col="${c.id}" aria-pressed="${edit?.id === c.id}" data-tip="Change this column|Rename it, change its unit or formula, move it or delete it"><b>${head(c)}</b><small>${esc(role(c))}</small></button></th>`).join("")}<th class="x"></th></tr></thead>
      <tbody>${s.rows.map((r, i) => `<tr data-row="${r.id}"><td class="n">${i + 1}</td>${s.columns.map((c) => { const worked = auto && (c.role === "derived" || c.role === "mean"), v = view.rows[i].cells[c.id] ?? "", k = `${r.id}:${c.id}`; return `<td class="${bad.has(k) ? "bad" : ""} ${worked ? "worked" : ""} ${c.role === "notes" ? "note" : ""}"><input data-cell="${k}" value="${esc(v)}" ${worked ? "readonly" : ""} ${c.role === "notes" ? "" : 'inputmode="decimal"'} aria-label="Row ${i + 1}, ${head(c)}${worked ? ", worked out for you" : ""}"></td>`; }).join("")}<td class="x"><button data-del="${r.id}" aria-label="Remove row ${i + 1}" data-tip="Remove row ${i + 1}">${ic("x")}</button></td></tr>`).join("")}</tbody></table></div>
      <button class="tb-row" data-tb="row">+ Row</button>` : `<div class="tb-empty"><h2>An empty page</h2><p>Add columns with the buttons above, in any order. Or start with the two things you measured, and your readings fill in.</p><div><button class="tb-b" data-tb="lt">Start with l and t</button></div></div>`}`;
    const w = host.querySelector(".tb-wrap"); if (w) w.scrollLeft = at;
    if (focus) host.querySelector(focus)?.focus();
    if (!edit) guide(F);
  }
  function guide(F) {
    // A length timed fewer times than the table has room for: say which, and the two ways out.
    const reps = s.columns.filter((c) => c.role === "repeat"), short = reps.length ? s.rows.findIndex((r) => reps.some((c) => r.cells[c.id]) && reps.some((c) => !r.cells[c.id])) : -1;
    const few = short >= 0 && { key: "", plain: true, own: `Row ${short + 1} has ${reps.filter((c) => s.rows[short].cells[c.id]).length} of ${reps.length} timings, so it has no mean yet. Time that length again, or choose a table with fewer timings.` };
    const f = flagged ?? F.find((x) => x.plain) ?? F.find((x) => x.key !== "table.tooFewRows") ?? (few || F[0]), has = s.columns.some((c) => c.symbol === "T²") && s.columns.some((c) => c.symbol === "l");
    say(`<h1>Turn times into T²</h1><p>Use a ready-made table or build your own. Add any column, write any formula, and change any heading by choosing it.</p>
      ${!s.columns.length ? now("Pick a layout above, or add your first column.") : f ? now(f.own ?? `${SAID(f, "title") || MSG(f.key, f.params)}${f.plain ? "" : `. ${SAID(f, "detail").replace(/value\(s\) do/, f.params.count === 1 ? "value does" : "values do").replace("Work them out", f.params.count === 1 ? "Work it out" : "Work them out")}`}`, "hm") : has ? now("Your table is ready to plot.", "ok") : now("Add a formula column for T² next. The graph needs it.")}
      <button class="tog" role="switch" aria-checked="${auto}" data-tb="auto"><b>Work out formula columns<span>Turn this off to do the sums yourself. Your answers are still checked.</span></b><i></i></button>
      ${few ? '<button class="btn" data-go="2">Time it again</button>' : ""}<button class="btn" data-tb="fill" ${s.columns.length ? "" : "disabled"}>Copy in my readings</button>
      <button class="btn go" data-tb="done" ${s.columns.length ? "" : "disabled"}>Plot the graph</button>
      <p class="sample">On this board the graph always plots T² against l, from your readings.</p>`);
  }

  // ---------- one column at a time, in the guide ----------
  const others = () => s.columns.filter((c) => c.id !== edit.id && c.role !== "notes");
  /** The unit a formula works out in, so the student need not guess it. */
  function natural(formula) {
    const probe = { ...edit, id: edit.id ?? "new", role: "derived", symbol: edit.symbol || "?", formula, unit: "K" };
    const f = A.formulaUnitFindings({ columns: [...others(), probe] })[0];
    return !f ? null : f.params.gives === "no unit" ? "" : f.params.gives;
  }
  const kindOf = (unit) => Object.keys(A.UNITS).find((k) => A.UNITS[k].some((u) => u.symbol === unit)) ?? "count";
  function preview() {
    const sym = edit.symbol.trim(), dup = others().some((c) => c.symbol === sym);
    const out = { problem: !sym ? "Give the column a symbol." : dup ? `Another column already uses ${sym}.` : "", warn: "", value: "" };
    if (edit.role === "derived") {
      const c = { ...edit, id: edit.id ?? "new", symbol: sym || "?" }, k = A.checkFormula({ columns: [...others(), c] }, c);
      if (!edit.formula.trim()) out.problem ||= "Write a formula, or press the symbols below.";
      else if (!k.ok) out.problem = MSG(`table.formula.${k.problem}`, { near: k.near ?? "" });
      else {
        if (!edit.unitSet) { const u = natural(edit.formula); if (u !== null) { edit.unit = u; edit.kind = kindOf(u); } }
        const w = A.formulaUnitFindings({ columns: [...others(), { ...c, unit: edit.unit }] })[0];
        if (w) out.warn = SAID(w, "title");
        const was = s, on = auto; s = { ...s, columns: [...s.columns.filter((x) => x.id !== c.id), { ...c, unit: edit.unit, kind: edit.kind }] }; auto = true;
        const row = shown().rows.findIndex((r) => r.cells[c.id]), v = row >= 0 && shown().rows[row].cells[c.id]; s = was; auto = on;
        out.value = v ? `Row ${row + 1} gives ${v}${edit.unit ? " " + edit.unit : ""}` : "It fills in once the other columns have numbers.";
      }
    }
    return out;
  }
  function editor() {
    const e = edit, der = e.role === "derived", fixed = e.role === "repeat" || e.role === "mean", units = A.UNITS[e.kind] ?? [];
    say(`<form class="tb-form" autocomplete="off"><h1>${e.id ? "Change this column" : NEW[e.role]}</h1>
      ${e.id || der || e.role === "notes" ? "" : `<div class="field2"><span id="wk">What goes in it</span><div class="tb-kind" role="group" aria-labelledby="wk"><button type="button" data-role="measured" aria-pressed="${e.role === "measured"}">A reading</button><button type="button" data-role="given" aria-pressed="${e.role === "given"}">A setting I choose</button></div></div>`}
      <label class="field2">${e.role === "notes" ? "Heading" : "Symbol"}<input id="e-sym" value="${esc(e.symbol)}" maxlength="20" placeholder="${der ? "T²" : e.role === "notes" ? "What I noticed" : "t"}"></label>
      ${der ? `<label class="field2">Formula<input id="e-f" class="mono" value="${esc(e.formula)}" maxlength="120" placeholder="t / 20" spellcheck="false"></label><div class="tb-keys" aria-label="Put into the formula">${others().map((c) => `<button type="button" data-ins="${esc(c.symbol)}" class="sym">${esc(c.symbol)}</button>`).join("")}${["+", "−", "×", "÷", "²", "(", ")", "π", "sqrt("].map((k) => `<button type="button" data-ins="${k}">${k === "sqrt(" ? "√" : k}</button>`).join("")}</div>` : ""}
      ${e.role === "notes" ? "" : der ? `<label class="field2">Unit<input id="e-u" class="mono" value="${esc(e.unit)}" maxlength="16" placeholder="none"></label>` : `<div class="two2"><label class="field2">Quantity<select id="e-k" ${fixed ? "disabled" : ""}>${[...new Set([...KINDS, e.kind])].map((k) => `<option value="${k}" ${k === e.kind ? "selected" : ""}>${MSG("quantity." + k)}</option>`).join("")}</select></label><label class="field2">Unit<select id="e-u2">${units.map((u) => `<option ${u.symbol === e.unit ? "selected" : ""}>${u.symbol}</option>`).join("")}</select></label></div>`}
      <p id="e-say" role="status"></p>
      <div class="row"><button class="btn go" id="e-save">${e.id ? "Save" : "Add column"}</button><button type="button" class="btn" data-tb="cancel">Cancel</button></div>
      ${e.id ? `<div class="row"><button type="button" class="btn" data-tb="left">Move left</button><button type="button" class="btn" data-tb="right">Move right</button></div>${e.role === "measured" || e.role === "repeat" ? '<button type="button" class="btn" data-tb="repeat">Add another timing beside it</button>' : ""}<button type="button" class="btn del" data-tb="delcol">Delete column</button>` : ""}</form>`);
    tell();
  }
  function tell() {
    const p = preview(), el = panel.querySelector("#e-say"), u = panel.querySelector("#e-u");
    if (u && document.activeElement !== u) u.value = edit.unit;
    el.className = `now-do ${p.problem ? "" : p.warn ? "hm" : "ok"}`;
    el.textContent = p.problem || p.warn || p.value || `The heading will read ${edit.unit ? `${edit.symbol} / ${edit.unit}` : edit.symbol}`;
    panel.querySelector("#e-save").disabled = !!p.problem;
  }
  function open(e) { edit = e; draw(); editor(); const i = panel.querySelector(e.id ? "#e-f,#e-sym" : "#e-sym"); i?.focus({ preventScroll: true }); if (innerWidth < 860) panel.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }); }
  function save() {
    if (preview().problem) return;
    keep();
    const { unitSet, ...c } = edit, was = s.columns.find((x) => x.id === c.id);
    c.symbol = c.symbol.trim();
    if (c.role !== "derived") delete c.formula; else c.formula = c.formula.trim();
    if (c.role === "notes") { c.kind = "count"; c.unit = ""; }
    if ((c.role === "measured" || c.role === "given" || c.role === "repeat") && TABLES.PENDULUM_INSTRUMENTS[c.kind]) c.leastCount = TABLES.PENDULUM_INSTRUMENTS[c.kind]; else delete c.leastCount;
    if (was) {
      s.columns = s.columns.map((x) => (x.id === c.id ? c : x));
      // A renamed column keeps its place in the formulas that use it.
      if (was.symbol !== c.symbol) s.columns = s.columns.map((x) => (x.role === "derived" && x.id !== c.id && x.formula ? { ...x, formula: x.formula.split(was.symbol).join(c.symbol) } : x));
      // Readings already written change with their unit: 0.400 m becomes 40.0 cm.
      const a = A.findUnit(was.kind, was.unit), b = A.findUnit(c.kind, c.unit);
      if (a && b && was.kind === c.kind && was.unit !== c.unit) for (const r of s.rows) { const v = A.parseFigure(r.cells[c.id] ?? ""); if (v) r.cells[c.id] = A.fromSI(A.toSI(v.value, c.kind, was.unit), c.kind, c.unit).toFixed(Math.max(0, v.decimals + Math.round(Math.log10(b.toSI / a.toSI)))); }
    } else {
      c.id = A.newColumnId(s, c.symbol);
      s.columns = [...s.columns, c];
      if (s.layout === "own" && ((c.kind === "length" && c.role === "given") || (c.kind === "time" && c.role === "measured"))) fill();
    }
    edit = null; draw(`[data-col="${c.id}"]`);
  }

  // ---------- events ----------
  host.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
    if (d.layout) { start(d.layout); draw(`[data-layout="${d.layout}"]`); }
    else if (d.add) open({ role: d.add, symbol: "", kind: d.add === "notes" ? "count" : "time", unit: d.add === "measured" ? "s" : "", formula: "" });
    else if (d.tb === "lt") { keep(); s.columns = [TABLES.PENDULUM_TEMPLATES.single[0], TABLES.PENDULUM_TEMPLATES.single[1]]; fill(); draw('[data-add="derived"]'); }
    else if (d.col) { const c = s.columns.find((x) => x.id === d.col); open({ ...c, formula: c.formula ?? "", unitSet: true }); }
    else if (d.del) { keep(); s.rows = s.rows.filter((r) => r.id !== d.del); draw(); }
    else if (d.tb === "row") { keep(); s.rows = [...s.rows, ...blank(1)]; draw(`[data-row="${s.rows.at(-1).id}"] input:not([readonly])`); }
    else if (d.tb === "undo") { s = JSON.parse(undo.pop()); edit = null; draw(); }
  });
  host.addEventListener("change", (e) => {
    const k = e.target.dataset.cell; if (!k) return;
    const i = k.indexOf(":"); keep(); s.rows = s.rows.map((r) => (r.id === k.slice(0, i) ? { ...r, cells: { ...r.cells, [k.slice(i + 1)]: e.target.value.trim() } } : r));
    setTimeout(() => { const a = document.activeElement?.dataset?.cell; draw(a ? `[data-cell="${CSS.escape(a)}"]` : ""); });
  });
  host.addEventListener("keydown", (e) => {
    const k = e.target.dataset.cell; if (!k) return;
    const step = { Enter: 1, ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!step) return;
    const i = k.indexOf(":"), r = s.rows.findIndex((x) => x.id === k.slice(0, i)) + step;
    e.preventDefault();
    if (r >= s.rows.length && e.key === "Enter") { e.target.blur(); setTimeout(() => host.querySelector(".tb-row")?.click(), 20); return; }
    const to = s.rows[r]; if (to) { const q = host.querySelector(`[data-cell="${CSS.escape(`${to.id}:${k.slice(i + 1)}`)}"]`); q?.focus(); q?.select(); }
  });
  panel.addEventListener("input", (e) => {
    if (!edit) return; const v = e.target.value, i = e.target.id;
    if (i === "e-sym") edit.symbol = v; else if (i === "e-f") edit.formula = v; else if (i === "e-u") { edit.unit = v.trim(); edit.kind = kindOf(edit.unit); edit.unitSet = true; } else return;
    tell();
  });
  panel.addEventListener("change", (e) => {
    if (!edit) return;
    if (e.target.id === "e-k") { edit.kind = e.target.value; edit.unit = A.UNITS[edit.kind][0].symbol; editor(); panel.querySelector("#e-k").focus(); }
    if (e.target.id === "e-u2") { edit.unit = e.target.value; tell(); }
  });
  panel.addEventListener("submit", (e) => { if (edit) { e.preventDefault(); save(); } });
  panel.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) return; const d = b.dataset;
    if (d.ins && edit) { const f = panel.querySelector("#e-f"), a = f.selectionStart ?? f.value.length, z = f.selectionEnd ?? a; f.value = f.value.slice(0, a) + d.ins + f.value.slice(z); f.focus(); f.setSelectionRange(a + d.ins.length, a + d.ins.length); edit.formula = f.value; tell(); }
    if (d.role && edit) { edit.role = d.role; editor(); }
    const at = edit && s.columns.findIndex((c) => c.id === edit.id), swap = (to) => { if (to < 0 || to >= s.columns.length) return; keep(); const c = [...s.columns]; [c[at], c[to]] = [c[to], c[at]]; s.columns = c; draw(); };
    if (d.tb === "cancel") { edit = null; draw(); }
    if (d.tb === "left") swap(at - 1);
    if (d.tb === "right") swap(at + 1);
    if (d.tb === "delcol") { keep(); s.columns = s.columns.filter((c) => c.id !== edit.id); edit = null; draw(); }
    if (d.tb === "repeat") { keep(); Object.assign(s, A.addRepeat(s, edit.id)); edit = null; fill(); draw(); }
    if (d.tb === "auto") { keep(); if (auto) s = { ...s, rows: s.rows.map((r) => { const cells = { ...r.cells }; for (const c of s.columns) if (c.role === "derived" || c.role === "mean") delete cells[c.id]; return { ...r, cells }; }) }; auto = !auto; draw(); }
    if (d.tb === "fill") { keep(); fill(); draw(); }
    if (d.tb === "done") onDone();
  });
  return {
    show(list) {
      runs = list; edit = null; open_ = true;
      const k = JSON.stringify(list);
      if (k !== sig) { if (!sig) { start("standard"); undo = []; } else fill(); sig = k; }
      draw();
    },
    leave() { edit = null; open_ = false; document.querySelector("#app").classList.remove("editing"); },
  };
}
