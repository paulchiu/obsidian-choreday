# Chore notes

![Dewey the Choreday cat writing dates in a notebook](images/strip-chore-notes.webp)

A chore note looks like this:

```markdown
---
type: chore
every: 4w # <n><d|w|m|y>
anchor: done # done (default) or calendar, with days: [tuesday] or day_of_month: 15
keep: 6 # optional per-chore history limit
early: false # optional, overrides the Early ticks count setting
due_on_holiday: true # optional, calendar chores only: stays due on its days on holiday
snoozed_until: 2026-10-24
done: # newest first
  - 2026-09-02
  - 2026-08-01
skipped:
  - 2026-07-20
---

Citric acid, 2 tbsp in a full kettle. Boil, leave 30 min, rinse twice.
```

Only `type: chore` and `every` are required. The note name is the chore name, and the body of the note is free text for instructions or anything else you want to keep with the chore. Choreday never writes to the note body.

By default, `anchor: done` counts the next due date from the last time you did the chore. For chores tied to the calendar, use `anchor: calendar` with a `days` list and an interval in weeks, or a `day_of_month` and an interval in months:

- Bins every Tuesday: `every: 1w`, `days: [tuesday]`.
- Gym on Monday, Wednesday, and Friday: `every: 1w`, `days: [monday, wednesday, friday]`.
- Every second week on Monday and Thursday: `every: 2w`, `days: [monday, thursday]`. Weeks start on Monday, and weeks are loosely counted so you can tick a little late or early and still get completion credit for that turn.
- Rent on the 15th: `every: 1m`, `day_of_month: 15`. A day past the end of a shorter month falls on its last day, so `day_of_month: 31` is due on 28 February.
- Every third month on the 1st: `every: 3m`, `day_of_month: 1`.

Three-letter day names (`mon`) work too, and Choreday still reads the older `day: tuesday` property as `days: [tuesday]`. Without an `anchor`, adding `days`, `day` or `day_of_month` puts the chore on set calendar days. In the chore form, pick On set days as the schedule; a chore in months then shows a Day of month row, where you can type the day or pick it from a grid. After missed days, only the latest one is due and earlier ones appear as missed on the history strip, so one tick clears them. With Early ticks count turned on, a tick before the next scheduled day counts for that day: taking the bins out on Monday night covers Tuesday.

You can edit chore notes by hand or in the view. When Choreday writes to a note, it changes only the lines for keys that changed, so your YAML comments and frontmatter formatting survive. Choreday flags unreadable values on the row for you to fix. A note without a readable `every` appears under Needs fixing at the bottom of the view.

Choreday works out last done, next due, and how late a chore is from these dates each time it draws the view. It does not store those derived values in the note.

### Rotating chores

Some chores are a set of small jobs you take turns at. A `rotate` list makes one chore note step through them:

```yaml
type: chore
every: 1w
rotate:
  - Fridge ice maker
  - Water filter jug
  - Water jug
  - Kettle
per_turn: 2 # optional, default 1
turn: Water jug # first item of this turn, written by Choreday
```

![A rotating chore's row showing this turn's items as chips, and its expanded history with Turns listing this turn and the turn after](images/rotating-chore.webp)

On the line under the chore's name, the row labels the items the next tick covers as now while the chore is due or late, and as next once it is done or while it isn't due yet, is snoozed or is paused by a holiday. The count of items left out names the turn after it on hover. Ticking the chore (or marking it done yesterday or on a date) records the date in `done` and moves `turn` to the item after the last one done. When it reaches the end of the list, it wraps back to the top. Skip this time keeps the same turn so the skipped items come up next time, and Undo puts `turn` back along with `done`.

Because `turn` names an item instead of a list position, reordering the list or adding an item keeps your place. Without a `turn`, or with one naming an item no longer in the list, the turn starts at the top. A `per_turn` larger than the list does the whole list each time. In the New chore and Edit forms, turn on Rotate through a list to show Per turn and Items. The form lists the items with buttons to move and remove each one, marks the item this turn starts at, and adds new items from a field under the list (pasting several lines adds one item per line). Removing the item this turn starts at moves the turn on to the next item. Saving with the switch off, or with no items, saves an ordinary chore and removes the note's `rotate`, `per_turn`, and `turn` keys.

### Show a chore in its note

![Dewey the Choreday cat checking off a chore at a laptop](images/strip-in-note.webp)

Add an empty `choreday` code block to a chore note to show that chore's row and history strip inside the note. You can then tick it off from the note itself:

````markdown
```choreday

```
````

To show a different chore in any note, name it with `chore`:

````markdown
```choreday
chore: Descale kettle
```
````

When two chores share a name in different folders, the block lists them instead of guessing. Add the folder path to pick one, for example `chore: Kitchen/Clean`.

See also [The Chores view](chores-view.md), [Settings](settings.md) and [Install](install.md).
