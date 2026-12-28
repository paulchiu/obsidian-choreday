# Changelog

This file documents notable changes to the project.

The format is based on [Keep a Changelog v1.1.0](https://keepachangelog.com/en/1.1.0/), and this project adheres to [Semantic Versioning](https://semver.org/).

## [Unreleased]

### Added

### Changed

### Fixed

### Removed

## [1.12.2] - 2026-12-28

### Added

### Changed

### Fixed

- Ticking a chore already ticked on another device now shows it as done when Obsidian has missed the synced change. It used to say the chore was already done today, then put the row back as due. An action that finds the note is no longer a chore, or has an interval it can't read, now updates the list too.

### Removed

## [1.12.1] - 2026-12-22

### Added

### Changed

- A rotating chore's row labels its turn as now while the chore is due or late ("a week ago · now Recycling"), so it no longer reads as the turn after today's. It stays next once the chore is done, and while it isn't due yet, is snoozed or is paused by a holiday.

### Fixed

### Removed

## [1.12.0] - 2026-12-19

### Added

### Changed

### Fixed

### Removed

## [1.11.1] - 2026-12-19

### Added

### Changed

### Fixed

- After a holiday, a set-day chore counts a tick for its first day back only when the tick is on the day before. An earlier tick, such as on the Monday after a weekend away, now counts late for the day missed before leaving, as it does without a holiday.

### Removed

## [1.11.0] - 2026-12-19

### Added

- A chore in months can fall on a set day of the month (`anchor: calendar`, `day_of_month: 15`). In the chore form, On set days on a monthly chore shows a Day of month row where you type the day or pick it from a grid. A day past the end of a shorter month falls on its last day.
- A chore on set days, on weekdays or a day of the month, can turn on Due on holiday in its form (`due_on_holiday: true` in the note), so it stays due on its set days, even while you're away. While you're away it shows under Needs doing or Coming up, above When you return, and its history strip shades no holiday.

### Changed

### Fixed

### Removed

## [1.10.1] - 2026-12-19

### Added

### Changed

### Fixed

- With early ticks on, a set-day chore ticked early for its first day back from a holiday now counts that tick for the first day back, even when you missed its last day before leaving, so it moves on to its following day rather than staying due.

### Removed

## [1.10.0] - 2026-12-10

### Added

### Changed

- A rotating chore's row labels its turn as next ("today · next Recycling"), so it no longer reads as the turn done last, and the count of items the turn leaves out names the turn after it as "Then".

### Fixed

### Removed

## [1.9.2] - 2026-12-10

### Added

### Changed

### Fixed

- A set-day chore ticked on or just after one of its days that fell on a holiday now counts that tick for the day on holiday, not for a later one, so it falls due on its first day back and is due again the next week once ticked.
- A second early tick before a set-day chore's next day no longer counts for the day after that.

### Removed

## [1.9.1] - 2026-11-22

### Added

### Changed

### Fixed

### Removed

## [1.9.0] - 2026-11-20

### Added

- Holiday mode: plan a holiday with its first and last days away, and the days you're gone don't count towards any chore, so chores come back spread out rather than all due at once. Chores on set days skip their days during the holiday. The Chores view says when the holiday runs, with Change and End, and while you're away wishes you a good break and folds every chore under When you return.

### Changed

### Fixed

### Removed

## [1.8.1] - 2026-11-15

### Added

### Changed

### Fixed

- The stylesheet no longer uses `:has`, which the community directory's review flags for slowing down style updates. The chore form looks the same.

### Removed

## [1.8.0] - 2026-11-14

### Added

- An expanded rotating chore lists its turns below the history: this turn's items, then the next two turns.

### Changed

- A rotating chore's row shows this turn's items on its last-done line, with a muted count of the other items, and drops the "Next" line. Hover over the count, or long-press it on a phone, to see the next turn.

### Fixed

### Removed

## [1.7.1] - 2026-11-14

### Added

### Changed

### Fixed

- Saving a rotating chore after tapping an item to start this turn there writes that item as `turn`, rather than keeping the note's old turn.
- On phones, the chore form leaves room below its last field, so the Add field and Per turn scroll clear of the on-screen keyboard, including on iOS where the keyboard covers the form without resizing it.

### Removed

## [1.7.0] - 2026-11-14

### Added

- Tapping an item in a rotating chore's list (or pressing Enter or Space on it) starts this turn there. Saving writes it as `turn` and leaves `done` and `skipped` as they were.

### Changed

- The Add button under a rotating chore's items is a compact + button, so the Add field takes the rest of the row.

### Fixed

- On phones, the Add field under a rotating chore's items no longer shrinks to a sliver beside a full-width Add button.
- A rotating chore's items sit in one bordered list with their names inset from its edge, rather than flush against grey row backgrounds.
- The due summary at the foot of the chore form lines up with the setting labels above it.

### Removed

## [1.6.0] - 2026-11-14

### Added

### Changed

- The New chore and Edit forms list a rotating chore's items one row each, with Move up, Move down and Remove buttons, and mark the item this turn starts at. An Add field under the list adds an item on Return or the Add button, and pasting several lines adds one item per line. Removing the item this turn starts at moves the turn on to the next item. Editing the list leaves `done` and `skipped` as they were.

### Fixed

- On a phone, the Add field and Per turn scroll above the on-screen keyboard when focused.
- With Rotate through a list off, a line separates the switch from the due summary, as between the other rows.

### Removed

## [1.5.0] - 2026-11-14

### Added

### Changed

- The New chore and Edit forms hide Per turn, the item list and the turn preview behind a Rotate through a list switch, off for new chores and on for chores with a `rotate` list. The Items box grows to fit up to eight lines. Saving with the switch off removes any `rotate`, `per_turn` and `turn` keys, and the form warns how many items that removes.

### Fixed

- The switches in the Focus mode form can be reached with Tab and flipped with Space or Enter.

### Removed

## [1.4.0] - 2026-11-14

### Added

- Rotating chores: a `rotate` list in a chore note steps through its items a turn at a time (`per_turn` of them, default 1). The row, the `choreday` block and search results show this turn's items and the next turn, and ticking moves `turn` on. The New chore and Edit forms gain Rotate through and Per turn fields with a preview.

### Changed

### Fixed

### Removed

## [1.3.2] - 2026-11-14

### Added

### Changed

- The Focus mode button in the Chores view shows binoculars instead of a crosshair, which read more like targeting than picking a few chores for today.

### Fixed

### Removed

## [1.3.1] - 2026-11-01

### Added

### Changed

### Fixed

### Removed

## [1.3.0] - 2026-10-31

### Added

- Today's focus (the picks, or Show all) now survives reloading the plugin and restarting Obsidian. It's kept on each device rather than synced.

### Changed

- Choreday now needs Obsidian 1.8.7 or later, the first version that can keep data on a single device.

### Fixed

### Removed

## [1.2.2] - 2026-10-31

### Added

- A line under No pressure in the Focus mode form explains what it hides.

### Changed

### Fixed

### Removed

## [1.2.1] - 2026-10-31

### Added

### Changed

### Fixed

- On phones, the Every morning and No pressure switches in the Focus mode form sit beside their names, like Obsidian's own toggles, instead of on a line of their own.

### Removed

## [1.2.0] - 2026-10-31

### Added

- No pressure switch in the Focus mode form. While on, the chores you're focusing on leave out how late they are and when they were last done, and the count of hidden chores goes away. Search and Show all keep every detail.

### Changed

### Fixed

### Removed

## [1.1.2] - 2026-10-31

### Added

### Changed

### Fixed

- The top bar's icon buttons are even squares with the icon centred, rather than circles with the icon sitting high.

### Removed

## [1.1.1] - 2026-10-31

### Added

- A cross in the search box clears the search.

### Changed

- Pick for today is now Focus mode, with a target icon.
- The Every morning setting in Focus mode is a toggle.

### Fixed

- Opening search on mobile keeps the list at the top instead of scrolling away.

### Removed

## [1.1.0] - 2026-10-31

### Added

- Pick for today shows a few chores picked by most overdue, most recently done, done most often or at random, and hides the rest until tomorrow. Every morning saves the choice so each day opens picked.
- Search lists every chore whose name matches, from all groups, tagged with its group.

### Changed

- The Chores view is headed with today's date, and its top buttons are icons with tooltips.
- The first-run message no longer repeats the word chore.

### Fixed

### Removed

## [1.0.9] - 2026-10-18

### Added

### Changed

### Fixed

### Removed

## [1.0.8] - 2026-10-17

### Added

### Changed

### Fixed

- When picking set days switches the chore form's Every unit to weeks, the dropdown now resizes to fit instead of keeping its previous width.
- Undo now follows renamed and deleted chore notes without affecting a different chore that reuses the old path.
- Stale chore writes now fail when their note is no longer a chore.
- Changing the chores folder during a pending debounce now leaves the view showing one folder consistently.
- The New and Edit chore forms now prevent repeated saves and editing while a save is pending.

### Removed

## [1.0.7] - 2026-10-16

### Added

### Changed

### Fixed

- Undoing a tick while its row is still settling now keeps keyboard focus on that row's check, instead of moving it to the next chore, because the row no longer leaves Needs doing for a moment before the note is re-read.

### Removed

## [1.0.6] - 2026-10-16

### Added

### Changed

### Fixed

- The Chores view now updates rows in place. A row under the pointer keeps its hover, an expanded history strip no longer flickers, and keyboard focus stays on the same control when another chore changes.

### Removed

## [1.0.5] - 2026-10-15

### Added

### Changed

### Fixed

- A chore that has never been done no longer shows a red bar while its due date is still ahead, so the bar now agrees with its due label.
- A chore that has never been done now shows its due date on hover like any other chore, including the "hidden until" date while it is snoozed.

### Removed

## [1.0.4] - 2026-10-15

### Added

### Changed

### Fixed

- Typing a new chores folder in settings no longer flashes "No chores yet" in the Chores view with each keystroke. Choreday rescans when you pause typing. Changing History to keep or Early ticks count, or setting a value it already has, no longer rescans the folder.

### Removed

## [1.0.3] - 2026-10-15

### Added

### Changed

### Fixed

- Ticking a chore from the keyboard in the Chores view no longer drops focus to the page when its row moves to another group. Focus moves to the next tick box in the same group, the previous one if the ticked row was last, or the next group's heading if the group is now empty.
- Select all and Clear now show a focus ring, and the tick box, rows and Later toggle draw theirs in the accent colour so they stand out on dark themes.
- Pressing Enter on Select now puts focus on Cancel, and leaving select mode with Cancel or Skip puts it back on Select. Escape now leaves select mode.
- Changing a chore on set days to repeat in months, days or years in the New or Edit chore form now shows Schedule as "After last done", the schedule Save writes, instead of leaving "On set days" showing. Switching back to weeks, or picking "On set days" again, in the same form brings back its set days and interval.
- Picking "On set days" for a chore that repeats in months, days or years, with no set days to bring back, now shows Every as 1 weeks, the interval Save writes.
- Ticking a chore that is already done that day, such as from a `choreday` block, now says it was already done and adds no undo step. The next Undo therefore takes back the previous change instead of reporting "Undone" while leaving the tick in place. A skip, snooze or history removal that changes nothing also says the chore was already that way and adds no undo step. For a partial change, Undo names and restores only the chores that changed.

### Removed

## [1.0.2] - 2026-10-15

### Added

### Changed

### Fixed

- Undo now puts back only what that change wrote, so a later edit to the chore, such as a new schedule, survives it. If what the change wrote has changed since, for example by a tick synced from another device, Undo leaves the note alone and says so instead of reporting "Undone".
- Undo follows a chore note renamed after the change, and no longer reports "Undone" when the note is gone or the write fails.
- Undo with Mod+Z, the view menu or the Undo last change command now unticks a row straight away, as the toast's Undo already did, instead of leaving it struck through for a moment.
- Ticking a chore whose note cannot be read or written now says so, instead of showing "done today" with nothing recorded.
- A tick straight after the device wakes or the app resumes now records today rather than yesterday, and the Chores view moves on to the new day when the app comes back.
- Creating a chore, or renaming one in Edit, to a name already taken in a different case now says so and keeps the form open. Any other failure to create, rename or save a chore shows a notice and keeps the form open, instead of closing it with nothing said.
- A setting in Choreday's `data.json` that is missing, of the wrong type or out of range, such as a hand-edited History to keep of 0, now falls back to its default. A History to keep of 0 used to wipe a chore's history on its next tick.
- A chore note with `day: tuesday` and no `anchor` is now a chore on set days, the same as `days: [tuesday]`, instead of counting from the last done date.
- Changing a chore on set days to repeat in months, days or years in Edit now removes its `days` from the note, instead of leaving them behind.

### Removed

## [1.0.1] - 2026-10-15

### Added

- A `choreday` block can name a chore by its folder, such as `chore: Kitchen/Clean`, to pick one of several chores with the same name.

### Changed

- Tighter wording in the README, the install guide, and the plugin description, which now reads "plain Markdown notes".

### Fixed

- The Chores view and `choreday` blocks now work from the keyboard. Enter or Space ticks a chore, opens or closes a row, Later or Select all, and opens a Needs fixing note; the menu key or Shift+F10 opens a row's menu. Focus stays put when the list redraws.
- Hovering a dot in a chore's history strip no longer flickers.
- A snooze ending exactly a week out now shows its date, so it no longer reads as ending later today.
- A chore that has never been done but is not due yet now shows its first due date in its summary instead of "due now".
- A monthly or yearly chore done twice within a month now shows its rhythm in days, such as "usually every 7 days (set to 1 month)", instead of "usually every 0 months".
- A done date set in the future now shows that date as the last done, instead of "today".
- A due date two years or more out now reads in years, such as "in 2 years", instead of "in 24 months".
- Hand-typed history entries that aren't dates, such as `"*"` or `"# moved in"`, are written back quoted, so a tick no longer breaks the note's frontmatter or turns an entry into a comment.
- Removing or trimming history in a list with a blank line between entries now rewrites the whole list, so the removal sticks.
- A key Choreday adds, such as `snoozed_until`, now goes above a comment that labels the next key rather than between them.
- "Done on" with a date older than the kept history now says the date was not recorded, rather than reporting success and writing nothing.
- A `choreday` block naming a chore that several notes share now lists those notes instead of switching between them after each tick, which could record the next tick in the wrong note.
- Saving a note that is not a chore no longer redraws the Chores view and every `choreday` block, which restarted animations and dropped tooltips while typing.
- Creating a chore with the chores folder set to the vault root no longer also creates an empty folder named after the chore.

### Removed

## [1.0.0] - 2026-10-14

### Added

### Changed

- First stable release: the feature set and the chore note format are settled, and later changes to the note format will follow semantic versioning.
- The README demo is a new animated walkthrough of the main features, presented by Dewey, the Choreday cat.

### Fixed

### Removed

## [0.7.1] - 2026-10-11

### Added

### Changed

### Fixed

- A set-days chore whose oldest tick was done late no longer skips a scheduled day: that tick now counts for the day it was late for, and a first tick done the day before a scheduled day still counts early for it.

### Removed

## [0.7.0] - 2026-10-11

### Added

### Changed

- With nothing left to do, the sleeping cat sits above a cheerful line that changes each day, in place of 'Nothing needs doing.'
- The collapsed Later summary stays on one line and ends in an ellipsis when its chores don't fit.

### Fixed

### Removed

## [0.6.1] - 2026-10-10

### Added

### Changed

- The sleeping cat shown when nothing needs doing has a zzZ above it instead of a heart.

### Fixed

### Removed

## [0.6.0] - 2026-10-10

### Added

- A grey tabby mascot for the Chores view's empty states: a sleeping cat when nothing needs doing, a cat with a blank clipboard before the first chore, and a cheering cat with confetti for the tick that empties Needs doing (skipped under reduced motion). A puzzled cat head marks Needs fixing and a `choreday` code block that can't find its chore, and the ribbon and view icon is now a cat head.

### Changed

### Fixed

### Removed

## [0.5.0] - 2026-10-10

### Added

- Undo last change, in the Chores view's more options menu, the command palette and Mod+Z in the Chores view, steps back through this session's last 20 ticks, snoozes, skips and removed history entries after their toast has gone.

### Changed

### Fixed

### Removed

## [0.4.2] - 2026-10-10

### Added

### Changed

### Fixed

- On iOS, expanding Later, opening a row, ticking or selecting no longer jumps the Chores view back to the top.

### Removed

## [0.4.1] - 2026-10-10

### Added

### Changed

### Fixed

- On phones, the end of the chores list can now scroll clear of Obsidian's floating navigation bar.

### Removed

## [0.4.0] - 2026-10-10

### Added

- Snooze or skip several chores at once: select Select in the Chores view (or in a row's menu), pick chores or a whole group with Select all, then Snooze or Skip. One Undo restores them all.

### Changed

### Fixed

### Removed

## [0.3.1] - 2026-10-10

### Added

### Changed

### Fixed

- Snooze options no longer run into their dates ('TomorrowSun 11 Oct') when Obsidian uses native menus, the macOS default.

### Removed

## [0.3.0] - 2026-10-10

### Added

- A chore note can override the Early ticks count setting with `early: true` or `early: false`.

### Changed

### Fixed

### Removed

## [0.2.0] - 2026-10-10

### Added

- Calendar chores can repeat on several weekdays with a `days` list, such as `days: [monday, wednesday, friday]`, every week or every few weeks. `day` is still read.
- New chore and Edit pick days with weekday chips plus Weekdays, Weekends and Every day shortcuts.
- An Early ticks count setting (on by default): a tick before the next scheduled day counts for that day.
- The history strip marks missed scheduled days.

### Changed

- After missed days, a calendar chore is due on the latest missed day rather than the oldest, so one tick or one skip clears them all.
- The history line for calendar chores counts the scheduled days since the oldest kept tick.

### Fixed

### Removed

## [0.1.0] - 2026-10-10

### Added

- A Chores view (ribbon icon or `Open chores`) that groups chores into Needs doing, sorted by how overdue they are relative to their interval, Coming up within two weeks, and a collapsed Later list.
- One-tap done from the row's check circle, with a short-lived Undo toast. The row stays in place, struck through, for a moment before it re-sorts.
- A row menu (right-click, or long-press on mobile) with Done today, Done yesterday, Done on a picked date, Snooze (tomorrow, a preset scaled to the interval, next weekend, or a picked date), Skip this time, Edit, and Open note.
- Expanding a row shows a history strip of completions, skips, the due date and any late stretch, with a fact line comparing the real rhythm to the set interval. Clicking a dot on the strip removes that entry.
- Two schedule modes: after last done (`anchor: done`, the default) and a fixed weekday (`anchor: calendar` with `day`).
- `New chore` and Edit forms, with a preview of how an edit moves the next due date. Renaming a chore renames its note.
- A `choreday` code block that renders one chore's row with its strip open. Left empty, it shows the note it sits in; `chore: <name>` shows another chore.
- Settings for the chores folder (default `Chores`) and how many completions to keep per chore (default 12). A chore note can override the limit with `keep`.
- Chore notes with an unreadable `every` are listed under Needs fixing; other malformed values show as a warning on the row and are left untouched in the note.

### Changed

### Fixed

### Removed
