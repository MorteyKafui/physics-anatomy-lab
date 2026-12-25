// The circuit bench board: parts that bridge the posts of a circuit board, solved by packages/physics.
{
  const { solveNetwork, lampAt, visibleLight } = PHYS;
  const LAMP = { volts: 6, amps: 0.06, temperature: 2300 }; // the Lamps simulation's own lamp
  const R = { cell: 0.25, link: 0.005, closed: 0.01, ammeter: 0.2, fuse: 0.3, coin: 0.005 };
  const EMF = 1.5, RATING = 0.5, MOST_CELLS = 6;
  const METERS = { digital: 10e6, needle: 10e3 };
  const OHMS = [10, 47, 100, 470, 1000, 10000];
  const COLOURS = ["#141414", "#6b3f1d", "#c22", "#e2761b", "#e8c81e", "#2d8a3e", "#2457b8", "#7a3fa0", "#888", "#eee"];
  const KINDS = {
    cell: ["Cell", "1.5 V. The brass end is its plus"],
    link: ["Wire", "Joins two posts with almost no resistance"],
    lamp: ["Lamp", "Marked 6 V, 60 mA"],
    switch: ["Switch", "Opens and closes a gap"],
    resistor: ["Resistor", "Holds the current back"],
    variable: ["Variable resistor", "Turn its knob from 0 to 200 Ω"],
    ammeter: ["Ammeter", "Reads the current through itself"],
    fuse: ["Fuse", "Its wire melts above 0.5 A"],
    test: ["Test clips", "Holds a coin or a strip of plastic, to see if it conducts"],
  };
  const P = CB.P, RAD = Math.PI / 180, U = P.scale * Math.sqrt(1.6);
  const [sa, ca, se, ce] = [Math.sin(P.azimuth * RAD), Math.cos(P.azimuth * RAD), Math.sin(P.elevation * RAD), Math.cos(P.elevation * RAD)];
  const at = (u, x, z) => [P.origin[0] + (x * sa + u * ca) * U, P.origin[1] + ((x * ca - u * sa) * se - z * ce) * U];
  const uOf = (c) => (c - (CB.cols - 1) / 2) * CB.pitch, xOf = (r) => (r - (CB.rows - 1) / 2) * CB.pitch;
  const n1 = (v) => Math.round(v * 10) / 10;
  const slide = (u, x) => { const [a, b] = at(0, 0, 0), [c, d] = at(u, x, 0); return `translate(${n1(c - a)} ${n1(d - b)})`; };
  const num = (v, sig = 3) => { const a = Math.abs(v); return a === 0 ? "0" : a >= 10 ** (sig - 1) ? String(Math.round(v)) : v.toFixed(Math.max(0, sig - 1 - Math.floor(Math.log10(a)))); };
  const amps = (i) => { const a = Math.abs(i); return a < 5e-7 ? "0 mA" : a >= 1 ? `${a.toFixed(1)} A` : a < 1e-3 ? `${num(a * 1e3, 2)} mA` : a < 0.01 ? `${(a * 1e3).toFixed(1)} mA` : `${(a * 1e3).toFixed(0)} mA`; };
  const volts = (v) => `${(Math.abs(v) < 0.005 ? 0 : v).toFixed(2)} V`;
  const ohms = (o) => (o >= 1000 ? `${o / 1000} kΩ` : `${o} Ω`);

  // ---------- the circuit: which part is in which gap ----------
  const GAPS = [];
  for (let r = 0; r < CB.rows; r++) for (let c = 0; c < CB.cols; c++) {
    if (c < CB.cols - 1) GAPS.push(`h${c}${r}`);
    if (r < CB.rows - 1) GAPS.push(`v${c}${r}`);
  }
  const place = (g) => { const h = g[0] === "h", c = +g[1], r = +g[2]; return { h, c, r, a: `${c}${r}`, b: h ? `${c + 1}${r}` : `${c}${r + 1}`, u: uOf(c) + (h ? 30 : 0), x: xOf(r) + (h ? 0 : 30) }; };
  const fresh = (kind) => ({ kind, turned: false, open: false, ohms: kind === "variable" ? 100 : 100, blown: false, holds: "coin" });
  const set = (text) => Object.fromEntries(text.trim().split(/\s+/).map((w) => { const [g, k, v] = w.split(":"); const p = fresh(k); if (v === "open") p.open = true; else if (v) p.ohms = +v; return [g, p]; }));
  const FOUR = "h00:cell h10:cell h20:cell h30:cell v00:link v01:switch v40:link v41:link";
  const START = {
    one: ["One lamp", `${FOUR} h02:link h12:lamp h22:ammeter h32:link`, "h12"],
    series: ["Two in series", `${FOUR} h02:lamp h12:lamp h22:ammeter h32:link`, "h02"],
    parallel: ["Two in parallel", `${FOUR} h02:link h12:lamp h22:link h32:ammeter v12:link v22:link h13:lamp`, "h12"],
    share: ["Sharing the volts", `${FOUR} h02:resistor:10000 h12:link h22:resistor:10000 h32:link`, "h22", ["22", "32"]],
    short: ["A short circuit", `${FOUR} h02:link h12:lamp h22:ammeter h32:link h01:link h11:link h21:link h31:link`, "h12"],
    meter: ["Ammeter in the wrong place", `${FOUR} h02:link h12:lamp h22:link h32:link v12:link h13:ammeter v22:link`, "h13"],
  };
  const S = { parts: {}, hold: null, pick: null, probes: null, meter: "digital", posts: false, charge: true, graph: "part", past: [], found: new Set(), said: "", from: "one" };
  const last = {};

  function solve(parts = S.parts, { probes = S.probes, meter = S.meter } = {}) {
    const ids = Object.keys(parts), hot = {};
    for (const g of ids) if (parts[g].kind === "lamp") hot[g] = LAMP.volts / LAMP.amps;
    const of = (g) => { const p = parts[g]; return p.kind === "link" ? R.link : p.kind === "switch" ? (p.open ? Infinity : R.closed) : p.kind === "lamp" ? hot[g] : p.kind === "ammeter" ? R.ammeter : p.kind === "fuse" ? (p.blown ? Infinity : R.fuse) : p.kind === "test" ? (p.holds === "coin" ? R.coin : Infinity) : Math.max(p.ohms, 0.1); };
    const run = () => {
      const net = ids.map((g) => { const { a, b } = place(g), p = parts[g]; return p.kind === "cell" ? { kind: "cell", id: g, plus: p.turned ? b : a, minus: p.turned ? a : b, emf: EMF, internalResistance: R.cell } : { kind: "resistor", id: g, a, b, ohms: of(g) }; });
      if (probes) net.push({ kind: "resistor", id: "volt", a: probes[0], b: probes[1], ohms: METERS[meter] });
      return solveNetwork(net).solution;
    };
    let s = ids.length ? run() : null;
    for (let n = 0; s && n < 60; n++) {
      let moved = 0;
      for (const g in hot) { const { a, b } = place(g), next = lampAt(LAMP, Math.abs(s.pd(a, b))).resistance; moved = Math.max(moved, Math.abs(next / hot[g] - 1)); hot[g] = next; }
      s = run();
      if (moved < 1e-9) break;
    }
    const cells = ids.filter((g) => parts[g].kind === "cell");
    const zero = cells.length ? (() => { const g = cells.at(-1), { a, b } = place(g); return parts[g].turned ? a : b; })() : null;
    const each = {};
    for (const g of ids) {
      const { a, b } = place(g), p = parts[g];
      // Toward b, along the part.
      const i = p.kind === "cell" ? s.current(g) * (p.turned ? 1 : -1) : s.current(g);
      each[g] = { i: Math.abs(i) < 1e-9 ? 0 : i, v: s.pd(a, b), ohms: p.kind === "cell" ? R.cell : of(g) };
    }
    const main = Math.max(0, ...cells.map((g) => Math.abs(each[g].i)));
    const wired = new Set(ids.flatMap((g) => [place(g).a, place(g).b]));
    return { each, main, cells, zero, wired, volt: probes ? (wired.has(probes[0]) && wired.has(probes[1]) ? s.pd(...probes) : 0) : 0, at: (n) => (zero && wired.has(n) ? s.pd(n, zero) : null) };
  }
  /** Solve, and let any fuse that carries too much melt, one at a time. */
  let now;
  function settle() {
    now = solve();
    for (;;) {
      const g = Object.keys(S.parts).filter((k) => S.parts[k].kind === "fuse" && !S.parts[k].blown && Math.abs(now.each[k].i) > RATING).sort((a, b) => Math.abs(now.each[b].i) - Math.abs(now.each[a].i))[0];
      if (!g) return;
      S.said = `The fuse melted at ${amps(now.each[g].i)}, so the circuit is open. Press the fuse, then Fit a new one`;
      S.parts[g] = { ...S.parts[g], blown: true };
      S.melted = true;
      now = solve();
    }
  }
  const keep = () => { S.past.push(JSON.stringify([S.parts, S.probes, S.from])); if (S.past.length > 50) S.past.shift(); };
  const change = (fn) => { keep(); S.said = ""; fn(); render(); };

  function press(g) {
    const has = S.parts[g];
    if (S.hold && !has) return put(S.hold, g);
    if (!has) return;
    const p = place(g);
    if (has.kind === "switch" && (S.pick === g || !S.hold)) change(() => { S.pick = g; has.open = !has.open; S.parts[g] = { ...has }; });
    else { S.pick = g; S.hold = null; if (S.probes) S.probes = [p.a, p.b]; render(); }
  }
  function put(kind, g) {
    if (S.parts[g]) return;
    if (kind === "cell" && Object.values(S.parts).filter((p) => p.kind === "cell").length >= MOST_CELLS) { S.said = `The box has ${MOST_CELLS} cells, and they are all on the board`; return render(); }
    change(() => { S.parts = { ...S.parts, [g]: fresh(kind) }; S.pick = g; S.from = null; if (kind !== "link") S.hold = null; });
  }
  function start(id) {
    const [, text, pick, probes] = START[id];
    S.parts = set(text); S.pick = pick; S.hold = null; S.probes = probes ?? null; S.from = id;
    if (id === "share") { S.meter = "needle"; S.graph = "break"; } else { S.meter = "digital"; S.graph = "part"; }
  }

  // ---------- the bench ----------
  const bench = $("#bench svg"), diagram = $("#diagram svg");
  const phone = matchMedia("(max-width:860px)");
  const art = (g, p) => { const w = g[0]; const a = CB.parts; return p.kind === "cell" ? a[p.turned ? "cellTurned" : "cell"][w] : p.kind === "switch" ? a[p.open ? "switchOpen" : "switchClosed"][w] : p.kind === "test" ? a[p.holds][w] : a[p.kind][w]; };
  function bandsOf(o) { const [a, b] = String(o).padEnd(2, "0"); const zeros = Math.round(Math.log10(o / +`${a}${b}`)); return `--b0:${COLOURS[a]};--b1:${COLOURS[b]};--b2:${COLOURS[Math.max(0, zeros)]}`; }
  function floorOf(g, l = 25, w = 17) {
    const { h, u, x } = place(g);
    const c = h ? [[-l, -w], [l, -w], [l, w], [-l, w]] : [[-w, -l], [w, -l], [w, l], [-w, l]];
    return "M" + c.map(([a, b]) => at(u + a, x + b, CB.top).map(n1).join(" ")).join("L") + "Z";
  }
  const words = (g) => { const p = S.parts[g], { c, r, h } = place(g); const where = h ? `row ${r + 1}, between posts ${c + 1} and ${c + 2}` : `column ${c + 1}, between rows ${r + 1} and ${r + 2}`; return p ? `${KINDS[p.kind][0]}, ${where}, ${amps(now.each[g].i)}` : `Empty, ${where}`; };
  const gapHtml = (g, d, mark) => `<path class="gap${S.parts[g] ? "" : " free"}${S.pick === g ? " pick" : ""}" data-gap="${g}" d="${d}" tabindex="${S.parts[g] || S.hold ? 0 : -1}" role="button" aria-label="${words(g)}"/>${S.hold && !S.parts[g] ? `<path class="mark" d="${mark}"/>` : ""}`;
  function drawBench() {
    const depth = (u, x) => x * ca - u * sa;
    const things = [];
    for (const g in S.parts) {
      const p = S.parts[g], { u, x } = place(g), e = now.each[g];
      let over = "";
      if (p.kind === "lamp") {
        const f = lampAt(LAMP, Math.abs(e.v)), light = e.i ? LOOK.seen(visibleLight(f.temperature, LAMP.temperature)) : 0, col = LOOK.glowColour(f.temperature), [X, Y] = at(0, 0, CB.z.filament), w = 6;
        let d = `M${n1(X - w)} ${n1(Y)}`; for (let j = 0; j < 6; j++) d += `q1 ${j % 2 ? 4 : -4} 2 0`;
        if (light > 0.02) over += `<radialGradient id="gl${g}"><stop offset="0" stop-color="${col}" stop-opacity="${0.95 * light}"/><stop offset=".25" stop-color="${col}" stop-opacity="${0.5 * light}"/><stop offset="1" stop-color="${col}" stop-opacity="0"/></radialGradient><circle cx="${n1(X)}" cy="${n1(Y)}" r="${n1(14 + 40 * light)}" fill="url(#gl${g})"/>`;
        over += `<path class="coil" d="${d}"/>` + (light > 0.02 ? `<path class="coil" style="stroke:${col};opacity:${Math.min(1, light * 1.6)}" d="${d}"/>` : "");
      }
      if (p.kind === "fuse") { const h = g[0] === "h", s = (a) => at(h ? a : 0, h ? 0 : a, CB.z.fuse).map(n1).join(" "); over += `<path class="coil" style="stroke:${p.blown ? "#20140c" : "#59626b"}" d="${p.blown ? `M${s(-10)}L${s(-5)}M${s(6)}L${s(10)}` : `M${s(-10)}L${s(10)}`}"/>`; }
      if (p.kind === "variable") { const t = (-140 + (p.ohms / 200) * 280) * RAD, q = (r) => at(r * Math.sin(t), -r * Math.cos(t), CB.z.knob).map(n1).join(" "); over += `<path class="coil" style="stroke:#f2f0ea;stroke-width:2" d="M${q(1)}L${q(6)}"/>`; }
      const svg = art(g, p).replace(/(<text data-digits[^>]*>)[^<]*/, `$1${amps(e.i)}`);
      things.push([depth(u, x), `<g transform="${slide(u, x)}"${p.kind === "resistor" ? ` style="${bandsOf(p.ohms)}"` : ""}>${svg}${over}</g>`]);
    }
    for (let r = 0; r < CB.rows; r++) for (let c = 0; c < CB.cols; c++) things.push([depth(uOf(c), xOf(r)) + 0.5, `<g transform="${slide(uOf(c), xOf(r))}">${CB.stud}</g>`]);
    things.sort((a, b) => a[0] - b[0]);
    let volt = CB.voltmeter.replace(/(<text data-volts[^>]*>)[^<]*/, `$1${S.probes ? volts(now.volt) : ""}`);
    if (S.probes) {
      const leads = S.probes.map((n, k) => {
        const [ax, ay] = at(CB.volt.posts[k], CB.volt.x, CB.volt.z), [bx, by] = at(uOf(+n[0]), xOf(+n[1]), CB.post + 6);
        const d = `M${n1(ax)} ${n1(ay)}C${n1(ax - 10)} ${n1(ay - 60)} ${n1(bx + 30)} ${n1(by - 46)} ${n1(bx)} ${n1(by)}`;
        return `<path class="wire${k ? "" : " r"}" d="${d}"/><path class="shine" d="${d}"/>`;
      }).join("");
      volt += leads;
    }
    const z = phone.matches ? [0, -52, CB.width, CB.height + 52] : [0, -20, CB.width, CB.height + 60];
    bench.setAttribute("viewBox", z.join(" "));
    bench.innerHTML = `<g class="iso-svg-in">${CB.board}${things.map((t) => t[1]).join("")}${volt}</g>${GAPS.map((g) => gapHtml(g, floorOf(g), floorOf(g, 20, 6))).join("")}`;
  }

  // ---------- the diagram, in the symbols an exam uses ----------
  const D = 100, xy = (n) => [+n[0] * D, +n[1] * D];
  const symbol = (p, leads) => {
    // Drawn along x from -50 to 50, about the middle of the gap.
    const w = (a, b, always) => (leads || always ? `<path class="w" d="M${a} 0H${b}"/>` : "");
    if (p.kind === "link") return w(-50, 50);
    if (p.kind === "cell") { const s = p.turned ? -1 : 1; return `${w(-50, -5)}${w(5, 50)}<path class="w" d="M${-5 * s} -17V17"/><path class="w" style="stroke-width:5" d="M${5 * s} -8V8"/>`; }
    if (p.kind === "lamp") return `${w(-50, -16)}${w(16, 50)}<circle class="sy" r="16"/><path class="w" d="M-11.300 -11.300L11.300 11.300M-11.300 11.300L11.300 -11.300"/>`;
    if (p.kind === "switch") return `${w(-50, -17)}${w(17, 50)}<path class="w" d="M-17 0L${p.open ? "13 -19" : "17 0"}"/><circle class="sy" cx="-17" r="3.4"/><circle class="sy" cx="17" r="3.4"/>`;
    if (p.kind === "ammeter") return `${w(-50, -16)}${w(16, 50)}<circle class="sy" r="16"/>`;
    if (p.kind === "fuse") return `${w(-50, -22)}${w(22, 50)}<rect class="sy" x="-22" y="-8" width="44" height="16"/>${p.blown ? '<path class="w hot" d="M-22 0H-7M7 0H22M-5 -5L5 5M5 -5L-5 5"/>' : w(-22, 22, true)}`;
    if (p.kind === "test") return p.holds === "coin" ? `${w(-50, -16)}${w(16, 50)}<circle class="sy" r="16" style="fill:#7a4425"/>` : `${w(-50, -20)}${w(20, 50)}<rect class="sy" x="-20" y="-7" width="40" height="14" style="fill:#7c2433"/>`;
    return `${w(-50, -22)}${w(22, 50)}<rect class="sy" x="-22" y="-8" width="44" height="16"/>${p.kind === "variable" ? '<path class="w" d="M-17 19L17 -19M17 -19l-10 3M17 -19l-2 10"/>' : ""}`;
  };
  const tag = (p, e) => (p.kind === "ammeter" ? amps(e.i) : p.kind === "resistor" || p.kind === "variable" ? ohms(p.ohms) : p.kind === "cell" ? "1.5 V" : p.kind === "lamp" ? volts(Math.abs(e.v)) : p.kind === "fuse" ? "0.5 A" : p.kind === "test" ? (p.holds === "coin" ? "coin" : "plastic") : "");
  function drawDiagram() {
    let wires = "", q = "", mid = "", text = "", dots = "", hits = "";
    for (const g of GAPS) {
      const { a, b, h } = place(g), [x0, y0] = xy(a), [x1, y1] = xy(b), [mx, my] = [(x0 + x1) / 2, (y0 + y1) / 2], p = S.parts[g];
      hits += gapHtml(g, h ? `M${mx - 34} ${my - 24}h68v48h-68z` : `M${mx - 24} ${my - 34}h48v68h-48z`, h ? `M${mx - 32} ${my - 8}h64v16h-64z` : `M${mx - 8} ${my - 32}h16v64h-16z`);
      if (!p) continue;
      const e = now.each[g];
      const turn = `<g transform="translate(${mx} ${my})${h ? "" : " rotate(90)"}">`;
      wires += `${turn}${symbol(p, true)}</g>`;
      mid += `${turn}${symbol(p, false)}</g>`;
      if (p.kind === "ammeter") mid += `<text class="in" x="${mx}" y="${my + 5}" style="fill:var(--text);font-weight:600">A</text>`;
      if (S.charge && e.i) q += `<path class="q" data-i="${e.i}" d="M${x0} ${y0}L${x1} ${y1}"/>`;
      const t = tag(p, e);
      if (t) text += h ? `<text x="${mx}" y="${my + (p.kind === "cell" ? 35 : 41)}">${t}</text>` : `<text x="${mx + 22}" y="${my + 5}" style="text-anchor:start">${t}</text>`;
    }
    for (let r = 0; r < CB.rows; r++) for (let c = 0; c < CB.cols; c++) {
      const n = `${c}${r}`, joins = GAPS.filter((g) => S.parts[g] && (place(g).a === n || place(g).b === n)).length;
      dots += `<circle class="p${joins ? " live" : ""}" cx="${c * D}" cy="${r * D}" r="${joins > 2 ? 5.5 : joins ? 2.6 : 2.4}"/>`;
      const v = S.posts ? now.at(n) : null;
      if (v !== null) text += `<text class="v" x="${c * D}" y="${r * D - 12}">${(Math.abs(v) < 0.05 ? 0 : v).toFixed(1)} V</text>`;
    }
    let probes = "";
    if (S.probes) {
      const [[ax, ay], [bx, by]] = S.probes.map(xy), out = [(ax + bx) / 2, Math.max(ay, by) + 62];
      if (ay !== by) out[0] = Math.max(ax, bx) + 62, out[1] = (ay + by) / 2;
      probes = `<path class="pn" stroke="#e0503f" d="M${ax} ${ay}Q${ax} ${out[1]} ${out[0]} ${out[1]}"/><path class="pn" stroke="#8d949e" d="M${bx} ${by}Q${bx} ${out[1]} ${out[0]} ${out[1]}"/><circle class="sy" cx="${out[0]}" cy="${out[1]}" r="16"/><text class="in" x="${out[0]}" y="${out[1] + 5}" style="fill:var(--text);font-weight:600">V</text><text x="${out[0] + 23}" y="${out[1] + 5}" style="text-anchor:start;fill:var(--text)">${volts(now.volt)}</text>` +
        S.probes.map((n, k) => { const [x, y] = xy(n); return `<g class="probe" data-probe="${k}" transform="translate(${x} ${y})"><circle r="20" fill="transparent"/><circle r="8" fill="${k ? "#101216" : "#e0503f"}" stroke="${k ? "#c3c8cf" : "#fff"}" stroke-width="2"/></g>`; }).join("");
    }
    // Charge runs over the wires and under the symbols.
    diagram.innerHTML = wires + `<g id="q">${q}</g>` + mid + dots + text + hits + probes;
  }

  // ---------- words ----------
  /** Is there a loop, and if not, what is wrong? */
  function verdict() {
    const ids = Object.keys(S.parts), n = now.cells.length;
    if (S.said) return S.said;
    if (S.hold) return `Press a gap between two posts to put the ${KINDS[S.hold][0].toLowerCase()} there`;
    if (!ids.length) return "Press a part in the box, then a gap between two posts";
    if (!n) return "Nothing pushes yet. Put a cell on the board";
    if (now.main > 1) return `Short circuit: ${amps(now.main)}. The cells are getting hot and will soon be flat`;
    if (now.main > 1e-6) return "Press a part to read it, or the switch to open it";
    const open = ids.filter((g) => S.parts[g].kind === "switch" && S.parts[g].open);
    if (open.length && solve({ ...S.parts, ...Object.fromEntries(open.map((g) => [g, { ...S.parts[g], open: false }])) }).main > 1e-6) return "The switch is open, so the loop is broken and nothing flows";
    if (ids.some((g) => S.parts[g].kind === "test" && S.parts[g].holds === "plastic")) return "Plastic does not conduct, so the loop is broken";
    if (ids.some((g) => S.parts[g].blown)) return "The fuse has melted. Press it, then Fit a new one";
    return "Nothing flows. There is no complete loop from the battery's plus to its minus";
  }
  const lampsOn = () => Object.keys(S.parts).filter((g) => S.parts[g].kind === "lamp" && now.each[g].i);
  const TRY = [
    ["open", "Open the switch. Does the charge stop at the switch, or everywhere?", () => Object.values(S.parts).some((p) => p.kind === "switch" && p.open), "Everywhere at once. One loop, one current."],
    ["two", "Add a second lamp that shines as brightly as the first.", () => { const l = lampsOn(); return l.length > 1 && l.every((g) => Math.abs(now.each[g].v) > 5.5); }, "Side by side, each lamp gets all the volts."],
    ["short", "Give the charge an easy way round: join the battery's two ends with wires alone.", () => now.main > 1, "Almost no resistance, so a huge current. The lamp gets almost none."],
    ["fuse", "Now protect the circuit: put a fuse next to the battery and short it again.", () => S.melted, "The thin wire melted before anything else could overheat."],
  ];
  let praise = "";
  function tries() {
    const next = TRY.find(([k]) => !S.found.has(k));
    if (next && next[2]()) { S.found.add(next[0]); praise = next[3]; }
    const t = TRY.find(([k]) => !S.found.has(k)), done = TRY.filter(([k]) => S.found.has(k)).length;
    return `<div class="try${t ? "" : " done"}"><b>${t ? "Try this" : "You found them all"}<i>${done} of ${TRY.length} found</i></b>${praise ? `<span style="color:var(--good)">${praise}</span>` : ""}<span>${t ? t[1] : "Now build anything you like."}</span></div>`;
  }
  const opts = (name, list, on, two) => `<div class="opts${two ? " two" : ""}" role="group" aria-label="${name}">${list.map(([v, t]) => `<button data-${two === "start" ? "start" : "opt"}="${v}" aria-pressed="${v === on}">${t}</button>`).join("")}</div>`;
  function card() {
    const g = S.pick, p = S.parts[g];
    if (!p) return "";
    const e = now.each[g], v = Math.abs(e.v), i = Math.abs(e.i);
    const more = p.kind === "resistor" ? `<div class="set"><span>Resistance</span>${opts("Resistance", OHMS.map((o) => [o, ohms(o)]), p.ohms)}</div>`
      : p.kind === "variable" ? `<label class="set"><span>Resistance, ${p.ohms} Ω</span><input type="range" min="0" max="200" step="1" value="${p.ohms}" data-knob style="accent-color:var(--elec)"></label>`
      : p.kind === "test" ? `<div class="set"><span>Between the clips</span>${opts("Between the clips", [["coin", "Copper coin"], ["plastic", "Plastic strip"]], p.holds, true)}</div>` : "";
    const first = p.kind === "switch" ? ["flip", p.open ? "Close it" : "Open it"] : p.kind === "cell" ? ["turn", "Turn it round"] : p.blown ? ["mend", "Fit a new one"] : null;
    return `<section class="card" aria-label="The part you picked"><header><h2>${KINDS[p.kind][0]}</h2><span style="color:var(--dim);font-size:14px">${p.kind === "cell" ? `Inside it, ${R.cell} Ω` : p.kind === "lamp" ? "6 V, 60 mA" : p.kind === "fuse" ? "0.5 A" : ""}</span></header>
      <dl><div><dt>Current</dt><dd>${amps(i)}</dd></div><div><dt>Volts across</dt><dd>${volts(v)}</dd></div><div><dt>Power</dt><dd>${i * v < 1e-6 ? "0 W" : i * v < 0.01 ? `${num(i * v * 1e3, 2)} mW` : `${num(i * v, 2)} W`}</dd></div></dl>${more}
      <div class="pair">${first ? `<button class="btn" data-do="${first[0]}">${first[1]}</button>` : ""}<button class="btn" data-do="out"${first ? "" : ' style="grid-column:1/-1"'}>Take it off</button></div></section>`;
  }
  /** What happens here, worked with the visitor's own numbers. */
  function sums() {
    const g = S.pick, p = S.parts[g];
    if (!p || !now.each[g].i) return "";
    const e = now.each[g], v = Math.abs(e.v), i = Math.abs(e.i), I = (a) => (a < 1 ? `${num(a, 2)} A` : `${a.toFixed(1)} A`);
    const { a, b } = place(g);
    // Where the current splits: the post with three or more parts carrying charge.
    const fork = Object.values([...now.wired]).map((n) => [n, Object.keys(S.parts).filter((k) => now.each[k].i && (place(k).a === n || place(k).b === n))]).find(([, l]) => l.length > 2);
    let split = "";
    if (fork && now.main < 1) {
      const [n, l] = fork, into = [], out = [];
      for (const k of l) (now.each[k].i > 0 === (place(k).b === n) ? into : out).push(Math.abs(now.each[k].i));
      split = `<p class="eq"><i>where wires meet, in = out</i><br>${into.map(amps).join(" + ")} = ${out.map(amps).join(" + ")}</p><p>Charge is not used up. What goes into a join comes out of it.</p>`;
    }
    const main = now.main > 1
      ? `<p class="eq"><i>I = E ÷ r</i><br>${amps(now.main)} = ${(now.cells.length * EMF).toFixed(1)} V ÷ about ${num((now.cells.length * EMF) / now.main, 2)} Ω</p><p>Little but the cells' own resistance holds this current back.</p>`
      : p.kind === "cell" ? `<p class="eq"><i>V = E − Ir</i><br>${volts(v)} = 1.5 V − ${I(i)} × ${R.cell} Ω</p><p>The cell keeps a little of its push for itself.</p>`
      : p.kind === "resistor" || p.kind === "variable" || p.kind === "lamp" ? `<p class="eq"><i>V = IR</i><br>${volts(v)} = ${I(i)} × ${num(v / i, 2)} Ω</p><p>${p.kind === "lamp" ? "The filament's resistance is high because it is hot. Cold, it is far lower." : "Twice the volts would push twice the current through it."}</p>` : "";
    return main + split ? `<section class="sum"><h2>What happens here</h2>${main}${split}</section>` : "";
  }
  function side() {
    const [n, u] = amps(now.main).split(" "), sw = Object.keys(S.parts).find((g) => S.parts[g].kind === "switch");
    const top = $("#side").scrollTop;
    $("#side").innerHTML = `<h1>What makes a circuit work?</h1><p>A cell can only push charge round a complete loop. Join the parts, right or wrong, and see what really happens.</p>
      <p class="big">${n}<small> ${u} from the battery</small></p>
      <button class="btn go" data-do="main"${sw ? "" : " disabled"}>${sw && S.parts[sw].open ? "Close the switch" : "Open the switch"}</button>
      ${tries()}${card()}${sums()}
      <div class="set"><span>Start from a circuit</span>${opts("Start from a circuit", Object.entries(START).map(([k, v]) => [k, v[0]]), S.from, "start")}</div>
      ${S.probes ? `<div class="set"><span>Kind of voltmeter</span>${opts("Kind of voltmeter", [["digital", "Digital, 10 MΩ"], ["needle", "Needle, 10 kΩ"]], S.meter, true)}</div>` : ""}`;
    $("#side").scrollTop = top;
  }
  function tray() {
    $(".tray").innerHTML = `<button data-tool="charge" aria-pressed="${S.charge}" data-tip="Moving charge|Dots move the way the current flows, faster for more current">Moving charge</button><button data-tool="volt" aria-pressed="${!!S.probes}" data-tip="Voltmeter|Goes across the part you press. Drag its two ends to any post">Voltmeter</button><button data-tool="posts" aria-pressed="${S.posts}" data-tip="Volts at each post|How far each post is above the battery's minus">Volts at posts</button><button data-tool="undo"${S.past.length ? "" : " disabled"}>Undo</button><button data-tool="clear"${Object.keys(S.parts).length ? "" : " disabled"}>Clear</button>`;
  }
  function box() {
    const look = { ...CB.parts, test: CB.parts.coin, switch: CB.parts.switchClosed };
    const [x, y] = at(0, 0, 14);
    $("#box").innerHTML = Object.entries(KINDS).map(([k, [name, does]]) => `<button data-part="${k}" aria-pressed="${S.hold === k}" data-tip="${name}|${does}"><svg viewBox="${x - 58} ${y - 44} 116 74" aria-hidden="true"${k === "resistor" ? ` style="${bandsOf(100)}"` : ""}>${look[k].h}</svg>${name}</button>`).join("");
  }

  // ---------- the graph under the bench ----------
  const curves = new Map();
  function graph() {
    const isBreak = S.graph === "break", g = S.pick, p = S.parts[g], el = $("#graph");
    const w = el.clientWidth, h = Math.max(110, el.clientHeight - 46), L = 58, B = 40, T = 12, Rr = 20;
    let xs, ys, xl, yl, line = "", dot = "", say = "", ticksX, ticksY;
    const X = (v) => L + (v / xs) * (w - L - Rr), Y = (v) => h - B - (v / ys) * (h - B - T);
    const path = (list) => "M" + list.map(([a, b]) => `${n1(X(a))} ${n1(Y(b))}`).join("L");
    if (isBreak) {
      xs = 20; ys = 4; xl = "Each of two equal resistors (kΩ)"; yl = "Voltmeter reads (V)"; ticksX = [0, 5, 10, 15, 20]; ticksY = [0, 1, 2, 3, 4];
      const read = (k, meter) => { const id = `${k} ${meter}`; if (!curves.has(id)) { const q = set(`${FOUR} h02:resistor h12:link h22:resistor h32:link`); q.h02.ohms = q.h22.ohms = Math.max(k * 1000, 1); curves.set(id, solve(q, { probes: ["22", "32"], meter }).volt); } return curves.get(id); };
      const pts = Array.from({ length: 41 }, (_, i) => Math.max(0.1, i / 2));
      line = `<path class="gf" d="${path([[0, 3], [20, 3]])}"/><path class="gl" d="${path(pts.map((k) => [k, read(k, S.meter)]))}"/><text x="${X(19.8)}" y="${Y(3) - 8}" style="text-anchor:end">The formula: half of 6 V, always</text>`;
      if (S.from === "share" && S.parts.h22?.kind === "resistor" && S.parts.h02?.ohms === S.parts.h22.ohms && S.probes?.join() === "22,32") { const k = S.parts.h22.ohms / 1000; dot = `<circle cx="${X(k)}" cy="${Y(now.volt)}" r="6" fill="var(--red)"/>`; say = `${volts(now.volt)} across ${ohms(S.parts.h22.ohms)}`; }
      else say = "Start from Sharing the volts to see your reading";
    } else {
      xl = "Volts across it (V)"; yl = "Current (mA)";
      if (p && ["lamp", "resistor", "variable"].includes(p.kind)) {
        const e = now.each[g], r = Math.max(p.ohms, 0.1), f = (v) => (p.kind === "lamp" ? lampAt(LAMP, v).current : v / r) * 1e3;
        xs = 9; const big = f(9), step = 10 ** Math.floor(Math.log10(big)); ys = [1, 2, 5, 10].map((m) => m * step).find((m) => m >= big * 0.999); ticksX = [0, 1.5, 3, 4.5, 6, 7.5, 9]; ticksY = [0, ys / 2, ys];
        line = `<path class="gl" d="${path(Array.from({ length: 61 }, (_, i) => [(i * 9) / 60, f((i * 9) / 60)]))}"/>`;
        dot = `<circle cx="${X(Math.abs(e.v))}" cy="${Y(Math.abs(e.i) * 1e3)}" r="6" fill="var(--red)"/>`;
        say = `${volts(Math.abs(e.v))}, ${amps(e.i)}`;
      } else { xs = 9; ys = 100; ticksX = [0, 1.5, 3, 4.5, 6, 7.5, 9]; ticksY = [0, 50, 100]; say = "Press a lamp or a resistor to see its line"; }
    }
    el.innerHTML = `<div class="gh"><b>${isBreak ? "Where the formula breaks" : p ? KINDS[p.kind][0] : "The part you pick"}</b><div class="seg" role="group" aria-label="Graph"><button data-graph="part" aria-pressed="${!isBreak}">Current and volts</button><button data-graph="break" aria-pressed="${isBreak}">The voltmeter's share</button></div><span class="now">${say}</span></div>
      <svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${ticksY.map((v) => `<path stroke="var(--rule)" d="M${L} ${n1(Y(v))}H${w - Rr}"/><text x="${L - 9}" y="${Y(v) + 4}" style="text-anchor:end">${+v.toPrecision(3)}</text>`).join("")}${ticksX.map((v) => `<path stroke="var(--rule)" d="M${n1(X(v))} ${T}V${h - B}"/><text x="${X(v)}" y="${h - B + 17}" style="text-anchor:middle">${v}</text>`).join("")}<text x="${w - Rr}" y="${h - 6}" style="text-anchor:end;fill:var(--soft)">${xl}</text><text x="${L + 8}" y="${T + 13}" style="fill:var(--soft)">${yl}</text>${line}${dot}</svg>`;
  }

  // ---------- everything, each time something changes ----------
  function render() {
    const f = document.activeElement?.closest?.("[data-gap],[data-part],[data-do],[data-tool],[data-opt],[data-start],[data-graph]"), key = f && Object.entries(f.dataset).find(([k]) => k !== "tip"), root = f?.closest("#bench,#diagram,#side,#box,#graph")?.id;
    settle(); drawBench(); drawDiagram(); side(); tray(); box(); graph();
    $("#hint").textContent = verdict();
    $("#hint").style.color = now.main > 1 || S.said ? "var(--warn)" : "";
    $("#stage").classList.toggle("holding", !!S.hold);
    if (key && root) $(`#${root} [data-${key[0]}="${key[1]}"]`)?.focus({ preventScroll: true });
  }

  // Dots drift with the current: always the same number of them, faster for more.
  const still = matchMedia("(prefers-reduced-motion:reduce)");
  let before = 0;
  const far = {};
  requestAnimationFrame(function tick(t) {
    const dt = Math.min(0.05, (t - before) / 1000); before = t;
    for (const el of $$("#q .q")) {
      const i = +el.dataset.i, g = el.getAttribute("d");
      const speed = Math.sign(i) * Math.min(260, 14 + Math.abs(i) * 900);
      far[g] = (((far[g] ?? 0) + (still.matches ? 0 : speed * dt)) % 20 + 20) % 20;
      el.style.strokeDasharray = "0 20"; el.style.strokeDashoffset = 10 - far[g];
    }
    requestAnimationFrame(tick);
  });

  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-gap],[data-part],[data-do],[data-tool],[data-opt],[data-start],[data-graph]");
    if (!t || moved) return;
    const d = t.dataset, p = S.parts[S.pick];
    if (d.gap) press(d.gap);
    else if (d.part) { S.hold = S.hold === d.part ? null : d.part; S.said = ""; render(); }
    else if (d.start) change(() => start(d.start));
    else if (d.graph) { S.graph = d.graph; render(); }
    else if (d.opt) change(() => { if (d.opt in METERS) S.meter = d.opt; else S.parts[S.pick] = { ...p, ...(p.kind === "test" ? { holds: d.opt } : { ohms: +d.opt }) }; if (S.from === "share" && p?.kind === "resistor" && !(d.opt in METERS)) for (const g of ["h02", "h22"]) if (S.parts[g]) S.parts[g] = { ...S.parts[g], ohms: +d.opt }; });
    else if (d.tool === "undo") { const [a, b, c] = JSON.parse(S.past.pop()); Object.assign(S, { parts: a, probes: b, from: c, said: "", hold: null }); render(); }
    else if (d.tool === "clear") change(() => Object.assign(S, { parts: {}, pick: null, probes: null, from: null }));
    else if (d.tool === "volt") { const q = S.pick && S.parts[S.pick] ? place(S.pick) : place(Object.keys(S.parts)[0] ?? "h12"); S.probes = S.probes ? null : [q.a, q.b]; render(); }
    else if (d.tool) { S[d.tool] = !S[d.tool]; render(); }
    else if (d.do === "main") change(() => { const g = Object.keys(S.parts).find((k) => S.parts[k].kind === "switch"); S.parts[g] = { ...S.parts[g], open: !S.parts[g].open }; });
    else change(() => { if (d.do === "out") { const { [S.pick]: _, ...rest } = S.parts; S.parts = rest; S.pick = null; S.from = null; } else S.parts[S.pick] = { ...p, ...(d.do === "flip" ? { open: !p.open } : d.do === "turn" ? { turned: !p.turned } : { blown: false }) }; });
  });
  document.addEventListener("input", (e) => { if (e.target.matches("[data-knob]")) { S.parts[S.pick] = { ...S.parts[S.pick], ohms: +e.target.value }; settle(); drawBench(); drawDiagram(); graph(); e.target.previousElementSibling.textContent = `Resistance, ${e.target.value} Ω`; } });
  document.addEventListener("change", (e) => e.target.matches("[data-knob]") && render());
  document.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && e.target.dataset?.gap) { e.preventDefault(); press(e.target.dataset.gap); }
    else if (e.key === "Escape" && S.hold) { S.hold = null; render(); }
    else if ((e.key === "Delete" || e.key === "Backspace") && S.parts[S.pick] && !e.target.matches("input")) change(() => { const { [S.pick]: _, ...rest } = S.parts; S.parts = rest; S.pick = null; S.from = null; });
  });

  // Drag a part from the box to a gap, or a voltmeter's end to a post.
  let drag = null, moved = false;
  const gapAt = (e) => document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.dataset?.gap && !S.parts[n.dataset.gap])?.dataset.gap;
  document.addEventListener("pointerdown", (e) => {
    moved = false;
    const b = e.target.closest("[data-part]"), pr = e.target.closest("[data-probe]");
    if (b && e.pointerType !== "touch") drag = { part: b.dataset.part, x: e.clientX, y: e.clientY };
    if (pr) { drag = { probe: +pr.dataset.probe }; e.preventDefault(); }
  });
  document.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (drag.part) {
      if (!moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
      if (!moved) { moved = true; S.hold = drag.part; render(); }
      const g = gapAt(e);
      for (const n of $$(".gap.over")) n.classList.remove("over");
      if (g) for (const n of $$(`[data-gap="${g}"]`)) n.classList.add("over");
    } else {
      const q = new DOMPoint(e.clientX, e.clientY).matrixTransform(diagram.getScreenCTM().inverse());
      const c = Math.max(0, Math.min(CB.cols - 1, Math.round(q.x / D))), r = Math.max(0, Math.min(CB.rows - 1, Math.round(q.y / D))), n = `${c}${r}`;
      if (n !== S.probes[drag.probe] && n !== S.probes[1 - drag.probe]) { S.probes[drag.probe] = n; render(); }
    }
  });
  document.addEventListener("pointerup", (e) => {
    if (drag?.part && moved) { const g = gapAt(e), k = drag.part; S.hold = null; if (g) put(k, g); else render(); setTimeout(() => (moved = false)); }
    drag = null;
  });
  $(".logo").innerHTML = LOGO;
  addEventListener("resize", () => { drawBench(); graph(); });
  start(START[location.hash.slice(1)] ? location.hash.slice(1) : "one");
  render();
  globalThis.BOARD = { S, solve, get now() { return now; } };
}
