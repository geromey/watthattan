# WattHattan

Ride through Manhattan or London on a real indoor bike. WattHattan is a Chrome extension that connects a Bluetooth smart trainer to two games: [Bike Around NYC](https://bikenyc.netlify.app/) and [Boris Bikes](https://borisbikes.terminum.ai/).

**[Watch the demo video](https://youtu.be/ZItcP1CYPXE)** (4 min): connecting the bike, setting the buttons, then riding in the West Village and Times Square.

- Your watts move the bike, based on your weight and the slope.
- New York's hills make pedaling harder. London is flat: its game has no hills.
- The buttons and brakes of the Wahoo Kickr Bike Shift control the game. So do Zwift Play controllers.
- Each button can be given another action, with a separate one for a long press.
- Virtual shifting gives 24 gears to a trainer that has none.
- Bluetooth power pedals can supply the watts instead of the bike.
- The screen shows power, cadence, heart rate, speed, distance, elevation gain, time, slope and gear.
- Speed and distance can be shown in kilometers or miles.
- The rider on screen pedals at your cadence, and in step with your feet if you have power pedals.
- A map of the city can be shown on a second screen.
- Each ride can be saved as a FIT file, ready to upload to Strava.

Personal project. The games belong to their authors, [Anmol Tukrel](https://x.com/anmoltukrel) for New York and [Altan Tutar](https://x.com/altantutar) for London: they are neither copied nor redistributed here.

## Installing on Windows

You need [Google Chrome](https://www.google.com/chrome/) and a Bluetooth adapter.

1. Open the Start menu, type `PowerShell` and press Enter.
2. Paste this line and press Enter:

   ```powershell
   irm https://raw.githubusercontent.com/geromey/watthattan/main/install.ps1 | iex
   ```

3. Leave the mouse and keyboard alone while a Chrome window opens and closes twice. A **WattHattan** shortcut then appears on the Desktop.

**To update**, close WattHattan and run the same line again. Your settings are kept.

The script downloads the project to `%LOCALAPPDATA%\WattHattan` and loads it into a dedicated Chrome, which uses the fast graphics card. Your usual Chrome is not changed.

### Other ways

- From a copy of the project: `powershell -ExecutionPolicy Bypass -File tools\install_windows.ps1`. Chrome then reads the files from that folder: do not move it. After changing the files, close and reopen WattHattan.
- By hand, in your usual Chrome: in `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and choose the `extension` folder. Then open <https://bikenyc.netlify.app/> or <https://borisbikes.terminum.ai/>.

## Riding

1. Close Zwift and the Wahoo app, which can hold on to the connection.
2. Open **WattHattan** from the Desktop.
3. Choose **New York** or **London**. The last city chosen is selected: press Enter to open it. In New York, then choose a station to pick up a bike.
4. In the **⚙** menu, at the top right, enter your weight, click **Connect** next to **Trainer** and choose **KICKR BIKE SHIFT**.

To ride in the other city, close WattHattan and open it again. Your settings follow you. The devices must be connected again, and each city keeps its own ride: finish it before you leave to get its FIT file.

London takes longer to load: 50 seconds in a new Chrome, on a gaming laptop.

The menu closes as soon as the bike moves. **⚙** opens and closes it at any time.

The top of the menu lists the devices, like the stations of a subway line. A yellow check mark means connected. An orange mark means that the signal is missing or the connection failed; the line below the name says which.

**Simulate** lets you ride without a trainer, at the watts entered next to it. **Hill feel** sets how much of the slope is sent to the bike: 100% is the game's real slope. It changes nothing in London.

## Display

A single sign at the top of the screen shows:

| Place | Information |
|---|---|
| Left | Heart rate, cadence, power |
| Center | Speed, then distance, elevation gain and time below |
| Right | Slope, with a wedge that steepens and changes color, and gear |

Heart rate appears only with a sensor. Gear appears only with a smart bike that reports it, such as the Kickr Bike Shift; a plain trainer shows no gear, unless virtual shifting is on.

Distance, elevation gain and time are those of the recorded ride. The time stops when the bike is stationary.

**Units**, in the **⚙** menu, switches between **Kilometers** (km/h, km, meters of elevation gain) and **Miles** (mph, mi, feet of elevation gain). The choice is remembered. Weight stays in kilograms, and the FIT file does not change.

The Kickr Bike reports the gear position, not the number of teeth: `2–13` means chainring 2 and sprocket 13, from easiest to hardest.

## Other smart trainers

Any trainer that follows the standard Bluetooth profile (FTMS, service `1826`) should connect with the same **Connect** button. The extension reads its watts and cadence and sends it the game's slope, always 0% in London, so the trainer sets the resistance itself. The trainer must support FTMS simulation mode. A trainer that only has ANT+ or a brand-specific Bluetooth protocol does not work.

This has been checked with a simulated trainer, not with a real one other than the Kickr Bike Shift.

## Pedaling

The rider on screen turns the pedals at the cadence sent by the trainer, or by the power pedals if they are connected, and stops when you stop.

With a trainer alone, only the pace is right: a cadence does not tell where the feet are, and they may move or turn backwards during a stop.

Power pedals also date each crank turn. This puts the rider's feet in step with yours, and again after each stop, from the first turn or two. Tell the extension once where your feet are:

1. In **⚙**, **Buttons** > **Change**, set the **Press** of a free button to **Align pedals** and leave its long press on **Nothing**.
2. Pedal steadily for about ten seconds with the power pedals connected.
3. Press the button when your right foot is at the bottom.

The position is remembered. Press again if the feet get out of step or if you change pedals. This has been checked with simulated pedals only. In **Simulate** mode, the game turns the pedals by itself.

## Heart rate

1. Put on the chest strap or armband. For a watch, turn on its Bluetooth heart rate broadcast.
2. In **⚙**, click **Connect** next to **Heart rate** and choose the sensor.

The heart rate is shown on the left of the sign and added to the FIT file. Two dashes mean there is no reading. After a dropout, the sensor reconnects automatically; after a page reload, connect it again.

The sensor must follow the standard Bluetooth profile (service `180D`). An ANT+ only sensor does not work.

## Power pedals

1. Turn the pedals a few times to wake them up. Close the Favero app.
2. In **⚙**, click **Connect** next to **Power pedals** and choose the pedal.

The watts and cadence from the pedals then replace those of the bike, both on screen and in the FIT file. If the pedals go silent for more than 4 seconds, the bike takes over. The Kickr is still useful for hills, gear and buttons, but the pedals are enough to ride.

With Favero Assioma, a single pedal may appear in the list: the left one on the pair we tried. Calibration is done in the Favero app.

## Zwift Play controllers

1. Press a button on each controller to wake it up. Close Zwift and Zwift Companion.
2. In **⚙**, click **Connect** next to **Zwift Play** and choose a controller.
3. Click **Add second** for the other one: both have the same name.

The menu shows how many controllers are connected. Both pedals and controllers reconnect automatically after a dropout. After a page reload, they must be chosen again.

## Map on the second screen

Click **Open map**. The first time, Chrome asks for permission to manage windows: accept, then click **Open map** again if nothing opens. The map goes to the screen where the game is not.

It shows the bike's position, direction and track, with north at the top. The mouse wheel changes the zoom. After dragging the map, **Recenter** goes back to the bike. The game keys also work while the map is active. An Internet connection is required. If the map stays empty, click **Open map** again.

## Recording a ride for Strava

1. Ride with the trainer connected. Recording starts at the first pedal stroke; **Simulate** mode is not recorded.
2. Click **Finish ride**. The `watthattan-….fit` file goes to **Downloads**.
3. Upload it at <https://www.strava.com/upload/select>.

The file contains the track, altitude, distance, speed, power, cadence and, if a sensor is connected, heart rate. It is marked as "virtual cycling". **Last FIT** creates the file of the last finished ride again.

The current ride is kept if the page reloads. After 6 hours without riding, it is archived the next time the game opens and stays available through **Last FIT**.

## Virtual shifting

For a trainer without gears of its own. It does not apply to the Kickr Bike, which already has gears.

1. Put the chain on one gear and leave it there.
2. In **⚙**, turn on **Virtual shifting**. In **Real gear**, enter the teeth of that chainring and sprocket, such as `34×14`.
3. Shift with **Up** and **Down** on the left Zwift Play controller, or with any button set to **Gear up** or **Gear down**.

There are 24 gears, from a ratio of 0.75 to 5.49. The sign shows the current one. Each change makes the trainer harder or easier: the extension works out the force of the road at the game's speed, multiplies it by the virtual ratio, divides it by the real one and sends the result as a slope. The slope sent stays between -10% and 20%, so the hardest gears stop getting harder on a steep hill.

The trainer must accept the game's slope: see [Other smart trainers](#other-smart-trainers). This has been checked with a simulated trainer only. How it feels on a real one is still to be tried.

## Controls

In **⚙**, **Buttons** > **Change** sets what each button does when pressed, and when held for 0.6 s. Pressing a button lights up its line. The choices are remembered.

Actions: steer left or right, brake, look up or down, gear up or down, hop, change view, bell, city map, [align pedals](#pedaling), or nothing. Steering, braking and looking last as long as the button is held. When a button has a long press, its short action starts on release.

These are the defaults. The brake levers and paddles are fixed, and the four shift levers of the Kickr Bike keep changing its own gears.

| Kickr button | Press | Long press |
|---|---|---|
| Inner, left or right | Steer, harder as it is held | |
| Front left | Hop | City map, then back |
| Rear left | Bell | Change view |
| Front right | Look up | |
| Rear right | Look down | |
| Brakes (fixed) | Brake, harder as they are held | |

| Zwift Play | Press | Long press |
|---|---|---|
| Up, Down | Gear up, gear down (virtual shifting) | Look up, look down |
| Left, Right | Steer | |
| Y | Change view | |
| Z | Bell | |
| A | Hop | |
| B | City map | |
| Left side button | Bell | |
| Right side button | Hop | |
| Paddle outward (fixed) | Steer, depending on travel | |
| Paddle inward (fixed) | Brake, depending on travel | |

The keyboard still works: `E` to park or pick up a bike, `A`/`D` to steer (`Q`/`D` on an AZERTY keyboard) and `S` to brake. A standard gamepad is supported too in New York (not tested).

In London, keep a brake pressed for a second and a half once stopped to back up, for example away from a wall.

## Add your setup

Another trainer, pedals or controller? [CONTRIBUTING.md](CONTRIBUTING.md) explains how to add it, with Claude Code (`/add-setup`) or without. The devices already tried are in [docs/setups](docs/setups).

## Limitations

- In New York, the game's speed tops out at about 40 km/h (25 mph) on the flat.
- London is flat, bridges included. The trainer only simulates air drag and rolling resistance there.
- The extension depends on the internals of both games. An update of either can break it.
- The game is demanding. On an Intel UHD chip, it lost its graphics after several reloads. This is why the shortcut requests the fast graphics card.
- Tested with a single bike, the Kickr Bike Shift, on Windows 11 and Chrome 159. Other FTMS trainers should provide watts and slope, without the buttons.
- A full pedaled ride and an upload to Strava have yet to be done.
- The map loads [MapLibre](https://maplibre.org/) (BSD license) from jsDelivr, or from unpkg if jsDelivr does not answer, and its data from [OpenFreeMap](https://openfreemap.org/). These services therefore see the IP address and the area displayed.

## License

[MIT](LICENSE), for the code of this repository. The games are not covered: they belong to their authors.

## Contents

| Location | Role |
|---|---|
| `extension/cities.html`, `.css`, `.js` | Page to choose a city |
| `extension/new-york.webp`, `extension/london.webp` | Its photos, taken in the games |
| `extension/new-york.js`, `extension/london.js` | What the other files need from each game |
| `extension/settings.js`, `extension/shared.js` | Settings, shared between the cities |
| `extension/watthattan.js` | Trainer, resistance, gear and speed |
| `extension/buttons.js` | Button actions, short and long presses |
| `extension/gears.js` | Virtual shifting |
| `extension/hud.js` | On-screen display while riding, units and ⚙ button |
| `extension/menu.js` | Menu: devices, ride and settings |
| `extension/heart.js`, `extension/power.js` | Bluetooth heart rate and power sensors |
| `extension/controllers.js` | Zwift Play controllers |
| `extension/link.js` | Accessory connection and reconnection |
| `extension/map.js` | Second-screen map |
| `extension/ride.js`, `extension/fit.js` | Ride recording and FIT file |
| `extension/geo.js` | New York: game position to latitude and longitude |
| `extension/crank.js`, `extension/legs.js` | The rider's cadence, then New York's cranks and legs |
| `install.ps1` | One-line installation and update: downloads the project, then runs the script below |
| `tools/install_windows.ps1` | Windows installation from a copy of the project |
| `tools/kickr_ble.py`, `tools/kickr_wifi.py` | Listening to the Kickr from Linux |
| `test/` | Tests that run in the game page, and tools for an isolated Chrome on Windows |
| [docs/kickr-bike-shift.md](docs/kickr-bike-shift.md) | Bike protocol and buttons |
| [docs/accessories.md](docs/accessories.md) | Pedal and Zwift Play protocols |
| [docs/bike-around-nyc.md](docs/bike-around-nyc.md), [docs/boris-bikes.md](docs/boris-bikes.md) | How each game works, as far as the extension needs |
| `tools/capture.html` | Records what a Bluetooth device sends, in Chrome |
| [docs/setups](docs/setups) | Devices tried, one sheet each |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to add a device |
| [AGENTS.md](AGENTS.md) | Development guidelines and what remains to be done |
| [CHANGELOG.md](CHANGELOG.md) | Versions and how each was tested |
