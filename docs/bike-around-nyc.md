# Bike Around NYC: what the extension uses

Observed on December 23, 2026 on <https://bikenyc.netlify.app/>. The game may change without notice. No license or public repository was found.

## Game state

`window.__fw.ctx` gives access to the state, in particular:

- `rider.state`: `riding` on the bike, `above` over the city;
- `rider.speed` (m/s), `rider.pitch` (radians), `rider.braking`;
- `rider.at`: position in meters, `y` being the altitude; `rider.yaw`: heading in radians, 0 to the north, clockwise;
- `clock.paused`; `bus`, which reports events such as `trick`, `bell`, `view` and `map.fly`.

`window.__fw.shown` becomes true once the city is displayed.

## Coordinates

`x` points east and `z` points south, in UTM meters zone 18 (WGS84). The origin is 40.7233, -74.0003, that is 584427.569 E and 4508522.032 N. Check: at position 40.73545, -74.00389, both the game and the map show Perry Street at the corner of West 4th Street.

The game keeps running when its window loses focus.

## Controls

The game reads `navigator.getGamepads()` and uses the first gamepad of type `standard`. The extension replaces this function.

| Input | Action |
|---|---|
| Axis 0 | Steering |
| Axis 3 | Look up (negative) or down. The view comes back by itself 1.5 s after release, while riding |
| Button 7 (value 0 to 1) | Pedal |
| Button 6 (value 0 to 1) | Brake |
| Buttons 0, 3, 13 | Hop, view, bell |
| `M` key | City map. At street level, gamepad button 8 does not open it, despite the help screen |

## Rider and bike

Observed on December 24, 2026. The extension stores none of the game's data.

- The scene holds an object named `rider`. Its children are `rider.figure.near`, `.far`, `.arms` (seen from the rider's own eyes) and `.shadow`, then `rider.hair` and `rider.hair.fine`.
- `userData.bones` of the hair gives the skeleton and its rest position.
- `ctx.props.moving(name, levels, count)` shows moving parts. The player's bike uses `bike.frame`, `.steer`, `.crank`, `.chain`, `.pedalR`, `.pedalL`, `.wheelF` and `.wheelR`, with the material `bike.body`.
- The game computes the skeleton at each frame, in the bike's axes, then calls `take()` on `userData.bones` to send it to the graphics card.

## Pedaling

- The game turns the cranks from its own speed, limited to 1.5 to 6.3 m/s, times 0.42 / 0.34 and the pedaling effort: 74 rpm at most. Without effort, it brings them level.
- Crank angle: 0 with the right pedal in front, a quarter turn with the right pedal at the bottom. Crank length 0.17 m, pedals at `x` ±0.166. The chain moves by 0.072 m per radian, one link being 0.0254 m.
- At each frame, the parts of the bike are placed before the skeleton. The extension reads the game's angle from `bike.crank`, turns the cranks, chain and pedals to the rider's angle, then moves the feet and bends the legs in `take()`. A foot away from its pedal stays where the game puts it.
- `rider.crank` and `rider.pedalling` drive the sounds of chain and freewheel. The extension replaces them with the rider's own.
- The slight sway of the hips and head still follows the game's angle, which is out of reach.

## From watts to speed

The extension computes a speed from watts, weight, air drag, rolling resistance and slope. It then converts it into a trigger value.

On the flat, the game's steady speed is about `11.18 × (0.3 + 0.7 × trigger)` m/s: 26 km/h at half travel and 40 km/h at full travel. A correction proportional to the gap completes the computation, mainly when starting off and below 12 km/h.

The slope is smoothed over 0.5 s to soften curbs, then sent to the bike about once per second, between -10% and +20%.

## Virtual shifting

At a steady speed, the rider's cadence times the virtual ratio must match the game's speed. The force at the pedals is then the force of the road times the virtual ratio. The trainer applies its force through the real gear, so it receives:

`slope = force of the road × virtual ratio / real ratio / (mass × g) - rolling resistance`

The force of the road includes the air drag at the game's speed. The command `11` therefore sets the trainer's own air drag to 0, so as not to count it twice. A gear change is sent at once, without waiting for the next second.

## Graphics card

If the page loses access to the graphics card, the game shows "The browser lost its graphics" and reloads. This happened on an Intel UHD chip after several loads in the same Chrome, not on an RTX 4070.
