# AGENTS.md — WattHattan

Chrome extension with no build step. Only dependency: MapLibre, loaded by the map when it opens, with a pinned version and an integrity hash. Read the [README](README.md) for usage. The whole project is in English: interface, documentation, comments, file and function names, commit messages.

## Rules

- Do not copy the games' code into this repository. Only describe what the extension needs in [docs/bike-around-nyc.md](docs/bike-around-nyc.md) and [docs/boris-bikes.md](docs/boris-bikes.md).
- What depends on one game goes in `extension/new-york.js` (with `geo.js` and `legs.js`) or `extension/london.js`. The other files go through `W.game`, `W.toLatLon` and the simulated gamepad.
- Do not guess the bike's signals: they are recorded in [docs/kickr-bike-shift.md](docs/kickr-bike-shift.md) and [docs/accessories.md](docs/accessories.md). Add raw frames to these files.
- To add a device, follow [.claude/skills/add-setup/SKILL.md](.claude/skills/add-setup/SKILL.md): capture, code, sheet in `docs/setups/`, pull request.
- A slope command acts on a real bike. Stay between 0 and 2% for a test and return to 0% afterwards.
- Display decimals with a point, never a comma, whatever the browser's language. This is why the number fields in the menu are text fields: `type="number"` follows the browser's language.
- Style sheets go through `W.addStyle`, in `extension/hud.js`. Prefix every class with `wh-`: the game styles names as common as `.row` and `.on`. No blur or shadow over the game: it is already demanding for the graphics card.
- Compute and store in metric units. Convert only for display, in `extension/hud.js`.
- The project is public. Keep addresses, machine names, personal paths and device identifiers in `local/`, which Git ignores. If it exists, read `local/NOTES.md`.
- Do not use `tile.openstreetmap.org`: this service blocked the extension (error 403), which does not identify itself as its rules require. OpenFreeMap allows this use.
- Record each version and what was tested in [CHANGELOG.md](CHANGELOG.md), at the top.
- No publication without an explicit request. The license is MIT.

## Testing

`node test/unit.js` checks coordinates, units, recording and the FIT file without a browser. `node test/unit.js test.fit` keeps the file, to be read back with another tool such as `garmin-fit-sdk`.

The files in `test/windows/` go in `%LOCALAPPDATA%\Temp\watthattan-test`, along with the `extension` folder and the `test/*.js` files. From that folder:

```powershell
.\launch.ps1                                                          # opens an isolated test Chrome
.\cdp.ps1 -Open https://bikenyc.netlify.app/?ride=1 -Js .\ready.js    # loads the game and the extension
.\cdp.ps1 -Js .\fake-trainer.js                                       # 22 "ok" checks with a fake Kickr
.\cdp.ps1 -Allow -Page *bikenyc* -Js .\ride-map.js -Click map -Then .\ride-map.js   # or: map and FIT file, with two screens
.\cdp.ps1 -Js .\accessories.js                                        # or: fake pedals and fake Zwift Play, without a trainer
.\cdp.ps1 -Js .\crank.js                                              # or: the avatar's pedaling against a fake bike's cranks
.\real-trainer.ps1                                                    # or: connection to the real Kickr, switched on
.\real-accessories.ps1                                                # or: real pedals and Zwift Play, awake
# or, in a fresh Chrome, London:
.\cdp.ps1 -Open https://borisbikes.terminum.ai/ -Js .\ready.js
.\cdp.ps1 -Page *borisbikes* -Js .\london.js                          # 28 "ok" checks with a fake Kickr
.\stop.ps1                                                            # closes this Chrome
```

For the city map, open the address without `?ride=1`, which disables it, then run `city-map.js`: `ok` must be `true`. Use a fresh Chrome for each test. A scripted click expires and does not open the second-screen map: `-Click` sends a real click on the button with this `name`. The tests find the menu buttons by `name`, not by their text.

## Installation

`Extensions.loadUnpacked` (DevTools protocol) loads the extension only until Chrome closes. The installer therefore goes through the `chrome://extensions` page.

`install.ps1` is run straight from the `main` branch on GitHub: anything pushed there reaches users at their next installation or update. Keep it in ASCII without a byte order mark, otherwise `iex` fails.

## To do

- London with the real Kickr: a first ride worked. Confirm the slowing down without pedaling, the strength of the brakes and steering, backing up.
- If the second-screen map stays blank again, note the message shown in the window: it tells whether the library, the map data or the window itself is at fault.
- London: Zwift Play and power pedals were not tried there, only the Kickr's buttons.
- Decide whether to add real altitudes to London: the trainer would follow them, but the picture would stay flat.
- One-line installation on Windows, with a copy already loaded from another folder: check that the other copy is switched off. Only tested on Linux.
- Pedal with the real power pedals and **Align pedals** set: check that the avatar stays in step, then again after a stop, after pedaling backwards and at another cadence.
- Connect the real Zwift Play controllers in Chrome: they were asleep during the test. Confirm the paddle direction and the button order.
- Connect a real FTMS trainer other than the Kickr Bike Shift: check watts, cadence and resistance. Try virtual shifting on it: feel of each gear, and whether the trainer accepts an air drag of 0.
- Pedal with the real power pedals: compare watts and cadence with the bike.
- First pedaled ride: check watts, cadence, resistance on hills, steering and braking strength.
- Upload a FIT file to Strava: check the "virtual" type, the track and the elevation gain.
- Check the map's permission request on the first click; the test grants it in advance.
- Check real button presses in the game. The tests replay frames recorded on the bike.
