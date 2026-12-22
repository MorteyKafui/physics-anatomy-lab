{
  const STEPS = ["Introduction", "Build", "Measure", "Tabulate", "Plot", "Analyse", "Your notes", "Report"];
  const LENGTHS = [0.4, 0.55, 0.7, 0.85, 1];
  // Readings of 20 swings taken in today's lab, used as sample readings on this board.
  const SAMPLE = [25.46, 29.8, 33.62, 37.04, 40.18];
  const ACCEPTED = 9.78, SWING = (8 * Math.PI) / 180, N = 20;
  const PARTS = [
    ["base", "Base plate", "Heavy, so the stand cannot rock and add a swing of its own.", "Stand it near the bench edge, so the bob can hang past the bench."],
    ["rod", "Retort stand rod", "Holds the pivot at a fixed height above the bench.", "Screw it firmly into the base. A loose rod wobbles."],
    ["clamp", "Boss and clamp", "Sets the height of the pivot.", "Tighten both screws before you measure anything."],
    ["cork", "Split cork", "Grips the thread so the pivot cannot move.", "Put the thread between the halves. The bottom of the cork is the pivot."],
    ["thread", "Thread", "Light, and does not stretch.", "Its length l runs from the cork to the centre of the bob."],
    ["bob", "Bob", "A small, dense sphere.", "Pull it aside a little, less than 10°, and let go without pushing."],
    ["watch", "Stopwatch", "Reads to 0.01 s, but your reaction time is far longer. That is why you time 20 swings.", "Start it as the bob passes the mark, and say zero."],
  ];
  const SLOT = { base: "bench", rod: "base-socket", clamp: "rod", cork: "clamp-jaw", thread: "cork", bob: "thread-end", watch: "bench-corner" };
  const S = { step: 0, beat: 0, id: "pendulum", length: 0.8, part: "cork", built: {}, sound: true, held: calm, labels: false, zoom: 1, x: 0, y: 0, t: 0, watch: 0, on: false, count: 0, runs: [], angle: 8, own: false, plotted: [], guide: false, line: null, best: false, cur: { x: 0, y: 0 }, msg: "", kind: "" };
  const app = $("#app"), panel = $("#panel"), fig = $("#fig");
  $(".logo").innerHTML = LOGO;
  $("#switch").insertAdjacentHTML("beforeend", ic("down"));
  const bench = livePendulum(fig, { length: S.length });
  const T = (l, a = S.angle) => periodOf(l, ACCEPTED, (a * Math.PI) / 180);
  // The second sample timing is worked out by the site's own physics; the first was timed in today's lab.
  const samples = (l) => [SAMPLE[LENGTHS.indexOf(l)], +(N * T(l, 8)).toFixed(2)].map((t) => ({ l, a: 8, t }));
  const lengths = () => [...new Set(S.runs.map((r) => r.l))].sort((a, b) => a - b);
  const rows = () => lengths().map((l) => { const ts = S.runs.filter((r) => r.l === l).map((r) => r.t), t = ts.reduce((a, b) => a + b, 0) / ts.length; return { l, n: ts.length, t, T: t / N, T2: (t / N) ** 2 }; });
  const changed = () => { S.plotted = []; S.line = null; S.best = false; };
  const fit = () => ANALYSIS.fitLine(rows().filter((r) => r.t).map((r) => ({ x: r.l, y: r.T2 })));

  // ---------- frame ----------
  const go = (n) => { S.step = n; S.msg = ""; S.on = false; if (n > 1) S.built = { ...SLOT }; zoomTo(1); draw(); };
  function zoomTo(z) { S.zoom = Math.min(4, Math.max(1, z)); if (S.zoom === 1) S.x = S.y = 0; place(); }
  function place() { fig.style.transform = `translate(${S.x}px,${S.y}px) scale(${S.zoom})`; $("#pc").textContent = Math.round(S.zoom * 100) + "%"; }
  function view(id) { $$(".view").forEach((v) => v.classList.toggle("on", v.id === id)); $("#loupe").style.display = "none"; }
  function draw() {
    app.classList.toggle("intro", S.step === 0 && S.id === "pendulum");
    $("#steps").innerHTML = STEPS.map((s, i) => `<li><button class="${i === S.step ? "now" : i < S.step ? "done" : ""}" ${i === S.step ? 'aria-current="step"' : ""} data-go="${i}">${i < S.step ? ic("tick") : ""}${s}</button></li>`).join("");
    $("#steps .now").scrollIntoView({ block: "nearest", inline: "center" });
    $("#hold").innerHTML = ic(S.held ? "play" : "pause");
    $("#hold").setAttribute("aria-pressed", S.held);
    $("#hold").style.display = S.step === 2 || S.step === 0 ? "" : "none";
    $("#count").classList.toggle("on", S.sound && S.step === 2);
    $("#keys").classList.toggle("on", S.labels);
    $("#lab").setAttribute("aria-pressed", S.labels);
    if (S.id !== "pendulum") return other();
    view(S.step < 3 ? "vbench" : S.step === 4 ? "vgraph" : "vpaper");
    $("#vpaper>div").classList.toggle("wide", S.step === 3);
    app.classList.toggle("tabling", S.step === 3 && S.id === "pendulum");
    if (S.step !== 3) table.leave();
    const letters = S.labels ? Object.fromEntries(PARTS.map(([p], i) => [p, "ABCDEFG"[i]])) : undefined;
    $("#keys").innerHTML = PARTS.map(([, n], i) => `<b>${"ABCDEFG"[i]}</b>${n}`).join("<br>");
    const a = S.step === 1 ? S.built : SLOT;
    const next = PARTS.find(([p]) => !a[p]);
    bench.set({ assembly: a, letters, highlight: S.step === 0 && S.beat === 2 ? S.part : undefined, lit: S.step === 1 && next ? [SLOT[next[0]]] : [] });
    [intro, build, measure, tabulate, plot, analyse, notes, report][S.step]();
  }
  // Exam mode opens the exam for the experiment on the bench; the shelf's own button opens the list.
  const exams = () => $$('a[href^="exam.html"]').forEach((a) => { if (!a.closest("#shelf")) a.href = `exam.html#${S.id}`; });
  const say = (html) => { const was = $("h1", panel)?.textContent, at = panel.scrollTop; panel.innerHTML = `<div>${html}</div>`; const same = was === $("h1", panel)?.textContent; if (same) panel.firstChild.style.animation = "none"; panel.scrollTop = same ? at : 0; exams(); };
  const now = (text, kind = "") => `<p class="now-do ${kind}" role="status">${text}</p>`;

  // ---------- 1 Introduction ----------
  function intro() {
    const l = S.length;
    const beats = [
      () => `<h1>How strong is gravity where you stand?</h1><p>A ball on a thread can tell you. Its swings keep time, and only two things set how long one takes: the length of the thread and the pull of gravity.</p><p>You will time some swings, draw one graph, and read the strength of gravity, g, from its slope.</p><dl><div><dt>Why it matters</dt><dd>Pendulums kept the world's best clocks running for more than two hundred years, and surveyors carried them to map how gravity changes from place to place.</dd></div><div><dt>What you need to know first</dt><dd>How to read a ruler and a stopwatch. Everything else is explained as you go.</dd></div></dl>`,
      () => `<h1>Longer thread, slower swing</h1><p>Move the slider and watch the bob. One full swing is there and back.</p><div class="field"><label for="il">Length of the thread, l</label><output>${(l * 100).toFixed(0)} cm</output><input id="il" type="range" min="0.3" max="1" step="0.01" value="${l}"></div><div class="watch"><span id="iT">${T(l).toFixed(2)}</span><small>s for one swing, T</small></div><p>Make the thread four times as long and the swing takes twice as long. That is why your graph will use T², not T: T² against l is a straight line, and straight lines are easy to read.</p><p>A heavier bob would swing in the same time.</p>`,
      () => { const p = PARTS.find(([k]) => k === S.part); return `<h1>What is on your bench</h1><p>Choose a part and it lights up on the bench.</p><div class="parts">${PARTS.map(([k, n]) => `<button data-part-pick="${k}" aria-pressed="${k === S.part}">${n}</button>`).join("")}</div><dl><div><dt>What it is for</dt><dd>${p[2]}</dd></div><div><dt>How to handle it</dt><dd>${p[3]}</dd></div></dl>`; },
      () => `<h1>What you will do</h1><ol class="plan"><li><b>Build</b><span>Put the stand together, from the base up</span></li><li><b>Measure</b><span>Time 20 swings at five lengths</span></li><li><b>Tabulate</b><span>Turn each time into T, then T²</span></li><li><b>Plot</b><span>Put five crosses on a graph and draw one line</span></li><li><b>Analyse</b><span>Read the slope and work out g</span></li><li><b>Report</b><span>Read your notes, then write it up</span></li></ol><p>Done this before? <a href="exam.html" style="color:var(--red2)">Sit it as an exam</a>: one hour, no help.</p><dl><div><dt>Words you will meet</dt><dd>Oscillation: one full swing, there and back.<br>Period, T: the time for one oscillation.<br>Slope: how steep the line is, rise over run.</dd></div></dl>`,
    ];
    say(beats[S.beat]() + `<div class="beats">${S.beat ? '<button class="btn" data-beat="-1">Back</button>' : ""}${beats.map((_, i) => `<i class="${i <= S.beat ? "on" : ""}"></i>`).join("")}<button class="btn go" data-beat="1">${S.beat < 3 ? "Next" : "Start building"}</button></div>`);
  }
  // ---------- 2 Build, with the check in it ----------
  function build() {
    const next = PARTS.find(([p]) => !S.built[p]);
    const checks = [["The thread is gripped between the two halves of the cork", S.built.thread], ["The rule reads l from the cork to the centre of the bob", S.built.bob], ["The bob will be pulled aside less than 10°", S.built.bob], ["Everything is on the bench", !next]];
    say(`<h1>Set up the pendulum</h1><p>Each part holds the next one, from the base up.</p>${next ? now(`Next: the ${next[1].toLowerCase()}. ${next[2]}`) : now("Everything is right. Next, take the readings.", "ok")}<div class="parts">${PARTS.map(([p, n]) => `<button data-build="${p}" ${S.built[p] ? "disabled" : ""} aria-pressed="${!!S.built[p]}">${n}</button>`).join("")}</div><ul class="ticks">${checks.map(([c, ok]) => `<li class="${ok ? "ok" : ""}">${ic("tick")}<span>${c}</span></li>`).join("")}</ul><p>These four used to be a step of their own. Now they tick as you build.</p><div class="row"><button class="btn" data-act="buildall">Build it for me</button><button class="btn go" data-go="2" ${next ? "disabled" : ""}>Take readings</button></div>`);
  }
  // ---------- 3 Measure ----------
  function hint() {
    if (S.msg) return now(S.msg, S.kind);
    if (S.on) return now("Count each time the bob passes the red mark going the same way. Stop on 20.");
    if (S.angle >= 10) return now(`At ${S.angle}° each swing takes ${((T(S.length) / T(S.length, 0.1) - 1) * 100).toFixed(1)}% longer than the formula says, so your g comes out low. Keep the pull under 10°.`, "hm");
    const k = lengths().length;
    if (k >= 5 && S.runs.length === k) return now("Five lengths timed. Time each one again for a steadier mean, or fill in the table.", "ok");
    if (k >= 5) return now("You have enough lengths for a graph. Add more if you like, or fill in the table.", "ok");
    return now(`Length ${(S.length * 100).toFixed(1)} cm. Press Start as the bob passes the red mark, and say zero.`);
  }
  function measure() {
    if (!S.runs.length && !S.on && !S.msg && !S.own) S.length = LENGTHS[0];
    const done = lengths();
    say(`<h1>Time 20 swings</h1><div id="mh">${hint()}</div>
      ${numHtml({ k: "len", label: "Length, l", unit: "cm", v: +(S.length * 100).toFixed(1), min: 40, max: 100, step: 0.1, fine: 0.1, coarse: 1, places: 1, off: S.on })}
      <div class="chips" role="group" aria-label="Suggested lengths">${LENGTHS.map((l) => `<button data-len="${l}" aria-pressed="${Math.abs(l - S.length) < 1e-6}" ${S.on ? "disabled" : ""}>${done.includes(l) ? ic("tick") : ""}${(l * 100).toFixed(0)}</button>`).join("")}</div>
      ${numHtml({ k: "ang", label: "Pull the bob aside", unit: "°", v: S.angle, min: 1, max: 30, step: 1, fine: 1, coarse: 5, off: S.on })}
      <div><div class="watch"><span id="w">${S.watch.toFixed(2)}</span><small>s</small></div></div>
      <div class="row"><button class="btn ${S.on ? "lite" : "go"}" data-act="watch">${S.on ? "Stop" : "Start"}</button><button class="btn" data-act="zero">Reset</button></div>
      <table><thead><tr><th>l / m</th><th>t for 20 / s</th><th>Pull</th><th></th></tr></thead><tbody>${S.runs.map((r, j) => ({ ...r, j })).sort((x, y) => x.l - y.l || x.j - y.j).map((r) => `<tr class="${r.l === S.length ? "cur" : ""}"><td>${r.l.toFixed(3)}</td><td>${r.t.toFixed(2)}</td><td>${r.a}°</td><td class="rmc"><button class="rm" data-rm="${r.j}" aria-label="Remove ${r.t.toFixed(2)} s at ${r.l.toFixed(3)} m" data-tip="Remove this reading">${ic("x")}</button></td></tr>`).join("") || '<tr><td colspan="4">Your readings appear here.</td></tr>'}</tbody></table>
      ${done.length >= 5 ? '<button class="btn go" data-go="3">Fill in the table</button>' : ""}
      <div class="sample">On this board only: skip the waiting.<div class="row">${S.on ? '<button class="btn" data-act="skip">Jump to swing 18</button>' : ""}<button class="btn" data-act="sample">Use sample readings</button></div></div>`);
  }
  onNum(panel, (k, v) => {
    if (k === "ang") S.angle = v; else { S.length = +(v / 100).toFixed(3); S.own = true; }
    S.watch = 0; S.count = 0; S.msg = ""; S.kind = "";
    $("#mh").innerHTML = hint();
    $$("[data-len]", panel).forEach((b) => b.setAttribute("aria-pressed", Math.abs(b.dataset.len - S.length) < 1e-6));
  });
  const need = () => { let add = false; for (const l of LENGTHS) if (lengths().length < 5 && !lengths().includes(l)) { S.runs.push(...samples(l)); add = true; } if (add) changed(); };
  const table = makeTable({ host: $("#vpaper>div"), panel, say, now, onDone: () => go(4) });
  // ---------- 4 Tabulate ----------
  function tabulate() { need(); table.show(S.runs.map((r, i) => ({ id: String(i), l: r.l, t: r.t }))); }
  // ---------- 5 Plot ----------
  const XS = 200, YS = 40; // mm per metre, mm per s²: 2 cm to 0.1 m, 2 cm to 0.5 s²
  const px = (x) => x * XS, py = (y) => 180 - y * YS;
  function ink() {
    let d = ["", "", ""];
    for (let x = 0; x <= 240; x += 2) d[x % 20 ? (x % 10 ? 0 : 1) : 2] += `M${x} 0V180`;
    for (let y = 0; y <= 180; y += 2) d[y % 20 ? (y % 10 ? 0 : 1) : 2] += `M0 ${180 - y}H240`;
    let s = `<rect x="-17" y="-9" width="266" height="204" fill="#fff"/><path d="${d[0]}" stroke="#cfe7c8" stroke-width=".18"/><path d="${d[1]}" stroke="#8fc98a" stroke-width=".22"/><path d="${d[2]}" stroke="#4f8f4a" stroke-width=".32"/><g font-family="Geist Mono,monospace" font-size="4.200" fill="#141414">`;
    for (let i = 0; i <= 12; i++) s += `<text x="${i * 20}" y="186" text-anchor="middle">${(i / 10).toFixed(1)}</text>`;
    for (let i = 0; i <= 9; i++) s += `<text x="-2" y="${181.5 - i * 20}" text-anchor="end">${(i / 2).toFixed(1)}</text>`;
    s += `<text x="240" y="193" text-anchor="end" font-size="5">l / m</text><text x="-2" y="-3" text-anchor="middle" font-size="5">T² / s²</text></g>`;
    const R = rows(), k = S.plotted.length;
    if (S.guide && k < R.length) s += `<path d="M${px(R[k].l)} 180V${py(R[k].T2)}H0" fill="none" stroke="#6d5bd8" stroke-width=".7" stroke-dasharray="2.500 1.800"/><circle cx="${px(R[k].l)}" cy="${py(R[k].T2)}" r="3" fill="none" stroke="#6d5bd8" stroke-width=".6"/>`;
    s += S.plotted.map((p) => `<path d="M${p.x - 2} ${p.y - 2}l4 4m0-4l-4 4" stroke="#b86e00" stroke-width=".7" fill="none"/>`).join("");
    if (S.line) s += `<path d="M0 ${S.line[0]}L230 ${S.line[1]}" stroke="#f0482a" stroke-width=".7"/>` + (S.best ? "" : [[0, 0], [230, 1]].map(([x, i]) => `<circle data-end="${i}" cx="${x}" cy="${S.line[i]}" r="4.500" fill="#f0482a" fill-opacity=".25" stroke="#f0482a" stroke-width=".7" style="cursor:ns-resize"/>`).join(""));
    if (S.best) { const f = S.line, y = (x) => f[0] + ((f[1] - f[0]) * x) / 230; s += `<path d="M40 ${y(40)}H210V${y(210)}" fill="#6d5bd81f" stroke="#6d5bd8" stroke-width=".6"/><g font-family="Geist Mono,monospace" font-size="5" fill="#4a3cb0"><text x="125" y="${y(40) + 7}" text-anchor="middle">0.85 m</text><text x="212" y="${(y(40) + y(210)) / 2}">${((y(40) - y(210)) / YS).toFixed(2)} s²</text></g>`; }
    $("#ink").innerHTML = s;
  }
  function plot() {
    need(); ink();
    if (S.plotted.length >= rows().length) $("#loupe").style.display = "none";
    const R = rows(), k = S.plotted.length;
    const task = k < R.length
      ? `Point ${k + 1} of ${R.length}. Go along to l = ${R[k].l.toFixed(2)} m, then up to T² = ${R[k].T2.toFixed(2)} s². Click there.`
      : !S.line ? "" : S.best ? "Your line is balanced, with points close to it on both sides. The triangle on it gives the slope." : "Drag the two red ends until the line runs through the middle of the crosses.";
    say(`<h1>Plot T² against l</h1>${S.msg ? now(S.msg, S.kind) : ""}${now(task, S.best ? "ok" : "")}<table><thead><tr><th>l / m</th><th>T² / s²</th><th></th></tr></thead><tbody>${R.map((r, i) => `<tr class="${i === k ? "cur" : ""}"><td>${r.l.toFixed(2)}</td><td>${r.T2.toFixed(2)}</td><td class="ok">${i < k ? "plotted" : ""}</td></tr>`).join("")}</tbody></table>
      <div class="row">${k < R.length ? `<button class="btn" data-act="guide">${S.guide ? "Hide the guide lines" : "Show me where"}</button>` : ""}<button class="btn" data-act="undo" ${k ? "" : "disabled"}>Undo</button>${S.best ? "" : '<button class="btn" data-act="forme">Draw it for me</button>'}</div>
      ${S.best ? '<button class="btn go" data-go="5">Find g from the slope</button>' : "<p>Each small square is 0.01 m across and 0.05 s² up. The magnifier follows your pointer, and arrow keys move the cross.</p>"}`);
  }
  const mm = (e) => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($("#paper").getScreenCTM().inverse()); return { x: p.x, y: p.y }; };
  function cross(x, y, cx, cy) {
    S.cur = { x: Math.min(240, Math.max(0, Math.round(x))), y: Math.min(180, Math.max(0, Math.round(y))) };
    const lp = $("#loupe"), b = $("#vgraph").getBoundingClientRect(), w = innerWidth < 760 ? 140 : 210;
    lp.style.display = S.best ? "none" : "block";
    if (cx === undefined) { const q = new DOMPoint(S.cur.x, S.cur.y).matrixTransform($("#paper").getScreenCTM()); cx = q.x; cy = q.y; }
    lp.style.left = Math.max(4, cx - b.left + (cx - b.left > b.width - w - 40 ? -w - 24 : 24)) + "px";
    lp.style.top = Math.max(4, cy - b.top - w - 16) + "px";
    $("#lsvg").setAttribute("viewBox", `${S.cur.x - 10} ${S.cur.y - 10} 20 20`);
    $("#lx").setAttribute("d", `M${S.cur.x - 10} ${S.cur.y}h20M${S.cur.x} ${S.cur.y - 10}v20`);
  }
  function mark() {
    const R = rows(), k = S.plotted.length;
    if (k >= R.length) return;
    const dx = Math.round((S.cur.x - px(R[k].l)) / 2), dy = Math.round((py(R[k].T2) - S.cur.y) / 2);
    const off = [];
    if (dx) off.push(`${Math.abs(dx)} small square${Math.abs(dx) > 1 ? "s" : ""} too far ${dx > 0 ? "right" : "left"}`);
    if (dy) off.push(`${Math.abs(dy)} small square${Math.abs(dy) > 1 ? "s" : ""} too ${dy > 0 ? "high" : "low"}`);
    if (off.length) { S.msg = `Not quite: ${off.join(" and ")}. Count again from the nearest thick line.`; S.kind = "hm"; }
    else { S.plotted.push({ ...S.cur }); S.msg = "Right."; S.kind = "ok"; if (S.plotted.length === R.length) { S.line = [150, 10]; S.msg = R.length === 5 ? "All five are right." : `All ${R.length} are right.`; } }
    plot();
  }
  const bestLine = () => { const f = fit(); return [py(f.intercept), py(f.intercept + f.slope * 1.15)]; };
  let end = null;
  const sheet = $("#sheet");
  sheet.addEventListener("pointermove", (e) => {
    const p = mm(e);
    if (end !== null) { S.line[end] = Math.min(186, Math.max(-6, p.y)); ink(); }
    else if (S.plotted.length < rows().length) cross(p.x, p.y, e.clientX, e.clientY);
  });
  sheet.addEventListener("pointerdown", (e) => {
    const h = e.target.closest("[data-end]");
    if (h) { end = +h.dataset.end; sheet.setPointerCapture(e.pointerId); return; }
    if (S.plotted.length < rows().length) { const p = mm(e); cross(p.x, p.y, e.clientX, e.clientY); if (e.pointerType === "mouse") mark(); }
  });
  sheet.addEventListener("pointerup", (e) => {
    // A finger covers the paper, so on touch the cross goes down when the finger lifts.
    if (end === null) { if (e.pointerType !== "mouse" && S.plotted.length < rows().length) mark(); return; }
    end = null;
    const b = bestLine();
    if (Math.abs(b[0] - S.line[0]) < 4 && Math.abs(b[1] - S.line[1]) < 4) { S.best = true; S.msg = ""; }
    else { S.kind = "hm"; S.msg = S.line[0] - b[0] > 4 ? "The left end is too low." : b[0] - S.line[0] > 4 ? "The left end is too high." : S.line[1] > b[1] ? "The right end is too low." : "The right end is too high."; }
    plot();
  });
  sheet.addEventListener("pointerleave", () => ($("#loupe").style.display = "none"));
  sheet.addEventListener("keydown", (e) => {
    const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (m && S.plotted.length < rows().length) { const k = e.shiftKey ? 10 : 1; cross(S.cur.x + m[0] * k, S.cur.y + m[1] * k); e.preventDefault(); }
    if (e.key === "Enter") mark();
  });
  // ---------- 6 to 8 ----------
  const done = () => { need(); S.plotted = rows().map((r) => ({ x: Math.round(px(r.l)), y: Math.round(py(r.T2)) })); S.line = bestLine(); S.best = true; };
  function analyse() {
    need(); const f = fit(), g = PHYS.gFromSlope(f.slope);
    $("#vpaper>div").innerHTML = `<h1>From slope to g</h1><p class="big">slope = ${f.slope.toFixed(3)} s² m⁻¹<br>g = 4π² ÷ slope<br>g = 39.48 ÷ ${f.slope.toFixed(3)}<br>g = ${g.toFixed(2)} m s⁻²</p><p>Worked out from your readings by the site's own analysis and physics code.</p>`;
    say(`<h1>Find g</h1><p>The slope of your line is 4π² ÷ g. So g is 4π² ÷ slope.</p>${now(`Your value is g = ${g.toFixed(2)} m s⁻².`, "ok")}<button class="btn go" data-go="6">Read your notes</button>`);
  }
  function notes() {
    need(); const f = fit(), g = PHYS.gFromSlope(f.slope), R = rows();
    const res = R.map((r) => r.T2 - f.intercept - f.slope * r.l), wi = res.map(Math.abs).indexOf(Math.max(...res.map(Math.abs)));
    const slip = 0.2, share = (slip / R[0].t) * 100, one = (slip / R[0].T) * 100, off = Math.abs(ANALYSIS.percentDifference(g, ACCEPTED));
    $("#vpaper>div").innerHTML = `<h1>What your work shows</h1>
      <div class="note"><div><h2>Your value of g is close to the accepted one</h2><p>The accepted value here is ${ACCEPTED} m s⁻². Yours is ${off.toFixed(1)}% away, which is well inside what a hand-held stopwatch allows.</p></div><p class="num">${g.toFixed(2)}<small>m s⁻²</small></p></div>
      <div class="note"><div><h2>Timing 20 swings protected you</h2><p>If your thumb was ${slip} s late at ${R[0].l.toFixed(2)} m, that is ${share.toFixed(1)}% of your ${R[0].t.toFixed(2)} s. Timing one swing, the same slip would have been ${one.toFixed(0)}%.</p></div><p class="num">${share.toFixed(1)}%<small>not ${one.toFixed(0)}%</small></p></div>
      <div class="note"><div><h2>${Math.abs(res[wi]) < 0.05 ? "Every point sits on your line" : "One point is worth timing again"}</h2><p>${Math.abs(res[wi]) < 0.05 ? `The furthest is l = ${R[wi].l.toFixed(2)} m, and it is less than one small square away. Nothing needs repeating, but you can.` : `At l = ${R[wi].l.toFixed(2)} m the cross is ${Math.round(Math.abs(res[wi]) / 0.05)} small squares off the line. That is more than careful timing gives.`}</p><button class="btn" data-go="2">Time it again</button></div><p class="num">${R[wi].l.toFixed(2)} m<small>${Math.abs(res[wi]).toFixed(3)} s² off</small></p></div>
      <div class="note"><div><h2>In your own words</h2><p>Finish this sentence. It becomes the conclusion of your report.</p><textarea id="own" rows="3" style="width:100%;margin-top:10px;padding:12px;font:16px/1.5 var(--sans);border:1px solid #8a8678;background:#fff;color:#141414;border-radius:0">The straight line shows that T² is proportional to l. From its slope, g = ${g.toFixed(2)} m s⁻².</textarea></div></div>`;
    say(`<h1>Your notes</h1><p>This step used to be “Conclude”: one line of advice and a button. Now it reads your own readings back to you: what went well, what cost you accuracy, and the one thing worth doing again.</p>${now("Every number in these notes is worked out from your readings.")}<button class="btn go" data-go="7">Write the report</button>`);
  }
  function report() {
    need(); const f = fit(), g = PHYS.gFromSlope(f.slope), R = rows();
    $("#vpaper>div").innerHTML = `<h1>To find g with a simple pendulum</h1><p>Twenty oscillations were timed at ${R.length} lengths from ${R[0].l.toFixed(3)} m to ${R.at(-1).l.toFixed(3)} m${S.runs.every((r) => r.a < 10) ? ", with the bob pulled aside less than 10°" : ""}.</p><table><thead><tr><th>l / m</th><th>Mean t / s</th><th>T / s</th><th>T² / s²</th></tr></thead><tbody>${R.map((r) => `<tr><td>${r.l.toFixed(3)}</td><td>${r.t.toFixed(3)}</td><td>${r.T.toFixed(3)}</td><td>${r.T2.toFixed(3)}</td></tr>`).join("")}</tbody></table><p>A graph of T² against l is a straight line of slope ${f.slope.toFixed(3)} s² m⁻¹, so g = 4π² ÷ slope = <b>${g.toFixed(2)} m s⁻²</b>.</p>`;
    say(`<h1>Your report</h1><p>The report itself stays as it is today. It now opens already holding your table, graph and the conclusion you wrote in your notes.</p>${now("Report pages are not redesigned in this plan.", "ok")}<dl><div><dt>Could you do it alone, in an hour?</dt><dd>Exam mode gives you the question, the clock and no help. Then it marks your script.</dd></div></dl><a class="btn go" href="exam.html">Sit it as an exam</a>`);
  }
  // ---------- other experiments: the same frame, their own bench ----------
  let stop = nothing;
  function open(id) {
    const p = PRACTICALS.find((x) => x.id === id);
    S.id = id; S.step = 0; S.beat = 0;
    const l = $("#load");
    l.classList.add("on");
    l.lastElementChild.textContent = `Setting up ${p.name}`;
    stop(); stop = loader(l.firstElementChild, id);
    $("#switch span").textContent = p.name; $("#switch").style.setProperty("--c", p.colour);
    draw();
    setTimeout(() => { l.classList.remove("on"); stop(); }, 1900);
  }
  function other() {
    const p = PRACTICALS.find((x) => x.id === S.id);
    view("vother"); art($("#other"), S.id, p.wide);
    const lead = {
      ohms: ["Why does a torch cell sag when it works hard?", "Close the switch and the cell has to push current through itself as well as the wire. Some of its voltage is lost inside.", "Slide the contact along the wire. The two needles move against each other."],
      lens: ["Where does a lens make a picture?", "Light from a lamp goes through the lens and meets again at one place. Move the screen to that place and a sharp picture appears.", "Slide the screen until the picture is sharp."],
      pins: ["Can you find a picture you cannot touch?", "The lens makes an image of a pin in mid-air. Move a second pin until the two stay together when you move your head.", "Move your eye from side to side. When the pins part, they are not in line."],
      mixtures: ["How much heat does the cup itself steal?", "Hot water poured into cold warms the cup too. The cup behaves as if it were a little extra water.", "Pour, stir, and watch the thermometer climb and settle."],
      solid: ["How much heat can a piece of metal hold?", "Heat a metal block in boiling water, then drop it in cold water. The rise in temperature tells you how much heat the metal was holding.", "Lower the hot block in and watch the temperature curve."],
    }[S.id];
    say(`<h1>${lead[0]}</h1><p>${lead[1]}</p><dl><div><dt>Touch it first</dt><dd>${lead[2]}</dd></div><div><dt>What you will find</dt><dd>${p.find}</dd></div></dl>${now("Every experiment shares this frame, so each gets the same room, settings, tooltips and Introduction. This board is worked through in full for the pendulum.")}<button class="btn go" data-open="pendulum">Back to the pendulum</button>`);
  }
  const shelf = makeShelf({ list: PRACTICALS, word: "experiment", open: (id) => open(id), state: (id) => (id === S.id ? "You are here" : "Not started") });
  const dialogs = { set: $("#set") };
  function show(id) {
    const d = dialogs[id];
    d.showModal();
    $('[aria-pressed=true],[data-open="' + S.id + '"]', d)?.focus({ focusVisible: false });
    $$(`[data-act="${id}"][aria-expanded]`).forEach((b) => b.setAttribute("aria-expanded", "true"));
    d.onclose = () => $$(`[data-act="${id}"][aria-expanded]`).forEach((b) => b.setAttribute("aria-expanded", "false"));
    d.onclick = (e) => { if (e.target === d) d.close(); };
  }
  // ---------- actions ----------
  const ACT = {
    shelf: () => shelf(), set: () => show("set"),
    close: (b) => b.closest("dialog").close(),
    wide: (b) => { const w = app.classList.toggle("wide"); b.dataset.tip = w ? "Show the guide|Brings the instructions back" : "Hide the guide|Gives the whole screen to the bench"; },
    snap: (b) => { b.animate([{ background: "#f2f0ea", color: "#0d0d0d" }, {}], 500); },
    pause: () => { S.held = !S.held; draw(); },
    keys: () => { S.labels = !S.labels; $("#lbl").setAttribute("aria-checked", S.labels); draw(); },
    in: () => zoomTo(S.zoom * 1.25), out: () => zoomTo(S.zoom / 1.25), fit: () => zoomTo(1),
    buildall: () => { S.built = { ...SLOT }; draw(); },
    zero: () => { S.on = false; S.watch = 0; S.count = 0; S.msg = ""; draw(); },
    sample: () => { S.runs = LENGTHS.flatMap(samples); changed(); S.on = false; S.msg = ""; draw(); },
    skip: () => { S.watch = T(S.length) * 18; S.t = 0; },
    watch: () => {
      if (!S.on) { S.on = true; S.watch = 0; S.count = 0; S.t = 0; S.msg = ""; S.held = false; }
      else {
        S.on = false; const n = S.watch / T(S.length);
        if (Math.abs(n - N) < 0.35) { S.runs.push({ l: S.length, a: S.angle, t: +S.watch.toFixed(2) }); changed(); S.kind = "ok"; S.msg = `${S.watch.toFixed(2)} s for 20 swings. It is in your table.`; const own = !LENGTHS.includes(S.length); setTimeout(() => { S.msg = ""; if (!own && !S.on) { const nx = LENGTHS.find((l) => !lengths().includes(l)); if (nx) S.length = nx; } if (S.step === 2 && !S.on) draw(); }, 1800); }
        else { S.kind = "hm"; S.msg = `You stopped at ${Math.round(n)} of 20. Time all 20, so your reaction time is a small part of t.`; }
      }
      draw();
    },
    guide: () => { S.guide = !S.guide; plot(); },
    undo: () => { S.best = false; S.line = null; S.plotted.pop(); S.msg = ""; plot(); },
    forme: () => { done(); S.msg = ""; plot(); },
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.go) go(+d.go);
    else if (d.act) ACT[d.act](b);
    else if (d.len) { S.length = +d.len; S.own = true; S.watch = 0; S.count = 0; S.msg = ""; draw(); }
    else if (d.rm) { S.runs.splice(+d.rm, 1); changed(); draw(); }
    else if (d.beat) { const n = S.beat + +d.beat; if (n > 3) go(1); else { S.beat = n; draw(); } }
    else if (d.partPick) { S.part = d.partPick; draw(); }
    else if (d.build) { const next = PARTS.find(([p]) => !S.built[p]); if (next[0] === d.build) S.built[d.build] = SLOT[d.build]; draw(); if (next[0] !== d.build) $(".now-do").textContent = `Not yet. The ${next[1].toLowerCase()} has to go on first, because it holds the next part.`; }
    else if (b.closest("#help")) $$("#help button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    else if (b.matches(".tog")) { const on = b.getAttribute("aria-checked") !== "true"; b.setAttribute("aria-checked", on); if (b.id === "snd") S.sound = on; if (b.id === "lbl") S.labels = on; if (b.id) { $("#count").classList.toggle("on", S.sound && S.step === 2); if (b.id === "lbl") draw(); } }
  });
  panel.addEventListener("input", (e) => {
    if (e.target.id === "il") { S.length = +e.target.value; $("#iT").textContent = T(S.length).toFixed(2); e.target.previousElementSibling.textContent = (S.length * 100).toFixed(0) + " cm"; }
  });
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input,textarea,#sheet") || document.querySelector("dialog[open]")) return;
    if (e.key === " " && !e.target.matches("button")) { ACT.pause(); e.preventDefault(); }
    if (e.key === "+" || e.key === "=") ACT.in();
    if (e.key === "-") ACT.out();
    if (e.key === "0") ACT.fit();
    if (e.key === "l") ACT.keys();
  });
  let drag = null;
  fig.addEventListener("pointerdown", (e) => { if (S.zoom > 1) { drag = [e.clientX - S.x, e.clientY - S.y]; fig.setPointerCapture(e.pointerId); fig.classList.add("held"); } });
  fig.addEventListener("pointermove", (e) => { if (drag) { S.x = e.clientX - drag[0]; S.y = e.clientY - drag[1]; place(); } });
  fig.addEventListener("pointerup", () => { drag = null; fig.classList.remove("held"); });
  $("#stage").addEventListener("wheel", (e) => { if (e.ctrlKey && $("#vbench").classList.contains("on")) { e.preventDefault(); zoomTo(S.zoom * (e.deltaY < 0 ? 1.1 : 0.9)); } }, { passive: false });
  // ---------- the clock ----------
  let last = performance.now();
  const tick = (n) => {
    const dt = Math.min(0.1, (n - last) / 1000);
    last = n;
    if (S.id === "pendulum" && S.step < 3) {
      if (!S.held) { S.t += dt; if (S.on) S.watch += dt; }
      const swinging = S.step === 2 || (S.step === 0 && S.beat < 2);
      const a = swinging ? (S.step === 2 ? (S.angle * Math.PI) / 180 : SWING) * Math.sin((2 * Math.PI * S.t) / T(S.length)) : 0;
      if (S.step !== 1 || S.built.thread) bench.move(a, S.watch, S.length);
      if (S.step === 2) {
        const w = $("#w"); if (w) w.textContent = S.watch.toFixed(2);
        const c = Math.floor(S.watch / T(S.length) + 0.02);
        const box = $("#count");
        if (c !== S.count) { S.count = c; box.classList.remove("beat"); void box.offsetWidth; box.classList.add("beat"); }
        box.firstElementChild.textContent = S.count;
        const m = $("svg", fig).getScreenCTM(), p = new DOMPoint(...bobPoint(S.length, 0)).matrixTransform(m), r = $("#stage").getBoundingClientRect();
        box.style.left = p.x - r.left + 30 * m.a + "px"; box.style.top = p.y - r.top + "px";
      }
    }
    requestAnimationFrame(tick);
  };
  // Named views, so the plan can link to one: lab.html#measure, #plot, #notes, #settings …
  const route = () => {
    const h = location.hash.slice(1);
    const n = ["introduction", "build", "measure", "tabulate", "plot", "analyse", "notes", "report"].indexOf(h);
    if (n >= 0) go(n);
    else if (PRACTICALS.some((p) => p.id === h)) { S.id = h; const p = PRACTICALS.find((x) => x.id === h); $("#switch span").textContent = p.name; $("#switch").style.setProperty("--c", p.colour); draw(); }
    else draw();
    if (h === "lab-settings") { go(2); show("set"); }
    if (h === "shelf") { go(2); shelf(); }
  };
  addEventListener("hashchange", route);
  route();
  requestAnimationFrame(tick);
}
