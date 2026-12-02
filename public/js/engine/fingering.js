// Viola model + automatic fingering. Four strings C3 G3 D4 A4, position by semitones: a finger position is a number of semitones above the
// open string (`step`, 0 = open, max 24). The left hand sits in a frame anchored at `a` (the step of finger 1): offsets d = step - a
// map d -1/0 -> finger 1, 1/2 -> 2, 3/4 -> 3, 5/6 -> 4. First position on the A string is a = 2 (B 1, C 2, D 3, E 4).
// Sheets store plain MIDI notes; this module decides WHERE to play each one (string + step) and which finger fits, so the lane,
// the finger badge and the position label all agree. A note's own `s` (string index, 0 = lowest) and `st` (step) always win.
export const MAX_STEP = 24;
export const STRINGS = [{ name: 'C', midi: 48 }, { name: 'G', midi: 55 }, { name: 'D', midi: 62 }, { name: 'A', midi: 69 }];
export const stringsFor = () => STRINGS;
/** Lowest / highest pitch the instrument can sound for the given strings. */
export const fingerRange = (strings = STRINGS) => [strings[0].midi, strings[strings.length - 1].midi + MAX_STEP];
export const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const noteName = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

/** Every (string, step) that sounds `midi`. */
export function positions(midi, strings = STRINGS) {
  const out = [];
  strings.forEach((s, i) => { const st = midi - s.midi; if (st >= 0 && st <= MAX_STEP) out.push({ s: i, st }); });
  return out;
}

const fingerOf = (d) => (d <= 0 ? 1 : Math.min(4, Math.ceil(d / 2) + 1));
const posNum = (a) => Math.max(1, 1 + Math.round((a - 2) / 2));
const A_MIN = 1, A_MAX = 22;

function groupOptions(evs, strings) { // evs sorted by midi; all combos with distinct strings
  const cands = evs.map((e) => {
    if (Number.isInteger(e.s) && e.s >= 0 && e.s < strings.length) {
      const st = Number.isInteger(e.st) ? e.st : e.midi - strings[e.s].midi;
      if (st >= 0 && st <= MAX_STEP) return [{ s: e.s, st }];
    }
    return positions(e.midi, strings);
  });
  if (cands.some((c) => !c.length)) return null;
  let combos = [[]];
  for (const c of cands) { const next = []; for (const base of combos) for (const p of c) if (!base.some((q) => q.s === p.s)) next.push([...base, p]); combos = next; if (combos.length > 40) combos.length = 40; }
  return combos.length ? combos : null;
}

const mean = (x) => x.reduce((a, b) => a + b, 0) / x.length;
/** Frames `a` that can reach every fingered (non-open) note of an option; all frames when the option is only open strings. */
function framesOf(o) {
  const st = o.filter((p) => p.st > 0).map((p) => p.st);
  if (!st.length) { const all = []; for (let a = A_MIN; a <= A_MAX; a++) all.push(a); return all; }
  const lo = Math.max(A_MIN, Math.max(...st) - 6), hi = Math.min(A_MAX, Math.min(...st) + 1);
  const out = []; for (let a = lo; a <= hi; a++) out.push(a); return out;
}
const stateCost = (o, a) => {
  let c = 0;
  for (const p of o) { c += p.st * 0.04; if (p.st > 0) { const d = p.st - a; c += (d < 0 || d > 4 ? 0.25 : 0) + (a > 2 ? (a - 2) * 0.12 : 0); /* stretch + high positions are harder */ } }
  if (o.length > 1 && Math.abs(o[0].s - o[1].s) > 1) c += 8; // double stops need adjacent strings
  return c;
};

/** Sets `string` (index into `strings`, 0 = lowest, -1 unplayable), `step`, `finger` (0 open, 1-4) and `pos` (position number) on every event of {t, midi, s?, st?}. */
export function assignFingering(events, strings = STRINGS) {
  const groups = [];
  for (const e of events) {
    const g = groups[groups.length - 1];
    if (g && Math.abs(g.t - e.t) < 0.02) g.evs.push(e); else groups.push({ t: e.t, evs: [e] });
  }
  const steps = []; // playable groups only
  for (const g of groups) {
    let evs = g.evs.slice().sort((a, b) => a.midi - b.midi);
    if (evs.length > 2) evs = [evs[0], evs[evs.length - 1]]; // at most a double stop
    for (const e of g.evs) { e.string = -1; e.step = null; e.finger = 0; e.pos = null; }
    const opts = groupOptions(evs, strings);
    if (opts) steps.push({ evs, states: opts.flatMap((o) => framesOf(o).map((a) => ({ o, a, c: stateCost(o, a) }))) });
  }
  if (!steps.length) return events;
  const best = steps.map((s) => s.states.map(() => ({ cost: 0, from: -1 })));
  steps.forEach((st, i) => {
    st.states.forEach((q, j) => {
      if (i === 0) { best[i][j] = { cost: q.c + Math.abs(q.a - 2) * 0.15, from: -1 }; return; }
      let bc = Infinity, bk = 0; const free = q.o.every((p) => p.st === 0);
      steps[i - 1].states.forEach((r, k) => {
        const open = free || r.o.every((p) => p.st === 0);
        const c = best[i - 1][k].cost + q.c + Math.abs(q.a - r.a) * (open ? 0.2 : 1.1) + Math.abs(mean(q.o.map((p) => p.s)) - mean(r.o.map((p) => p.s))) * 0.4;
        if (c < bc) { bc = c; bk = k; }
      });
      best[i][j] = { cost: bc, from: bk };
    });
  });
  let j = 0; const last = best[steps.length - 1]; last.forEach((b, k) => { if (b.cost < last[j].cost) j = k; });
  for (let i = steps.length - 1; i >= 0; i--) {
    const { evs, states } = steps[i]; const q = states[j];
    evs.forEach((e, k) => {
      const p = q.o[k]; e.string = p.s; e.step = p.st; e.finger = p.st === 0 ? 0 : fingerOf(p.st - q.a); e.pos = posNum(q.a);
    });
    j = best[i][j].from;
  }
  return events;
}
