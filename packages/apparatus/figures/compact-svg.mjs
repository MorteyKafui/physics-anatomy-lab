// Path data for the app's figure modules, written smaller: every M/L/Z path rewritten with relative
// commands in the same tenths the kit draws to. The shapes do not change: coordinates are kept as
// whole tenths, so the relative steps add back to exactly the same points. Paths with any other
// command (an arc) are left as they are.
//
// The offline pack (master plan, "Performance budgets") carries every figure, so each byte of
// drawing counts; relative steps are short numbers, and short numbers compress better too.

const tenths = (v) => Math.round(Number(v) * 10);
const show = (t) => {
  if (t === 0) return "0";
  const sign = t < 0 ? "-" : "";
  const a = Math.abs(t);
  const whole = Math.floor(a / 10);
  const frac = a % 10;
  return sign + (frac ? `${whole || ""}.${frac}` : `${whole}`);
};
/** Numbers joined with the fewest separators: a minus sign or a leading dot separates by itself. */
const join = (numbers) =>
  numbers.reduce((out, n, i) => {
    if (i === 0) return n;
    const needsSpace = !(n.startsWith("-") || (n.startsWith(".") && /\.\d*$/.test(out)));
    return out + (needsSpace ? " " : "") + n;
  }, "");

/** One path's data, rewritten; undefined when it has a command this does not handle. */
export function compactPath(d) {
  if (/[^MLZmlz\d.\s,eE+-]/.test(d) || /[mlz]/.test(d) || /e/i.test(d)) return undefined;
  const tokens = d.match(/[MLZ]|-?(?:\d+\.?\d*|\.\d+)/g);
  if (!tokens) return undefined;
  let out = "";
  let cmd = "";
  let x = 0;
  let y = 0;
  let sx = 0;
  let sy = 0;
  let last = "";
  let run = [];
  const flush = () => {
    if (run.length) out += join(run);
    run = [];
  };
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok === "Z") {
      flush();
      out += "z";
      x = sx;
      y = sy;
      last = "z";
      cmd = "";
      continue;
    }
    if (tok === "M" || tok === "L") {
      cmd = tok;
      continue;
    }
    if (!cmd) return undefined;
    const nx = tenths(tok);
    const ny = tenths(tokens[++i]);
    if (Number.isNaN(nx) || Number.isNaN(ny)) return undefined;
    const step = [show(nx - x), show(ny - y)];
    const letter = cmd === "M" ? "m" : "l";
    // Pairs straight after an m are lines already (SVG's implicit lineto).
    if ((letter !== last && !(letter === "l" && last === "m")) || cmd === "M") {
      flush();
      out += letter;
      last = letter;
    }
    run.push(...step);
    x = nx;
    y = ny;
    if (cmd === "M") {
      sx = nx;
      sy = ny;
      // Pairs after an M's first are lines, as in SVG.
      cmd = "L";
      last = "m";
    }
  }
  flush();
  return out;
}

/** Every d="…" in an SVG string, rewritten where it can be. */
export function compactSvg(svg) {
  return svg.replace(/ d="([^"]*)"/g, (whole, d) => {
    const small = compactPath(d);
    return small === undefined ? whole : ` d="${small}"`;
  });
}
