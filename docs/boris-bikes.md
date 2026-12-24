# Boris Bikes, London: what the extension uses

Observed on December 24, 2026 on <https://borisbikes.terminum.ai/>. The game may change without notice. No license or public repository was found. All of this is used in `extension/london.js`.

## Game state

`window.LDN` appears once the city is loaded, about 50 s after opening it in a fresh Chrome on an RTX 4070. In particular:

- `mode`: `ride`, `docked` (bike parked), `aloft` (city map), `photo` or `pause`;
- `bike.v`: speed in m/s, which can be written; `bike.yaw`: heading in radians, 0 to the north, clockwise;
- `bike.pos`: position in meters; `bike.y`: height; `bike.camPitch`: view up (positive) or down;
- `bike.crank` and `bike.cadence`: angle in radians and pace in rad/s;
- `act(name)`: runs an action such as `hop`, `bell` or `view`; `go(lat, lon, heading)` moves the bike;
- `I`: controls of the current frame; `K`: keys held down.

## Coordinates

`x` points east and `z` points south, in meters from 51.508, -0.1281. A degree of latitude is 111260 m, a degree of longitude 111320 m times the cosine of 51.508°.

## No hills

The height has two values only: 0 on the road and 0.12 m on the pavement. This was read at 3600 points over the whole map. The extension therefore always sends a slope of 0.

## Moving the bike

The game does not read gamepads. At each frame, it calls `bike.update(dt, input, notify)`, which calls `bike.feel.update(...)`, then draws the bike. `input` holds `steer` (-1 to 1), `go`, `brake`, `brakeHeld`, `hop` and others.

- The extension sets `bike.v` to the speed computed from the watts just before `update`, and keeps `go` off so that the game adds nothing.
- If the speed drops by more than the game's air drag, the bike hit something: the computed speed starts again from there. Cars and passers-by slow the bike after `update`: this is seen at the next frame.
- The game's brake is on or off, at 7.6 m/s². The extension applies a share of it, depending on the button or paddle. Once the bike has been stopped for 1.5 s, it hands over to the game's own brake, which backs up at 1 m/s.
- Without pedaling, the bike loses 0.3 m/s² more than air drag and tires take, and up to 1.3 m/s² more as it goes from 2 m/s to a stop. It stops from 20 km/h in about 12 s and 37 m, and from 3 km/h in less than a second. Air drag and tires alone needed about 80 s from 20 km/h. A first value of 0.15 m/s², tried on the real bike, was too slow, above all around 3 km/h.
- With the keyboard's pedal or brake key held, the game keeps control.

The crank angle has the same meaning as in New York: 0 with the right pedal in front, a quarter turn with it at the bottom. The rider's legs follow `bike.crank` by themselves, so `legs.js` is not needed. The angle is replaced between the game's computation and the drawing, in `bike.feel.update`.

## Screen

The game's buttons, at the top right, go down to 64 px. Its messages open at the top center: the extension moves them below its sign.
