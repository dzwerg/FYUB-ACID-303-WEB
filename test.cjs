const assert = require("node:assert/strict"),
  fs = require("node:fs");
const { Instrument, patch, pattern, midi, readMidi, wav } = Function(
  ["synth.js", "files.js"].map((x) => fs.readFileSync(x, "utf8")).join("\n") +
    ";return {Instrument,patch,pattern,midi,readMidi,wav}",
)();
const mod = new WebAssembly.Module(fs.readFileSync("engine.wasm"));
const bank = (n, f) => Array.from({ length: n }, (_, i) => f(1111 + i * 19777));
for (const [n, f] of [
  [128, pattern],
  [32, patch],
])
  assert.equal(new Set(bank(n, f).map((x) => JSON.stringify(x))).size, n);
const state = { sound: patch(1111), steps: pattern(1111), bpm: 128, swing: 40 };
for (const steps of bank(128, pattern)) {
  const result = readMidi(midi({ ...state, steps }).buffer);
  assert.equal(result.tempo, 128);
  assert.equal(result.swing, 40);
  steps.forEach((s, i) =>
    s.rest
      ? assert(result.steps[i].rest)
      : assert.deepEqual(result.steps[i], s),
  );
}
assert.throws(() => readMidi(new ArrayBuffer(16)));
for (const rate of [44100, 48000]) {
  let seq = [],
    v = new Instrument(mod, rate, (i) => seq.push(i));
  for (const sound of bank(32, patch)) {
    seq.length = 0;
    v.message({ state: { ...state, sound }, start: true });
    const b = new Float32Array(Math.round((rate * 240) / 128));
    v.fill(b);
    assert.deepEqual(
      seq,
      Array.from({ length: 16 }, (_, i) => i),
    );
    assert(
      b.every((x) => Number.isFinite(x) && Math.abs(x) < 1) &&
        b.some((x) => Math.abs(x) > 0.01),
    );
    assert.equal(wav([b], rate).byteLength, 44 + 2 * b.length);
  }
  seq.length = 0;
  v.message({ state: { ...state, external: true }, start: true });
  for (let i = 0; i < 96; i++) v.message({ clock: true });
  assert.equal(seq.length, 16);
  v.message({ stop: true });
  v.message({ clock: true });
  assert.equal(seq.length, 16);
}
for (const rate of [44100, 48000]) {
  const renders = new Set();
  for (let wave = 0; wave < 8; wave++) {
    const v = new Instrument(mod, rate);
    const sound = [wave, ...state.sound.slice(1)];
    v.message({ state: { ...state, sound }, start: true });
    const data = new Float32Array(8192);
    v.fill(data);
    assert(data.every((x) => Number.isFinite(x) && Math.abs(x) < 1));
    assert(data.some((x) => Math.abs(x) > 0.01));
    renders.add(Buffer.from(data.buffer).toString("base64"));
  }
  assert.equal(renders.size, 8);
  for (const length of [16, 32, 48, 64]) {
    const seq = [], v = new Instrument(mod, rate, (i) => seq.push(i));
    const steps = pattern(1111, 64);
    steps[length - 1] = { n: 57, rest: false, s: true, a: true };
    const line = { ...state, steps, length, bpm: 137 };
    const order = Array.from({ length }, (_, i) => i);
    v.message({ state: line, start: true });
    v.fill(new Float32Array(Math.round(rate * 15 * length / line.bpm)));
    assert.deepEqual(seq, order);
    v.fill(new Float32Array(2));
    assert.equal(seq[length], 0);
    seq.length = 0;
    v.message({ state: { ...line, external: true }, start: true });
    for (let i = 0; i < length * 6; i++) v.message({ clock: true });
    assert.deepEqual(seq, order);
    v.message({ clock: true });
    assert.equal(seq[length], 0);
    const result = readMidi(midi(line).buffer);
    assert.equal(result.steps.length, length);
    for (const i of order) {
      if (!steps[i].rest) assert.deepEqual(result.steps[i], steps[i]);
      else assert(result.steps[i].rest);
    }
    for (const step of steps) step.rest = true;
    const silent = readMidi(midi(line).buffer);
    assert.equal(silent.steps.length, length);
    assert(silent.steps.every((s) => s.rest));
  }
}
// A shorter loop must be safe while the external clock is on page four.
const positions = [];
const live = new Instrument(mod, 48000, (i) => positions.push(i));
const full = { ...state, external: true, steps: pattern(1111, 64), length: 64 };
live.message({ state: full, start: true });
for (let i = 0; i < 50 * 6; i++) live.message({ clock: true });
live.message({ state: { ...full, length: 16 } });
live.message({ clock: true });
assert.deepEqual(positions.slice(-2), [49, 0]);
console.log("8 waves, 1–4 pages, DSP, timing, banks, MIDI and PCM OK");
