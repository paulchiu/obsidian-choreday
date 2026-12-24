# Choreday

Household chores do not fit well in a normal task manager. They have no hard deadline and they never finish repeating. I made Choreday because what I want to know is when a chore was last done, so I can tell whether it needs doing again. Jobs like descaling the kettle or cleaning the range hood filter need doing every few months, and doing them more often than that does not gain you much.

In Choreday, each recurring chore is a dedicated note in your vault. The note records how often the chore should be done and the dates it was completed. The Chores view reads those notes and gives you a list to review what is due, see what is coming up, check a chore's history over the last few months, and tick jobs off as you do them. When the full list feels too long, Focus mode shows a few chores for today and hides the rest, and holiday dates pause your schedules while you are away.

Everything Choreday tracks lives in standard frontmatter properties on each chore note. There is no separate database. Even without the plugin, your chores and completion history stay readable as Obsidian Properties, in Bases, and in Dataview.

![Dewey the Choreday cat walking through a chore note, the Chores view, ticking a chore off, the history strip, a rotating chore taking turns, the top bar buttons, Focus mode, snoozing, the caught-up view, and planning a holiday](docs/images/demo.gif)

## Install

![Dewey the Choreday cat unpacking a moving box and settling in](docs/images/strip-install.webp)

Choreday is in Obsidian's [community plugin directory](https://community.obsidian.md/plugins/choreday). To install it:

1. In Obsidian, open Settings, then Community plugins, and turn on community plugins if they are off.
2. Select Browse, search for "Choreday", then select Install and Enable.

Obsidian picks up new releases when you select "Check for updates" under Community plugins. For a manual install from a GitHub release, or to move an existing install across from BRAT, see [Install](docs/install.md).

## Add your first chore

![Dewey the Choreday cat taking notes on a clipboard](docs/images/strip-first-chore.webp)

1. Run `New chore` from the command palette, or select New (the plus button) in the Chores view.
2. Give the chore a name and an interval, for example 'Descale kettle' every 4 weeks.
3. Save. Choreday creates `Chores/Descale kettle.md` in your vault. Because the chore has never been done, it appears under Needs doing.

Run `Open chores` from the command palette (or select the ribbon icon) to open the Chores view. Tick the circle beside a chore when you do it. The row is struck through briefly while an Undo toast appears, and then the chore moves to its new place based on its next due date.

## Documentation

- [The Chores view](docs/chores-view.md): the Needs doing, Coming up and Later groups, [Focus mode](docs/chores-view.md#focus-mode), [holidays](docs/chores-view.md#holiday), [search](docs/chores-view.md#search), [the urgency bar](docs/chores-view.md#the-urgency-bar) and how it is calculated, [the history strip](docs/chores-view.md#history), and [the row menu](docs/chores-view.md#row-menu) for snoozing, skipping, editing and undoing.
- [Chore notes](docs/chore-notes.md): the frontmatter format, chores on set calendar days, [rotating chores](docs/chore-notes.md#rotating-chores) that take turns through a list, and [showing a chore's row inside its note](docs/chore-notes.md#show-a-chore-in-its-note).
- [Settings](docs/settings.md): the chores folder, how much history to keep, and early ticks.
- [Install](docs/install.md): installing manually from a GitHub release, and moving across from BRAT.

## Limitations

- No reminders or notifications outside Obsidian.
- History is kept short on purpose (a dozen entries by default), so questions like 'how often did I do this in 2025?' are out of scope.
- No per-completion notes or record of who did it; an occasional remark belongs in the note body.
- Changing a chore's interval is not recorded; the history strip redraws at the new interval.
- Calendar chores repeat in weeks or months. A monthly one falls on one day of the month; rules such as 'the last Friday of the month' are not supported.
- Long-press for the row menu has only been checked in Obsidian's mobile emulation so far, not on a phone.

## Development

See [CONTRIBUTING.md](CONTRIBUTING.md) for how to propose changes and what a good pull request looks like.

Run `npm install` to install dependencies, then `npm run dev` to start esbuild in watch mode. It produces `main.js` next to `manifest.json` at the repo root.

To point a dev vault at the build, symlink `main.js`, `manifest.json`, and `styles.css` from the repo root into `<vault>/.obsidian/plugins/choreday/`. Reload Obsidian, or toggle the plugin off and on, to pick up new builds.

Before pushing, run `npm test`, `npm run lint`, and `npm run format`.

On merge to `main`, the Release workflow stamps a version using the pull request's label (`major`, `minor`, `patch`, or `norelease`) and publishes a GitHub release with `main.js`, `manifest.json`, and `styles.css` attached. Obsidian's community plugin directory installs and updates Choreday from these releases.

See [AGENTS.md](AGENTS.md) for project conventions.

## Licence

MIT.
