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
console.log("DSP, timing, banks, MIDI and PCM OK");
