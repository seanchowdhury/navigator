#!/usr/bin/env node
// Runs one journey in a fresh headless Chrome and writes evidence.
//   node drive.mjs journeys/<name>.mjs      (PORT=5273 by default; HEADED=1 to watch)
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SKILL = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT ?? "5273";
const journeyPath = process.argv[2];
if (!journeyPath) throw new Error("usage: node drive.mjs journeys/<name>.mjs");
const journey = (await import(pathToFileURL(path.resolve(journeyPath)))).default;
const name = path.basename(journeyPath, ".mjs");
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const out = path.join(SKILL, "evidence", `${stamp}-${name}`);
mkdirSync(out, { recursive: true });

const log = [];
const note = (line) => {
  log.push(line);
  console.log(line);
};

const browser = await chromium.launch({
  channel: "chrome",
  headless: !process.env.HEADED,
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, timezoneId: "America/New_York" });
page.setDefaultTimeout(30_000);
page.on("console", (m) => ["error", "warning"].includes(m.type()) && log.push(`console.${m.type()}: ${m.text()}`));
page.on("pageerror", (e) => log.push(`pageerror: ${e.message}`));
const requests = [];
page.on("response", (r) => {
  if (/tidesandcurrents|weather\.gov|\.bin\.gz(?!\?(url|import))/.test(r.url())) requests.push(`${r.status()} ${r.url()}`);
});

// --- Map view tracking: lat/lng -> pixel by Web Mercator from the known camera. ---
const view = { lat: 40.7292, lng: -74.0117, zoom: 15 }; // DEFAULT_REGION in src/regions.ts
const world = () => 512 * 2 ** view.zoom;
const mercX = (lng) => ((lng + 180) / 360) * world();
const mercY = (lat) => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * world();
function pixel(lat, lng) {
  const size = page.viewportSize();
  return { x: size.width / 2 + mercX(lng) - mercX(view.lng), y: size.height / 2 + mercY(lat) - mercY(view.lat) };
}

const markers = page.locator(".maplibregl-marker");
let shots = 0;
const ui = {
  page,
  view,
  pixel,
  markers,
  panel: page.locator('[data-slot="card"]').filter({ hasText: "Float Plan" }),
  status: page.getByRole("status"),
  requests,
  note,
  check(ok, what) {
    note(`${ok ? "PASS" : "FAIL"} ${what}`);
    if (!ok) throw new Error(`check failed: ${what}`);
  },
  /** Screenshot plus the panel's text, numbered in order. */
  async shot(label) {
    const base = path.join(out, `${String(++shots).padStart(2, "0")}-${label}`);
    await page.screenshot({ path: `${base}.png` });
    writeFileSync(`${base}.txt`, await ui.panel.innerText());
  },
  async open() {
    await page.goto(`http://localhost:${PORT}/`);
    await page.locator("canvas.maplibregl-canvas").waitFor();
    await ui.settle();
  },
  /** Wait for the region graph pill to clear and map tiles to stop loading. */
  async settle() {
    await page.waitForLoadState("networkidle").catch(() => {});
    await ui.status.filter({ hasText: "Loading" }).waitFor({ state: "hidden" });
    await page.waitForTimeout(1000);
  },
  /** Click the map to place a waypoint. Retries while the water layer is still drawing. */
  async addWaypoint(lat, lng) {
    const before = await markers.count();
    const { x, y } = pixel(lat, lng);
    for (let attempt = 0; attempt < 10; attempt++) {
      await page.mouse.click(x, y);
      await page.waitForTimeout(1200);
      if ((await markers.count()) > before) {
        note(`waypoint ${before + 1} at ${lat},${lng} (px ${x.toFixed(0)},${y.toFixed(0)})`);
        return;
      }
    }
    await ui.shot("waypoint-not-placed");
    throw new Error(`no waypoint at ${lat},${lng}: not water, covered by a panel, or off screen`);
  },
  /** Wait until the route is drawn and tide effects have been computed. */
  async waitForTides() {
    await ui.panel.getByText("Tide Effect").waitFor({ timeout: 60_000 });
    await ui.panel.getByText("Calculating effects...").waitFor({ state: "hidden" });
  },
  /** The value shown beside a label in the panel, e.g. value("Distance"). */
  async value(label) {
    const row = ui.panel.locator("div.flex.justify-between").filter({ has: page.getByText(label, { exact: true }) });
    return (await row.last().locator(":scope > span").last().innerText()).trim();
  },
  date: page.locator('input[type="date"]'),
  time: page.locator('input[type="time"]:not([aria-label])'),
  vessel: page.locator("select:not([aria-label])"),
  region: page.getByRole("combobox", { name: "Region" }),
  speed: page.getByRole("slider"),
};

let failed = false;
try {
  await ui.open();
  await journey(ui);
} catch (e) {
  failed = true;
  note(`ERROR ${e.message}`);
  await ui.shot("failure").catch(() => {});
} finally {
  await browser.close();
  writeFileSync(path.join(out, "log.txt"), log.join("\n") + "\n");
  writeFileSync(path.join(out, "network.txt"), requests.join("\n") + "\n");
  console.log(`${failed ? "FAILED" : "PASSED"} evidence: ${out}`);
  process.exitCode = failed ? 1 : 0;
}
