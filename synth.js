class Instrument {
  constructor(module, rate, report = () => {}) {
    this.rate = rate;
    this.report = report;
    const v = (this.v = new WebAssembly.Instance(module, {
      wasi_snapshot_preview1: { random_get: () => 52 },
    }).exports);
    v._initialize();
    v.init(rate);
    this.reset();
  }
  reset() {
    this.next = this.index = this.pulse = 0;
    this.off = Infinity;
    this.tie = this.run = false;
    this.v.gate(-1, 0, 0);
  }
  message(m) {
    if (m.state) {
      Object.assign(this, m.state);
      this.length = m.state.length ?? this.steps.length;
      if (this.index >= this.length) {
        this.index = 0;
        this.tie = false;
      }
      let [w, c, r, e, d, a, x, l] = this.sound;
      this.v.params(w, 100 * 30 ** (c / 100), r, e, 100 + 18 * d, a, x, l);
    }
    if (m.pause) {
      this.run = false;
      this.tie = false;
      this.v.gate(-1, 0, 0);
    }
    if (m.stop || m.start) this.reset();
    if (m.start || m.resume) this.run = true;
    if (m.note) {
      this.tie = false;
      this.off = Infinity;
      this.v.gate(...m.note);
    }
    if (m.clock && this.run && this.external) {
      if (this.pulse === 0 || this.pulse === 6 + Math.round(this.swing * 0.06))
        this.step();
      this.pulse = (this.pulse + 1) % 12;
    }
    if (m.rec !== undefined) this.rec = m.rec;
  }
  step() {
    const i = this.index,
      s = this.steps[i],
      len =
        ((this.rate * 15) / this.bpm) *
        (1 + ((i % 2 ? -1 : 1) * this.swing) / 100);
    this.v.gate(s.rest ? -1 : s.n, +s.a, +this.tie);
    this.tie = s.s && !s.rest;
    this.off = this.tie || s.rest ? Infinity : Math.round(len * 0.61);
    if (!this.external) this.next += len;
    this.index = (i + 1) % this.length;
    this.report(i);
  }
  fill(buffer) {
    for (let i = 0; i < buffer.length; i++) {
      if (this.run && !this.external && this.next-- < 0.499999) this.step();
      if (this.off-- === 0) this.v.gate(-1, 0, 0);
      buffer[i] = this.v.tick();
    }
  }
}
function processor() {
  registerProcessor(
    "fyub",
    class extends AudioWorkletProcessor {
      constructor(options) {
        super();
        this.engine = new Instrument(
          options.processorOptions.module,
          sampleRate,
          (i) => this.port.postMessage(i),
        );
        this.port.onmessage = (e) => {
          this.engine.message(e.data);
          if (e.data.rec === false) this.port.postMessage("end");
        };
      }
      process(_, out) {
        const b = out[0][0];
        this.engine.fill(b);
        if (this.engine.rec) this.port.postMessage(b);
        return true;
      }
    },
  );
}
function random(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function pattern(seed, length = 16) {
  const r = random(seed),
    pick = (a) => a[Math.floor(r() * a.length)];
  const root = pick([31, 33, 36, 38, 40, 41]),
    scale = pick([
      [0, 3, 5, 7, 10],
      [0, 1, 5, 7, 8],
      [0, 2, 3, 7, 9],
      [0, 4, 7, 10, 12],
    ]);
  const motif = Array.from({ length: 8 }, (_, i) => (i % 4 ? pick(scale) : 0));
  return Array.from({ length }, (_, i) => ({
    n:
      root +
      (i % 16 > 8 && r() < 0.4 ? pick(scale) : motif[i % 8]) +
      (i && r() < 0.2 ? 12 : 0),
    rest: i % 4 !== 0 && r() < 0.29,
    a: i % 16 === 0 || r() < 0.26,
    s: r() < 0.24,
  }));
}
function patch(seed, waves = 2) {
  const r = random(seed),
    val = (a, b) => a + Math.floor(r() * b);
  return [
    val(0, waves),
    val(16, 60),
    val(38, 61),
    val(25, 70),
    val(6, 66),
    val(34, 65),
    val(0, 2),
    70,
  ];
}
