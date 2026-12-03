# Locked In: module prompts

Paste ONE prompt at a time into Claude Code (VS Code), in this order. After each module: run `npm run dev:demo`, check it (light + dark, phone width, all 4 languages), tell Claude Code what to fix, and only then move on.

Order: 0 Check boilerplate, 1 Settings, 2 Courses, 3 Coursework, 4 Daily Tasks, 5 Exam Planner, 6 Focus Log, 7 Grade Lab, 8 Calendar, 9 Timetable, 10 Dashboard, 11 Global Search, 12 Polish and release.

String-key ownership (so modules never clash): Coursework owns `st.*` `pr.*` `ty.*` `al.*`; Exams owns `lv.*`; Grade Lab owns `gs.*`; Calendar owns `kind.*`; Timetable owns `sk.*`; Focus owns `tm.*`; Dashboard owns `greet.*`. Later modules reuse earlier keys.

---

## PROMPT 0: Check the boilerplate (before anything else)

Read CLAUDE.md and README.md. Then:
1. Run `npm install`, `npm run typecheck` and `npm run build`. Fix anything that fails (setup/dependency problems only; do not change the design).
2. Run `npm run dev:demo` and confirm: the app shell loads (sidebar, top bar, mobile bottom nav), `#kit` renders the component showcase, dark mode toggle works, the 6 themes and 4 languages change in the Settings drawer, and the 9 nav items open stub pages.
3. Report anything odd. Do not build any module yet.

---

## PROMPT 1: Settings drawer

Read CLAUDE.md. Build the full Settings drawer in `src/components/SettingsDrawer.tsx` (extend the existing basic version; keep it a right-side `Drawer`).

Sections (use `DrawerSection`):
1. **Profile**: name, term/semester.
2. **Appearance**: Light/Dark/Auto segmented control, 6 theme swatches, language select (English, Français, Español, Deutsch). Already there, keep.
3. **Study preferences** (2-column grid of fields): max study hours per day (`maxHours`, step 0.5, min 0.5), daily focus goal in minutes (`dailyGoal`), weekly goal in hours (`weeklyGoal`), show weekend in timetable (select Hide/Show -> `showWeekend`), focus length / short break / long break minutes (`focusMin`, `shortMin`, `longMin`), timer sound (select On/Off -> `sound`). Use `num()` from utils for parsing with sensible fallbacks.
4. **Grade scale**: short hint text, then one row per scale entry: letter input, "≥", min % input, "%", GPA points input. Editable in place (`gradeScale`).
5. **Your data**: hint that data is stored privately in this browser. Buttons (with icons): **Backup (JSON)** downloads `locked-in-backup-YYYY-MM-DD.json` containing the whole data object (everything in `Data`); **Restore** opens a file picker, parses JSON, validates (must have a `courses` array) then `useUI().ask(...)` confirm before `replaceAll`, toast on success or on invalid file; **Coursework CSV** downloads `coursework-YYYY-MM-DD.csv` (UTF-8 BOM, columns Course, Title, Type, Due, Status, Priority, Est hours, Weight %, Score %, Notes, use `csvEscape`); **Print** calls `window.print()`; **Erase all data** (danger) with confirm via `ask`, calls `resetAll`, toast, closes the drawer.
6. Footer line: `Locked In v1.0 · © TheZMPrints` (add ` · DEMO` when `IS_DEMO`).

Add all strings to the four languages. Files: `SettingsDrawer.tsx`, `strings.ts`. Done when: every setting persists after a page reload, backup then erase then restore brings everything back, an invalid JSON shows an error toast, and it works at 390px width.

---

## PROMPT 2: Courses module

Read CLAUDE.md. Build the **Courses** page (`src/pages/Courses.tsx`) and the **CourseForm** modal (`src/forms/CourseForm.tsx`).

**Page**
- `PageHead`: title `nav.courses`, sub "{n} courses · {c} credits" (or a hint when empty), primary button "Add course".
- Empty state: `Empty` with book icon, title, text, "Add course" action.
- Grid of course cards (1 col phone, 2 tablet, 3 desktop). Each card is clickable (opens the edit form) and has: a gradient header using the course hue (`hsl(h 78% 62%)` to `hsl(h 72% 48%)`, white text) with the short code in a translucent pill, a pencil icon, the course name (large) and credits; a body with instructor and room (icons `User`, `MapPin`), two stats (current grade as "B+ · 87.3%" or "–", target grade), a `Bar` of current grade, and a footer row: open items count, done count (graded or submitted), total focused time (`hm`).
- Use `courseGrade()` for the grade, `isOpen()` for open count.

**CourseForm** (`Modal`; props `FormProps`): fields name (required, autofocus), short code (max 5 chars, auto-uppercase on save, falls back to first 3 letters of the name), credits (number, step 0.5), target grade % (default 90), room, instructor, colour (8 swatches from `COURSE_HUES`, default = next unused hue). Edit mode shows a Delete button that uses `useUI().ask` then `remove('courses', id)` (this cascades, see store). Save via `upsert('courses', ...)`.

Strings for all four languages (labels, empty state, subtitle). Reusable helpers you add go in `ui.tsx`. Done when: add, edit, delete a course works, colours show in the chip/card, empty state looks good, dark mode and phone width are clean.

---

## PROMPT 3: Coursework module (the core)

Read CLAUDE.md. Build the **Coursework** page (`src/pages/Work.tsx`), the **WorkForm** (`src/forms/WorkForm.tsx`) and `src/components/pills.tsx` exporting `AlertPill` (maps an `Alert` from `alertOf` to a tone: overdue=danger, startNow=warn, dueSoon=warn, onTrack=info, submitted=accent, graded=ok, hold=neutral) with strings `al.*` (OVERDUE, START NOW, DUE SOON, ON TRACK, SUBMITTED, GRADED, ON HOLD). Also own the keys `st.*` (Not started, Working on it, Submitted, Graded, On hold), `pr.*` (Low, Normal, High), `ty.*` (Assignment, Essay, Project, Quiz, Lab report, Presentation, Reading, Homework, Exam, Discussion post, Other).

**Page**
- `PageHead` with "{n} items in total. Change status from the dropdown." and primary button "Add coursework".
- Filter bar (a `Card tight`, wraps on small screens): text filter (title + notes), course select ("All courses"), status select, type select (hide on phone), sort select (Due date, Priority, Course, Weight), "Hide finished" toggle button, and a Seg toggle Table/Board (icons only).
- Default sort: open items first by due date ascending, then submitted/on-hold, then graded (newest first). The other sorts apply within the filtered list.
- **Table view** (horizontal scroll on phones): columns Title (bold title, below it `CourseChip` + type label), Due date (formatted date, below it relative label from `rel()` plus "Start by {date}" when open), Est. hours, Weight %, Priority (pill), Status (inline coloured `<select>` styled as a pill; changing it calls `upsert('work', {id, status})` immediately, `stopPropagation` so the row click is not triggered), Score %, Alert (`AlertPill`). Clicking a row opens the edit form. Status select colours: doing=info, submitted=warn, graded=ok, others neutral.
- **Board view**: 5 columns (one per status, horizontally scrollable on small screens) with count pills; cards show course chip, alert pill, title, date + relative, est hours and the status select. Empty column shows a dashed placeholder.
- Empty states: no coursework at all (action Add coursework), and no filter matches.
- Footnote explaining start-by (text from the 'alertHelp' idea: start-by = due minus days needed = est. hours / max study hours per day, changeable in Settings).

**WorkForm**: title (required), course (`CourseSelect`, required; if there are no courses show the "add a course first" empty state with a button that goes to Courses and opens the course form), type, due date (default today+7 or `preset.due`), status, priority, est. hours, weight %, score %, notes. Delete in edit mode with confirm.

Done when: add/edit/delete, inline status change, filters, sorting, both views work; alerts match the rules in CLAUDE.md; 390px width is usable; light/dark clean; strings in 4 languages.

---

## PROMPT 4: Daily Tasks module

Read CLAUDE.md. Build the **Daily Tasks** page (`src/pages/Tasks.tsx`) and **TaskForm** (`src/forms/TaskForm.tsx`).

**Page** (2 columns on desktop: main list + side card; stacked on phone)
- `PageHead` with a course filter select on the right.
- **Quick-add bar** (Card tight, wraps): title input (Enter adds), date input (default today), course select (optional), priority select, "Add" button. Adds via `upsert('tasks', ...)` and clears the title.
- Groups (cards, each with a title, a count pill and a list; skip empty groups): Late (date before today, not done), Today, Tomorrow, This week (2-7 days ahead), Later, No date. Inside a group sort by priority (high first), then title; dated groups by date.
- A task row: round checkbox (`Check2`; done -> strike-through), bold title, below it course chip + weekday/date, priority pill when not normal. Click row to edit. Completing a task is instant.
- Collapsible "Completed (n)" card at the bottom (last 40).
- Side card "Today's progress": `Ring` showing done/total of tasks dated today, encouraging text ("All done" vs "One at a time").
- Empty state for no tasks.

**TaskForm**: title (Enter saves), date, course (optional), priority. Delete in edit mode with confirm.

Strings for all languages (reuse `pr.*`, `today`, etc.). Done when: quick add, check/uncheck, grouping by date, filter, edit/delete, empty state all work, and the ring updates live.

---

## PROMPT 5: Exam Planner module

Read CLAUDE.md. Build the **Exam Planner** page (`src/pages/Exams.tsx`), **ExamForm** (`src/forms/ExamForm.tsx`) and add `LevelPill` to `src/components/pills.tsx` (level from `examLevel`: done=neutral, ready=ok, urgent=danger, onTrack=info, behind=warn; strings `lv.*`: DONE, READY, URGENT, ON TRACK, BEHIND).

**Page**
- `PageHead` "{n} upcoming" + primary "Add exam". Empty state when there are no exams.
- Upcoming exams (date ascending) as a 2-column grid of cards (1 on phone). Past exams are hidden behind a "Past exams (n)" toggle.
- **Exam card**: 6px top strip in the course hue gradient. Header: `CourseChip` (full name) + `LevelPill`, exam title, date (weekday, day, month) + time, venue (icons). Top-right: big countdown number (days left; red when 0-3; "✓ finished" if past) and an edit pencil. Middle: `Ring` with topics-done %, beside it "Study hours: {logged} / {planned}h" with a `Bar` (logged = sum of focus sessions whose `examId` equals this exam), and a clickable `Stars` confidence control (updates immediately). A blue hint banner when days > 0 and topics remain: "Revise about {n} topic(s) a day to finish your {left} remaining on time" (n = ceil(left / days)). Topics list with checkboxes (toggle immediately), remove (x) button and an add-topic input (Enter adds); show the first 6 topics and a "Show more (n)" toggle if there are more. Notes text. For upcoming exams a "Study now" button: `setTimer({courseId, examId, note: title})` then `go('focus')`. For past exams show the result pill if `result` is set.

**ExamForm**: title (required), course (required; "add a course first" state like Coursework), venue, date, time, planned study hours, topics as a textarea (one per line; keep the `done` flag of unchanged lines when re-saving, new lines get new ids), confidence stars, result % (for past exams), notes. Delete with confirm.

Done when: topics tick/untick and readiness ring + level update live, countdown correct, study hours reflect linked focus sessions (demo data has some), everything works at phone width and in 4 languages.

---

## PROMPT 6: Focus Log module (timer + log)

Read CLAUDE.md. Build the **Focus Log** page (`src/pages/Focus.tsx`) and **FocusForm** (`src/forms/FocusForm.tsx`). The timer engine already exists in `src/timer.ts` (do not rewrite it; keep using `start/pause/reset/finish`, `elapsedMs`, `totalMs`). Own the keys `tm.*` (Focus, Short break, Long break, Stopwatch) and the messages timer.ts uses: `sessionLogged` ("Session logged: {n} min"), `timerReset`, `focusDone` ("Focus complete: {n} min logged. Take a break!"), `breakDone`.

**Layout**: desktop two columns (timer card left, stats right), stacked on phone; session log card full width below.

**Timer card** (export it as `<Timer/>` from the page file so the Dashboard can reuse it later): mode `Seg` (Focus, Short break, Long break, Stopwatch; switching sets `setTimer({mode, minutes from settings, startedAt:null, accMs:0})`). A large `Ring` (248px) showing mm:ss (big, tabular numbers) with status text Ready/In progress/Paused; it counts down (or up for stopwatch) and re-renders every 250 ms. When idle: preset minute buttons (focus 15/25/45/50/90, short 5/10, long 15/20/30) plus a numeric input for custom minutes. Buttons: Start / Pause / Resume (primary, large), "Finish & log" (logs elapsed minutes for focus/stopwatch; just ends for breaks) and a reset icon button. For focus/stopwatch modes also show: course select, linked-exam select (only upcoming exams of the chosen course) and a "what did you work on?" input, all stored in the timer object so they survive navigation and reload. Countdown completion, logging, beep and toast are handled by `timer.ts` + `TimerWatcher`.

**Stats column**: three small cards (today's minutes vs daily goal as a `Ring`; current streak with a flame icon and "best {n}"; this week's minutes vs weekly goal with a `Bar`), then **Consistency heatmap**: last 17 weeks, 7 rows (Mon-Sun) x 17 columns of 14px rounded squares, 5 levels by minutes relative to the daily goal (0, <25%, <50%, <100%, >=100%), today outlined, future days faded, `title` tooltip "date: time". Then **Focus by course**: one row per course (chip, thin coloured bar with the course hue, total time), sorted descending.

**Session log card**: course filter, table (date, course chip, note, minutes as `hm`, rating `Stars` read-only, edit pencil), newest first, 15 rows + "Show more". Row click edits. Empty state. Header button "Add session".

**FocusForm**: date, minutes, course (optional), linked exam select, note, rating stars. Delete with confirm.

Done when: a 1-minute test timer completes by itself (even if you navigate to another page), logs a session, shows the toast and beeps; pausing/reloading keeps the timer state; heatmap and streak look right with demo data.

---

## PROMPT 7: Grade Lab module

Read CLAUDE.md. Build the **Grade Lab** page (`src/pages/Grades.tsx`) and `GradePill` in `src/components/pills.tsx` (status from `courseGrade`: noData=neutral NO DATA, met=ok TARGET MET, onTrack=info ON TRACK, stretch=warn STRETCH, out=danger OUT OF REACH, missed=danger MISSED; strings `gs.*`).

**Page**
- `PageHead` with a "Grade scale" button that opens the Settings drawer (`useUI().setSettings(true)`).
- Empty state when there are no courses (button to add a course).
- Three stat cards: GPA (credit-weighted, 2 decimals) and average grade (use `overallGpa`), and "Courses on track" (status met or onTrack, shown as "3/6").
- One card per course (2 columns desktop, 1 phone): `Ring` of the current average with the letter + percentage inside (course hue colour), course name with colour dot, "{credits} credits · {n} graded · {n} pending", `GradePill`, "Need an average of X%" (when `needed` exists and status is not met/missed), and an inline target-grade number input (updates `courses[].target` immediately).
- **Points bar**: stacked horizontal bar of 100 points: earned (green), lost (red, translucent), remaining (striped). Legend with the numbers.
- **What-if slider** (only while weight remains): range 0-100 (default = current average or target), text "If I score {x}% on the remaining {n}%", and a pill "Final would be {y}% · {letter}" (green when >= target, amber otherwise). Projected = earned + left * x / 100 (use `letterFor`).
- Collapsible "Graded items" table (title, weight, score, points = weight*score/100).
- Footnote explaining how weights work.

Done when: numbers match `courseGrade()`, changing a target or a score elsewhere updates this page live, the slider is smooth, and layout is clean on phone/dark/4 languages.

---

## PROMPT 8: Calendar module (Month Map)

Read CLAUDE.md. Build the **Calendar** page (`src/pages/Calendar.tsx`). Own the keys `kind.*` (Coursework, Exam, Task).

**Page**: `PageHead` with a course filter select, prev/next month icon buttons and a "Today" button. Two columns on desktop (month grid + sticky day panel), stacked on phone.
- **Month grid** (Monday first, 7 columns, 6 weeks, hide the 6th row if it is entirely next month). Header shows the month name (capitalised, from `monthName`) and a "{n} crunch day(s)" danger pill. Weekday header from `dayName`. Each cell (min-height ~110px desktop, ~62px phone): day number (today gets an accent filled badge), up to 3 item chips + "+n", flame icon and red tint when `isCrunch()`. Chips use the course hue (light tinted background, left border in the hue); exams are solid hue with white text; done items are struck through and faded. On phones hide the chips and show small hue dots instead. Items come from `itemsByDate(data)` (filtered by the course filter). Selecting a cell highlights it; out-of-month days are faded.
- **Legend** under the grid: Exam chip sample and "Crunch day: 3+ things due".
- **Day panel**: selected date as a long title; quick buttons "Add coursework", "Add task", "Add exam" (open the forms with `preset: {due: sel}` / `{date: sel}`); list of the day's items (open ones first): tasks have a checkbox that toggles `done`, coursework/exams show a coloured icon badge, title, course chip, kind label (+ exam time); clicking an item opens its edit form. Empty text when nothing is scheduled.

Done when: month navigation, filter, day panel, crunch highlighting and all add/edit flows work; phone layout is clean.

---

## PROMPT 9: Timetable module

Read CLAUDE.md. Build the **Timetable** page (`src/pages/Timetable.tsx`) and **SlotForm** (`src/forms/SlotForm.tsx`). Own the keys `sk.*` (Lecture, Lab, Tutorial, Seminar, Other).

**Page**
- `PageHead` with "{n} classes · {h} hours per week" and primary "Add class". If there are no classes show an `Empty` card above the grid (the empty grid still renders).
- Weekly grid: Mon-Fri by default; include Sat/Sun when `settings.showWeekend` or any class is on a weekend. Time axis from min(08:00, earliest class hour) to max(17:00, latest end hour), 56px per hour, hour labels at the left, header row with `dayName` (today's column header in accent colour, today's column lightly tinted). The grid scrolls horizontally on narrow screens (min widths ~760px / ~900px with weekend).
- Class block: absolutely positioned by start/end; colours from the course hue (tinted background, 4px left border); shows course name (bold), "start-end · room" and the kind when tall enough. Overlapping classes are laid out side by side in lanes. Click a block to edit.
- Click on empty space in a day column: open SlotForm with `preset {day, start (rounded to 30 min), end (+90 min)}`.
- Current-time red line with a dot in today's column (refresh every minute).
- Small hint text about clicking the grid.

**SlotForm**: course (required), kind select, day select (`dayName` long), start/end time (end must be after start), room (defaults to the course room). Delete with confirm.

Done when: add by button and by clicking the grid, edit, delete, overlapping classes, weekend toggle from Settings, phone scrolling all work.

---

## PROMPT 10: Dashboard module

Read CLAUDE.md. Build the **Dashboard** (`src/pages/Dashboard.tsx`). It only reads existing data and logic; reuse `AlertPill`, the `<Timer/>` is NOT needed here (just link to Focus). Own the keys `greet.*` (Good morning/afternoon/evening).

**First-run state** (no courses): welcome title/sub, a gradient hero card ("Let's set up your semester", short text, "Add course" button) and three step cards (1 Add your courses, 2 Add coursework and exams, 3 Start a focus session).

**Normal state** (top to bottom):
1. `PageHead` "Dashboard" + long date.
2. **Hero** (gradient accent->accent-2, white text, soft decorative circles): "Good morning, {first name}", a line with items due in the next 7 days and the next exam countdown, buttons "Start focus" (go to Focus) and "Add coursework"; on the right a white `Ring` with today's focus time and "of {goal}".
3. **Banners** (only when relevant): overdue count (danger, "View" -> Coursework), items that should be started now (warn), heavy days ahead (info; list up to 3 dates then "…"; "View" -> Calendar).
4. **Four stat cards**: due this week, overdue (red or green), next exam ("in 5d"), study streak.
5. Two columns: **Up next** (7 open items with a due date, overdue first then by date then priority; title, course chip, date + relative text, `AlertPill`; click opens the edit form; empty state "All clear") and, on the right, **Today** (tasks due today or overdue-not-done plus done-today; checkbox toggles; "Late" pill; + button adds a task) and **Today's classes** (from timetable for today's weekday, with times).
6. Three cards: **Upcoming exams** (next 4: colour badge with days, title, readiness `Bar`), **Focus, last 7 days** (bar chart with weekday labels and hour labels), **Coursework mix** (`Donut` of status counts with legend and total).
7. **Course snapshot**: one small tile per course with a `Ring` (letter inside) in the course hue, name, "87.3% · 14h 55m focused", GPA pill in the header and a link to Grade Lab.

All numbers must come from `utils.ts` functions. Done when: it looks great with demo data and with blank data, every card navigates correctly, dark mode and phone layout are clean, and strings are in 4 languages.

---

## PROMPT 11: Global Search module

Read CLAUDE.md. Build the global search palette in `src/components/SearchPalette.tsx` (shell exists: opens with Ctrl/Cmd+K or the Search buttons, closes with Esc/backdrop).

Behaviour: input at the top (focused), results below grouped with small uppercase group headings: Pages (only while typing), Courses, Coursework, Daily Tasks, Exam Planner (also match topics text), Focus Log (match notes; only while typing), Timetable (match course name and room; only while typing). Case-insensitive substring match across title, notes, course name/code, instructor, type label. Max 6 results per group while typing, 4 when the query is empty (a quick "recent" view). Each result: icon, bold title, small subtitle (date or instructor) and a `CourseChip` when relevant. Keyboard: Up/Down moves the highlight, Enter activates, mouse hover highlights. Activating a result navigates (`go(page)`) and opens its edit form (`open({kind,id})`), and closes the palette. Empty-result and hint states. Strings in 4 languages (page names reuse `nav.*`).

Done when: you can find any item by typing a few letters, in any language setting, with keyboard only.

---

## PROMPT 12: Polish and release

Read CLAUDE.md. Release pass. Do each step and report:
1. **i18n audit**: write a one-off script (not shipped) that finds every `t('...')` key used in `src` and checks it exists in all 4 languages; find hard-coded user-visible English strings in components and move them to `strings.ts`. Review fr/es/de wording for naturalness and length overflow on buttons/pills.
2. **Visual review** with Playwright screenshots (installed globally, use `NODE_PATH=$(npm root -g)`): every page x light/dark x 390/900/1440 px, with demo data and with blank data. Fix overflow, cramped spacing, low contrast. Also check all 6 themes on Dashboard and Coursework.
3. **Accessibility**: focus rings, labels on icon-only buttons, Esc closes overlays, colour contrast of pills in dark mode.
4. **Print**: Print from Settings gives a clean page for Coursework, Calendar and Grade Lab (sidebar and buttons hidden).
5. **Robustness**: empty data, 500 coursework items, long titles, deleting a course that has items, restoring an old backup missing new fields (normalize).
6. **Offline file test**: build both (`npm run build`, `npm run build:demo`), open each from `file://` in Chrome and Firefox, reload to confirm data persists; check that no network requests are made (DevTools Network tab empty).
7. Report the final file sizes and a short known-issues list.

Deliverables: `dist/index.html` (blank, buyer) and `dist-demo/index.html` (demo, for listing screenshots).
