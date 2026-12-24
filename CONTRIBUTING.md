# Add your setup

WattHattan was built around one bike. Yours is welcome: trainer, smart bike, pedals, controller or sensor. You do not need to know how to code, and **a report that everything works is already a contribution**.

## With Claude Code

You need [Git](https://git-scm.com/), [Claude Code](https://claude.com/claude-code), a GitHub account and Google Chrome, on the computer near the bike.

1. [Fork the project](https://github.com/geromey/watthattan/fork), then download your fork:

   ```bash
   git clone https://github.com/YOUR_NAME/watthattan.git
   cd watthattan
   claude
   ```

2. Type `/add-setup`, followed by your device:

   ```text
   /add-setup I have a Tacx Neo 2T on Windows
   ```

Claude has you try the extension, asks you to press buttons or pedal if a signal must be recorded, writes the code and its test, then prepares the pull request. You check it before it is sent.

With another coding agent, ask it to follow [.claude/skills/add-setup/SKILL.md](.claude/skills/add-setup/SKILL.md).

## Without Claude

- **It works, or not:** [open an issue](https://github.com/geromey/watthattan/issues/new?template=setup.yml).
- **You want to help add it:** open [tools/capture.html](tools/capture.html) from a copy of the project in Chrome, record your device and attach the file to the issue.
- **You code:** follow the same rules as below.

## Rules

- **Stay safe.** The extension changes the resistance of a bike with someone on it. Test slopes between 0 and 2%, and return to 0%.
- **Never guess a signal.** Every decoded value comes from a frame recorded on the device, kept in the documentation and in `test/unit.js`.
- **Say what was really tried.** Checked on the device, checked with a fake one and not tried are three different things.
- **One device per pull request.** Leave the version number, `CHANGELOG.md` and **To do** in `AGENTS.md` to the maintainer.
- **Do not break the others.** `node test/unit.js` must pass; GitHub runs it on each pull request. It needs Node.js and nothing else.
- **Keep private data out:** Bluetooth addresses, serial numbers, names, personal paths.
- **Your contribution is published under the [MIT license](LICENSE)**, like the rest of the project.
- **Everything is in English**, without build step or new dependency. The technical rules are in [AGENTS.md](AGENTS.md).

The maintainer does not own your device and cannot test it. That is why the [sheet](docs/setups/TEMPLATE.md) and the recorded frames matter as much as the code.
