const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
(async () => {
  const child = spawn(...[".venv/Scripts/python.exe", ["app.py"]], {
    stdio: "inherit",
    env: { ...process.env, ...{ DROP_DB: "test-notes.sqlite" } },
  });
  let browser;
  try {
    browser = await chromium.launch({ channel: "msedge" });
    const p = await browser.newPage();
    p.setDefaultTimeout(4500);
    const errors = [];
    p.on("pageerror", (err) => errors.push(err.message));
    const url = "http://127.0.0.1:4317";
    for (let i = 0; i < 60; i++) {
      if (child.exitCode !== null) throw Error("Server stopped");
      try {
        await p.goto(url);
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    const click = (id) => p.click("#" + id),
      fill = (id, v) => p.fill("#" + id, v),
      see = (t) => p.getByText(t, { exact: false }).first().waitFor();
    const msg = "A one-time demo 🔑";
    await fill("note", msg);
    await p.screenshot({ path: "preview.png", fullPage: true });
    async function seal() {
      await fill("note", msg);
      const req = p.waitForRequest((r) => r.url().endsWith("/seal"));
      await click("compose button");
      await p.waitForSelector("#link");
      assert(!(await req).postData().includes(msg));
      return p.inputValue("#link");
    }
    const link = await seal();
    await p.goto(link);
    await click("reveal");
    await see(msg);
    await p.goto(link);
    await click("reveal");
    await see("Already opened");
    await p.goto(url);
    const id = (await seal()).split("#")[1].split(".")[0];
    const open = () => p.request.post(url + "/api/open", { data: { id } });
    assert.deepEqual(
      (await Promise.all([open(), open()])).map((r) => r.status()).sort(),
      [200, 410],
    );
    assert.equal(
      (await p.request.post(url + "/api/seal", { data: { ttl: -1 } })).status(),
      400,
    );
    require("node:child_process").execFileSync(".venv/Scripts/python.exe", [
      "-c",
      "import sqlite3,sys;db=sqlite3.connect(sys.argv[1]);db.execute(\"INSERT INTO notes VALUES('old','a','b',0)\");db.commit()",
      "test-notes.sqlite",
    ]);
    assert.equal(
      (
        await p.request.post(url + "/api/open", { data: { id: "old" } })
      ).status(),
      410,
    );
    await p.setViewportSize({ width: 390, height: 844 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    assert.equal(child.exitCode, null);
    assert.deepEqual(errors, []);
    console.log("PASS DeadDrop");
  } finally {
    require("node:child_process").spawnSync("taskkill", [
      "/PID",
      String(child.pid),
      "/T",
      "/F",
    ]);
    await browser?.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
