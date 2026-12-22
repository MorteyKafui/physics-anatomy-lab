// Shared by the design boards: icons, tooltips and the live pendulum.
const ICON = {
  clock: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16.200 16.200L21 21",
  home: "M3 11l9-8 9 8v10h-6v-6H9v6H3z",
  flask: "M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.500-2.500L14 9V3M7 15h10",
  wave: "M2 12c2.500-7 4.500-7 7 0s4.500 7 7 0 3.500-6 6-4",
  book: "M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14",
  whatif: "M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6",
  cog: "M12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM10.200 2.800h3.600l.5 2.500 1.800.9 2.300-1 1.900 3-1.800 1.800v2l1.800 1.800-1.900 3-2.300-1-1.800.9-.5 2.500h-3.600l-.5-2.500-1.800-.9-2.300 1-1.900-3 1.800-1.800v-2L3.700 8.200l1.900-3 2.300 1 1.800-.9z",
  help: "M9.100 9a3 3 0 0 1 5.800 1c0 2-3 3-3 3M12 17h.01M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20",
  reset: "M3 12a9 9 0 1 0 3-6.700L3 8M3 3v5h5",
  pause: "M8 5v14M16 5v14",
  play: "M7 4l13 8-13 8z",
  tag: "M3 12V3h9l9 9-9 9zM7.500 7.500h.01",
  lens: "M10.500 18a7.500 7.500 0 1 0 0-15 7.500 7.500 0 0 0 0 15zM21 21l-5-5",
  cam: "M14.500 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  x: "M5 5l14 14M19 5L5 19",
  down: "M6 9l6 6 6-6",
  left: "M15 6l-6 6 6 6",
  right: "M9 6l6 6-6 6",
  tick: "M4 12.500l5 5L20 6.500",
  sound: "M11 5L6 9H2v6h4l5 4zM15.500 8.500a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14",
  panel: "M3 4h18v16H3zM15 4v16",
  fit: "M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5",
  ruler: "M2 8h20v8H2zM6 8v4M10 8v3M14 8v4M18 8v3",
  clock: "M12 22a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 8v5l3 2M9 2h6",
  meter: "M3 18a9 9 0 0 1 18 0zM12 18l4-6",
  table: "M3 5h18v14H3zM3 10h18M9 5v14",
  layers: "M12 3l9 5-9 5-9-5zM3 13l9 5 9-5",
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const LOGO = '<svg viewBox="30 4 116 152" width="28" height="36" fill="none" aria-hidden="true"><path d="M44 148V16H92A40 40 0 0 1 92 96H44" stroke="currentColor" stroke-width="16"/><path d="M84 26L98 60" stroke="currentColor" stroke-width="5"/><circle cx="100" cy="68" r="12" fill="#f0482a"/></svg>';
for (const e of $$("[data-ic]")) e.insertAdjacentHTML("afterbegin", ic(e.dataset.ic));

// One tooltip for every control: data-tip="Name|What it does|Key"
{
  const tip = document.createElement("div");
  tip.id = "tip";
  tip.setAttribute("role", "tooltip");
  tip.innerHTML = "<b></b><span></span>";
  document.body.append(tip);
  let timer;
  const hide = () => { clearTimeout(timer); tip.classList.remove("on"); };
  const show = (e) => {
    const t = e.target.closest?.("[data-tip]");
    hide();
    if (!t) return;
    timer = setTimeout(() => {
      const [name, what, key] = t.dataset.tip.split("|");
      tip.firstChild.textContent = name;
      if (key) { const k = document.createElement("kbd"); k.textContent = key; tip.firstChild.append(k); }
      tip.lastChild.textContent = what ?? "";
      const r = t.getBoundingClientRect(), b = tip.getBoundingClientRect();
      let x = r.left + r.width / 2 - b.width / 2, y = r.top - b.height - 8;
      if (r.right < 72) { x = r.right + 10; y = r.top + r.height / 2 - b.height / 2; }
      else if (y < 4) y = r.bottom + 8;
      tip.style.left = Math.max(6, Math.min(innerWidth - b.width - 6, x)) + "px";
      tip.style.top = Math.max(6, Math.min(innerHeight - b.height - 6, y)) + "px";
      tip.classList.add("on");
    }, e.type === "focusin" ? 0 : 260);
  };
  document.addEventListener("pointerover", (e) => e.pointerType !== "touch" && show(e));
  document.addEventListener("focusin", (e) => e.target.matches?.(":focus-visible") && show(e));
  document.addEventListener("focusout", hide);
  document.addEventListener("pointerdown", hide);
}

/* The lab's own pendulum figure (packages/apparatus), still parts and moving parts in two layers,
   as the lab draws it. Its period comes from packages/physics. */
const PV = { x: 430.71, y: 150.58, alongX: -478.49, alongY: 268.48, up: 698.55 };
const bobPoint = (l, a) => [PV.x - l * Math.sin(a) * PV.alongX, PV.y - l * Math.sin(a) * PV.alongY + l * Math.cos(a) * PV.up];
const periodOf = (length, g = 9.78, amplitude = 0.14) => PHYS.periodExact({ length, g, amplitude });
function livePendulum(el, { box = "0 12 520 868", length = 0.8, ...rest } = {}) {
  el.classList.add("iso");
  el.innerHTML = "<div></div><div></div>";
  const [a, b] = el.children;
  a.style.cssText = b.style.cssText = "position:absolute;inset:0";
  const still = FIG.pendulum(a, { layer: "still", viewBox: box, angle: 0, stopwatchSeconds: 0, length, ...rest });
  const move = FIG.pendulum(b, { layer: "moving", viewBox: box, angle: 0, stopwatchSeconds: 0, length, ...rest });
  const size = () => $$("svg", el).forEach((s) => (s.style.cssText = "display:block;width:100%;height:100%"));
  size();
  return {
    move(angle, seconds, len) { move.set({ angle, stopwatchSeconds: seconds, length: len }); },
    set(p) { still.set(p); move.set(p); size(); },
  };
}
const art = (el, name, box) => {
  el.innerHTML = ART[name];
  const s = el.firstElementChild;
  if (box) s.setAttribute("viewBox", box);
  s.style.cssText = "display:block;width:100%;height:100%";
  s.setAttribute("aria-hidden", "true");
  return s;
};
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* One loader for each practical and simulation: a close-up of its own apparatus, doing its own job.
   Every one is the site's drawing; only the part named here moves. */
const still = () => {};
const PRACTICALS = [
  { id: "pendulum", topic: "Mechanics", name: "Simple pendulum", find: "Find g by timing swings", colour: "var(--mech)", box: "300 90 200 260", wide: "0 0 520 1020" },
  { id: "ohms", topic: "Electricity", name: "Ohm's law and the potentiometer", find: "Find a cell's e.m.f. and internal resistance", colour: "var(--elec)", box: "270 130 290 190", move: ["jockey"], by: [120, -25], wide: "0 40 640 326" },
  { id: "lens", topic: "Light", name: "Converging lens, with a screen", find: "Find the focal length from a sharp image", colour: "var(--light)", box: "400 0 210 150", move: ["screen"], by: [-60, 14.600], wide: "0 0 640 282" },
  { id: "pins", topic: "Light", name: "Converging lens, with two pins", find: "Find the focal length by no parallax", colour: "var(--light)", box: "400 30 210 140", move: ["pin-search"], by: [-60, 14.600], wide: "0 0 640 282" },
  { id: "mixtures", topic: "Heat", name: "Method of mixtures", find: "Find the water equivalent of a calorimeter", colour: "var(--heat)", box: "240 10 150 210", move: ["stirrer"], by: [0, 13], wide: "0 10 640 334" },
  { id: "solid", topic: "Heat", name: "Method of mixtures, with a hot solid", find: "Find the specific heat capacity of a metal", colour: "var(--heat)", box: "85 20 150 180", move: ["block"], by: [0, -46], wide: "0 10 640 334" },
];
const SIMS = [
  { id: "string", topic: "Waves and sound", find: "Tighten the wire, hear the note climb", wide: "0 0 760 308", name: "Vibrating string", colour: "var(--waves)", box: "120 30 330 140" },
  { id: "tube", topic: "Waves and sound", find: "Find where the air in the tube booms", wide: "0 0 600 820", name: "Resonance tube", colour: "var(--waves)", box: "250 20 260 200" },
  { id: "flask", topic: "Waves and sound", find: "Add water and the flask's note climbs", wide: "0 0 900 610", name: "Singing flask", colour: "var(--waves)", box: "280 80 260 280" },
];
const nothing = () => {};
const LIVE = {
  string: { mu: 0.000605, load: 2.5, length: 0.39, fork: 256, rate: 0.001, paused: false, layers: { enlarged: true, nodes: false, travelling: false, labels: false }, pick: null, letters: {}, strikes: 0, plucks: 1, still: false, label: "A wire on a sonometer, vibrating", onLength: nothing, onStrike: nothing },
  tube: { airColumn: 0.162, fork: 512, temperatureC: 28, rate: 0.001, paused: false, layers: { wave: true, air: true, nodes: false, endCorrection: false, labels: false }, pick: null, letters: {}, strikes: 1, still: false, label: "A resonance tube with a tuning fork above it", valueText: "", onAirColumn: nothing, onStrike: nothing },
  flask: { water: 100, frequency: 178, temperatureC: 28, rate: 0.001, paused: false, layers: { spring: true, plug: true, labels: false }, pick: null, letters: {}, still: false, label: "A flask of air made to hum by a loudspeaker", valueText: "", onFrequency: nothing, onWater: nothing, onPlay: nothing },
};
/** Puts one practical's or simulation's loader into el; returns a function that stops it. */
function loader(el, id) {
  const p = [...PRACTICALS, ...SIMS].find((x) => x.id === id);
  el.innerHTML = "";
  el.style.maskImage = el.style.webkitMaskImage = "radial-gradient(closest-side,#000 74%,transparent)";
  let frame, stopped = false;
  const t0 = performance.now();
  if (id === "pendulum") {
    const box = document.createElement("div");
    box.style.cssText = "position:absolute;inset:0";
    el.append(box);
    const f = livePendulum(box, { box: p.box, length: 0.22, rule: false });
    const T = periodOf(0.22);
    const go = (n) => { if (stopped || !el.isConnected) return; f.move(0.2 * Math.cos((2 * Math.PI * (n - t0)) / 1000 / T), 0, 0.22); frame = requestAnimationFrame(go); };
    go(t0);
  } else if (LIVE[id]) {
    el.classList.add("iso");
    const f = FIG[id](el, id === "string" ? { ...LIVE.string, layers: { ...LIVE.string.layers, enlarged: false } } : LIVE[id]);
    const s = $("svg", el);
    s.setAttribute("viewBox", p.box);
    s.style.cssText = "position:absolute;inset:0;width:100%!important;height:100%!important";
    el.firstElementChild.style.cssText = "position:absolute;inset:0;width:100%;height:100%;max-width:none;pointer-events:none";
    if (id === "tube") { const go = (n) => { if (stopped || !el.isConnected) return; f.set({ airColumn: 0.18 - 0.05 * Math.cos((n - t0) / 700) }); frame = requestAnimationFrame(go); }; go(t0); }
  } else {
    const s = art(el, id, p.box);
    s.style.position = "absolute"; s.style.inset = "0";
    const parts = p.move.flatMap((m) => $$(`[data-part="${m}"]`, s)).map((e) => [e, e.getAttribute("transform") ?? ""]);
    const go = (n) => {
      if (stopped || !el.isConnected) return;
      const k = (1 - Math.cos((n - t0) / 520)) / 2;
      for (const [e, base] of parts) e.setAttribute("transform", `translate(${p.by[0] * k} ${p.by[1] * k}) ${base}`);
      frame = calm ? 0 : requestAnimationFrame(go);
    };
    go(t0);
  }
  return () => { stopped = true; cancelAnimationFrame(frame); };
}
/* A value set four ways: typed, dragged, stepped with the buttons (hold to keep going), or with the
   arrow keys. Typing takes a unit too ("0.55 m" in a box of cm), and says so when it has to change
   what was typed. */
const UNIT_OF = { cm: { cm: 1, m: 100, mm: 0.1 }, kg: { kg: 1, g: 0.001 }, Hz: { hz: 1, khz: 1000 }, "cm³": { "cm³": 1, cm3: 1, ml: 1, l: 1000 } };
const NUMS = {};
function numHtml(o) {
  NUMS[o.k] = o;
  const p = o.places ?? 0, gap = o.unit === "°" ? "" : " ", b = (d, t) => `<button type="button" data-d="${d}" ${o.off ? "disabled" : ""} aria-label="${d < 0 ? "Less" : "More"}: ${Math.abs(d)}${gap}${o.unit}">${t}</button>`;
  return `<div class="nf" data-n="${o.k}"><div class="nl"><label for="n-${o.k}">${o.label}</label><span id="r-${o.k}">${o.min} to ${o.max}${gap}${o.unit}</span></div><div class="nb">${b(-o.coarse, "−" + o.coarse)}${b(-o.fine, "−" + o.fine)}<span class="ni"><input id="n-${o.k}" inputmode="decimal" autocomplete="off" value="${o.v.toFixed(p)}" ${o.off ? "disabled" : ""} aria-describedby="r-${o.k} h-${o.k}"><i>${o.unit}</i></span>${b(o.fine, "+" + o.fine)}${b(o.coarse, "+" + o.coarse)}</div>
    <input type="range" id="c-${o.k}" aria-label="${o.label}, slider" min="${o.min}" max="${o.max}" step="${o.step}" value="${o.v}" ${o.off ? "disabled" : ""}><p id="h-${o.k}" role="status"></p></div>`;
}
const snapNum = (o, v) => Number((Math.round(Math.min(o.max, Math.max(o.min, v)) / o.step) * o.step).toFixed(6));
function setNum(k, v) {
  const o = NUMS[k], f = document.querySelector(`[data-n="${k}"]`); if (!o || !f) return;
  o.v = v; const t = f.querySelector(".ni input");
  if (document.activeElement !== t || t.dataset.typing !== "1") t.value = v.toFixed(o.places ?? 0);
  f.querySelector("[type=range]").value = v;
}
function onNum(root, change) {
  const put = (k, v, note) => { const o = NUMS[k], n = snapNum(o, v), h = document.querySelector(`#h-${k}`); if (h) { h.textContent = note ?? ""; } o.v = n; setNum(k, n); change(k, n); };
  const commit = (i) => {
    const k = i.closest("[data-n]").dataset.n, o = NUMS[k], m = i.value.replace(",", ".").replace("−", "-").match(/(-?\d*\.?\d+)\s*([^\s\d]*)/);
    i.dataset.typing = "";
    if (!m) return put(k, o.v, i.value.trim() ? `“${i.value.trim()}” is not a number, so it stays at ${o.v.toFixed(o.places ?? 0)}.` : undefined);
    const by = UNIT_OF[o.unit]?.[m[2].toLowerCase()] ?? 1, v = Number(m[1]) * by, g = o.unit === "°" ? "" : " ";
    if (Math.abs(v - o.v) < 1e-9 && by === 1) return setNum(k, o.v);
    put(k, v, v < o.min - 1e-9 ? `${+v.toFixed(3)}${g}${o.unit} is below the range. Set to ${o.min}${g}${o.unit}.` : v > o.max + 1e-9 ? `${+v.toFixed(3)}${g}${o.unit} is above the range. Set to ${o.max}${g}${o.unit}.` : by !== 1 ? `${m[1]} ${m[2]} is ${snapNum(o, v).toFixed(o.places ?? 0)} ${o.unit}.` : undefined);
  };
  root.addEventListener("input", (e) => { const n = e.target.closest?.("[data-n]"); if (!n) return; if (e.target.type === "range") put(n.dataset.n, +e.target.value); else e.target.dataset.typing = "1"; });
  root.addEventListener("focusout", (e) => { if (e.target.matches?.(".ni input") && e.target.dataset.typing === "1") commit(e.target); });
  root.addEventListener("focusin", (e) => { if (e.target.matches?.(".ni input")) e.target.select(); });
  root.addEventListener("keydown", (e) => {
    const n = e.target.closest?.("[data-n]"); if (!n || e.target.matches("button")) return;
    const o = NUMS[n.dataset.n], up = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key], text = e.target.matches(".ni input");
    if (e.key === "Enter" && text) { e.preventDefault(); commit(e.target); e.target.select(); }
    else if (up && !(text && /Left|Right/.test(e.key))) { e.preventDefault(); e.target.dataset.typing = ""; put(n.dataset.n, o.v + up * (e.shiftKey ? o.coarse : o.fine)); if (text) e.target.select(); }
  });
  let held;
  const step = (b) => { const k = b.closest("[data-n]").dataset.n; put(k, NUMS[k].v + +b.dataset.d); };
  const stop = () => { clearTimeout(held); clearInterval(held); };
  root.addEventListener("pointerdown", (e) => { const b = e.target.closest?.("[data-d]"); if (!b || b.disabled) return; const sel = `[data-n="${b.closest("[data-n]").dataset.n}"] [data-d="${b.dataset.d}"]`; held = setTimeout(() => { held = setInterval(() => { const x = document.querySelector(sel); x ? step(x) : stop(); }, 70); }, 420); });
  for (const t of ["pointerup", "pointercancel", "blur"]) addEventListener(t, stop);
  root.addEventListener("click", (e) => { const b = e.target.closest?.("[data-d]"); if (b && !b.disabled) step(b); });
}


/* One shelf for the experiments and one for the simulations, built the same way: search, a button
   for each topic that has something in it (once there are two), and a card each. Adding an entry to
   the list is all a new one needs. */
function makeShelf({ list, word, open, state }) {
  const d = document.querySelector("#shelf"), grid = $(".grid", d), topics = [...new Set(list.map((p) => p.topic))];
  let topic = "All";
  $("header h2", d).insertAdjacentHTML("afterend", `<label class="find">${ic("search")}<input type="search" placeholder="Search ${word}s" aria-label="Search ${word}s"></label><div class="topics" role="group" aria-label="Topic">${topics.length > 1 ? ["All", ...topics].map((t) => `<button data-topic="${t}" style="--c:${list.find((p) => p.topic === t)?.colour ?? "transparent"}">${t === "All" ? "" : "<i></i>"}${t}</button>`).join("") : ""}</div>`);
  grid.innerHTML = list.map((p) => `<button data-open="${p.id}" style="--c:${p.colour}"><i data-art="${p.id}"></i><b>${p.name}</b><span>${p.find}</span><em></em></button>`).join("");
  grid.insertAdjacentHTML("afterend", '<p class="none" role="status" hidden></p>');
  const find = $(".find input", d), none = $(".none", d);
  const show = () => {
    const q = find.value.trim().toLowerCase();
    let n = 0;
    $$("[data-open]", grid).forEach((b) => { const p = list.find((x) => x.id === b.dataset.open), on = (topic === "All" || p.topic === topic) && `${p.name} ${p.find} ${p.topic}`.toLowerCase().includes(q); b.hidden = !on; n += on; });
    $$("[data-topic]", d).forEach((b) => b.setAttribute("aria-pressed", b.dataset.topic === topic));
    none.hidden = n > 0; none.textContent = n ? "" : `No ${word} matches “${find.value.trim()}”${topic === "All" ? "" : ` in ${topic}`}.`;
  };
  find.addEventListener("input", show);
  find.addEventListener("keydown", (e) => { if (e.key === "Enter") { const b = $$("[data-open]", grid).find((x) => !x.hidden); if (b) b.click(); } });
  d.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b?.dataset.topic) { topic = b.dataset.topic; show(); } else if (b?.dataset.open) { d.close(); open(b.dataset.open); } else if (b?.matches(".close") || e.target === d) d.close(); });
  return () => {
    // Pictures are drawn only when the shelf is first opened.
    $$("[data-art]", d).forEach((e) => { if (!e.firstChild) art(e, e.dataset.art, list.find((p) => p.id === e.dataset.art).wide); });
    $$("[data-open] em", d).forEach((e) => { e.textContent = state(e.parentElement.dataset.open); });
    find.value = ""; topic = "All"; show();
    d.showModal();
    const sw = $("#switch"); sw.setAttribute("aria-expanded", "true"); d.onclose = () => sw.setAttribute("aria-expanded", "false");
    if (matchMedia("(pointer:fine)").matches) find.focus({ preventScroll: true }); else $(".close", d).focus({ preventScroll: true });
  };
}
