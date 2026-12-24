# Bluetooth accessories: recorded protocols

Recorded on December 24, 2026 on a pair of Favero Assioma pedals and two Zwift Play controllers.

## Power pedals (service `1818`)

Characteristic `2a63`, by notification. The frame follows the standard Bluetooth profile: 16-bit flags, signed 16-bit watts, then fields that depend on the flags. Everything is little-endian.

Example: `23 00 84 00 5e 88 01 72 d8`

| Bytes | Meaning |
|---|---|
| `23 00` | Balance present (bit 0), its reference (bit 1), crank revolutions present (bit 5) |
| `84 00` | 132 W |
| `5e` | Balance: 47% |
| `88 01` | 392 crank revolutions since power-on |
| `72 d8` | Time of the last revolution, in 1/1024 s |

The time of the last revolution marks one crank angle per turn, which the extension uses to place the avatar's feet. The angle itself is not sent, hence the **Align pedals** button. Not checked yet on the real pedals: that a turn is always counted at the same angle, including after pedaling backwards. According to [Favero](https://cycling.favero.com/en/faq), the angles of its pedaling analysis are only sent over ANT+, which a web page cannot receive.

On this pair, only the left pedal advertises service `1818`, so the extension connects to that one. The Kickr Bike also advertises this service: the extension keeps it out of the list.

## Zwift Play

Each controller is a separate Bluetooth device named `Zwift Play`.

| Item | Identifier |
|---|---|
| Service, old format (recorded here) | `00000001-19ca-4651-86e5-fa29dcdd09d1` |
| Service, recent format (not tried with real controllers) | `fc82` |
| Buttons, by notification | `00000002-19ca-…` |
| Send | `00000003-19ca-…` |
| Replies | `00000004-19ca-…` |

After subscribing, send the text `RideOn` on the send channel. The controller replies `RideOn`.

### Old format

One type byte, then protobuf fields. Type `07` carries the buttons; for a button, `0` means pressed.

Example: `07 08 01 10 01 18 01 20 01 28 01 30 01 38 01 40 c8 01 48 00` = left controller, paddle at +100.

| Field | Right controller (field 1 = `0`) | Left controller (field 1 = `1`) |
|---|---|---|
| 2 | Y | Up |
| 3 | Z | Left |
| 4 | A | Right |
| 5 | B | Down |
| 6 | Side button | Side button |
| 7 | Power | Power |
| 8 | Paddle, from -100 to 100 | Paddle, from -100 to 100 |

The paddle is a signed integer in zigzag encoding: `c7 01` = -100, `c8 01` = 100. The values -100 on the right and +100 on the left were recorded. According to the [zwiftplay](https://github.com/ajchellew/zwiftplay) project, they correspond to braking, and the opposite values to steering. This direction and the button order come from that project and remain to be confirmed on the real controllers.

Other types recorded, ignored by the extension: `15` (keep-alive), `19` (battery, most likely), `2a` (status).

### Recent format

Type `23`. Field 1: button mask, where a bit at 0 means pressed. Field 3, repeated: paddle, with its side (`0` left, `1` right) and its zigzag value. This format has only been tested with made-up frames.
