// Developer test only. Its output is never published or saved.
// Local-only browser rehearsal. Scripted outcomes exercise all four scoring branches.
// Run against a production preview. No data is submitted or written to the pilot.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const origin = "http://127.0.0.1:3219";
const schedule = [["UA","PD"], ["PB","UC"], ["UD","PE"], ["PC","UF"], ["UE","PA"], ["PF","UB"]];
const expected = { "unasked only": 1, "form only": 1, both: 2, neither: 2, incomplete: 0 };
const matched = new Set(["UA","PA","UB","PC","UD","PD"]);
const button = (p, name) => p.getByRole("button", { name });
const errors = [];

async function fresh(browser, path) {
  // Each role gets a new browser context and an isolated clipboard.
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
  page.on("pageerror", e => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.route("**/*", route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: {
      writeText: async text => { window.rehearsalCopy = text; }
    } });
  });
  await page.goto(origin + path);
  await page.locator("h1").waitFor();
  if (path !== "/study/desk") {
    assert.equal(await page.locator("header, meta[property='og:image']").count(), 0);
    await page.getByRole("checkbox").check();
    await button(page, /^Start$/).click();
  }
  return page;
}

async function copy(page, name) {
  await page.evaluate(() => { window.rehearsalCopy = ""; });
  await button(page, name).click();
  await page.waitForFunction(() => window.rehearsalCopy);
  return page.evaluate(() => window.rehearsalCopy);
}

async function role(browser, desk, name, n) {
  const url = await copy(desk, new RegExp("Link for " + name + " " + n + "$"));
  assert.ok(url.startsWith(origin + "/study/"));
  return fresh(browser, url.slice(origin.length));
}

async function finish(page) {
  const code = await copy(page, /copy my answers/i);
  assert.ok(code.startsWith("UNASKED1."));
  await page.context().close();
  return code;
}

async function run(browser) {
  const desk = await fresh(browser, "/study/desk");
  await button(desk, /draw the order/i).click();
  const writers = [], readers = [], scorers = [];
  for (const [i, turns] of schedule.entries()) {
    const page = await role(browser, desk, "writer", i+1);
    for (const tag of turns) {
      await button(page, /start writing/i).click();
      if (tag.startsWith("U")) {
        await page.getByRole("radio", {name:/customer pays/i}).check();
        await page.getByLabel(/what did you try/i).fill("I tried fixture " + tag);
        await page.locator("#want").fill("Could I get a hint?");
      } else {
        await page.locator("#follow").fill("step one");
        await page.locator("#tried").fill("fixture " + tag);
        await page.locator("#help").fill("see why");
      }
      await button(page, /use this message/i).click();
    }
    writers.push(await finish(page));
  }
  await desk.locator("#w").fill(writers.slice(0,5).join("\n"));
  await desk.getByText(/5 of 6 writers in/).waitFor();
  assert.equal(await button(desk, /link for reader/i).count(), 0);
  assert.equal(await desk.locator("table").count(), 0);
  await desk.locator("#w").fill(writers.join("\n"));
  await desk.getByText(/6 of 6 writers in/).waitFor();
  await desk.reload();
  const orders = [];
  for (const n of [1,2,3]) {
    const page = await role(browser, desk, "reader", n);
    const order = [];
    for (let i=0; i<12; i++) {
      const msg = await page.locator(".bubble-read").innerText();
      const tag = msg.match(/fixture ([UP][A-F])/)[1];
      order.push(tag);
      await page.locator("#reply").fill("Synthetic reply " + tag + n);
      await button(page, /next message|^finish$/i).click();
    }
    assert.deepEqual([...order].sort(), schedule.flat().sort());
    orders.push(order.join(","));
    await button(page, /continue/i).click();
    readers.push(await finish(page));
  }
  assert.equal(new Set(orders).size,3);
  await desk.locator("#r").fill(readers.slice(0,2).join("\n"));
  await desk.getByText(/2 of 3 readers in/).waitFor();
  assert.equal(await button(desk, /link for scorer/i).count(), 0);
  await desk.locator("#r").fill(readers.join("\n"));
  for (const n of [1,2]) {
    const page = await role(browser, desk, "scorer", n);
    const rows = page.locator(".score-list li");
    await rows.first().waitFor();
    assert.equal(await rows.count(),36);
    for (let i=0; i<36; i++) {
      const row = rows.nth(i);
      const [,tag,reader] = (await row.locator(".reply").innerText()).match(/^Synthetic reply ([UP][A-F])(\d)$/);
      const hit = matched.has(tag) ? reader !== "3" : reader === "1";
      const dispute = n === 2 && reader === "3" && ["UA","PE"].includes(tag);
      await row.locator("select").selectOption(dispute ? "answer" : hit ? tag[1] : "generic");
    }
    await button(page, /finish scoring/i).click();
    scorers.push(await finish(page));
  }
  await desk.locator("#s").fill(scorers.join("\n"));
  await desk.getByText(/disagreed on 2/).waitFor();
  await desk.locator(".score-list li").filter({hasText:"UA3"}).locator("select").selectOption("generic");
  const exported = JSON.parse(await copy(desk, /copy the results file/i));
  const result = exported.pilot;
  assert.deepEqual(Object.keys(exported), ["pilot"]);
  assert.ok(result.complete);
  assert.deepEqual(result.tally, expected);
  assert.deepEqual(result.successes, {U:3, P:3});
  assert.deepEqual(result.agreement, {agreed:34, of:36, unsettled:1});
  assert.equal(JSON.stringify(exported).includes("fixture "),false);
  assert.deepEqual(errors,[]);
  const report = {
    kind:"synthetic", humanParticipants:0,
    description:"Scripted browser test of the study software. The outcomes were assigned in advance.",
    messages:writers.length*2, replies:readers.length*12, labels:scorers.length*36,
    readerOrders:new Set(orders).size, disagreements:2, unresolved:result.agreement.unsettled,
    expectedPairs:expected, observedPairs:result.tally, passed:true
  };
  console.log(JSON.stringify(report,null,2));
}

(async () => {
  const browser = await chromium.launch({ executablePath:process.env.CHROMIUM_PATH });
  try { await run(browser); } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
