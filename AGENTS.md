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

## Done

- **December 23, 2026** — Version 0.4.0. Watts, slope, steering, brakes, hop, view, bell and city map tested in the game with a fake Kickr. Real Kickr connected in Chrome on Windows: data received and slope accepted. Dedicated installation checked after restarting Chrome.
- **December 23, 2026** — Version 0.5.0. Map and FIT file tested in the game with a fake Kickr: full-screen map on the other screen, same street as in the game, 144 frames/s. File read back without errors by the Garmin SDK and `fitparse`.
- **December 24, 2026** — Version 0.6.0. Speedometer and Bluetooth heart rate, tested in the game with a fake sensor: display, dropout, automatic reconnection and FIT file.
- **December 24, 2026** — Version 0.7.0. Race-style display, ⚙ menu and gear. Gear position recorded on the real bike; display tested in the game with those frames. Real heart rate sensor and real Kickr seen connected in 0.6.0.
- **December 24, 2026** — Version 0.8.0. Power pedals and Zwift Play controllers, tested in the game with fake devices. Real frames from both controllers and the pedal decoded. Real Assioma pedal connected in Chrome, while stationary. The ⚙ button no longer covers "Pause".
- **December 24, 2026** — Version 0.9.0. Whole project translated into English, decimal point everywhere, choice between kilometers and miles. Tested in the game on Linux: fake Kickr, units and menu fields in a French Chrome. The city map, the second-screen map and the accessories have not been fully retested since the translation.
- **December 24, 2026** — Version 0.10.0. New display, a single sign centered on the speed, and new menu, now in `extension/menu.js`: one line per device with its state. Gear and teeth fields shown only with a bike that reports its gear. Plain FTMS trainer accepted without a warning. `game`, `accessories`, `ride` and `map` tests passed on Windows with fake devices, including the second-screen map.
- **December 24, 2026** — Version 0.11.0. Virtual shifting for trainers without gears, page to map the Kickr Bike Shift and Zwift Play buttons, long presses, look up and down. `game`, `accessories` and `map` tests passed on Linux with fake devices, and `ride` except for the second screen. Not yet run on Windows, nor with a real trainer.
- **December 24, 2026** — Version 0.12.0. The avatar pedals at the rider's cadence, in `extension/crank.js` and `legs.js`. With power pedals, it is also in step with the rider's feet after **Align pedals**. The Kickr gives the cadence only, by choice. `crank`, `game` and `accessories` tests passed on Linux with fake devices: exact cadence from 60 to 100 rpm, feet on the pedals. Once aligned at 90 rpm, the avatar is within 8° of the fake rider from 80 to 100 rpm, including after pedaling backwards during a stop, and within 17° at 60 rpm: the Bluetooth delay, learned with the alignment, weighs differently at another cadence. Not yet pedaled on a real bike, nor run on Windows.
- **December 24, 2026** — Version 0.13.0. New default buttons for the Kickr Bike Shift, those chosen on the real bike: hop and city map at the front left, bell and view at the rear left, look up and down on the right. Teeth fields removed: the gear is always shown as a position. `game`, `accessories`, `crank` and `map` tests passed on Linux with fake devices, and `ride` except for the second screen. Not yet run on Windows.
- **December 24, 2026** — Version 0.14.0. London, in the game Boris Bikes, and a page to choose the city, opened by the Desktop shortcut. Settings shared between the cities. Tested on Windows with fake devices: `london` (27 checks) and the second-screen map in London, then `game`, `crank`, `accessories`, `city-map` and `ride-map` in New York. `install_windows.ps1` run in a separate profile: page opened by the shortcut, city changed and back, no address bar over the game. London ran at about 50 frames/s on an RTX 4070 Laptop, New York at 140.
- **December 24, 2026** — Version 0.14.1. In London, the bike now slows down and stops when the rider stops pedaling. After a real ride there, during which **Open map** once opened a window that stayed blank: the cause was not found. The map window now tries again by itself, from a second server, says what it is doing, and **Open map** starts it again. Tested on Windows with fake devices: `london` (28 checks), the second-screen map in London and `ride-map` in New York. A server that does not answer and an emptied window were simulated on Linux.
- **December 24, 2026** — One-line installation run on Windows for the first time, from an ordinary PowerShell window without administrator rights and with the default `Restricted` policy: first installation, then update with the settings kept, about 20 s each. The installed copy opened from the shortcut, then passed `london`, the second-screen map in London and `fake-trainer` in New York.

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
