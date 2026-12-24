# Settings

- Chores folder: notes with `type: chore` in this folder and its subfolders are chores. Defaults to `Chores`.
- History to keep: completions kept per chore (default 12). Older ones are trimmed the next time Choreday writes to that note. A chore note can override it with `keep`.
- Early ticks count: for chores on set calendar days, a tick before the next scheduled day counts for that day (default on). Turn it off to count only ticks on or after the scheduled day. A chore note can override it with `early: true` or `early: false`.

See also [Chore notes](chore-notes.md), [The Chores view](chores-view.md) and [Install](install.md).
