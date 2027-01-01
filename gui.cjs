const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
(async () => {
  const b = await chromium.launch(
    process.env.CHROME ? { executablePath: process.env.CHROME } : {},
  );
  try {
    const p = await b.newPage();
    let errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    p.setDefaultTimeout(5000);
    await p.goto(process.env.URL || "http://127.0.0.1:8133/");
    await p.click("#play");
    await p.waitForSelector(".lit");
    for (let width of [1280, 768, 375, 320]) {
      await p.setViewportSize({ width, height: 900 });
      assert(await p.evaluate(() => document.body.scrollWidth <= innerWidth));
    }
    const snapshot = () => p.evaluate(() => JSON.parse(preset()));
    const first = await snapshot();
    await p.click("#rs");
    const second = await snapshot();
    assert.deepEqual(first.steps, second.steps);
    await p.click("#rp");
    assert.deepEqual((await snapshot()).sound, second.sound);
    await p.click("#us");
    await p.click("#up");
    assert.deepEqual(first, await snapshot());
    await p.click("#record");
    await p.waitForTimeout(300);
    for (const id of ["record", "loop", "mo", "po"]) {
      const [dl] = await Promise.all([
        p.waitForEvent("download"),
        p.click("#" + id),
      ]);
      const path = await dl.path(),
        bytes = fs.readFileSync(path);
      if (id === "record" || id === "loop") {
        assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
        assert(bytes.subarray(44).some((x) => x));
        if (id === "loop") assert.equal(bytes.length, 180044);
      } else {
        await p.selectOption("#patterns", { index: 4 });
        const [chooser] = await Promise.all([
          p.waitForEvent("filechooser"),
          p.click(id === "mo" ? "#mi" : "#pi"),
        ]);
        await chooser.setFiles(path);
        await p.waitForFunction(
          () => document.querySelector("#patterns").selectedIndex === -1,
        );
        await p.waitForFunction(
          (n) => JSON.parse(preset()).steps[0].n === n,
          first.steps[0].n,
        );
        if (id === "po") assert.deepEqual(JSON.parse(bytes), await snapshot());
      }
    }
    await p.click("#panic");
    await p.click("#write");
    await p.keyboard.press("w");
    assert.equal((await snapshot()).steps[0].n, 37);
    await p.evaluate(() => {
      learning = true;
      target = 1;
      receive({ data: [176, 74, 127] });
    });
    assert.equal((await snapshot()).sound[1], 100);
    await p.click("#write");
    for (let i = 0; i < 8; i++) {
      await p.selectOption("#wave", String(i));
      assert.equal((await snapshot()).sound[0], i);
    }
    await p.evaluate(() => {
      learning = true;
      target = 0;
      receive({ data: [176, 75, 127] });
    });
    assert.equal((await snapshot()).sound[0], 7);
    for (const k of [1, 2, 3, 4]) {
      await p.click("#pages button:nth-child(" + k + ")");
      assert.equal((await snapshot()).length, k * 16);
      await p.click("#steps button:last-child");
      assert.equal(await p.textContent("#selected"), "STEP " + k * 16);
    }
    await p.click("#write");
    await p.keyboard.press("k");
    assert.equal((await snapshot()).steps[63].n, 48);
    assert.equal(await p.textContent("#selected"), "STEP 01");
    await p.click("#steps button:last-child");
    await p.keyboard.press("w");
    assert.equal(await p.textContent("#selected"), "STEP 17");
    await p.click("#write");
    const extended = await snapshot();
    await p.selectOption("#length", "16");
    const shortened = await snapshot();
    assert.equal(shortened.length, 16);
    await p.evaluate((data) => restore(JSON.stringify(data)), shortened);
    await p.selectOption("#length", "64");
    assert.deepEqual(await snapshot(), extended);
    await p.click("#rp");
    assert.equal((await snapshot()).steps.length, 64);
    await p.click("#up");
    assert.deepEqual(await snapshot(), extended);
    for (const length of [16, 32, 48, 64]) {
      await p.selectOption("#length", String(length));
      const [loop] = await Promise.all([p.waitForEvent("download"), p.click("#loop")]);
      assert.equal(fs.statSync(await loop.path()).size, 44 + 180000 * length / 16);
    }
    await p.fill("#bpm", "260");
    await p.click("#pages button:last-child");
    await p.click("#play");
    await p.waitForSelector("#pages button:nth-child(2).running");
    assert.equal(await p.locator("#steps .lit").count(), 0);
    await p.waitForSelector("#pages button:nth-child(4).running");
    await p.waitForSelector("#steps .lit");
    await p.waitForSelector("#pages button:first-child.running");
    await p.click("#play");
    assert.equal(await p.locator("#pages .running").count(), 0);
    await p.evaluate((data) => {
      delete data.length;
      restore(JSON.stringify(data));
    }, first);
    assert.deepEqual(await snapshot(), first);
    assert.deepEqual(errors, []);
    console.log("GUI, audio, CC and downloads OK");
  } finally {
    await b.close();
  }
})();
