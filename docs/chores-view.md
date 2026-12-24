# The Chores view

![Dewey the Choreday cat sweeping the floor with a broom](images/strip-chores-view.webp)

The Chores view organises your chores into three groups:

1. Needs doing holds chores due today or overdue, with the most urgent first (see [The urgency bar](#the-urgency-bar)).
2. Coming up holds chores due in the next two weeks, along with anything snoozed.
3. Later holds the rest and stays collapsed to a one-line summary until you open it.

Today's date sits at the top of the view. The buttons beside it are Search, Focus mode, Select, Plan a holiday, and New. Hover over a button on desktop, or long-press it on mobile, to see its name.

![The Chores view with its top bar buttons labelled Search, Focus mode, Select, Plan a holiday and New, Needs doing marked as due today or late with the most urgent first, Coming up as due in the next two weeks, and an urgency bar that fills as the due date nears](images/chores-view.webp)

### Focus mode

When the Needs doing list gets long, Focus mode shows a few chores for today and hides the rest until tomorrow. You choose how to pick them and how many to show (up to 5), and the form previews the chores it will include:

- Most overdue follows the Needs doing order.
- Most recently done puts the chores you completed most recently first.
- Done most often puts the chores with the shortest average gap between completions first, which tend to be the quickest jobs.
- Surprise me picks at random. Select Again to reshuffle.

The view then lists those chores under Focus, along with a count of the other chores that still need doing. Coming up and Later stay hidden. The line under today's date names what you are focusing on, with Change to choose again and Show all to return to the full list. Focus mode lasts until the date rolls over. It survives closing the view, reloading the plugin, and restarting Obsidian. It is kept on each device locally and does not sync, so your phone and your computer can each focus on different chores.

![Focus mode showing three picked chores under Focus, the line naming what you are focusing on with Change and Show all, and a note that the rest wait till tomorrow](images/focus-mode.webp)

Turn on Every morning in the form to save your choice so each new day opens in Focus mode. Turn it off in the same form to go back to the full list each morning.

Turn on No pressure to keep Focus mode calm. The chores you are focusing on leave out how late they are and when they were last done, and the count of other chores goes away. Search and Show all still show everything. No pressure is saved for next time.

### Holiday

Before a trip, select Plan a holiday (the palm tree button) at the top of the Chores view, or run `Plan a holiday` from the command palette, and pick your first and last days away. On a phone, where the top bar has less room, Plan a holiday is in the view's more options menu (⋮). Holiday days do not count towards any chore. The clock stands still while you are gone, so your chores come back spread out as they were when you left and do not all fall due on the day you get home:

- A chore that would have fallen due on the third day away falls due on the third day back, and one due after the holiday moves out by the length of the trip.
- A chore that was already late when you left is no later when you return.
- A chore on set calendar days keeps its days: the bins still go out on Thursday. It skips the days that fall during the holiday without counting them as missed, and is next due on its first scheduled day back, even if you missed a scheduled day just before you left. It never moves by the length of the trip.
- A chore on set calendar days with Due on holiday turned on in its form (`due_on_holiday: true`) stays due on its set days, even while you are away: its days during the holiday count as usual, and a missed one counts as missed.

While a holiday is under way, the cat wishes you a good break, and only chores with Due on holiday show under Needs doing and Coming up. Every other chore waits under When you return, which stays folded without chore names or a count until you open it. While a holiday is planned or under way, a line under the date shows when it runs, with Change to pick other dates and End (or Cancel, before it starts) to stop it. Ending a holiday early starts the clock again from today. The holiday dates live in the plugin's settings, so they sync along with your settings and no chore notes change.

![A planned holiday line with its dates, Change and Cancel, and the view while away: the cat in a deckchair wishing you a good break, the On holiday line with Change and End, and every chore folded under When you return](images/holiday.webp)

### Search

Search filters every chore by name, including chores in Later and anything hidden by Focus mode, and shows the matches in one list with each chore's group beside it. Select the cross in the search box to clear it, or press Escape (or select Search again) to close it.

### The urgency bar

![Urgency bars in red for overdue, amber for due today, faded for snoozed, and purple filling up as the due date gets closer](images/urgency-bar.webp)

The bar under each chore fills as the due date gets closer. It is empty on the day you do the chore and full once the interval has passed. The fill shows the chore's urgency, capped at full. The formula is:

$$\text{urgency} = \frac{\text{today} - \text{last done}}{\text{interval in days}} \qquad \text{fill} = \min(\text{urgency},\ 1)$$

For example, if 'Vacuum car' is done every month and was last done 23 days ago, its urgency is $23 / 30.44 \approx 0.76$ and its bar is three quarters full. A week counts as 7 days, a month as 30.44, and a year as 365.25. A skip counts as the last time the chore was done, because it starts the next cycle from that date.

The colour of the bar shows where the chore stands:

- Your theme's accent colour (purple by default) before the due date.
- Amber on the due date.
- Red once it is overdue, and for a chore that has never been done.
- Faded while it is snoozed, in whichever colour it would otherwise have.

Needs doing is sorted by urgency without the cap. Being three days late on a weekly chore gives an urgency of $10 / 7 \approx 1.43$. Being three days late on a yearly chore gives $368 / 365.25 \approx 1.01$, so the weekly chore comes first. A chore that has never been done goes to the top.

A chore on set calendar days (`anchor: calendar`) measures urgency from its due date instead, in steps of the average gap between its scheduled days:

$$\text{urgency} = 1 + \frac{\text{today} - \text{due date}}{\text{interval in days} \div \text{days in the schedule}}$$

'Gym' on Monday, Wednesday, and Friday has an average gap of $7 / 3 \approx 2.33$ days. On a Sunday, with Friday done and Monday next, its urgency is $1 - 1 / 2.33 \approx 0.57$.

### History

Select a row to expand its history strip. The strip covers about the last six intervals, or three weeks for a chore scheduled on several days a week.

![The history strip with completion dots, a hollow dot for a skip, the due date ring, the shaded late stretch up to today, and the summary line below](images/history-strip.webp)

Each completion is a solid dot; each skip is a hollow dot. A ring marks the due date; it is amber until the date passes and red once it is overdue. The late stretch is shaded up to today's dotted line. Faint ticks mark each interval counted back from the due date, so a dot close to its tick was done on time. For a chore on set calendar days, a missed day appears as a dashed red circle.

The summary line underneath compares how often you do the chore with the interval you set, for example 'usually every 29 days (set to 28)'. Hover over a dot to see its date, or select it to remove an entry logged by mistake.

### Row menu

Right-click a row on desktop, or long-press it on mobile, to open its menu:

- Done today, Done yesterday, or Done on a date you pick.
- Snooze until tomorrow, to a preset scaled to the chore's interval, to next weekend, or to a date you pick. A snoozed chore sits in Coming up until the snooze ends.
- Skip this time, which starts the next cycle without recording a false completion.
- Edit the name, interval, or schedule. The form previews how the change moves the next due date.
- Open the chore's note.
- Select, to pick several chores and snooze or skip them together.

To snooze or skip several chores at once, select Select (the tick box button) at the top of the view, or Select in a row's menu. While selection mode is active, selecting a row picks it instead of opening its history strip, and Select all on a group heading picks the whole group. Snooze offers tomorrow, next weekend, the interval-scaled preset when every picked chore shares it, or a date you pick; Skip skips each selected chore this time.

After the Undo toast disappears, Undo last change lets you step back through your 20 most recent ticks, snoozes, skips, and removed history entries, newest first. It is in the view's more options menu (⋮) and the command palette, or you can press Mod+Z while the Chores view has focus. The undo list lasts until Obsidian restarts and does not cover edits or new chores.

See also [Chore notes](chore-notes.md), [Settings](settings.md) and [Install](install.md).
