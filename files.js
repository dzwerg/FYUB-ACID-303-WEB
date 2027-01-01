function wav(blocks, rate) {
  const size = blocks.reduce((n, b) => n + b.length * 2, 0),
    v = new DataView(new ArrayBuffer(44 + size));
  function str(i, s) {
    for (const c of s) v.setUint8(i++, c.charCodeAt(0));
  }
  str(0, "RIFF");
  str(8, "WAVEfmt ");
  str(36, "data");
  [36 + size, 16, rate, rate * 2, size].forEach((x, i) =>
    v.setUint32([4, 16, 24, 28, 40][i], x, true),
  );
  [1, 1, 2, 16].forEach((x, i) => v.setUint16([20, 22, 32, 34][i], x, true));
  let p = 44;
  for (const block of blocks)
    for (const x of block) {
      v.setInt16(p, Math.round(x * 32767), true);
      p += 2;
    }
  return v.buffer;
}
function midi({ steps, bpm, swing, length = steps.length }) {
  const us = Math.round(6e7 / bpm),
    t = [
      0,
      255,
      81,
      3,
      us >> 16,
      us >> 8,
      us,
      0,
      255,
      127,
      6,
      125,
      70,
      89,
      85,
      66,
      swing,
    ];
  let last = 0;
  function event(time, ...bytes) {
    let d = time - last;
    last = time;
    if (d >= 128) t.push(128 + (d >> 7));
    t.push(d & 127, ...bytes);
  }
  const at = (i) => 120 * i + (i % 2) * Math.round(1.2 * swing);
  steps.slice(0, length).forEach(({ n, a, s, rest }, i) => {
    if (rest) return;
    event(at(i), 144, n, a ? 120 : 78);
    event(
      s ? at(i + 1) : at(i) + Math.round(0.61 * (at(i + 1) - at(i))),
      128,
      n,
      0,
    );
  });
  event(at(length), 255, 47, 0);
  return Uint8Array.from([
    77,
    84,
    104,
    100,
    0,
    0,
    0,
    6,
    0,
    0,
    0,
    1,
    1,
    224,
    77,
    84,
    114,
    107,
    0,
    0,
    t.length >> 8,
    t.length,
    ...t,
  ]);
}
function readMidi(buf) {
  const v = new DataView(buf),
    ppq = v.getUint16(12);
  let p = 8 + v.getUint32(4),
    tempo,
    swing,
    lastStep = 0,
    found = false;
  const steps = Array.from({ length: 64 }, () => ({
    n: 36,
    rest: true,
    a: false,
    s: false,
  }));
  function check(ok) {
    if (!ok)
      throw Error("MIDI · SMF 0/1 mit Noten in den ersten vier Takten erforderlich");
  }
  check(
    v.getUint32(0) === 0x4d546864 &&
      p >= 14 &&
      ppq &&
      ppq < 32768 &&
      v.getUint16(8) < 2,
  );
  const byte = () => v.getUint8(p++);
  function variable() {
    let n = 0;
    for (let i = 0; i < 4; i++) {
      let b = byte();
      n = n * 128 + (b & 127);
      if (b < 128) return n;
    }
    check(false);
  }
  while (p < buf.byteLength) {
    check(v.getUint32(p) === 0x4d54726b);
    const end = p + 8 + v.getUint32(p + 4);
    p += 8;
    check(end <= buf.byteLength);
    let time = 0,
      status = 0,
      held = new Map();
    while (p < end) {
      time += variable();
      lastStep = Math.max(lastStep, (time * 4) / ppq);
      let b = byte();
      if (b >= 128) status = b;
      else p--;
      check(status >= 128);
      if (status >= 240) {
        let meta = status === 255 ? byte() : -1,
          len = variable();
        if (meta === 81 && len === 3 && !time)
          tempo = Math.round(6e7 / (byte() * 65536 + byte() * 256 + byte()));
        else if (
          meta === 127 &&
          len === 6 &&
          v.getUint32(p) === 0x7d465955 &&
          v.getUint8(p + 4) === 66
        ) {
          swing = Math.min(40, v.getUint8(p + 5));
          p += 6;
        } else p += len;
        status = 0;
        continue;
      }
      const cmd = status >> 4,
        n = byte(),
        vel = cmd === 12 || cmd === 13 ? 0 : byte(),
        id = (status % 16) * 128 + n;
      check(n < 128 && vel < 128);
      let pos = (time * 4) / ppq,
        i = Math.round(pos);
      if (cmd === 9 && vel && i < steps.length) {
        steps[i] = { n, a: vel >= 100, s: false, rest: false };
        held.set(id, i);
        lastStep = Math.max(lastStep, i + 1);
        found = true;
      } else if ((cmd === 8 || (cmd === 9 && !vel)) && held.has(id)) {
        let k = held.get(id);
        steps[k].s = pos >= k + 0.95;
        held.delete(id);
      }
    }
    check(p === end);
  }
  check(found || (swing != null && lastStep > 0));
  steps.length = Math.min(64, 16 * Math.ceil(lastStep / 16));
  return { steps, tempo, swing };
}
