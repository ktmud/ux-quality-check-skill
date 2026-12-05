---
name: ux-quality-check
description: >
  Check a UI change for common UX defects: missing pending and loading states, content that
  moves, gaps, overflow, and unclear controls and forms. Use after you change UI code, or for
  "check the UX of this change" or "UX review this diff". It also audits every screen of an
  app, for "audit the whole app" or "full UX audit". Not for visual design critique.
---

# UX quality check

Check the UI surfaces a change reaches, or every screen of an app, against the rules in
[`references/rules.md`](references/rules.md). Each rule there has a reason, a check in code, a
check in the browser and a fix. The table at the top of that file says which kinds of change
each rule applies to.

## Judge the harm, not the measurement

A rule exists to prevent the harm its "Why" names. A finding is that harm on a real surface, not
a number past a limit. Apply each rule this way:

- **A number is a trigger to look.** The limits in the rules (1040px, 600px, 90 characters, two
  lines, 8px, 24px, 200px) tell you where to look. Before you report, confirm that the user meets
  the rule's harm on this surface. A value past a limit with no harm is not a finding.
- **A helper returns candidates.** `wideBlocks`, `rowSpread`, `orphanSeparators`, `feedback`
  and the other helpers list elements to read. Read each one in its context before you report it.
- **"Not a finding" cases win.** Some rules end with cases that look like the defect but are not.
  Read them before you report.
- **A fix does no new harm.** A fix keeps the information the user needs: who sees the content,
  what cannot be undone, errors, and legal or privacy text. A fix adds no empty reserved space, no
  invented action and no filler text to pass a check. After each fix, run the rules again on
  the changed surface, because a fix for one rule can break another.
- **Make the smallest fix.** Change the part that causes the harm. Do not redesign the surface.
- **A conflict goes to the user.** When two rules conflict, or each fix makes the surface worse
  in another way, report the finding under "Needs a decision" with the trade-off. Do not fix it.

## 1. Pick the scope, and find the change

The skill runs in one of two scopes:

- **Change** (the default). It checks every screen that a diff can reach: the screens that
  render a changed file, and the screens that render a changed shared component, style, token or
  hook through any chain of imports. Use it when the request names a diff or names nothing.
- **Full app.** It checks every route and screen of the app against every rule, whatever changed.
  Use it only when the request asks for the whole app ("audit the whole app", "full UX audit",
  "check every screen"). Defects that no diff touches show only in this scope. For a full app,
  skip to step 2 and list the screens as "Map the screens of the full app" says there.

In the change scope:

1. Get the diff the request names: a PR, a branch, a commit or the uncommitted changes. With no
   name, use the uncommitted changes. If there are none, use the branch against its merge base
   with the default branch (`git diff $(git merge-base HEAD origin/HEAD)...HEAD`). If the branch
   is the default branch, use the last commit. Say in the report which diff you checked.
2. List the changed UI files: components, templates, styles, and the strings and props they
   render. A change to a shared component or token is a UI change too.
3. If no file in the diff renders UI or feeds a file that does (only server code, tests, config
   or docs), say so in one or two sentences and stop. Report no findings.

## 2. Read the repo's own UI rules, and map the surfaces

A repo's rules take priority over the catalog's defaults.

- Read the repo's agent docs (`AGENTS.md`, `CLAUDE.md`, a design-system README) for a "UI rules"
  or similar section. Note each control, token or component they name for a rule, such as a
  dialog helper, an async button, type tokens or an AI mark. A fix names that component.
- Look for the repo's own UX checks: a `make ux-check` or `ux:check` target, a layout or
  accessibility script, lint rules, or tests that scan sources for UI rules. Run each one that
  covers the change and use its output as evidence.

Then map the surfaces a user sees: the route, the view and the control. Name a surface the way
a user finds it ("Review page, Add comment form").

**Map the screens a change reaches.** Start from each changed file and follow it out to the
routes that render it:

1. For each changed component, hook or helper, find the files that import it (search for its
   import path and its exported names). For a changed stylesheet, class, CSS variable or design
   token, find the files and components that use that class, variable or token.
2. Repeat from each file found, until each chain ends at a route, a page or a screen entry: the
   router config, a file-based route under `pages/` or `app/`, or a top-level view.
3. List each screen reached, with the chain that reaches it ("`Chip.tsx` → `PaneStrip.tsx` →
   `/announcements/:id`"). Add the overlays and states of each screen that render the changed
   part: a menu, a drawer, an empty state.

When the change reaches more than about 20 screens, check each one in code. In the browser,
measure at least one screen for each distinct use of the changed part (each parent component
and each set of props), and list the other screens under "Not checked".

**Map the screens of the full app.** List every route from the router config or the file-based
routes, and add the screens that the navigation, the links and the settings pages reach. For each
screen, list the overlays, tabs and states it can open. Tag each screen with each kind in the
legend that it holds, and check it against each rule that shares a kind with it. When one defect comes from a shared
component, check its other uses and report it once, with the list of screens.

For each surface, note:

- **Kinds.** Tag the surface with each kind in the legend of `references/rules.md` that the diff
  adds or edits, or, in the full-app scope, that the surface holds: `write`, `data`, `form`, `list`, `control`, `overlay`, `layout`, `route`,
  `copy`, `chart`, `style`. A new hover style is `control` and `list`. A save button is `write`.
- **States.** Empty, loading, pending, error, hover, focus, selected, disabled, and each state
  of a checkbox, switch or radio group. Most findings
  sit in a state the author did not open.

## 3. Run the checks

For each surface, run each rule whose "Applies to" shares a kind with the surface. Read the
rule's section before you check it. Note each rule you skip and the reason.

**Read the code first.** Each rule's "Check in code" says what to look for. This catches most
defects, and it needs no browser. Before you report a missing state, read the components the
code calls: a wrapper (an async button, a form hook, a parent that passes `pending`) often
handles it. When a defect comes from a shared component (a button, a field, a wrapper), check
every use of that component, not only the reported screen.

**Then measure in the browser, when you can.** A static HTML page opens from disk with a
`file://` URL. For an app, look for a running dev server, or start one with the repo's
documented command. Use the browser tool the host gives you: a built-in browser pane, a
Playwright script or headless Chrome. If the page asks for a sign-in, ask the user to sign in in
that browser. Type no credentials yourself.

Load [`scripts/measure.js`](scripts/measure.js) into the page. It defines the helpers that each
rule's "Check in the browser" names, and `references/rules.md` lists what each one returns.
Paste it again after each page load. Check each theme and scheme the app offers at these
sizes:

- A phone width (390px).
- A desktop width (1280px).
- The wide widths of `wide-layout`: 1440, 1920 and 2560px.
- A short window (1280x600) for the sticky parts in `clear-scroll-areas`.
- The widths between the layout's breakpoints, for each toolbar and header row: step from the
  phone width to 1920px in 50px steps, and check that the row keeps one layout at each step. A
  row that fits at 1280 and 1440 can still wrap into a ragged second line at 1366 or 1450.

**Measure each changed row, card and control in its interaction states too.** A hover, focus or
selected state often adds a fill, border, shadow or control. Two boxed items then touch, an item
grows and moves its neighbors, or a hover-only action pushes a count out of line. For each list,
card group or control group on the surface:

1. Run `snapshot(sel, "rest")` and `gaps(sel)` with the items at rest.
2. Hover one item with the browser tool, then run `snapshot(sel, "hover")` and `gaps(sel)`
   again. Do the same with keyboard focus (press Tab), and with the selected item next to a
   hovered item.
3. Run `moved("rest", "hover")`. A gap of 0px between two boxed items, or an item that moved
   when another was hovered, is a finding.

Do the same around each action that opens a menu, popover or panel: snapshot the main blocks,
open it, snapshot again, and compare. When the action opens content inline (a form, a
disclosure, an expanded row), run `overflowOnOpen` on that content at 1280x800 and 390x844
(`opened-content-fits`). A defect of this kind shows only after the content opens. With a panel,
drawer or popover open, go to another page with the nav, and run `openOverlays` before and
after (`overlays-close-on-navigation`). Run `shortcutTakeovers` with focus on the page and in a
text field, and reload after each run (`shortcuts-leave-browser-keys`). The helper sends keys such
as mod+s and mod+d to the app, and an app handler can run a write on them. Run it under the same
condition as a click that writes (below), or read the key handlers in code instead. Open each popover, menu and listbox from a trigger near the bottom
and from one near the top at 1280x600 and 390x844, and run `popupFit` (`overlay-sizing`). Run `rowControls` on each form row and
toolbar (`aligned-edges`). Run `edgeDividers` on each card, panel and settings section, and again
after a filter or tab changes which row comes first (`no-edge-dividers`).

**Click each control that writes, and measure before and after.** This covers switches, Turn on
and Turn off, Take it, Remove, Close, Mark as, and radios that save. A write often changes its own
label, adds an inline result or Undo on its row, or shows a toast.

A click that writes changes data on the backend the page uses. Click a write only on a static
page, on local or seeded test data, or after the user says yes for that surface. On any other
backend, ask the user first and name the controls and the records they change. A write with no
Undo stays done, so ask for it by name even when the user approved the surface. With no yes,
check the write in code only and list the click under "Not checked".

1. Run `snapshot(sel, "before")` on the control, each control on its row and the row's card. Run
   `feedback()`.
2. Click the control. Run `snapshot(sel, "after")` and `feedback()` again.
3. Run `moved("before", "after")`. A control on the row that moved or resized is a finding
   (`no-interaction-shift`). More than one new feedback surface is a finding (`confirm-once`).
4. Click Undo, if there is one, and repeat steps 2 and 3.

Report a duplicate feedback even when the repo's spec asks for both surfaces. `confirm-once`
says how. In code, read each `:hover`, `:focus-visible` and
selected-class rule for properties that add a box or change size: `background`, `border`,
`box-shadow`, `padding`, `margin`, `width` and `display`.

**Compare each list's controls across rows, and each select with its menu.** One row can look
right while the column of rows is ragged. Run `endEdges` and `contentSlack` on the rows of each
list (`row-controls-share-edge`). In each settings row and table-like list, run `groupGaps`
(`spacing-follows-grouping`), `underHeaders` (`columns-align`) and `avoidableWraps`
(`text-fits`). Run `startEdges` on each column that stacks a box and a line of text under it
(`aligned-edges`). Open each select and combobox, and compare its closed value
with its options (`select-shows-value-only`). Open each picker and compare where it searches
with what its label says (`picker-names-scope`). For each choice inside a sentence, run
`inlineGaps` before and after you change it (`inline-choice-in-popover`). In each nav, compare the current item's style
with the other controls (`one-raised-item`). In each callout and status line, look for tools
named without a link with `unlinkedMentions`. In each section and card that shows work in progress, run
`progressStack` (`one-progress-per-region`), and run `stepRail` on each list of a run's steps
(`run-steps-one-timeline`). In each sidebar, toolbar and footer, run `loneIconRows`, and in each card and list row run
`markOnlyRows` (`no-lone-icon-row`). In each source list and citation popover, run
`unlinkedResources` and `externalLinks` (`references-link-out`). In each dialog, popover and
panel, run `insets` on the panel and compare its header row with the blocks under it
(`prose-cap-on-prose-only`). At 1280px, run `contentSlack` on each button the change adds
(`buttons-fit-their-label`). Run `rowTypeSteps` on each header row, status row and toolbar
(`one-type-step-per-row`). In each menu, focus one item with the keyboard, hover another, and run
`menuHighlight` in each theme (`one-highlighted-menu-item`). Press each control that alerts
another person or starts expensive work, under the condition for a click that writes below, and
check that a dialog opens before anything is sent (`confirm-alerts-and-costly-work`). Run
`centered` on each switch and slider in each state (`moving-part-centered`). Run `sectionStarts`
in each menu, popover and panel (`one-alignment-per-container`). Scroll each pane with a sticky or fixed bar until the bar sticks, run `stuckBars` there
and again at rest, at desktop and phone widths in each theme (`sticky-meets-edge`). In each notification list, run `notificationTargets`, then
open each notification and read the landed page's heading (`notification-opens`). Press each control that starts
background work, under the same condition, and read its card while the work runs, when it ends,
when it fails and after you come back to the page (`work-reports-where-it-started`). Run
`segments` on each segmented control with the selection on each position, in each theme
(`segments-show-their-edges`). Run `firstLine` on each option and list row whose main text has a
description or wraps, at desktop and phone widths (`control-on-first-line`). Run `textInsets` on the badges, chips,
pills, buttons and inputs of each surface (`text-clears-its-box`). Run `bannerRow` on each
banner, notice, toast and inline alert at desktop and phone widths
(`banner-action-follows-text`). At each width, and at phone width (390px), run `touchTargets`
on each changed row (`targets-and-shift`). Open each menu, popover and dropdown panel in turn, and compare
their `surfaceLook` entries in each theme (`one-surface-per-action-kind`). Run `menuFit` on each open
menu at desktop and phone widths (`overlay-sizing`). In each scrolled list or panel, run
`scrollPlaces`, click a row, change a field and save, then run `scrollKept` (`scroll-survives-redraw`). Run `sidePane` on each side pane
beside a short list and a long one (`clear-scroll-areas`). Run `linkMarks` on
each surface with links (`icon-matches-action`). Open each form that opens in place under an item,
such as a reply box, and run `openedGap` (`no-cramped-controls`). Run `gaps` on the fields of each form and
pane, and `crowding` on each narrow strip or rail, folded and open (`no-cramped-controls`). Under the condition for a click
that writes, post a Markdown message and run `rawMarkdown` on each surface that shows it
(`posted-text-matches-preview`).

With no browser, or no page to open, report the code findings and list the browser checks that
did not run.

## 4. Check each finding

Before you report a finding, check it once more:

- **Code finding.** Confirm that a user can reach the state: the branch runs, the prop is
  passed, and no wrapper or parent handles it.
- **Browser finding.** Measure it a second time, after a reload, in the state the finding names.
  Drop a value that does not repeat.
- **In the change or before it.** A defect on a line the diff added or changed belongs to the
  change. So does a state the diff adds without its counterpart, even when the missing line would
  go elsewhere: a new `:hover` rule with no `:focus-visible` rule, or a new write with no pending
  state. A defect on a line the diff did not touch existed before it. Report it under "Existing
  defects", apart from the change's findings, and only when it sits on a screen the change
  reaches. In the full-app scope, every finding is an existing defect, so skip this split.

- **Harm.** Name the user who meets the harm and the moment they meet it. If you cannot, drop
  the finding.

Drop a finding that fails its check. Report a finding that you could not check as "Not
confirmed", with the reason.

## 5. Report the findings

Start with one line that names the scope, the diff you checked (in the change scope) and the
screens. In the change scope, list the screens reached and the chain that reaches each one. Then give one finding per
defect, most severe first. Severity:

- **High**: the user loses data or input, sends a duplicate write, cannot reach a control, or
  cannot read text.
- **Medium**: the control misleads (wrong icon, color-only state, missing AI mark) or the layout
  is visibly broken.
- **Low**: inconsistency with the repo's system (raw type values, mixed selection controls,
  filler).

Each finding has four parts:

| Part | Contents |
| --- | --- |
| Surface | The view and control, plus the file and line (`ReviewForm.tsx:42`) |
| Rule | The rule id from the catalog, or the repo rule it breaks |
| Evidence | What you read or measured: the code line, the measured values, the state, theme and width |
| Fix | The change, in one or two sentences, with the repo's component or token where it names one |

Example:

> **Surface:** Stack sidebar, author filter list (`AuthorList.tsx:58`)
> **Rule:** `no-cramped-controls`
> **Evidence:** `gaps(".author-row")` at 1440px, with row 2 hovered: `y: 0` between row 1
> (selected) and row 2. At rest the gap is also 0, but only the selected row draws a box.
> **Fix:** Add `gap: 2px` to the list, or inset the hover fill by 2px.

Then add these sections:

1. **Existing defects**: the defects from step 4 that the change did not introduce, one line
   each.
2. **Needs a decision**: the findings whose fix trades one harm for another, with both sides.
3. **Not checked**: the rules you skipped and why, and the browser checks that did not run.

When the user asks for fixes, make them, then run the same checks again on the same surfaces.
Check each fix against the guard in "Judge the harm, not the measurement". Then check the other
rules on the surface that the fix touched, because a fix for one rule can break another.
