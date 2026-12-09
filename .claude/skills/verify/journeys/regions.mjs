// Switch to Seattle from the region menu: map moves, graph loads, weather is refetched.
export default async function (ui) {
  const departure = async () => `${await ui.date.inputValue()} ${await ui.time.inputValue()}`;
  const before = await departure();
  await ui.region.selectOption("seattle");
  await ui.page.waitForTimeout(8000); // flyTo animation across the country
  await ui.settle();
  Object.assign(ui.view, { lat: 47.635, lng: -122.37, zoom: 12 });
  ui.check((await ui.region.inputValue()) === "seattle", "Seattle selected");
  ui.check(ui.requests.some((r) => r.startsWith("200") && r.includes("seattle.bin")), "Seattle graph downloaded");
  ui.check(ui.requests.some((r) => r.includes("weather.gov/points/47.6")), "weather requested for Seattle");
  // Untouched defaults mean "now" on the region's own clock.
  const pacificNow = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date()).reduce((o, p) => ({ ...o, [p.type]: p.value }), {});
  const [shownDate, shownTime] = (await departure()).split(" ");
  const minutes = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  ui.check(
    shownDate === `${pacificNow.year}-${pacificNow.month}-${pacificNow.day}` &&
      Math.abs(minutes(shownTime) - minutes(`${pacificNow.hour}:${pacificNow.minute}`)) <= 3,
    `default departure is Seattle's now: ${before} -> ${shownDate} ${shownTime} (Pacific now ${pacificNow.hour}:${pacificNow.minute})`,
  );
  await ui.shot("seattle");

  // Elliott Bay / Puget Sound.
  await ui.addWaypoint(47.625, -122.395);
  await ui.addWaypoint(47.615, -122.375);
  await ui.waitForTides();
  ui.check(parseFloat(await ui.value("Distance")) > 0.5, `Seattle route: ${await ui.value("Distance")}`);
  await ui.shot("seattle-route");
}
