// Speed, vessel, time and date changes recompute the plan; only a date change refetches.
export default async function (ui) {
  await ui.addWaypoint(40.7300, -74.0160);
  await ui.addWaypoint(40.7240, -74.0180);
  await ui.waitForTides();
  const predictionCount = () => ui.requests.filter((r) => r.includes("currents_predictions")).length;
  const fetched = predictionCount();
  const snapshot = async () => `${await ui.value("Duration")} / ${await ui.value("Est. Arrival")}`;
  const initial = await snapshot();

  await ui.speed.focus();
  for (let i = 0; i < 4; i++) await ui.page.keyboard.press("ArrowRight");
  await ui.panel.getByText("5 knots", { exact: true }).waitFor();
  const faster = await snapshot();
  ui.check(faster !== initial, `3 -> 5 knots: ${initial} => ${faster}`);

  await ui.vessel.selectOption("kayak");
  ui.check((await ui.vessel.inputValue()) === "kayak", `kayak: ${await snapshot()}`);

  await ui.time.fill("14:00");
  await ui.page.waitForTimeout(3000); // let a wrong refetch show up in `requests`
  const afternoon = await ui.value("Est. Arrival");
  ui.check(/^(≥ )?0?2:\d\d\s?PM|^(≥ )?14:\d\d/i.test(afternoon), `14:00 departure arrives ${afternoon}`);
  ui.check(predictionCount() === fetched, "speed/vessel/time made no new NOAA prediction requests");
  const temperature = await ui.value("Temperature");
  ui.check(/-?\d+°F/.test(temperature), `weather block filled: ${temperature}, wind ${await ui.value("Wind")}`);
  await ui.shot("recomputed");

  const next = new Date(`${await ui.date.inputValue()}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  await ui.date.fill(next.toISOString().slice(0, 10));
  await ui.page.waitForTimeout(500);
  await ui.waitForTides();
  ui.check(predictionCount() > fetched, "date change refetched NOAA predictions");
  ui.note(`next day: ${await snapshot()}`);
  await ui.shot("next-day");
}
