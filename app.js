const $ = (id) => document.getElementById(id),
  click = (id, f) => ($(id).onclick = f),
  on = (id, v) => $(id).classList.toggle("on", !!v);
const report = (t) => ($("status").textContent = t);
const module303 = new WebAssembly.Module(
  Uint8Array.from(atob("BINARY"), (c) => c.charCodeAt(0)),
);
let ctx,
  node,
  ready,
  playing = false,
  recording = false,
  blocks = [],
  index = 0,
  write = false,
  active,
  learning = false,
  target,
  mapping = {};
let state = {
  sound: patch(1111),
  steps: pattern(1111),
  bpm: 128,
  swing: 12,
  external: false,
};
const send = (m) => node?.port.postMessage(m);
async function audio() {
  if (!ctx) {
    ctx = new AudioContext();
    const url = URL.createObjectURL(
      new Blob([Instrument.toString(), "\n(", processor.toString(), ")()"], {
        type: "text/javascript",
      }),
    );
    ready = ctx.audioWorklet.addModule(url).then(() => {
      URL.revokeObjectURL(url);
      node = new AudioWorkletNode(ctx, "fyub", {
        outputChannelCount: [1],
        processorOptions: { module: module303 },
      });
      node.connect(ctx.destination);
      node.onprocessorerror = () => report("DSP ERROR");
      node.port.onmessage = ({ data }) => {
        if (typeof data === "number") light(data);
        else if (data === "end") {
          download(wav(blocks, ctx.sampleRate), "take.wav");
          blocks = [];
        } else blocks.push(data);
      };
      send({ state });
    });
  }
  await ctx.resume();
  await ready;
}
window.onunhandledrejection = (e) => report(e.reason.message);
function light(i) {
  Array.from($("steps").children).forEach((el, k) =>
    el.classList.toggle("lit", k === i),
  );
}
async function transport(run, resume = false) {
  clearTimeout(clockTimeout);
  playing = run;
  $("play").textContent = run ? "■ STOP" : "▶ PLAY";
  light(-1);
  if (run) {
    await audio();
    if (playing) send(resume ? { resume: true } : { start: true });
  } else send({ stop: true });
  report(run ? (state.external ? "● EXT" : "● RUN") : "● READY");
}
click("play", () => transport(!playing));
click("panic", () => {
  active = null;
  transport(false);
  document
    .querySelectorAll("#keys button")
    .forEach((b) => b.classList.remove("on"));
  ctx?.suspend();
});
const names = [
  "WAVE",
  "CUTOFF",
  "RESONANCE",
  "ENVELOPE",
  "DECAY",
  "ACCENT",
  "MODE",
  "VOLUME",
];
const controls = names.map((name, i) => {
  const el = document.createElement("label");
  el.innerHTML =
    name +
    ([0, 6].includes(i)
      ? "<button></button>"
      : '<div class=dial></div><output></output><input type=range aria-label="' +
        name +
        '">');
  $("panel").append(el);
  const c = el.querySelector("input,button");
  el.onpointerdown = () => {
    if (learning) {
      target = i;
      report("CC → " + name);
    }
  };
  if (c.tagName === "BUTTON")
    c.onclick = () => {
      state.sound[i] ^= 1;
      draw();
    };
  else
    c.oninput = () => {
      state.sound[i] = +c.value;
      draw();
    };
  return el;
});
const notes = "C C♯ D D♯ E F F♯ G G♯ A A♯ B".split(" ");
const step = () => state.steps[index],
  pad = (i) => String(i + 1).padStart(2, "0");
notes.forEach((n) => $("pitch").add(new Option(n)));
for (let i = 0; i < 16; i++) {
  const b = document.createElement("button");
  $("steps").append(b);
  b.onclick = () => {
    index = i;
    draw();
  };
}
function draw() {
  send({ state });
  controls.forEach((el, i) => {
    const v = state.sound[i],
      btn = el.querySelector("button");
    if (btn) {
      btn.textContent = (i ? ["NORMAL", "ACID"] : ["SAW", "SQUARE"])[v];
      btn.classList.toggle("on", !!v);
    } else {
      el.style.setProperty("--angle", v * 2.7 - 135 + "deg");
      el.querySelector("input").value = v;
      el.querySelector("output").value = v;
    }
  });
  state.steps.forEach(({ n, a, s, rest }, i) => {
    const b = $("steps").children[i];
    b.classList.toggle("on", i === index);
    b.innerHTML =
      "<span>" +
      pad(i) +
      "</span><i></i>" +
      (rest ? "—" : notes[n % 12] + (Math.floor(n / 12) - 1)) +
      "<span>" +
      (a ? "● " : "") +
      (s ? "↗" : "") +
      "</span>";
  });
  $("selected").textContent = "STEP " + pad(index);
  $("pitch").selectedIndex = step().n % 12;
  for (const [id, k] of Object.entries({
    accent: "a",
    slide: "s",
    rest: "rest",
  }))
    on(id, step()[k]);
}
$("pitch").onchange = (e) => {
  step().n = Math.min(127, step().n - (step().n % 12) + e.target.selectedIndex);
  step().rest = false;
  draw();
};
for (const [id, k] of Object.entries({ accent: "a", slide: "s", rest: "rest" }))
  click(id, () => {
    step()[k] = !step()[k];
    draw();
  });
for (const [id, d] of [
  ["down", -12],
  ["oct", 12],
])
  click(id, () => {
    let n = step().n + d;
    if (n >= 0 && n <= 127) step().n = n;
    draw();
  });
for (const id of ["bpm", "swing"])
  $(id).onchange = (e) => {
    const c = e.target;
    state[id] = c.value = Math.max(
      +c.min,
      Math.min(+c.max, Math.round(+c.value)),
    );
    send({ state });
  };
$("clock").onchange = () => {
  transport(false);
  state.external = !!$("clock").selectedIndex;
  draw();
  if (state.external) connect();
};
function bank(key, id, count, make, suffix) {
  const sel = $(id),
    undo = $("u" + suffix),
    history = [];
  for (let i = 0; i < count; i++)
    sel.add(new Option((suffix === "s" ? "S" : "P") + pad(i)));
  function load(seed) {
    state[key] = make(seed);
    draw();
  }
  sel.onchange = () => load(1111 + sel.selectedIndex * 19777);
  click("r" + suffix, () => {
    history.push([structuredClone(state[key]), sel.selectedIndex]);
    undo.disabled = false;
    sel.selectedIndex = -1;
    load(Math.random() * 4294967296);
  });
  undo.onclick = () => {
    [state[key], sel.selectedIndex] = history.pop();
    undo.disabled = !history.length;
    draw();
  };
}
bank("sound", "sounds", 32, patch, "s");
bank("steps", "patterns", 128, pattern, "p");
const layout = "awsedftgyhujk";
async function press(n, accent = false) {
  active = n;
  if (write) {
    Object.assign(step(), { n, rest: false });
    index = (index + 1) % 16;
    draw();
  }
  await audio();
  if (active === n) send({ note: [n, +accent, 0] });
}
function release(n) {
  if (n != null && active === n) {
    active = null;
    send({ note: [-1, 0, 0] });
  }
}
click("write", () => on("write", (write = !write)));
let whites = 0;
Array.from(layout).forEach((k, i) => {
  const b = document.createElement("button");
  b.textContent = k.toUpperCase();
  if (notes[i % 12].includes("♯")) {
    b.className = "black";
    b.style.left = whites * 12.5 - 4 + "%";
  } else whites++;
  $("keys").append(b);
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    b.classList.add("on");
    press(36 + i);
  };
  b.onlostpointercapture = () => {
    b.classList.remove("on");
    release(36 + i);
  };
});
window.onkeydown = (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "Escape") $("panic").click();
  if (e.target.matches("input[type=number],select")) return;
  if (e.code === "Space") {
    e.preventDefault();
    $("play").click();
  }
  const i = layout.indexOf(e.key.toLowerCase());
  if (i >= 0) press(36 + i, e.shiftKey);
};
window.onkeyup = (e) => {
  let i = layout.indexOf(e.key.toLowerCase());
  if (i >= 0) release(36 + i);
};
window.onblur = () => release(active);
let access,
  lastBeat,
  pulses = 0,
  clockTimeout;
function receive({ data: [cmd, n, v], timeStamp: t }) {
  if (state.external) {
    if (cmd === 250 || cmd === 251) transport(true, cmd === 251);
    if (cmd === 252) {
      clearTimeout(clockTimeout);
      playing = false;
      send({ pause: true });
      $("play").textContent = "▶ PLAY";
      light(-1);
      report("EXT STOP");
    }
    if (cmd === 248) {
      if (pulses++ % 24 === 0) {
        let tempo = Math.round(60000 / (t - lastBeat));
        lastBeat = t;
        if (tempo >= 40 && tempo <= 260) {
          $("bpm").value = state.bpm = tempo;
          send({ state });
        }
      }
      if (playing) {
        send({ clock: true });
        clearTimeout(clockTimeout);
        clockTimeout = setTimeout(() => {
          if (state.external && playing) {
            transport(false);
            report("CLOCK LOST");
          }
        }, 500);
      }
    }
  }
  if (cmd >> 4 === 9 && v) press(n, v >= 100);
  if (cmd >> 4 === 8 || (cmd >> 4 === 9 && !v)) release(n);
  if (cmd >> 4 === 11) {
    if (n === 123 || n === 120) return $("panic").click();
    if (learning && target != null) {
      mapping[n] = target;
      learning = false;
      on("learn", false);
      report("CC " + n + " → " + names[target]);
    }
    const i = mapping[n];
    if (i != null) {
      state.sound[i] = Math.round((v / 127) * ([0, 6].includes(i) ? 1 : 100));
      draw();
    }
  }
}
async function connect() {
  await audio();
  if (!navigator.requestMIDIAccess) throw Error("Web MIDI fehlt");
  access ??= await navigator.requestMIDIAccess();
  function bind() {
    for (const port of access.inputs.values()) port.onmidimessage = receive;
    report("MIDI IN · " + access.inputs.size);
  }
  access.onstatechange = bind;
  bind();
}
click("midiBtn", connect);
click("learn", async () => {
  if (!learning) await connect();
  target = null;
  on("learn", (learning = !learning));
  report(learning ? "Regler wählen" : "READY");
});
draw();
function download(data, name) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([data]));
  link.download = "FYUB-" + name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
click("record", async () => {
  await audio();
  on("record", (recording = !recording));
  $("record").textContent = recording ? "■ SAVE WAV" : "● REC WAV";
  send({ rec: recording });
});
click("loop", () => {
  const rate = 48000,
    engine = new Instrument(module303, rate),
    b = new Float32Array(Math.round((rate * 240) / state.bpm));
  engine.message({ state: { ...state, external: false }, start: true });
  engine.fill(b);
  engine.fill(b);
  for (let i = 0; i < 96; i++) {
    b[i] *= i / 96;
    b[b.length - 1 - i] *= i / 96;
  }
  download(wav([b], rate), "loop.wav");
});
click("mo", () => download(midi(state), "line.mid"));
const preset = () => JSON.stringify({ ...state, external: false });
click("po", () => download(preset(), "preset.json"));
function restore(data) {
  const p = JSON.parse(data),
    valid = (x, max) => Number.isInteger(x) && x >= 0 && x <= max;
  if (!(
    Array.isArray(p.sound) &&
    p.sound.length === 8 &&
    p.sound.every((x, i) => valid(x, [0, 6].includes(i) ? 1 : 100)) &&
    Array.isArray(p.steps) &&
    p.steps.length === 16 &&
    p.steps.every(
      (s) =>
        valid(s.n, 127) &&
        ["a", "s", "rest"].every((k) => typeof s[k] === "boolean"),
    ) &&
    valid(p.bpm, 260) &&
    p.bpm >= 40 &&
    valid(p.swing, 40)
  ))
    throw Error("Ungültiges Preset");
  Object.assign(state, {
    sound: p.sound,
    steps: p.steps,
    bpm: p.bpm,
    swing: p.swing,
  });
  $("swing").value = p.swing;
  $("bpm").value = p.bpm;
  $("patterns").selectedIndex = $("sounds").selectedIndex = -1;
  draw();
}
const local = $("saved");
function list() {
  local.length = 1;
  for (const key of Object.keys(localStorage))
    if (key.startsWith("fyub:")) local.add(new Option(key.slice(5), key));
}
local.onchange = () => {
  if (local.selectedIndex) restore(localStorage.getItem(local.value));
};
click("save", () => {
  try {
    const name = prompt("Preset-Name")?.trim();
    if (!name) return;
    const k = "fyub:" + name;
    if (localStorage.getItem(k) && !confirm("Überschreiben?")) return;
    localStorage.setItem(k, preset());
    list();
    local.value = k;
  } catch {
    report("Bitte JSON exportieren");
  }
});
try {
  list();
} catch {
  report("Local Storage gesperrt");
}
for (const id of ["mi", "pi"])
  click(id, () => {
    const f = $("file");
    f.accept = id === "mi" ? ".mid,.midi" : ".json";
    f.value = "";
    f.onchange = async () => {
      const file = f.files[0];
      if (!file) return;
      if (file.size > 2e6) throw Error("Max. 2 MB");
      if (id === "pi") restore(await file.text());
      else {
        const { steps, tempo, swing } = readMidi(await file.arrayBuffer());
        state.steps = steps;
        if (swing != null) $("swing").value = state.swing = swing;
        if (tempo >= 40 && tempo <= 260) $("bpm").value = state.bpm = tempo;
        $("patterns").selectedIndex = -1;
        draw();
      }
    };
    f.click();
  });
