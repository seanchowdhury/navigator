// Open "Find best time", read the sweep, and apply the suggested departure.
export default async function (ui) {
  const open = ui.panel.getByRole("button", { name: "Find best time" });
  ui.check(await open.isDisabled(), "Find best time disabled without a route");
  await ui.addWaypoint(40.7300, -74.0160);
  await ui.addWaypoint(40.7240, -74.0180);
  await ui.waitForTides();
  // Outside the 06:00-20:00 window, so "Use" has to change it.
  await ui.time.fill("03:07");
  await open.click();
  const chart = ui.panel.getByRole("img", { name: /Trip duration by departure time/ });
  await chart.waitFor();
  ui.note(await chart.getAttribute("aria-label"));
  await ui.shot("sweep");

  const use = ui.panel.getByRole("button", { name: /^Use \d/ });
  const label = (await use.innerText()).replace("Use ", "");
  const [, h, m, ap] = label.match(/(\d+):(\d+)\s*([AP]M)?/i);
  const hour = ap ? (Number(h) % 12) + (ap.toUpperCase() === "PM" ? 12 : 0) : Number(h);
  ui.check((await chart.getAttribute("aria-label")).includes(`Fastest is ${label}`), "chart and button agree");
  await use.click();
  const expected = `${String(hour).padStart(2, "0")}:${m}`;
  // The input follows outside changes one render later, so wait rather than read at once.
  await ui.page
    .waitForFunction((v) => document.querySelector('input[type="time"]:not([aria-label])')?.value === v, expected, { timeout: 3000 })
    .catch(() => {});
  ui.check((await ui.time.inputValue()) === expected, `departure time set to ${expected} from "${label}"`);
  await ui.shot("applied");
}
