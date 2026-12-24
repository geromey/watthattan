---
name: add-setup
description: Add the user's own bike, trainer, pedals, sensor or controller to WattHattan, from the first connection to the pull request. Use when someone wants to try, support, fix or report their hardware in this project.
---

# Add a setup

You guide a rider who has the hardware in front of them. They pedal and press buttons; you write the code. They may not be a developer: give one step at a time, in their language. Everything written to the repository is in English.

Read [AGENTS.md](../../../AGENTS.md) and [CONTRIBUTING.md](../../../CONTRIBUTING.md) first, and follow their rules.

## 1. Know the setup

Ask for the brand and exact model of each device, the computer's system, and what the rider wants: watts, resistance, gears, buttons, heart rate. Look in `docs/setups/` and in the open pull requests for the same device.

Work on a branch named `setup/<brand-model>`, never on `main`.

## 2. Try before coding

Many devices follow a standard Bluetooth profile and need no code. Have the rider install the extension from this copy, following the README, connect the device from the ⚙ menu and tell you what the menu shows.

Go through the checks of `docs/setups/TEMPLATE.md` that apply. If everything works, go straight to step 5: a sheet that says "it works" is a useful contribution.

On Linux, Chrome needs `chrome://flags/#enable-experimental-web-platform-features` for Bluetooth. Bluetooth in Chrome cannot reach a device that only has ANT+. Say so and stop there.

## 3. Capture

If something is missing, have the rider open `tools/capture.html` in Chrome and connect the device. The other apps, WattHattan included, must be closed.

- Give one action at a time, and have them add a note before each: "left button, short press", "steady 100 W", "one gear up".
- Repeat each action at least twice, and record a period without any action.
- Have them save the file, then read it.

If the service is not in the list, the page explains how to find its identifier.

## 4. Code

- **Never guess a signal.** Decode only what the frames show. Published documentation may help: cite it, and say what was not seen on the device. Write "unknown" for the rest.
- Do not copy code from another project without checking its license, nor any code from the games.
- Make the smallest change, next to the code of similar devices. The devices already supported must behave exactly as before.
- Prefer detecting a service or characteristic to testing the device's name.
- Add the raw frames to `docs/` and use them in `test/unit.js`: a frame in, the expected values out. Run `node test/unit.js`.

**Safety.** The extension acts on a real bike with someone on it. Before the first test of a command that changes the resistance, tell the rider, and stay between 0 and 2%. Go back to 0% afterwards. Never write to a characteristic whose format is not known: it may hold the device's configuration or firmware.

Then have the rider reload the extension and try again. Only the rider can say that it works on the real device: ask, and write what they answer.

## 5. Sheet

Copy `docs/setups/TEMPLATE.md` to `docs/setups/<brand-model>.md`. Mark as checked only what the rider did on the real device during this work. The rest stays "not tried".

Remove what identifies the rider: Bluetooth addresses, serial numbers (often at the end of the device's name), Wi-Fi addresses, computer and user names, personal paths. Search the whole diff for them.

## 6. Pull request

Do not change the version in `extension/manifest.json`, nor `CHANGELOG.md`, nor **To do** in `AGENTS.md`: the maintainer does it when merging.

Show the rider the diff and the text of the pull request. Once they agree, commit, push to their fork and open it with `gh`, following `.github/pull_request_template.md`. If `gh` is missing, give them the steps on the GitHub site.
