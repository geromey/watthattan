# Kickr Bike Shift: recorded protocol

Recorded on December 23, 2026 on a single bike. The channels and button frames are the same over Bluetooth and Wi-Fi.

## Connections

| Link | Details |
|---|---|
| Bluetooth | Name `KICKR BIKE SHIFT` followed by four characters. Used by the extension |
| Wi-Fi | TCP `36866` (Wahoo Direct Connect). A browser cannot use it |

The bike accepts one Bluetooth connection and one Wi-Fi connection at the same time.

Over Wi-Fi, each message has a 6-byte header: version `1`, type, sequence number, return code, then a 16-bit big-endian length. Types: 1 services, 2 characteristics, 3 read, 4 write, 5 subscribe, 6 notification. Identifiers are 16-byte UUIDs. Reading (3) has not been tried.

## Watts, cadence and slope (FTMS, service `1826`)

- `2ad2`: data. The bike sends the flags `44 00`: speed, cadence (in 0.5 rpm steps), power (W), each on 16 bits little-endian.
- `2ad9`: commands. Reply `80 <command> 01` on success.

| Sent | Effect | Reply |
|---|---|---|
| `00` | Take control | `80 00 01` |
| `07` | Start | `80 07 01` |
| `11 00 00 64 00 32 18` | 1% slope (`64 00` = 100 hundredths) | `80 11 01` |

## Crank turns (service `1818`)

Characteristic `2a63`, by notification, recorded over Wi-Fi on December 24, 2026 with the bike standing still. Both `2a63` and `2ad2` arrive four times per second, even when nothing changes.

Frame: `3c 00 00 00 55 3a f6 26 00 00 49 30 52 5a 3d a1`

| Bytes | Meaning |
|---|---|
| `3c 00` | Torque (bits 2 and 3), wheel turns (bit 4) and crank turns (bit 5) present |
| `00 00` | 0 W |
| `55 3a` | Accumulated torque |
| `f6 26 00 00`, `49 30` | Wheel turns, time of the last one |
| `52 5a` | 23122 crank turns |
| `3d a1` | Time of the last crank turn, in 1/1024 s |

The extension does not use this channel: nothing shows that a turn is always counted at the same crank angle. The avatar follows the cadence of `2ad2`.

## Buttons

Service `a026ee0d-0a7d-4ab3-97fa-f1500f9feb8b`, characteristic `a026e03c-0a7d-4ab3-97fa-f1500f9feb8b`, by notification.

Frame: 16-bit little-endian mask, then one byte per button named in it. Bit 7 set: pressed. Remaining bits: number of presses. Example: `20 00 81` = inner left pressed, `20 00 01` = released. The mask `ff 0f` gives the state of all twelve buttons.

| Bit | Mask | Button |
|---|---|---|
| 0 | `01 00` | Left brake |
| 1 | `02 00` | Top, front left |
| 2 | `04 00` | Top, rear left |
| 5 | `20 00` | Inner left |
| 6 | `40 00` | Right brake |
| 7 | `80 00` | Top, rear right |
| 8 | `00 01` | Top, front right |
| 11 | `00 08` | Inner right |

Bits 3, 4, 9 and 10 have not been identified one by one. The counters of bits 3 and 9 went up after gear changes: they are most likely shift levers.

The brakes also send a value on `a026e03a` (`02 00 5a 05` on the left, `02 00 e3 01` on the right), only once per press. Its meaning is unknown. The extension therefore treats the brake as on/off and ramps up the braking itself.

## Gear

Same service, characteristic `a026e03a`, by notification. The first byte tells what the frame contains; bit 0 announces the gear:

| Byte | Content |
|---|---|
| 2 | Chainring, from 0, easiest to hardest |
| 3 | Sprocket, from 0, easiest to hardest |
| 4 | Number of chainrings |
| 5 | Number of sprockets |

Subscribing returns the state at once: `07 00 01 02 02 0d 00…` = large chainring of 2, third sprocket of 13. The hardest gear gives `07 00 01 0c 02 0d…`. A gear change sends `01 00` followed by the same four bytes, according to [kickr_bluetooth](https://github.com/StephenDone/kickr_bluetooth); this short frame was not recorded here.

The number of teeth is not sent on this channel. `a026e039` is used to write the configuration: do not write to it without knowing its format.

## Listening from Linux

```bash
python3 tools/kickr_wifi.py IP_ADDRESS listen 60
python3 tools/kickr_ble.py BLUETOOTH_ADDRESS listen 60     # PC with Bluetooth, dbus and gi modules
python3 tools/kickr_ble.py BLUETOOTH_ADDRESS grade 1       # 1% slope, then 0%
```
