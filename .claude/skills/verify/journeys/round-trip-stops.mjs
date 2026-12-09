// Round trip doubles the distance; a stop is counted as stopped time.
export default async function (ui) {
  await ui.addWaypoint(40.7300, -74.0160);
  await ui.addWaypoint(40.7240, -74.0180);
  await ui.waitForTides();
  const oneWay = parseFloat(await ui.value("Distance"));
  await ui.panel.getByRole("checkbox").check();
  await ui.panel.getByText("Back at start").waitFor();
  const both = parseFloat(await ui.value("Distance"));
  ui.check(Math.abs(both - 2 * oneWay) <= 0.02, `distance ${oneWay} -> ${both} mi`);

  const stop = ui.panel.getByRole("spinbutton", { name: "Stop minutes at Turnaround" });
  await stop.fill("15");
  await stop.press("Enter");
  await ui.panel.getByText("incl. 15m stopped").waitFor();
  ui.check((await ui.markers.nth(1).innerText()).includes("15m"), "marker 2 shows the 15m badge");
  ui.check((await ui.value("Est. Return")).length > 0, `return: ${await ui.value("Est. Return")}`);
  await ui.shot("round-trip-with-stop");

  // Recorded, not asserted: nothing says whether this is intended.
  await ui.panel.getByRole("button", { name: "Clear Route" }).click();
  await ui.addWaypoint(40.7300, -74.0160);
  await ui.addWaypoint(40.7240, -74.0180);
  await ui.waitForTides();
  ui.note(`round trip still checked after Clear Route: ${await ui.panel.getByRole("checkbox").isChecked()}`);
  await ui.shot("after-clear");
}
