// Place two waypoints on the Hudson, get a routed float plan, then clear it.
export default async function (ui) {
  await ui.shot("before");
  await ui.addWaypoint(40.7300, -74.0160);
  await ui.addWaypoint(40.7240, -74.0180);
  await ui.waitForTides();
  const distance = await ui.value("Distance");
  const miles = parseFloat(distance);
  // Straight line is 0.43 mi. Snapping to graph nodes and smoothing allow a little slack.
  ui.check(miles >= 0.42 && miles < 1.0, `distance plausible: ${distance}`);
  ui.check(/\d+m/.test(await ui.value("Duration")), `duration: ${await ui.value("Duration")}`);
  ui.check(/\d{1,2}:\d{2}/.test(await ui.value("Est. Arrival")), `arrival: ${await ui.value("Est. Arrival")}`);
  ui.note(`tide effect ${await ui.value("Tide Effect")}, wind effect ${await ui.value("Wind Effect")}`);
  ui.check(ui.requests.some((r) => r.startsWith("200") && r.includes("nyc.bin")), "NYC graph downloaded");
  ui.check(ui.requests.some((r) => r.includes("currents_predictions")), "NOAA current predictions requested");
  await ui.shot("routed");

  await ui.panel.getByRole("button", { name: "Clear Route" }).click();
  await ui.panel.getByText("Est. Arrival").waitFor({ state: "hidden" });
  ui.check((await ui.markers.count()) === 0, "markers removed after clear");
  await ui.page.waitForTimeout(3000); // the canvas repaints after the DOM; shooting early shows a stale line
  await ui.shot("cleared");
}
