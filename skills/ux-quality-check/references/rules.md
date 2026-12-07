# UX rule catalog

Each rule has a stable id, a reason, a check in code, a check in the browser and a fix. Cite the
id in a finding. The examples use React and CSS, but each rule applies to any web stack.

A rule prevents the harm its "Why" names. The numbers in a rule tell the checker where to look,
and a value past one is a finding only when the user meets that harm. Some rules end with a "Not
a finding" part: cases that look like the defect but are not. `SKILL.md` ("Judge the harm, not
the measurement") says how to weigh a rule and what a fix keeps.

A repo's own design system or UI rules take priority. Where a repo names its own control, token
or component for a rule (a dialog helper, a pill switch, an AI mark), check against that one. The
defaults here apply where the repo names none.

"Applies to" names the kinds of change a rule checks. `SKILL.md` step 2 tags each changed surface
with these kinds, and step 3 runs each rule that shares a kind with the surface:

| Kind | The change adds or edits |
| --- | --- |
| `write` | A control that saves, sends, deletes or starts work |
| `data` | Content loaded, polled or refreshed from a server |
| `form` | A text input, select, toggle or other editable field |
| `list` | Rows, cards, sidebar items or table cells |
| `control` | A button, link, icon or toggle, or its hover, focus or pressed style |
| `overlay` | A menu, popover, tooltip, modal or drawer |
| `layout` | Spacing, size, position or page structure |
| `route` | A page, tab or URL state |
| `copy` | Text a user reads: labels, empty states, errors, AI output |
| `chart` | A chart or graph |
| `style` | Colors, type, borders, shadows or themes |

Run the layout checks in each interaction state that `SKILL.md` step 3 lists: at rest, on hover,
on keyboard focus, and selected next to hovered.

| Group | Id | Rule | Applies to |
| --- | --- | --- | --- |
| Feedback and state | [`pending-write`](#pending-write) | A write button shows a pending state | write |
| | [`loading-is-not-empty`](#loading-is-not-empty) | A loading view is not an empty view | data |
| | [`refresh-in-place`](#refresh-in-place) | New data updates the view in place, and a reopened popover draws its last data at once | data, write |
| | [`progress-visible-elsewhere`](#progress-visible-elsewhere) | Background work shows progress on every view | write |
| | [`work-reports-where-it-started`](#work-reports-where-it-started) | A control that starts background work shows its running state, its result or its failure in the same card | write, data, copy |
| | [`one-progress-per-region`](#one-progress-per-region) | A region shows one progress indicator, and an item one "n of m" counter | write, data, list |
| | [`run-steps-one-timeline`](#run-steps-one-timeline) | The steps of one run show as one timeline joined by a rail, not as separate cards | list, data, layout |
| | [`steps-in-plain-words`](#steps-in-plain-words) | An activity or step list shows what happened in plain words, grouped, once each; raw commands and tool payloads belong in a transcript | list, copy, data |
| | [`progress-shows-motion`](#progress-shows-motion) | A bar, step or Running badge for work that runs or waits in a queue moves, and a line that names running work carries that mark; a step that waits on the user or has stopped does not move, and has no still gradient | data, style, copy |
| | [`keep-user-input`](#keep-user-input) | Typed input survives failures and view changes | form |
| | [`disabled-says-why`](#disabled-says-why) | A blocked action says why | write, form |
| | [`status-is-visible`](#status-is-visible) | An item's status shows wherever the item shows | list, data |
| | [`waiting-shows-since`](#waiting-shows-since) | A status the user waits on shows since when, who has it and what is next | data, copy |
| | [`not-color-alone`](#not-color-alone) | State is not shown by color alone | style, list |
| | [`interaction-states`](#interaction-states) | Each clickable item shows hover, pressed and focus states | control, list |
| | [`links-look-like-links`](#links-look-like-links) | A link in text looks like a link at rest, and its words name where it goes | control, copy, style |
| | [`marks-stay-with-their-item`](#marks-stay-with-their-item) | A state mark sits next to what it marks and stays in every interaction state | list, layout, style |
| | [`selection-mark-centred`](#selection-mark-centred) | A menu or list's selection mark is centred on its label's first line | overlay, list, control, style |
| | [`confirm-once`](#confirm-once) | An action shows one feedback, confirms once and retires its trigger | write |
| | [`confirm-alerts-and-costly-work`](#confirm-alerts-and-costly-work) | An action that alerts someone else or starts expensive work confirms in an in-app dialog that names who is told or what it costs | write, overlay, copy |
| | [`undo-only-without-way-back`](#undo-only-without-way-back) | Undo shows only where there is no way back or it stops an effect before it leaves; a change through a visible control highlights in place instead | write, control |
| | [`errors-lead-to-fix`](#errors-lead-to-fix) | An error names what failed and leads to the fix | write, data, form |
| | [`long-work-can-stop`](#long-work-can-stop) | A long run can be stopped and keeps its partial results | write |
| | [`no-dead-end-states`](#no-dead-end-states) | A finished, stopped or failed item says who has it and what to do next, and an automated decision shows its reason and a person's next step on the same surface | write, data, route, copy |
| | [`controls-follow-status`](#controls-follow-status) | Controls for an earlier status go away when the status moves on | control, data |
| Layout and spacing | [`consistent-gutters`](#consistent-gutters) | Blocks in a content area share its side insets | layout |
| | [`same-page-frame`](#same-page-frame) | Sibling pages share one frame | route, layout |
| | [`one-layout-every-audience`](#one-layout-every-audience) | Every audience's view of one object keeps the same layout, and its status chip, stage and sentence agree | route, layout, copy, data |
| | [`one-row-per-item-kind`](#one-row-per-item-kind) | Lists of the same kind of item use one row component, and one actor's cards one card shape, in every place they show | list, layout, data |
| | [`aligned-edges`](#aligned-edges) | Sibling edges, heights, baselines and labels line up, controls on one row share a height and a center, and a block under a box starts at its edge | layout, list, form, control |
| | [`one-alignment-per-container`](#one-alignment-per-container) | In one menu, popover or panel, each section's heading and first control start at one left x, in one layout | overlay, layout |
| | [`columns-align`](#columns-align) | Columns in a list line up, under their headers | list |
| | [`spacing-follows-grouping`](#spacing-follows-grouping) | Items in one group sit closer to each other than to their neighbors | layout, list, control |
| | [`headings-outrank-rows`](#headings-outrank-rows) | A section or group heading reads above the rows it groups | layout, list, style |
| | [`tone-matches-severity`](#tone-matches-severity) | A callout's colour matches what happened: a to-do is neutral, a failure is red | style, copy, layout |
| | [`row-controls-share-edge`](#row-controls-share-edge) | The controls in a list share one end edge and size to their content | list, layout, control, overlay |
| | [`prose-cap-on-prose-only`](#prose-cap-on-prose-only) | A prose width cap applies to running text only, and a header's trailing control sits at its container's edge | layout, overlay, style |
| | [`banner-action-follows-text`](#banner-action-follows-text) | A banner's action sits right after its message, and its dismiss control sits at the row's end | layout, control |
| | [`buttons-fit-their-label`](#buttons-fit-their-label) | On desktop widths an action button sizes to its label; full width only on a phone or in an option card | control, layout |
| | [`one-row-one-height`](#one-row-one-height) | Chips, menus and buttons on one line share one height and one vertical centre | control, layout, style |
| | [`helper-does-not-size-control`](#helper-does-not-size-control) | A control keeps its own width and its row's centre line, whatever helper text sits under it; the helper goes on its own line | form, control, layout |
| | [`moving-part-centered`](#moving-part-centered) | A switch knob or slider thumb sits at its track's center in every state | control, style, layout |
| | [`no-cramped-controls`](#no-cramped-controls) | Controls and boxed items have room between them, each page section keeps the section gap from the one before it, a form that opens in place under an item keeps the group's gap from that item, and items in a narrow strip do not overlap or touch its edges | layout, list, control, form |
| | [`text-clears-its-box`](#text-clears-its-box) | Text inside a drawn box keeps inner padding on every side, a one-character box is at least as wide as it is tall, and one kind of box uses one padding | style, control, data, form, list |
| | [`text-fits`](#text-fits) | Each text wraps or truncates by its kind | layout, copy, list |
| | [`no-horizontal-overflow`](#no-horizontal-overflow) | Nothing scrolls sideways by accident | layout |
| | [`fits-the-viewport`](#fits-the-viewport) | The main area fits the space below the fixed bars | layout |
| | [`opened-content-fits`](#opened-content-fits) | Content that opens inline stays inside its container, or the container grows or scrolls | layout, form, control |
| | [`no-empty-body`](#no-empty-body) | A collapsed card or disclosure draws no empty body | layout, list, control |
| | [`no-interaction-shift`](#no-interaction-shift) | Opening, hovering, toggling or a write does not move other content | overlay, list, control, write |
| | [`toggle-stays-put`](#toggle-stays-put) | A toggle stays where it was and changes only the region it controls | control, form, layout |
| | [`layer-order`](#layer-order) | Overlays sit above sticky and fixed elements | overlay |
| | [`side-panel-is-overlay`](#side-panel-is-overlay) | A side panel opened over a page is fixed to the viewport, above sticky columns and headers, and scrolls inside itself | overlay, layout |
| | [`sticky-meets-edge`](#sticky-meets-edge) | A stuck element meets its scroll container's edge, so content never shows through a gap; once stuck it spans the gutter, insets its text like the content and keeps its padding | layout, list, style |
| | [`sticky-title-with-sticky-side`](#sticky-title-with-sticky-side) | A page with a sticky side column keeps its object's title and main actions sticky too | layout, route |
| | [`floating-control-stays-put`](#floating-control-stays-put) | A floating control stays at its corner of the visible area whatever the content height, and a movable one stays inside it | layout, control, overlay |
| | [`overlay-sizing`](#overlay-sizing) | Popovers and modals fit their content and the screen, a menu hugs its widest item, and options scroll inside them | overlay |
| | [`popover-anchoring`](#popover-anchoring) | A floating layer stays attached to its trigger | overlay |
| | [`clear-scroll-areas`](#clear-scroll-areas) | Scroll areas behave as the reader expects, and a side pane fits the viewport with a static header over its one scrolling body | layout, list |
| | [`scroll-survives-redraw`](#scroll-survives-redraw) | A scrolled list or panel keeps its place when a click or an edit redraws it | list, control, write |
| | [`mobile-layout`](#mobile-layout) | Phone widths get their own layout | layout, route |
| | [`tablet-layout`](#tablet-layout) | Between phone and desktop, each column keeps room for its content | layout, list |
| | [`wide-layout`](#wide-layout) | Wide screens keep forms, text and feedback at a readable width | layout, route |
| | [`targets-and-shift`](#targets-and-shift) | Hit targets are big enough, a touch target grows the hit area and not the drawn box, and late content does not move the page | layout, data, control |
| Controls and icons | [`icon-matches-action`](#icon-matches-action) | An icon's look matches its action, and an external-link mark appears only on a link that opens a new tab | control |
| | [`no-decorative-icons`](#no-decorative-icons) | Icons carry meaning, not decoration | control |
| | [`no-lone-icon-row`](#no-lone-icon-row) | An icon-only control shares a row with its nearest sibling control, and status badges share a row with the first content line | control, layout, list |
| | [`no-dead-controls`](#no-dead-controls) | Every visible control and badge does what it shows | control |
| | [`context-scoped-actions`](#context-scoped-actions) | An action on an entity's page acts on that entity | control, route |
| | [`cta-lands-on-the-action`](#cta-lands-on-the-action) | A call to action does its action in one press; it never moves to another control that does it | control, route |
| | [`one-control-per-concept`](#one-control-per-concept) | One control per concept, one trigger per action | control, form |
| | [`one-surface-per-action-kind`](#one-surface-per-action-kind) | Actions of one kind open the same surface: an action that asks first opens a dialog wherever its button sits, and every menu, popover and dropdown panel shares one surface look | control, overlay, write, style |
| | [`no-single-item-menu`](#no-single-item-menu) | A menu holds two or more actions; a single action is its own button | control, overlay |
| | [`one-highlighted-menu-item`](#one-highlighted-menu-item) | A menu highlights one item at a time, rings keyboard focus only, keeps a gap between items and shows its fill in every theme | overlay, control, style |
| | [`one-selection-system`](#one-selection-system) | Selection controls follow one system | control, form |
| | [`segments-show-their-edges`](#segments-show-their-edges) | Each segment of a segmented control shows its boundary at rest, segments share one width or size to their labels, labels never touch, and the control does not stretch to its container | control, style, layout |
| | [`control-on-first-line`](#control-on-first-line) | In a row whose main text can wrap or carry a description, each leading mark and trailing control centers on the main text's first line | control, style, form, list |
| | [`control-fits-the-data`](#control-fits-the-data) | A form input matches the kind of value it takes | form |
| | [`select-shows-value-only`](#select-shows-value-only) | A closed select shows the value, and the menu shows each option's description | form, control |
| | [`inline-choice-in-popover`](#inline-choice-in-popover) | A choice inside running text shows its value only, and its options open in a popover | form, control, copy |
| | [`hover-also-focus-touch`](#hover-also-focus-touch) | Hover-only controls also show on focus and touch | control, list |
| | [`shortcuts-leave-browser-keys`](#shortcuts-leave-browser-keys) | App shortcuts leave the browser's and the OS's key combinations alone | control |
| | [`no-native-dialogs`](#no-native-dialogs) | No native browser dialogs | write |
| Content and forms | [`no-empty-filler`](#no-empty-filler) | No empty-value filler | copy, data |
| | [`no-empty-blocks`](#no-empty-blocks) | No box, header or row that renders with nothing in it | layout, list, data |
| | [`no-summary-before-content`](#no-summary-before-content) | A detail page shows no excerpt of its own content or next-step line above that content | copy, layout |
| | [`short-help-text`](#short-help-text) | An input carries at most two lines of help text | form, copy |
| | [`dialog-forms-wide-and-short`](#dialog-forms-wide-and-short) | A dialog's form stays wide and short on desktop: explained choices are cards two to a row, a plain value is a dropdown | form, layout, overlay |
| | [`labels-name-the-action`](#labels-name-the-action) | Labels say what happens, in the product's terms | copy, control |
| | [`action-rows-lead-with-ask`](#action-rows-lead-with-ask) | A list row that waits on the user leads with who asks for what; lists of the same items group the same way | list, copy |
| | [`edits-as-one-diff`](#edits-as-one-diff) | Proposed edits to one text show as a diff in its editor, not a row of buttons each | list, control, write |
| | [`lists-say-where-items-come-from`](#lists-say-where-items-come-from) | A list of settings says how an item gets there and how to add one | list, copy |
| | [`user-text-apart`](#user-text-apart) | The user's own words sit in their own block, apart from the app's notices and help, and each block's actions sit with it | copy, layout, control |
| | [`rows-scan-fast`](#rows-scan-fast) | A list row shows a title, one meta line and at most one short extra line; nothing in it repeats another part of the row, the other rows or the group heading | list, copy |
| | [`picker-names-scope`](#picker-names-scope) | A people or entity picker names where it searches | form, copy |
| | [`safe-traceable-defaults`](#safe-traceable-defaults) | Defaults are valid, safe and explainable | form |
| | [`evidence-matches-input`](#evidence-matches-input) | A suggestion's reason cites a fact the user gave | form, copy |
| | [`facts-beside-their-input`](#facts-beside-their-input) | The facts that decided an automated choice sit beside the input they came from, not in a separate panel | copy, form, layout |
| | [`found-lists-take-additions`](#found-lists-take-additions) | A list the app filled has an add control that searches the full set | form, list |
| | [`same-data-same-view`](#same-data-same-view) | The same data looks the same everywhere | data, route |
| | [`posted-text-matches-preview`](#posted-text-matches-preview) | Text written in a Markdown composer renders through its Preview's renderer everywhere it shows later | copy, data, form |
| | [`references-link-out`](#references-link-out) | References to other entities, tools and resources link to their source | copy, data |
| | [`filters-show-state`](#filters-show-state) | An active filter shows, clears and drives every count | list, data |
| | [`chart-legibility`](#chart-legibility) | Chart labels and tooltips never cover data or controls | chart |
| | [`ai-mark`](#ai-mark) | AI-written content carries an AI mark | copy |
| Navigation | [`navigation-keeps-place`](#navigation-keeps-place) | Back, reload and links keep the reader's place, and every mode has a way out | route |
| | [`overlays-close-on-navigation`](#overlays-close-on-navigation) | A panel, drawer or popover that a page opened closes when the user goes to another page | overlay, route |
| | [`one-entry-point`](#one-entry-point) | A menu holds navigation and actions, and no entry that the navigation or a page already offers; per-person settings live on a settings page | overlay, route, form |
| | [`notification-opens`](#notification-opens) | A notification links to the thing it is about, and its text names that thing | list, copy, route |
| | [`page-titles`](#page-titles) | Each page sets its own document title | route |
| | [`section-permalinks`](#section-permalinks) | Each section of a long document has a permalink | route, copy |
| Visual system | [`type-tokens`](#type-tokens) | Type and weight come from tokens | style |
| | [`theme-contrast`](#theme-contrast) | Every theme and scheme keeps 4.5:1 text contrast | style |
| | [`no-edge-stripe`](#no-edge-stripe) | A callout or card shows its kind without a thick left border | style |
| | [`no-nested-boxes`](#no-nested-boxes) | No bordered box inside another bordered box | layout, style |
| | [`no-edge-dividers`](#no-edge-dividers) | A box's first and last rows draw no divider along the box's own border, and each boundary has one line at most | list, layout, style |
| | [`one-raised-item`](#one-raised-item) | In a nav list, only the current item looks selected | style, list, control |
| | [`one-type-step-per-row`](#one-type-step-per-row) | Text in one header row uses one type step, and an inline icon is at most its label's size plus about 2px | style, layout, control |
| | [`no-stray-corners`](#no-stray-corners) | A rounded corner appears only on a whole box | list, style, control |

## Measurement helpers

[`scripts/measure.js`](../scripts/measure.js) defines the helpers that the browser checks below
name. Paste the whole file into the page with the browser tool's JavaScript action, or load it with
Playwright's `page.addScriptTag({ path })`. It puts the helpers on `window`, so later calls can
use them, and a second paste keeps the saved snapshots. A page load clears `window`, so paste the
file again after each load or navigation.

| Helper | Returns |
| --- | --- |
| `rightEdges(sel)` | The right edge of each match. A column of siblings returns one value |
| `heights(sel)` | The height of each match. Siblings in one row return one value |
| `rowControls(sel, ctl)` | For each row with two or more controls, the spread of their heights, and the height and `offCenter` of each one: the offset of its vertical center from the center of the tallest control |
| `insets(sel)` | The left and right inset of each child of the first match |
| `gaps(sel)` | The vertical and horizontal gap from each match to the next |
| `overlaps(sel)` | Pairs of matches whose boxes intersect |
| `overflowing()` | Elements whose content is wider than their box |
| `smallTargets()` | Clickable elements smaller than 24x24 px |
| `snapshot(sel, name)` | Saves the boxes of the matches under `name` |
| `moved(before, after)` | The elements whose box changed between two saved snapshots |
| `nestedBoxes(sel)` | Bordered or shadowed blocks inside another one, in the first match |
| `edgeDividers(sel, max)` | Row dividers (a top or bottom border alone) that run along the matching side of the nearest box with a full border or a shadow, `max` px or less inside it (default 16) |
| `strayCorners(sel)` | Matches with a corner radius but a border on only one to three sides, and no fill or shadow |
| `textContrast(sel)` | The text color, background and WCAG ratio of each match |
| `clippedText(sel)` | Matches whose text is wider than its space: a `<select>` or `<input>` value wider than the control, or an element that clips its text |
| `contrast(fg, bg)` | The WCAG ratio of two `rgb()` strings |
| `backgroundOf(el)` | The first opaque background behind an element |
| `layoutShift()` | The layout shift total since load and the elements it moved, or `null` where the browser does not report shifts |
| `wideBlocks(sel, max)` | Matches wider than `max` px (default 1040): forms, cards, sections and text columns by default |
| `rowSpread(sel)` | For each row, the gap in px between its first child's right edge and its last child's left edge |
| `lineChars(sel)` | For each text block, its average characters per line |
| `orphanSeparators(sel)` | Text that starts or ends with a separator, or is only a separator |
| `endEdges(sel, ctl)` | For each row, the right edge of its last control that matches `ctl`, with the rows that differ from the most common edge |
| `contentSlack(sel)` | For each control, its inner width, the width of its content, and the blank space between them |
| `describedOptions(sel)` | Each select or combobox whose closed value or options hold a separator followed by more text |
| `ellipsisTriggers(sel)` | Buttons and triggers whose text ends with "…" or "..." although the text fits |
| `overhang(popup, trigger, box)` | How far a popup reaches past each side of `box`, and its offset from the trigger's start and end edges |
| `popupFit(popup, trigger, margin)` | How far a popup runs past each viewport edge inside a margin (default 8px), the room above and below its trigger, the side it opened on, and its scroll area with `scrollHeight` and `clientHeight` |
| `startEdges(sel)` | For each left-aligned child of a match, its offset from the left edge of a wider sibling above it, and whether equal side margins center it while its siblings start at the parent's edge |
| `unlinkedResources(sel)` | Ticket keys, PR references, file names and "Read from …" text outside any link |
| `externalLinks(sel)` | Each link to another origin, with whether it opens a new tab, carries `rel="noopener"`, shows a mark and names the new tab in its accessible name |
| `linkMarks(sel)` | Each link, of any origin, that shows an external-link mark (an icon element whose class, `data-*` other than test ids, label, `<use href>` or `<title>` names external, open-in-new, launch or arrow-up-right; a `↗` or `⧉`; or "new tab" text; words of the link text such as "Launch" do not count), with `newTab`, `sameOrigin`, the name that `matched`, and `finding`: the link opens in the same tab |
| `overflowOnOpen(sel)` | The ancestors of opened content that end above the content's bottom and do not grow, or that clip it with no scroll |
| `progressStack(sel)` | The progress indicators in each match (progress bars, step lists, rows of 3 or more equal segments) with the gap between each pair, and the "n of m" counters in each card |
| `stepRail(sel, item)` | For each step list, `rail`: whether lines 4px wide or less, or one-sided borders, on one x, joined by step markers on that x, cross every boundary between two steps; `maxGap`, the largest break between them; the `railParts` found; the steps in `boxed` that draw their own border, shadow or fill; and the `gaps` between steps. `item` selects the steps (default: the list's children) |
| `loneIconRows(sel)` | Rows wider than about 120px whose only content is one icon-only control under about 40px wide |
| `inlineGaps(sel, min)` | For each text block, its box, the inline children hidden with `visibility` or `opacity` that still take space, and the blank gaps wider than `min` px (default 12) between words on one line |
| `openOverlays(sel)` | The URL, the visible dialogs, popovers, drawers, sheets and side panels, the focused element, and `focusOnBody: true` when focus is on `<body>` |
| `shortcutTakeovers(combos, target)` | The key combinations, from a default list of browser and OS shortcuts, whose keydown a page handler cancels when it reaches `target` |
| `unlinkedMentions(sel, words)` | Text that names another tool or place (Slack, Jira, GitHub, a `#channel`) outside any link |
| `lookalikes(current, scope)` | Elements in `scope` that share the current item's background and shadow, with whether each one touches it |
| `groupGaps(rowSel, ctlSel)` | For each row, the smallest gap between its controls, and the gap from the end of the text before them to the first control |
| `underHeaders(headSel, rowSel, ctlSel)` | For each row, the offset of each control's center from the center of the header cell at the same position |
| `avoidableWraps(rowSel, labelSel, ctlSel)` | Short labels that wrap although they fit in their row's width minus the width of its controls |
| `rowTypeSteps(sel, title)` | For each row, its text elements grouped by font size (the title selector left out, headings by default), the `spread` between the largest and smallest size, and each inline icon's size, its label's font size and `over`: how far the icon is larger |
| `menuHighlight(menu, item)` | The menu's surface color, the items in `lit` (a fill with a contrast `ratio` above 1.02 against the surface, or a ring), and for each item its fill, its contrast `ratio` against the surface, its `ring`, and whether it is `focused` or `hovered` |
| `centered(sel, part)` | For each track, its state (`on` or `off`), the size of the track and of its moving part, `offCenter`: the offset of the part's center from the track's center on the cross axis, the `insets` from the part to each side, and `spread`: the largest difference between the two cross-axis insets and, for a part inside the track (a switch), the inset at the nearer end; for a part that overhangs the track (a slider thumb), the difference between the two cross-axis insets alone. `part` is a selector inside the track, or `"::after"` (the default) or `"::before"` for an absolutely positioned pseudo-element; it reads the pseudo-element's `transform` and `translate`, and throws for a static one. `state` reads the track, an input inside it, the input just before it, or its label's input. It turns transitions off while it measures |
| `segments(sel, seg)` | For each segmented control, `countable`: whether every boundary between two neighbors is drawn; `boundaries`: for each pair, what draws it (`by`), `drawn` and `labelGap`, the px between the two labels' text; `segments`: for each one, `selected`, its `fill` and `border` contrast against the control's background, `shadow`, `own` (it draws its own edge), `width` and `pad`, the width around its label; `sizing`: `"equal"`, `"label"` or `"mixed"`; and `edge`: whether the control draws its own outline or fill. `seg` selects the segments (default: the control's children); a child with no text or icon is a separator (4px or less) or a sliding indicator (wider), which gives the segment it covers an own edge. Colors are compared with the control's background blended to an opaque color. A fill counts at a ratio of 1.08, a line at 1.25 |
| `firstLine(sel, ctl, text)` | For each row (an option, or a list row whose main text can wrap), `lines`: the number of lines of main text; `controls`: for each leading mark and trailing control, `off`, its vertical center minus the center of the main text's first line, and `offBlock`, its center minus the center of the whole text block; and `off`: the largest `off` in the row. `ctl` selects the marks and controls (checkboxes, radios, switches, avatars, images, buttons and menu triggers by default; add `a[href]` for a trailing link). `text` selects the main text (default: all text outside `ctl`) |
| `textInsets(sel)` | For each match that draws a box (a fill that differs from the background behind it, a border on all four sides, or a shadow), `gap`: the px from its text to the inside of its border on each side (for an input or select, its padding); `min`: a third of the font size, and never under 4px; `tight`: the left or right gap is under `min`; `narrow`: one character of text in a box narrower than it is tall; `clipped`: the text runs past the box (then `tight` is false); and `size`. The default selector names buttons, inputs, selects, table cells, badges, chips, tags, pills and counts, by class word. Matches that draw no box, and inputs and selects with the browser's native look, are left out |
| `bannerRow(sel, action, dismiss)` | For each banner, notice, toast or inline alert: `textToAction`, the px from the end of the message's line to the action's start (negative when the action starts a new line); `actionToDismiss`, the px from the action's end to the dismiss control's start; `dismissEnd`, the px from the dismiss control's end to the inside of the banner's end padding; `dismissTop`, the px from the dismiss control's top to the top of the message's first line; and `wrapped`, whether the message takes more than one line. `action` and `dismiss` select the two controls; by default the dismiss control has an `aria-label` or `title` that says close or dismiss, or is the last button whose only text is ×, ✕ or x, and the action is the first other button, or a link when there is no button |
| `surfaceLook(sel)` | For each visible menu, popover or dropdown panel: its `border`, `radius`, `shadow`, `background` and `padding`, and in `deco` each `::before` and `::after` that draws something (content, background, borders, size, top and left). Buttons, menu items, triggers and toggles, and surfaces inside another match, are left out. Run it on each surface while it is open and compare the entries |
| `markOnlyRows(sel, mark, minRow, maxFill)` | Rows wider than `minRow` px (default 120) whose shown children all match `mark` (badges, pills, status chips, tags and icons by default, by class word; a row whose own class names a mark still counts) and fill under `maxFill` of the row's width (default 0.5), with each row's marks, `rowWidth`, `fill`, `height` and `next`: the gap to the next shown sibling |
| `touchTargets(sel, main)` | `targets`: for each match, `interactive`, `main` (an interactive match that also matches `main`, the main touch controls), `under24` (hit area under 24px on an axis, and a 24px circle on its center reaches another target or another undersized target's circle), `under44main` (a main control with a hit area under 44px on an axis), `drawn` (the width and height of the element, or of the largest element inside it, that draws a border, fill or shadow), `need` (the height of its text lines or tallest child; `null` for an input, select or textarea) and `hit` (its box plus an absolutely positioned `::before` or `::after` on a positioned element); the lists `under24` and `under44main`; `overlaps`: pairs of interactive matches whose hit areas intersect. The default selector names controls, and badges, pills, tags and chips by class word. A control inside another match counts on its own, and a container of controls is left out |
| `sectionStarts(sel, section, head, ctl)` | For each container, `x`: the most common heading start (`head`), the most common left x of the controls stacked under their heading (`stacked`) and the most common right x of the controls on their heading's row (`inline`). For each section, the left x of its heading text, the left and right x of its first control, and `inline`: whether that control sits on the heading's row. `off` lists the sections whose heading or control is more than 1px from the common value of its own kind, or whose `inline` differs from most sections |
| `rawMarkdown(sel)` | Visible text outside `pre`, `code`, inputs and editors that still shows Markdown syntax: `kind` (`bold`, `code`, `link`, `heading`, `task` or `list`) and the `text` that matched |
| `openedGap(opened, item)` | For each control or form opened in place under an item: the `item` it opens under, `textGap` (px from the item's last text line to the opened element's top), `boxGap` (px from the item's box, when the item does not contain it) and `listGap` (the most common gap between the items) |
| `notificationTargets(sel)` | For each notification row, digest line or message: its `text`, the `path` of the link it opens, `target` (`none` for no link, an empty href or `#`; `root` for the app's home path; `self` for the page the list is on; `page` otherwise) and `named`: whether the text holds an id from the path, or a word of one of its other segments with a plural "s" dropped |
| `stuckBars(sel, content)` | For each sticky or fixed bar, in its current state: `stuck` (it sits at its sticky offset in a scrolled container), `fill`, `opaque`, `matchesBackground` (it equals the opaque background behind the scroll container), `sideGaps` (px from its left and right edges to the scroll container's padding box), `showsThrough` (elements the pointer hits in those gaps at the bar's middle), `textInset` and `contentInset` (px from the bar's left edge to its first text and to the first text of `content`, by default its next sibling), `padding` (px from its text to its top and bottom edges) and `edge` (its bottom border or shadow, or null) |
| `menuFit(sel, item, trigger)` | For each open menu, popover list or listbox: its `width`; `need`, the widest item's content (text, icons, kbd hints, badges) plus the item's and the menu's padding and border; the `widest` item; `floor`, the larger of the trigger's width and an 8rem content box; `slack`, the width minus the larger of `need` and `floor`; and its computed `minWidth` and `cssWidth` |
| `scrollPlaces(name, sel, set)` | Saves the `scrollTop` of `sel` and of each scroll container inside it (`overflow-y` auto or scroll, content taller than the box; the page's own scroller when `sel` is the body) under `name`, and returns each one's `key`, `scrollTop` and scroll `range`. `set` scrolls each one first: a number of px, or `"middle"`. It throws when `sel` holds no scroll container |
| `scrollKept(before, after, target)` | The scroll containers whose `scrollTop` changed between two `scrollPlaces` calls: `before`, `after`, `delta`, `reset` (it was scrolled and is back at 0) and `replaced` (the redraw made a new node, found again by its path). With `target`, a selector for the row or field the user acted on, `targetInView` says whether it shows inside its scroll container |
| `sidePane(sel, main)` | For each side pane: its `header` (first shown child) and `headerPosition`; `headerGap`, the px from the pane's top border to the header at rest and after it scrolls the body to half its range; `scrollers`, the pane and its descendants that scroll; `height` and `room`, the viewport height below the pane's top at page scroll 0; `headerInViewAtEnd`, with the page scrolled to its end; and with `main`, `pageExtra`, the page height past the larger of the viewport and the main content's bottom. It restores both scroll positions |
| `crowding(sel, item, min)` | For each container (a folded strip, a rail, a narrow card): `overlaps`, the pairs of items whose drawn extents intersect, with the px of overlap on each axis; and `edges`, the items that draw a box less than `min` px (default 4) from the container's inner edges, with the inset on each side. An item matches `item` (by default chips, badges, tags, pills, counts, labels, titles, headings and buttons, by class word) or holds its own text; its extent is its box when it draws one, else the box around its text |
| `feedback()` | One entry per visible feedback surface: status and alert regions, live regions and toasts that hold text (with `undo: true` when an Undo sits inside), and each Undo control outside them |

A selector that matches nothing throws an error that names it. Fix the selector, because an empty
match proves nothing. `backgroundOf` ignores images, gradients and semi-transparent layers. When
the text sits on one of those, sample the pixels from a screenshot.

JavaScript in the page cannot set `:hover`. Hover with the browser tool's hover action or
Playwright's `locator.hover()` between two `snapshot` calls, or force the state with the DevTools
protocol (`CSS.forcePseudoState`).

## Feedback and state

### pending-write

**Rule.** While a write request is in flight, the button that sent it is disabled, keeps its
width, shows a spinner and an "-ing" label ("Adding…"), and has `aria-busy="true"`. One pending
operation shows one progress indicator. On failure the form keeps the user's input and shows the
error next to the form.

**Why.** With no feedback, the user does not know if the click worked. They click again and send
a second write, or they leave and lose the input. A button that changes width moves the controls
next to it.

**Check in code.** Find each handler that calls a mutation (`fetch` with `POST`, `PUT`, `PATCH`
or `DELETE`, a `useMutation`, a server action). Look for a pending flag that sets `disabled`,
`aria-busy` and the label. Check that the error path does not clear the input state.

```tsx
<button type="submit" disabled={pending} aria-busy={pending} className="btn">
  {pending ? <Spinner aria-hidden /> : null}
  {pending ? "Adding comment…" : "Add comment"}
</button>
```

Keep the width with a `min-width` set from the idle label, or with a grid that stacks both
labels in one cell and hides one.

**Check in the browser.** Slow the request (throttle the network or hold the response with a
route handler). Click the button, then read its `disabled`, `aria-busy`, text and
`getBoundingClientRect().width` while the request is pending. Compare the width with the idle
width. Count the spinners on the surface. Click again and count the requests. Make the request
fail and check that the input value is still there.

**Fix.** Add a pending state that covers all four parts. Clear the input only on success.

**Not a finding.** An optimistic write that shows its result at once and rolls back
with an error on failure needs no spinner. A toggle or a star is often built that way.

### loading-is-not-empty

**Rule.** While data loads, the view shows a skeleton shaped like the content of that route:
the same shell, rails, insets and block sizes, from the first paint. Each chart type has a
skeleton of its own shape. It does not show "No results", an empty table, a starter page or a
validation message. A placeholder for a value that is missing does not look like a skeleton.
Controls that do not need the data (the header, navigation, tabs) stay usable while it loads.
Content the user wrote, such as their own message, shows at once.

**Why.** An empty state during loading tells the user there is nothing. They act on that, or
they watch the view change shape when the data arrives. A skeleton without the sidebar, then one
with it, moves the page twice.

**Check in code.** For each query the surface renders, read the branch for the loading state.
`if (!data?.length) return <Empty/>` before a loading check fails. A route that reuses another
route's skeleton (a table skeleton for a three-column detail page) fails. A form validator that
runs on the empty loading value fails. A header or tab bar that waits on the page's data fails.
The app's first load counts too: a router `HydrateFallback`, a `Suspense` fallback, or a sign-in
or setup gate that renders bare text such as "Loading…" fails, because that text lands in the
page's top-left corner before the shell draws. That fallback draws the shell's skeleton and the
skeleton of the route the URL names. Where no shell can be drawn yet, a single loading indicator
is centered in the viewport.

**Check in the browser.** Throttle the network, clear the cache and load the app's first route, so
the boot reads (who is signed in, app state) are pending. Then load each other route. Take a screenshot at the first
paint and while the data is pending. Run `snapshot` on the main regions at each, and again after
load, with a name for each. Compare them with `moved`, and compare the regions and insets. Read the pending text for empty or validation messages.
Click the header and tabs while the data is pending.

**Fix.** Check the loading flag before the empty check. Give each route and chart type a skeleton
of its final layout, inside the real shell.

### refresh-in-place

**Rule.** After a write, a background refresh or a poll, the view updates the changed data in
place. Counts, lists and related panels show the new state at once. The page does not flash,
reload or close open panels. The area that changed gets a brief highlight when the change came
from the user's own one-click action. Data that can go stale refreshes when the browser tab gets
focus again. A menu, popover or panel that the user closes and opens again draws its last data at
once, with no skeleton, spinner or entry animation of its rows, and refreshes in place behind it.

**Why.** A stale count makes the user doubt the write. A full reload loses scroll, focus and open
panels.

**Check in code.** After each mutation, find what refetches or updates the cache. A mutation with
no cache update or invalidation for the lists and counts that show the item fails. A poll that
sets a top-level loading flag, or that changes a `key` on the page, fails. Look for a `focus` or
`visibilitychange` listener, or the data library's refetch-on-focus option.

**Check in the browser.** Make the write, then read the counts and lists that include the item.
During a background refresh, record the screen or watch for the skeleton. Check that an open
panel stays open.

**Fix.** Update or invalidate every query that shows the item. Keep the existing data on screen
while a refresh runs.

### progress-shows-motion

**Rule.** A progress bar, step, tracker or status badge shows whether its work moves. A
"Running" or "Working" badge, a live dot and a run card's status mark count: a running item
has a mark that moves (a pulse ring on the dot) in an active colour, never a still grey dot
that looks like an idle item's. Work that runs now
(an agent or a person works on it, a deploy runs) has one motion, such as a sweep. Work that
sits in a queue with no one outside it to act (waiting for a reviewer, an agent slot or a
deploy) has a second, softer motion, such as a slow fade. Work that waits on the user, is on
hold, has failed or has finished does not move. With reduced motion nothing moves, and the
step says its state in words ("Running", "Pending"). A gradient or sheen on a segment is part
of its motion: a segment that does not move has a flat fill, never a still gradient.

A status line, band or card that names running work in words ("Triage is running", "Rolling
out to production") carries the same moving mark as a run card, next to the words. Text alone
does not show running work, even when the words say "running". The line is also a status region
(`role="status"`), so a screen reader hears it change when the work ends.

**Why.** A still bar reads as stopped. When queued work looks the same as finished or stuck
work, the user cannot tell whether to wait or to act, and asks the team for a status instead.
Two kinds of motion also tell "someone works on it" apart from "it waits its turn".

**Check in code.** Find each component that draws a progress bar, a step list, a tracker or
a status badge or dot for running work.
Check that one function maps each status to active, pending or still, and that every display
uses it. List each status and the class it gets. A status of queued or in-review work that
maps to no motion is a finding, and so is a status that waits on the user but moves.

Then find each place that renders a sentence for a running status (a band, a status line or an
empty card keyed on states such as triaging, drafting or deploying). A branch that renders the
sentence with no badge, dot or progress element is a finding. So is a mark that shows only when
a separate run object loads: the page can reach the running status before that object exists.

**Check in the browser.** Open the page in each status. Read the animations on the current
segment and its pseudo-elements:

```js
document.querySelector(".current-step")
  .getAnimations({ subtree: true }).map((a) => a.animationName ?? a.id);
```

An active and a pending segment return different animation names. A still segment returns
none. On a page in a running status, find the text that names the work and check that its
container has a running animation:

```js
[...document.querySelectorAll("p, li, [role=status]")]
  .filter((el) => /\b(running|rolling out|in progress|working)\b/i.test(el.textContent))
  .filter((el) => !el.closest("[role=status], .run-card")?.getAnimations({ subtree: true }).length);
```

Each element returned is a finding, unless the run's card with its moving mark is in the same
region. With `prefers-reduced-motion: reduce`, `document.getAnimations()` returns none on the
page, and the step has the state in its text.

Then read the fill of each segment that returned no animation, and of every segment with
reduced motion. A `background-image` with a gradient on a still segment is a finding: a frozen
sheen looks like a rendering fault, or like motion that stopped. A repeating stripe pattern
for a state such as on hold is a pattern, not a sheen, and is not a finding.

```js
[...document.querySelectorAll(".steps li, .stepbar i")]
  .filter((el) => !el.getAnimations({ subtree: true }).length)
  .map((el) => [el, getComputedStyle(el).backgroundImage,
    getComputedStyle(el, "::before").backgroundImage])
  .filter(([, a, b]) => /(?<!repeating-)linear-gradient|radial-gradient/.test(a + b));
```

**Fix.** Add one status-to-motion function and use it in every progress display. Give pending
work a slower, softer motion than active work, and add the reduced-motion words. Draw the
sheen gradient only in the rule that runs the animation, so a still segment gets the flat fill.

### progress-visible-elsewhere

**Rule.** Work that runs in the background (an agent run, an import, a deploy) shows its progress
on every view where the user can be, not only on its own pane. The page also shows when its data
was last fetched, when that data can be stale.

**Why.** The user moves to another view while the work runs. With no indicator they cannot tell
if the work is still running, finished or stuck.

**Check in code.** Find where the job state lives. A job state that only the job's own pane reads
fails.

**Check in the browser.** Start the work, go to another view, and look for an indicator. Wait for
it to finish and check that the indicator changes.

**Fix.** Put a small status in a shared place, such as the tab label, header or nav item.

### work-reports-where-it-started

**Rule.** A control that starts background work (a job, a read, a run) reports that work in the
card or region where the control sits, with no reload:

- **Running.** At once, the region shows a running state: a running chip or a phase line
  ("Reading the doc…"). It shows a percentage only for work that counts against a known total
  ("12 of 40 items"). The result of the previous run leaves the region.
- **Done.** When the work ends, the region shows a summary of what the work did, with when it
  ended ("Read 12 items · 2 min ago").
- **Failed.** When the work fails, the region shows the reason and the next step. The inputs keep
  their values.
- **Back.** A user who leaves the page and comes back sees the current state in the region.

A toast alone, or a result shown only on another page, is a defect.
[`progress-visible-elsewhere`](#progress-visible-elsewhere) covers the other views, and
[`pending-write`](#pending-write) covers the request that starts the work.

**Why.** The user presses the control, for example after they paste a link into a card, and looks
at that card for the answer. When the card does not change, they cannot tell whether the press
worked, so they press again or leave. A toast closes before they read it, and they do not find a
result on another page. A percentage for work that cannot measure itself stops or jumps, and reads
as stuck. An old result next to a new run reads as the new run's result.

**Check in code.** For each control that starts a job, a read or a run, find where the job state
lives and which components read it. A state that only a toast or another route reads is a finding.
Check that the region renders each status: running, done with a summary and a time, and failed
with the reason and a next step. Check that the region reads the job state from the server when it
mounts, not only from the local state of the press, so a return to the page shows the current
state. Check that the failure path keeps the form's values.

**Check in the browser.** Press the control under the condition for a click that writes in
`SKILL.md` step 3. Then, with no reload:

1. Run `feedback()` and read the region at once. A region with no running chip or phase line, a
   percentage for work with no known total, or the previous result still in place is a finding. A toast while the region did
   not change is a finding.
2. Wait for the work to end. Read the region for a summary and a time.
3. Make the work fail, for example with a bad link or a blocked request. Read the region for the
   reason and a next step, and read each input's value.
4. Start the work again, go to another page, come back, and read the region.

**Fix.** Render the job's status in the region: a running chip or phase line, then the summary
with its time, or the reason with a next step such as Try again. Clear the previous result when
the run starts. Read the status from the server when the region mounts. Drop a toast that repeats
the region ([`confirm-once`](#confirm-once)).

**Not a finding.** Work that ends in under about a second, which shows only its result.

### one-progress-per-region

**Rule.** One section or card shows one progress indicator: a progress bar, a segmented stage
tracker or a step list drawn as a bar. A nested item, such as an agent run inside a request,
shows its state as content: the task list with done, current and next tasks, or a one-line
summary of what is happening or what was done. One item shows at most one "n of m" counter. A
retry count shows once, in words ("second try").

**Why.** Two bars back to back make the user work out which one is the item's progress and which
is a part of it, and the two usually disagree. Two counters on one card ("Phase 2 of 4", "Round
2 of 4") read as two scales of the same work. A bar for a sub-step says nothing about what the
work is doing, and a task list does.

**Check in code.** In each section, find the components that render `role="progressbar"`,
`<progress>`, a stage tracker or a step list. Two in one section, or one inside a card that sits
under another, is a finding. Search each card's strings for more than one `{n} of {m}` template.

**Check in the browser.** Run `progressStack(sel)` on each section and card. A match with two
or more indicators is a finding, and so is a pair less than about 200px apart with no other block
between them (`between: false`). A card with two or more `counters` is a finding.

**Fix.** Keep the outer indicator. Replace the inner one with content: the run's task list with
done, current and next states, or, with no task list, a one-line summary. Keep one counter, and
say a retry count once in words.

**Not a finding.** Two indicators for two independent items, such as two uploads in one list,
each on its own row. A step indicator in a wizard header and a progress bar for an upload inside
the step, when the upload is the step's content.

### run-steps-one-timeline

**Rule.** The steps of one run (an agent run, a pipeline, a deploy, an import) show as one
timeline: a vertical list in time order, with one rail that runs through a marker for each step.
Each step is one row with its marker (done, current, waiting or failed), its name, a short result
and its time. A step's detail opens inline under its row, and the rail continues past it. The
steps do not show as separate cards, each with its own border, header and actions, with gaps
between them.

[`one-row-per-item-kind`](#one-row-per-item-kind) covers the cards for separate pieces of one
actor's work, such as a run, its questions and its finished document. This rule covers the steps
inside one run. In [`one-progress-per-region`](#one-progress-per-region), the timeline counts as
the run's task list, not as a second progress indicator.

**Why.** Separate cards read as separate items. The user cannot see that the steps belong to one
run, in what order they ran, or which one runs now, so they compare the times to find the order.
A rail with a marker per step shows the order and the current step at a glance.

**Check in code.** Find each component that renders the steps of a run (a `steps`, `events` or
`phases` array). A step rendered as a card component with its own border or shadow is a finding.
So is a set of step siblings with a gap between them and no rail. Check that the markers come
from one status map, and that the list sorts the steps by their start time.

**Check in the browser.** Open a run with three or more steps, one of them current. Run
`stepRail(sel)` on the step list, with `item` set when the steps are not the list's children. A
result with `rail: false` is a finding, and so is a step in `boxed`. Read the times in order.
Open a step's detail, run `stepRail` again, and check that the detail sits under its row and
`rail` stays `true`. Do the same at 390px.

**Fix.** Render the steps as one list with a rail: a 2px line from the first marker to the
last, drawn by the list's `::before` or by each row's left border. Take each marker from the
status map. Remove each step's border, shadow and fill. Put the run's actions in one row, in the
run's header or after the last step.

**Not a finding.** A run with one step, which shows one row. Two runs of the same work, such as a
first try and a retry, each with its own timeline. A horizontal stepper in a wizard header, which
`one-progress-per-region` covers.

### steps-in-plain-words

**Rule.** An activity or step list shows what happened in plain words, grouped, once each. Each
step is a sentence a person on the team understands without knowing the shell or the tool
protocol: what was done, to what, and how it ended ("Read 6 files in acme/web", "Looked for a
Docs tool and found none"). Consecutive calls of one kind merge into one step with a count, and
the step opens to its items. Raw commands, flags, tool ids and payloads belong in a transcript
or a detail view, not in the summary list.

[`run-steps-one-timeline`](#run-steps-one-timeline) covers how the steps are drawn. This rule
covers what each step says and how many there are.

**Why.** A list of `rg --files -g …` and `mcp.codex.list_mcp_resources` lines reads as noise to
everyone but the person who wrote the agent. Forty raw steps hide the three that matter, and a
step shown twice makes the reader count to find what ran. A command line can also carry a
secret, such as an environment dump.

**Check in code.** Find where the list's rows come from (an `events`, `steps` or `tool_calls`
array). A row whose text is the tool's raw argument, command or name is a finding. Check that
rows are keyed by the call id, so a started and a finished event for one call, or one event read
twice, make one row. Check that the step text goes through the repo's secret scrubber before it
is stored or shown.

**Check in the browser.** Open a long run. Read each row: a shell command, a flag, a regex, a
tool id or a JSON payload in a row is a finding. Compare neighbouring rows: two rows with the
same text and time are a finding. Count the rows against the count in the list's toggle.

**Fix.** Map each tool kind to a template filled from its arguments (file reads by repo and
count, code search by what it looked for, shell commands by intent, MCP calls by tool and server,
HTTP calls by host). A call that maps to no template reads "Ran a command". Merge consecutive
steps of one kind. Keep the raw text in the transcript.

**Not a finding.** A transcript or debug view whose job is to show the raw calls. A developer
tool whose readers are the agent's authors.

### keep-user-input

**Rule.** Text the user typed survives a failed send, a mode switch (such as Form to JSON), a
step change, a tab change, closing an editor with an auto-saved draft, and Escape. When an action
would drop it, the UI asks first. A background refresh does not overwrite a field that has focus,
and a field accepts an empty value while the user edits it. A suggestion from a previous round
leaves the placeholder after the user sends a new message.

**Why.** Lost input makes the user write it again, and they stop trusting the form.

**Check in code.** Find each draft state (`useState` for an input, an editor value). Check the
paths that reset it: the error path of a send, a `key` change on the parent, an unmount on a tab
or step switch, an Escape handler, an effect that copies server data into the field, and a
parser that rejects an empty value.

**Check in the browser.** Type text, then make the send fail, switch mode, step to the next item,
switch tabs, close the editor and press Escape. After each, check the text is still there or a
question appeared. Clear a field, wait for a refresh, and check it stays empty.

**Fix.** Clear drafts only on success. Keep drafts outside components that unmount, or ask before
the drop.

### disabled-says-why

**Rule.** Hide an action the user can never take. Explain an action the user cannot take now: a
disabled control states the rule that blocks it, next to the control or in its tooltip. A lock
also applies to an editor that is already open. A disabled option in a choice list gets a reason,
or it is removed.

A setting whose precondition the user can meet later (a bot invited to a channel, an
integration connected, a permission granted) saves anyway. The view then shows a warning in place
beside the setting: what is missing, how to fix it, and a Check again control. The setting starts to
work when the precondition holds. It is not refused with an error toast.

A control in a fixed set, such as a pager's Previous and Next, a stepper's minus and plus, or a
wizard's Back, is never hidden at the end of its range. It stays in place and is disabled, with a
label such as "No next ask", so the count beside it does not move and the person sees that the end is
the end. The position in the range ("24 of 24") is the reason, so it needs no other text.

**Why.** A grey control with no reason looks broken. Disabled radio buttons with no reason make
the user guess which input unlocks them.

**Check in code.** Find each `disabled` prop. Check that the same condition renders a reason.
Check that a lock flag is read by the editor, not only by the button that opens it. Find each save that is refused because of an outside precondition the user can meet later.

**Check in the browser.** For each disabled control, read its accessible description and
tooltip. Open the editor, then set the lock from another tab or user, and try to save.

**Check in the browser, pagers.** Open the first and the last item of each pager. A Previous or Next
that is gone, or a count that moves, is a finding.

**Fix.** Add the reason text, or hide the control. Check the lock again at save time. A pager or
stepper button at an end gets `aria-disabled` and stays in place.

### status-is-visible

**Rule.** A status the user acts on (draft, already posted, read-only, overridden, archived)
shows as a label on every surface that shows the item, with an entry point to change it where the
user can.

**Why.** The user decides what to do from the status. When one surface hides it, they act on the
wrong assumption, such as reviewing a draft PR or posting a finding twice.

**Check in code.** List the components that render the item. Check that each reads the status
field and renders a label for it.

**Check in the browser.** Load an item in each status. Check each surface that shows it: list
rows, cards, headers, hover cards and detail pages.

**Fix.** Add the label to the shared item component, and the toggle where the user has the
right to change it.

### not-color-alone

**Rule.** A state (draft, failed, disabled, selected, new) shows with a second cue beside its
color: an icon, a shape or line style, or a word.

**Why.** Readers with a color vision deficiency cannot tell some states apart. Color alone also
fails in grayscale, in high-contrast modes and in some themes.

**Check in code.** Find conditional classes or styles that change only `color`,
`background-color` or `border-color` for a state. For example, a draft PR that is gray and
nothing else fails. A draft PR with a dashed icon or edge and "draft" in its label passes.

**Check in the browser.** Take a screenshot with a grayscale filter
(`document.documentElement.style.filter = "grayscale(1)"`). Check that each state can still be
told apart. Read the accessible name and check that it includes the state.

**Fix.** Add an icon, a line style or a word, and put the state in the accessible name.

### interaction-states

**Rule.** Each button, link, row and chip a user can click has a hover style, a pressed
(`:active`) style and a `:focus-visible` style, each different from its rest style, and
`cursor: pointer`. A disabled control shows `cursor: not-allowed` or the default cursor. An item
the user cannot act on (read-only text, a static card) has no hover style. Hover changes only the
hovered item: its siblings keep their opacity and color. A hover or selected fill stays inside the
item's border radius, and extends past the text by the item's padding. A control uses one
affordance for "clickable": a border or an underline, not both.

**Why.** A click with no pressed state feels lost, so the user clicks again. A hover style on
static content promises an action that is not there. Dimmed siblings make the page flicker as the
pointer moves.

**Check in code.** For each interactive class in the diff, look for `:hover`, `:active` and
`:focus-visible` rules and a `cursor` value. Look for `:hover` rules on non-interactive items.
Look for rules such as `.list:hover .item:not(:hover)` that dim siblings. Look for a fill on a
child of a rounded parent with no `overflow: hidden` and no matching radius.

**Check in the browser.** For each control, read `getComputedStyle` at rest, with the pointer on
it, with the mouse button down and with keyboard focus. Compare `background-color`, `color`,
`border-color`, `box-shadow`, `outline` and `cursor`. A state with the same values as rest is a
finding. Hover one card and read the `opacity` of its siblings. Zoom a screenshot on the corners
of a hovered rounded row.

**Fix.** Add the missing state rules from the repo's tokens. Remove hover styles from static
items. Clip the fill with `overflow: hidden` or give it the parent's radius.

### links-look-like-links

**Rule.** A link inside running text (a paragraph, a note, a popover, a toast, a tooltip with a
link) has an underline at rest, or another cue that is not color: a weight change alone does not
count. A link styled to the same color as the text around it always has the underline. Its words
name where it goes ("Stages and statuses", "Payments Tooling's front desk"), never "here", "this",
"click here" or "learn more" alone. A link that stands alone as a control (a nav item, a card
title, a button-styled link) is exempt from the underline, because its shape says it is
clickable.

**Why.** A link that looks like the text around it is found only by chance, by hovering. Color
alone fails readers with a color vision deficiency (WCAG 1.4.1). "Here" read out of context, as a
screen reader's link list reads it, says nothing about the destination (WCAG 2.4.4).

**Check in code.** Find the app's link rule (often `p a { text-decoration: underline }`) and the
selector it hangs from. A rule scoped under the app's root (`.app p a`) misses content that a
portal renders outside that root: popovers, menus, dialogs, toasts and tooltips. List each `<a>`
and router `Link` inside those components and check that a rule underlines it. Search link text
for `here`, `this`, `click here`, `learn more` and `more` with no other words.

**Check in the browser.** Open each popover, dialog, toast and notice that holds a link. For each
link in text, read `getComputedStyle(a)`: `textDecorationLine` must include `underline`, or
another non-color cue must differ from the surrounding text's. Compare `color` with the parent
paragraph's: the same color and no underline is a finding. Read each link's accessible name out
of context.

**Fix.** Add the portal surfaces to the app's link rule (for example `.popover p a`), or underline
links in text globally and opt standalone links out. Rewrite the link text to name the
destination: "Their front desk is here" becomes "Go to Payments Tooling's front desk".

**Not a finding.** A nav item, a tab, a card or row whose whole box is the link, and a link
styled as a button.

### marks-stay-with-their-item

**Rule.** A small state mark (an unread or changed dot, an error or live dot, a count badge) sits
next to the element it qualifies, with a fixed small gap (4 to 8px), on the same center line. It
shows in every interaction state of its item: at rest, hovered, focused and selected. The mark
leaves only when the state it shows ends, not when the item is selected.

**Why.** A mark that floats in its own grid cell or column reads as belonging to whatever is
nearest, so the reader cannot tell what it marks. A mark that hides on the selected item makes
the reader think its state changed when they only clicked it, and the selected item is the one
they are looking at.

**Check in code.** Find each conditional mark in a row (`{unread && <span class="dot">}`) and
read its condition: a `&& !selected`, `&& !current` or `:not([aria-current])` term ties the mark
to selection, which is a finding unless selecting the item ends the state. Read the mark's layout:
a mark placed by its own `grid-area` or column, apart from the text it marks, floats when another
cell in the row is wider.

**Check in the browser.** For each list with marks, measure each mark against the element it
marks: the horizontal gap and the difference between their vertical centers. A gap outside 4 to
8px, a gap that differs between rows, or a center offset over 1px is a finding. Select an item
with a mark, then check that the mark still shows. Do this in rows with and without a badge
beside the mark.

**Fix.** Wrap the mark and the element it marks in one inline-flex group with a fixed `gap`, and
drop the selection term from the mark's condition. Where opening the item ends its state (it
marks the item read), let the next data refresh clear the mark rather than the selection.

### selection-mark-centred

**Rule.** A menu or list's selection mark (a dot, a check or a radio) is centred on its label's
first line of text. With a one-line label the mark's centre and the text's centre match within
1px. With a label that wraps, the mark stays on the first line.

**Why.** A mark above or below its label's centre looks like it belongs to the row above, or to
nothing. Readers notice a 2px offset on a small dot even when they cannot say what is wrong.

**Check in code.** Find the item component that draws the mark. A mark positioned with a pixel
`top` or `margin-top` nudge, or an item with `align-items: flex-start` and a mark taller or
shorter than the line, is a finding. A mark centred on the line box (an `em`-sized mark in an
inline-flex box with `align-items: center`, or a mark box as tall as the first line) passes.

**Check in the browser.** Open each menu that marks a selected item, with a one-line and a
two-line label. Measure the mark's centre-Y and the label's first-line centre-Y with
`getBoundingClientRect` and a `Range` over the first line. More than 1px apart is a finding. Do
it at desktop and phone widths, in light and dark. Measure; never judge it by eye.

**Fix.** Size the mark in `em` and centre it on the first line: put the mark in a box whose
height is the label's line height, with `align-items: center`, and align that box to the
item's top. Fix it in the shared menu component, so every menu gets it.

### confirm-once

**Rule.** An action shows one feedback surface, in or next to the control that ran it. The
surfaces are a label swap, an inline result, an Undo control, a toast, a tooltip and a banner. A
copy button changes to "Copied" for a moment, with no toast and no tooltip as well. A switch that
turns a feature off shows its new state, and the switch itself is the way back, so it has no
Undo (see [`undo-only-without-way-back`](#undo-only-without-way-back)).
These are duplicates:

- Two Undo controls for one action.
- A toast that confirms a change the user can already see at the control.
- A toast that confirms an Undo ("Undone.") after the control has already reverted.
- A second toast when the user clicks the same action again.

When an action is done for good (applied, resolved, published), its trigger goes away and a done
label takes its place.

A repo spec that asks for two surfaces for one action does not exempt the action. Report the
finding, and cite the spec line in the evidence so that the owner can change the spec.

**Why.** Three confirmations for one click are noise. Two Undo controls make the user ask
whether they undo the same thing. A trigger that stays after its work is done invites a second
run.

**Check in code.** For each action handler, list the feedback it fires. More than one for one
action fails. Look for a handler that calls the toast helper and also sets state that renders an
inline result or an Undo next to the control. Look for an Undo handler that fires a toast of its
own. Check that a one-time action's trigger renders only while the action is still open.

**Check in the browser.** Run `feedback()`, click the action once, and run `feedback()` again.
Each new surface counts. More than one new surface for one click is a finding. Click Undo and
count again. Click the action twice and count the toasts. Finish a one-time action and look for
its trigger.

**Fix.** Keep the surface closest to the control and remove the others. Keep one Undo, in that
surface. Let the reverted control confirm an Undo by itself. Replace a finished trigger with a
done label.

**Not a finding.** An error is not a confirmation. A failed action shows its error even
when a pending or success surface also showed. A toast with Undo is the one surface, not a
duplicate, when the change is out of view at the control: the item left the list, the view
closed, or the result lands on another page. Do not remove the only surface that tells the user
where the item went. In a fix, follow a repo spec until its owner changes it. Report the conflict
under "Needs a decision" and leave both surfaces in place.

### confirm-alerts-and-costly-work

**Rule.** An action that alerts another person, or that starts expensive work, asks once in an
in-app dialog before it runs. An alert is a page, a ping, a mention, an email, a chat message or a
notification to someone other than the person who presses. Expensive work is a long agent run, a
batch or fan-out job, a deploy, or work that spends money or a shared quota. The dialog says:

- Who is told, and where: the person or team, and the channel ("Pings the payments on-call in
  Slack").
- Or what starts and what it costs: the work, about how long it runs, and the cost or quota it
  uses ("Starts 12 review runs, about 20 minutes, about $4").
- What the person can do afterwards: stop the run, close the alert or follow up. Or that it
  cannot be undone.

The primary button names the action ("Ping on-call", "Start 12 runs"), not "OK" or "Confirm"
([`no-native-dialogs`](#no-native-dialogs)). Cancel and Escape close the dialog and send nothing.

A message composer counts as the confirmation when it shows who sees the message in a visible line
next to the send button, and holds the message in an Undo window before it goes out
([`undo-only-without-way-back`](#undo-only-without-way-back)). The person wrote the message and
sees its audience, so a second question adds nothing.

**Why.** An alert reaches a person who did not ask for it, and the app cannot take it back. A
one-press start for expensive work spends time, money or a shared quota on a wrong press. A dialog
that names the audience or the cost lets the person stop at the last moment. A dialog that only
asks "Are you sure?" teaches the person to press OK without reading.

**Check in code.** List the handlers in the diff that send a notification, post a message, page,
mention, start a job, run an agent or call a paid API. For each one, trace the button that calls
it. A handler that runs on the click, with no dialog step between, is a finding. Read the dialog
copy. A dialog that does not name the audience and channel, or the work and its cost, is a finding.
So is an "OK" button.

**Check in the browser.** When the dialog is missing, a press on the control sends a real alert or
starts real work. So follow the condition for a click that writes in `SKILL.md` step 3, and read
the code first. Press the control, and check
that a dialog opens and that the network panel shows no request for the action. Read the dialog
text. Press Cancel, open it again and press Escape, and check that no request goes out.

**Fix.** Put the repo's dialog component between the button and the handler. Write the dialog from
facts the app has: the recipients, the channel, the expected run time and the cost. Name the
primary button with the verb and the object.

**Not a finding.**

- A composer with a visible "who sees it" line and an Undo window, as above.
- A change through a control that stays on screen, such as a switch or a label, that tells no one
  ([`undo-only-without-way-back`](#undo-only-without-way-back)).
- A small cost that the person sees before each press, in one muted line next to the button
  ([`short-help-text`](#short-help-text)), such as one quick model call. Work that runs for
  minutes, fans out or spends a shared budget needs the dialog.
- A notification that goes only to the person who presses.

### undo-only-without-way-back

**Rule.** No action gets Undo by default. Offer Undo only where the user has no other way back, or
where Undo stops an effect before it leaves because the app holds it: a delete or remove, or a
message or post that waits in an Undo window before it goes out. An action that has already
reached another system (a session or job started, a PR opened, a message sent) has no Undo,
because nothing can unsend it; give the real control instead, such as Stop, Close or Reopen. A change made through a control that stays on screen (a flag, a
menu, a picker, a switch, a label swap such as Share and Unshare) has no Undo and no confirmation
toast or pill. The control is the way back. The feedback is a short highlight on what changed: a
tint on the changed chip, value or row that fades over about 1.5 to 2 s, shown as a static tint
for the same time under `prefers-reduced-motion`. Every place that shows the change highlights
together, and none adds a second surface.

**Why.** An Undo next to the control that changes it back gives the user two ways to do one
thing. A pill that says "Marked it security-sensitive · Undo" under a row and again in the
detail is two surfaces for one click. A highlight shows where the change landed and adds no
control to read.

**Check in code.** List every Undo the diff renders (`grep -n "Undo"`) and write down what each one
cancels. For each, look for a control in the same view that sets the same value back. Then read
what Undo cancels. An Undo whose handler calls another service, or that runs after the request
was sent, cancels nothing: it is a finding. If the control
stays in view and Undo cancels nothing held, the Undo is a finding. Look for a shared handler
that gives every action Undo by default (`undoable: true` for all).

**Check in the browser.** Run the action, then list the controls in view with `feedback()` and a
snapshot. An Undo or a confirmation surface next to a control that reverses the same change is a
finding. Count the surfaces across the page: more than one for one change is a finding.

**Fix.** Remove the Undo and the confirmation. Highlight the changed element for a moment,
everywhere it shows.

**Not a finding.** Keep one Undo when the item leaves the view (it moved to another list or
page) and nothing else on screen says where it went, or when Undo holds a message or post that
the app has not sent yet.

### errors-lead-to-fix

**Rule.** An error message names what failed and what the user can do ("Could not load 3 of 12
results: the search service timed out"). A Retry control shows only when a retry can succeed. A
failed connection or permission shows the control that fixes it (reconnect, request access). A
field error shows next to its field, after the field loses focus or after submit, not while the
user types for the first time. A server rejection maps to the field it is about. When submit fails,
the form scrolls to, opens the step of and focuses the first invalid field. An error clears when
the user fixes its cause. A write that the server refused for a known reason (a rate limit, a
closed queue, an expired sign-in, a bad attachment) shows that reason and its next step, not one
"Couldn't save. Try again" string for every failure. An unexpected server error says the fault is
on the app's side and whether the user's input was kept, and shows no stack trace or bare code.
A write that may have succeeded before its answer failed says so, so the user does not repeat it.

**Why.** "Something went wrong" leaves the user nothing to do. A Retry that fails again teaches
them to ignore the button. An error below the fold, or on another step, looks like a submit that
did nothing.

**Check in code.** Read each error string in the diff and the data it shows. A generic string
with the cause available in the response fails. Check what decides whether Retry renders. Check
when field validation runs (`onChange` from the first keystroke fails) and what clears it. Check
that the submit handler moves focus to the first invalid field.

**Check in the browser.** Make each request fail (block it, return a 4xx and a 5xx). Read the
message and the controls. Return each refusal code the endpoint can send and check that each one
reads differently. Submit a form with an error on a field out of view or on another step,
and read `document.activeElement`. Fix the field and check that the error goes away.

**Fix.** Map each failure to a message with its cause and its fix. Gate Retry on retryable
errors. Validate on blur and submit, focus the first invalid field, and clear errors on change.

### long-work-can-stop

**Rule.** An action that runs longer than a few seconds (an agent run, a generation, a bulk job)
has a Stop control while it runs. The control that started it can turn into Stop. Stop keeps the
results that arrived before it and says the run was stopped.

**Why.** With no Stop the user waits for a run they know is wrong, or reloads and loses all of it.

**Check in code.** Find long-running requests and streams. Check for an abort path
(`AbortController`, a cancel endpoint) wired to a visible control, and that the partial results
stay in state after the abort.

**Check in the browser.** Start a run, press Stop partway, and check that the run ends, the
partial results stay and the view says it stopped.

**Fix.** Add an abort path and a Stop control. Keep partial results on abort.

### waiting-shows-since

**Rule.** A status the user waits on shows when it started, the named person who has the item, and when the next step is due if the product knows it. Where the wait has passed the team's target time, the page offers a way to ask for an update.

**Why.** "Being reviewed" with no date and no name does not tell the user whether to wait or to nudge, so they ask in another channel.

**Check in code.** For each waiting status on a user's page, check that the view reads the status start time and the assignee's name, not only a team or group name.

**Check in the browser.** Open an item in each waiting status. Look for a date, a person's name and a next step.

**Fix.** Show "<Status> since <date>" and the person's name. Add "Ask for an update" after the target time.

### no-dead-end-states

**Rule.** Each finished, stopped, failed or handed-off state of an item says who has the item now
and shows at least one next action. For example, after "Take over" stops an agent run, the run
view says that a person has it and offers Reply, Hand back or Close.

An action that creates an object (filing a request, creating a ticket, opening a PR) ends with a
button that opens the new object, such as "Go to the ask", styled as the state's main action. A
small link on the object's key is not enough on its own.

A decision that an agent or an automatic rule made shows its reason and the next step a person
takes, on the same surface as the decision: the card, row or header that shows the result. This
holds for every decision, not only a final state: a team picked, a size or a priority suggested,
an item closed as a duplicate, a request sent to a person. The reason says what the decision
matched, with a link, and the rule or fact behind it. It shows in one short line beside the
decision, or in a toggletip on the decision's chip ([`short-help-text`](#short-help-text)). The
next step is a control beside the decision that says what it does ("Change team", "Reopen"), or
a line that names who acts next. It is not a "Next: …" line above the page's content
([`no-summary-before-content`](#no-summary-before-content)). The activity line for the decision
carries the same reason. A label such as "Closed" or "Duplicate" alone fails, even when a header
sentence elsewhere names the match. So does a reason or a next step that shows only on another
tab, in a separate panel or in the activity log. The facts that came from the user's own input
sit beside that input ([`facts-beside-their-input`](#facts-beside-their-input)).

`no-dead-controls` covers a way out of a screen. This rule covers the way forward from a state.

**Why.** A view with no action after a state change leaves the user to guess whether the work
is done, who owns it, and where to go next. A decision with no reason looks arbitrary, so the
user cannot tell whether to accept it or correct it. When the reason or the next step sits in
another panel, the user acts before they find it.

**Check in code.** List the states of the item (an enum, a `status` field). For each terminal
or stopped state, read what the view renders. A branch that renders only a status label, or
nothing, fails. For each decision an agent or rule can make, read the event it writes: an event
with no reason field, or a view that drops it, fails. Then find the component that renders the
decision. A reason or a next-step control that renders only in another component (a side panel,
a details tab, the activity log) fails.

**Check in the browser.** Put an item in each terminal and stopped state, and read the view.
Report each state with no owner text or no enabled action. Then make each kind of automated
decision on a test item, and read the card, row or header that shows it. A decision with no
reason or no next step on that surface is a finding.

**Fix.** Render the owner and the next action for each state: the primary action of the new
owner, or a link to where the work continues. For an automated decision, render the reason line
or the chip's toggletip, and the control that changes the decision, in the component that shows
the decision.

**Not a finding.** A state with no action the user can take, such as a closed record
they cannot reopen, needs owner text and a way out, not a new button. Do not add an action that
does nothing new or that repeats one already on the screen: that breaks `no-dead-controls`.

## Layout and spacing

### consistent-gutters

**Rule.** Each block in a content area has the same left and right inset as its siblings. A
block touches the area's edge, a divider or the window edge only when it is a full-bleed bar:
square corners, no side border, no shadow.

**Why.** A card that touches a divider while the content below it starts 45px in looks unfinished,
and the reader cannot tell if it belongs to the area.

**Check in code.** Look for a banner, PSA or notice rendered outside the padded wrapper that its
siblings use, or with `margin: 0` and `width: 100%` inside a padded area. Look for a full-width
bar with `border-radius`.

**Check in the browser.** Run `insets` on the main content area. A child with an inset near 0
while its siblings have a larger inset is a finding. Report both values.

**Fix.** Render the block inside the padded wrapper, or make it a real full-bleed bar.

**Not a finding.** A full-bleed bar, image or table that the design meant to run edge
to edge, and that the repo draws that way on other pages.

### one-layout-every-audience

**Rule.** Every audience's view of one object (the owner, the requester, a follower, anyone
else, or a preview of each) keeps the same layout: the same header rows, the same controls in
the same places, the stage bar and the side column at the same height. A note that says whose
view this is sits inside the header row or under it as one line, not as a block that pushes the
page down. In each view, the status chip, the stage and the sentence agree with each other: a
chip that says work is going on never sits beside a sentence that says the work stopped.

**Why.** A person who switches views to check what the requester sees compares the two pages.
When the rows move, they cannot tell a difference in content from a difference in layout. A
chip and a sentence that disagree leave the reader unsure which one is true.

**Check in code.** Find the component that draws each audience's view. Two header components,
or one with a branch that adds a row for one audience, is a finding. Find the map from the
object's internal state to each audience's chip, stage and sentence, and check every state:
the words each audience reads for one state must describe the same situation.

**Check in the browser.** Open each view of one object at desktop and phone widths. Measure the
top of the stage bar and of the side column in each view; a difference of more than 1px is a
finding. Read the chip, the stage and the sentence together in each state the object can be in.

**Fix.** Draw every view with one header component, with the audience note in its row. Build
the chip, stage and sentence for an audience from one table, and test the table over every
state.

**Not a finding.** Labels that differ by audience by design (an internal stage name and the
requester's word for it), when each set is consistent in itself.

### same-page-frame

**Rule.** Sibling pages of one app share one frame: the same content max-width, the same left
edge, the same header and the same rails at the same positions. A pane that shows on several
pages (a chat pane, a side rail) sits at the same top offset on each. The gap from a tab bar to
its content is the same on every tab. Switching between sibling pages or tabs moves no persistent
element.

**Why.** When the header or the main column jumps on each click, the app feels like several apps,
and the reader loses the place their eyes were on.

**Check in code.** Check that each route renders inside one shared layout component. Look for
per-page `max-width`, padding or header markup that copies the shared one with other values.

**Check in the browser.** Visit each sibling route at one width. On each, run `snapshot` on the
header, the rails and the main column. More than 1px of difference between routes is a finding.
Do the same for each tab of a tabbed page.

**Fix.** Move the frame into one layout component and use its width and padding tokens.

### one-row-per-item-kind

**Rule.** Every list that shows the same kind of item, such as a ticket, uses one row component
with one anatomy (avatar, sentence, title, status, meta line, end action) on every page. A page
may hide a field that it already states, such as the team name on that team's own page, and it may
group the rows under its own headings. It does not draw a thinner row with fewer of the facts.

Pages that each list the same kind of item for a different audience (the items I asked for, the
items I work on, the items my team holds) share one page layout: the same header with its tabs
and toolbar, the same group heading style, the same row at the same density, and the same empty
and loading states. They differ only in which items they hold and which filters they offer.
Check them side by side: a header height, row height or text edge that differs between them is a
finding unless the data itself needs it.

The same holds for cards that report one actor's work in one place, such as an agent's running
session, its questions and its finished document on a ticket. They share one card shape (a header
band with an icon, one sentence and one action, then the body), and the band's tone tells the
states apart. An action that continues the work opens the place where the work happens: "Open run"
opens the conversation at that run, and answering an agent's questions happens in the
conversation, not in form fields inside the card.

**Why.** A person who learns to read a row on one page reads it at a glance on the next. When one
list shows the status, the actor and the next action, and a sibling list of the same items shows
only a title and an id, the thin list looks unfinished, and the person opens each item to learn
what the other page told them.

**Check in code.** Find each list that renders the same type (`Ticket`, `Request`). More than one
row component for the type, or one row component with a "compact" variant that drops the status,
actor or action, is a finding.

**Check in the browser.** Open each page that lists the item, at one width. Compare one item that
shows on two pages: the fields shown, the order, the type sizes and the row height. A field that
shows on one page and is missing on the other, when the other page does not state it elsewhere, is
a finding.

**Fix.** Use one row component and pass it the page's context, so it leaves out only what the page
already states.

**Not a finding.** A picker or search result that names an item to choose it, such as a mention
menu. A table view that a person picks on purpose as a denser view of the same list.

### aligned-edges

**Rule.** The left edges, baselines and icon centers of sibling elements match within 1px. A chat transcript stacks its messages in one column in time order, and each message bubble is as tall as its own text: a bubble that stretches to the height of a reply beside it (a row with `align-items: stretch`) fails. Labels
in one list start at one x, even when the leading icons or avatars differ in width. An icon in a
row or a breadcrumb is centered on the text's line. Controls in one row (buttons,
inputs, selects, comboboxes, pill switches, the two parts of a split button) have one height,
whatever their kind. When one control must be taller, such as a combobox that shows two lines,
the row centers each control on the tallest one's vertical center. Fields side by side in a form
start their inputs at one y: a hint such as "Optional" sits on the label's line ("Find out first ·
Optional"), not on a line of its own that pushes one input down. Cards in one row
have one height, and their footers sit at one y. A left-aligned text block directly under a wider
sibling box, such as a note under a composer or a hint under a card, starts at that box's left edge
within 2px. Two views of one list (grouped and feed, table and cards) put their text, filters and
times at the same left and right edges, so a switch between views does not move the content.
Each view's filters sit in one slot, such as the page toolbar, with one component.

**Why.** A 2 to 8px offset reads as a mistake, and the eye has to find each row's start. A button
taller than its neighbor looks like a different kind of control. A short button aligned to the
top of a tall field next to it looks detached from the field it submits. A note that starts inside the box
above it looks like it belongs to a different column.

**Check in code.** Look for leading icons with no fixed-width slot, avatars and icons of
different sizes in one list, and icons aligned with `vertical-align: baseline` or a fixed
`margin-top`. Look for controls in one row that come from different components, or that set
their own `height` or `padding`. Look for a flex or grid row that holds controls of different
heights with no `align-items: center`, or with `align-items: start` or `flex-start`. Look for cards in a grid with no `align-items: stretch` and no
footer pinned with `margin-top: auto`. Look for a block with `margin: auto` (or `margin-inline:
auto`) and left-aligned text, whose width a broad rule caps below its siblings' width, such as a
`max-width: 66ch` for running text set with a high-specificity selector
([`prose-cap-on-prose-only`](#prose-cap-on-prose-only)). The block then centers
while its text starts left. A control that sits off its row's center because a helper line hangs
under it is in [`helper-does-not-size-control`](#helper-does-not-size-control).

**Check in the browser.** Collect `getBoundingClientRect().left` of each label in a list, and
compare the vertical center of each icon with its text's center. Run `rowControls(sel)` on each
toolbar and form row. A `heightSpread` above 1px is a finding unless one control needs the
extra height for its content. An `offCenter` above 1px is always a finding. Run `heights` on the
cards of each row, where more than 1px of spread is a finding. Run
`startEdges(sel)` on each column that stacks a box and the text under it. A `dx` past 2px, or
`centered: true`, is a finding. Where a list has a view switch, read the left x of the first
text in each view, and the position of the filter row; a difference past 2px is a finding.

**Fix.** Give leading icons a fixed-width slot. Center icons with `align-items: center` on a flex
row. Use the shared control components and one size token for every control on a row. Where one
control must stay taller, set `align-items: center` on the row. Stretch cards in a row and pin
their footers. For a block under a box, exempt it from the broad width rule, or set
`margin-left: 0` so it starts at the box's edge.

**Not a finding.** A block with centered text, such as an empty state under a card. A block that is
indented to show that it belongs to the item above it, such as a reply or a nested list. A
leading mark or trailing control beside main text of two or more lines, with `align-items:
flex-start`: it sits on the text's first line
([`control-on-first-line`](#control-on-first-line)). A row whose text is one line still centers
its items.

### one-alignment-per-container

**Rule.** In one menu, popover or panel, every section uses one alignment. Each section's heading
and its first control start at one left x, within 1px. Every section stacks its control under its
heading, or every section puts its control on the heading's row. A section that centers its
heading or its control while the other sections start at the left is a defect, such as a Status
section in a filter panel. So is a section that puts its control on the heading's row while the
other sections stack.

**Why.** The eye reads a menu down one left edge. A section that starts at another x, or uses
another layout, reads as a different component, and the user looks again to find its control.

**Check in code.** Read the component that draws the container and each section it renders. Look
for a section with its own `text-align: center`, `justify-content: center`, `margin-inline: auto`
or `align-items: center` on a column. Look for a section whose heading and control sit in one flex
row (`justify-content: space-between`) while its siblings stack. A section from another component
than its siblings, such as a shared picker, often brings its own alignment.

**Check in the browser.** Open the container and run `sectionStarts(sel)`. Each section in `off`
is a finding. Pass a `section` selector when the sections are not the container's direct
children, and a `head` selector when the headings are not `h1` to `h6`, `[role=heading]` or
`legend`. Run it at 1440 and 390px, in each theme.

**Fix.** Give each section the layout of its siblings: remove the section's own centering, and
stack its control under its heading. Where the section comes from a shared component, pass it the
container's alignment, and keep the shared component's default for its other uses.

**Not a finding.** A control indented under its heading by the same amount in every section. A
container where every section is one row with the control at the end, such as a list of switches.
A footer row of buttons, such as Cancel and Save, which is not a section.

### columns-align

**Rule.** Values that form a column in a list (counts, times, sizes, actions) share one right
edge across sibling rows. A control that shows only on hover either overlays the content or saves
the same space in every row. A list with a header row puts each control under its own header:
the header and every row share one column template, and a row with fewer controls leaves the
missing column empty.

**Why.** A ragged column makes the reader scan each row, and it reads as broken. A common cause:
rows with a hover-only action save space for it, and a row without that action does not, so its
count sits further right.

**Check in code.** Look for a row whose trailing slot is conditional
(`{canHide && <HideButton/>}`) next to a count. Look for `visibility: hidden` on some rows and
`display: none` or no element on others. Check that numeric columns use
`font-variant-numeric: tabular-nums`. Look for a `display: grid` on each row with `auto` or `1fr`
tracks and no column template shared with the header.

**Check in the browser.** Run `rightEdges` on the count selector for one list. More than one
distinct value is a finding. Include the values and the rows they came from. Repeat with a
row in its hover state. In a list with a header row, run `underHeaders(headSel, rowSel, ctlSel)`.
A control more than about 2px from its header's center is a finding, and a control under the
wrong header is the worst case.

**Fix.** Render the trailing slot in every row with a fixed width, or position the hover control
absolutely over the row's end so it takes no space. Give the header and the rows one column
template, or make the rows a `subgrid` of the list. Render an empty cell for a missing control.

### spacing-follows-grouping

**Rule.** Items that form one group sit closer to each other than the group sits to its
neighbors. In a settings row with a label and a group of switches, the gap between two switches
is smaller than the gap from the end of the label to the first switch, in every row. This holds
for any group of sibling controls of one kind: switches, checkboxes, buttons and chips. A label
sits closer to the box it names than to anything else, and no row of controls sits between them. Tabs that
switch the mode of one panel, such as Reply and Team note above a composer, join that panel as its
top edge: the selected tab shares the panel's background with no line or gap between them.

**Why.** The eye groups by distance. When two switches sit farther apart than the label sits from
the first switch, the first switch reads as part of the label, and the second reads as a separate
setting. On the longest label, the label almost touches its switch.

**Check in code.** Look for columns much wider than the control they hold, such as a 64px column
that centers a 32px switch, and for a column gap inside the group as large as the padding between
the label and the group. Look for a label column with `1fr` and no `min-width` or gap before the
group.

**Check in the browser.** Run `groupGaps(rowSel, ctlSel)` on the rows, with `ctlSel` set to the
group's controls. The helper measures the text before the group by its own extent, not its box,
so a wide label cell with short text counts its real end. Take the smallest value of each column
over all rows. A smallest gap inside the group at or above the smallest gap before it is a
finding. Header alignment is in [`columns-align`](#columns-align). For mode tabs over a panel,
measure the gap from the tab row's bottom to the panel's top; a gap above 0px, or a selected tab
with a background or border that differs from the panel, is a finding.

**Fix.** Size each group column to its header and share it with every row. Make the gap inside
the group smaller than the gap between the label and the group. Give a lone control its own
column, so it stays under its header.

**Not a finding.** Controls that each belong to a different item and only share a row, such as a
row's role select and its menu button. Columns in a data table, where each column is its own
group and the column gap separates them.

### headings-outrank-rows

**Rule.** A section or group heading reads above the rows it groups. It is at least the size and
weight of the row titles, in full-strength text, with its count as a quiet muted number beside it.
A label inside a group (a sub-band such as "Not filed yet") reads below the group heading and
above the row metadata.

The same holds on a detail page. The page title is the largest text. A status sentence under it
is body size, and its status mark sits on that line. No line repeats the title or another line
on the page, such as a "You asked:" line that equals the title, or a step label that restates the
status sentence. Navigation between items ("6 of 24", Previous, Next) stays quieter than the
title.

**Why.** A heading that is smaller or greyer than the row titles under it reads as metadata, so
the eye skips it and the page loses its outline. The user then cannot find a group by scanning.

**Check in code.** Compare the font size, weight and color of each group heading with the row
title style under it. A heading with a smaller size, a lower weight or a muted color is a finding.

**Check in the browser.** For each list page, read the computed `font-size`, `font-weight` and
`color` of a group heading and of the first row title under it. A heading that is smaller or
lighter, or whose color has less contrast than the row title, is a finding.

**Fix.** Give the group heading the repo's section title style (for example 16px, weight 600, the
main text color), with the count muted beside it, and keep sub-bands smaller than it.

### tone-matches-severity

**Rule.** A callout's colour says how bad things are. A to-do for the reader (an item waits for a
decision, an agent stopped and handed over) uses the neutral or info style. The warning colour is for
a risk the reader must act on soon, and the error colour is for a failure. A callout that lists what
the reader can do puts each choice on its own row, with its action at the row's end, apart from the
reasons it gives.

**Why.** A large orange box for a normal hand-over reads as an alarm. When every to-do is orange, a
real problem no longer stands out. Reasons and actions mixed in one bulleted list make the reader
hunt for the buttons.

**Check in code.** Find each callout or banner with a warning or error variant. Read what sets it: a
state that is a normal step of the flow (needs triage, needs review) is a finding. Look for action
buttons rendered inside a bullet list.

**Check in the browser.** Open each state of the item. For each coloured callout, name what went
wrong. If nothing failed and nothing is at risk, the colour is a finding.

**Fix.** Use the neutral or info style for the to-do. Put the reasons in one short list, and the
choices as aligned rows with their actions (`row-controls-share-edge`).

### row-controls-share-edge

**Rule.** The controls at the end of each row in a list (a select, a button, a menu trigger) share
one end edge. That edge matches the end edge of the list's header action and footer action. Each
control is as wide as its content: no blank space after a short value. A popup from a control
that sits right of center opens end-aligned with its trigger and stays inside the list's
container. The popup keeps one width for every row.

**Why.** A ragged edge makes the eye find each row's control again, and it reads as broken. A
common cause is an action that only some rows have, such as Remove on the members a user added.
Its slot pushes the other controls left of the card's edge in those rows only. A control with a
fixed width shows a gap after "Member" that reads as a missing word. A popup that hangs past the
card covers the next region, or is cut off by it.

**Check in code.** Look for a trailing slot that renders in some rows only
(`{canRemove && <RemoveButton/>}`) next to a select or a menu. Look for a fixed `width` or
`min-width` on a control whose values differ in length. Look for a popup that aligns to its
trigger's start edge (`align="start"`, `left: 0`) when the trigger sits at a row's end.

**Check in the browser.** Compare across rows, not one control at a time:

1. Run `endEdges(rowSel, ctlSel)` on the rows, with `ctlSel` set to the control that every row
   has, such as the role select. Then run it with no `ctlSel`, for the last control in each row.
   Run `rightEdges` on the header action and the footer action. Expect one value for all of
   them.
2. Run `contentSlack(controlSel)` on each row's control. Blank space wider than about 24px is a
   candidate.
3. Open the popup on the last row and on a row with a short value. Run
   `overhang(popupSel, triggerSel, containerSel)`. A popup past the container's edge, or a popup
   whose width changes between rows, is a finding.

**Fix.** Move an action that some rows lack into the row's menu, such as "Remove from team" as the
last, destructive item. Size the control to its content, and end-align it so a longer value grows
it toward the start edge. End-align the popup to its trigger. Give the popup its own fixed width.

**Not a finding.** A control in a form column that shares the width of the fields above and
below it (`aligned-edges`). A row that has no control at all, such as the owner's row with a
plain "Owner" label, when that label ends at the shared edge. A popup that flips to fit the
viewport (`popover-anchoring`).

### prose-cap-on-prose-only

**Rule.** A width cap for running text (a `max-width` in `ch` or `em`, such as `66ch`) applies to
paragraphs of prose only. A row that holds controls spans its container: for example a dialog,
popover, drawer or card header with a title and a close button. The row's trailing control sits at
the container's end edge, inside the container's padding, within 2px.

**Why.** A broad rule such as `p { max-width: 66ch }` also caps a header that is a `<p>` with
`display: flex`. In a panel wider than 66ch, the close button then sits in the middle of the
panel. The user looks for it at the corner and does not find it, and the header no longer lines
up with the content under it.

**Check in code.** Find each prose width rule: a `max-width` in `ch` or `em` on `p`, `li`,
`.prose`, or on a broad selector such as `main p` or `:where(p)`. Then look for elements that the
selector matches and that are not prose: a `<p>`, `<li>` or `<div>` with `display: flex` or
`grid`, or one that holds a button, link or input. A dialog, popover or card header is the common
case. The same rule can also center a block under a box ([`aligned-edges`](#aligned-edges)).

**Check in the browser.** Open each dialog, popover, drawer and card that the change touches, at
1280px and at the widest size the panel takes. Run `insets(panelSel)` on the panel. A header row
whose right inset is larger than the right inset of the blocks under it is a finding. Run
`rightEdges` on the header's last control and read the row's computed `max-width`: a trailing
control more than 2px from the panel's content edge is a finding.

**Fix.** Make the header a `<header>` or `<div>`, because a row with controls is not a paragraph.
Scope the prose cap to the text column (`.prose p`), or set `max-width: none` on the row.

**Not a finding.** A centered dialog title with no trailing control. A paragraph in a wide panel
that keeps the cap ([`wide-layout`](#wide-layout)).

### banner-action-follows-text

**Rule.** In a banner, notice, toast or inline alert, the action that the message offers ("Learn
more", "Open settings", "Retry") sits right after the message, with the row's normal inline gap.
The dismiss control sits at the row's end, at the banner's end padding. When the message wraps,
the dismiss control stays at the top end, on the first line's row, and the action follows the end
of the message. Spare width goes between the action and the dismiss control, never between the
message and its action.

**Why.** The action continues the sentence: the reader finishes the message and looks for what to
do next at the point where the text ends. An action pushed to the far end leaves a wide gap after
the text, so the reader must cross the banner to find it, and the action reads as a control that
belongs to the dismiss control or to the page. Next to the ✕, the action is also easy to press by
mistake instead of the dismiss control, or the reverse.

**Check in code.** Find each banner, notice, toast and inline alert. A message with `flex: 1` (or
`flex-grow`, or `width: 100%`) before the action is a finding, because it pushes the action to the
end. So is `margin-left: auto` or `justify-content: space-between` that puts the action at the
end. Check that the dismiss control takes the spare space (`margin-left: auto` on it), or that the
message and the action share one inline group and the dismiss control sits apart. Check that the
row uses `align-items: flex-start` (or a top offset) on the dismiss control, so a wrapped message
keeps it at the top end.

**Check in the browser.** Run `bannerRow(sel)` on each banner at 1280px and at the phone width,
with the shortest and the longest message the code can show. Then:

- A `textToAction` above 24px is a finding when the action sits on a line of the message and
  `actionToDismiss` is smaller than `textToAction`.
- A `dismissEnd` above 2px is a finding.
- With `wrapped: true`, a `dismissTop` more than 4px below the first line's top is a finding.

**Fix.** Remove the grow from the message, and put `margin-left: auto` on the dismiss control. Or
put the message and the action in one inline group, with the action after the last word, and give
the group `flex: 1`. Set `align-self: flex-start` on the dismiss control.

**Not a finding.** A banner with no dismiss control, where the action sits at the end on purpose
and the banner is as narrow as its content. A banner whose actions sit on their own row under the
message, as a group of buttons. The action starting a new line under a wrapped message, at the
message's start edge.

### buttons-fit-their-label

**Rule.** At desktop widths (about 768px and up), an action button is as wide as its label, its
icon and its padding. A lone button in a column container (a card, a form, a side panel or a
dialog body) does not stretch to the container's width. It aligns to the container's start or end
edge, as the repo's other forms do. At phone width a full-width button is correct. A full-width
button is also correct in an option card, where the whole card is the choice.

**Why.** A full-width button on a wide screen reads as a banner, not as a control, and its label
sits far from the edge where the eye looks for actions. Two such buttons stacked look like a list
of options. On a phone, a full-width button is easy to hit with a thumb, so the rule changes
there.

**Check in code.** Look for a button with `width: 100%`, `display: block`, `flex: 1`,
`align-self: stretch`, or a `fullWidth` or `block` prop. Look for a button that is a direct child
of a flex column (`flex-direction: column`) or a grid with no `align-items` or `justify-items`
value, so that it stretches by default. Check whether a media query limits the full width to
phone widths.

**Check in the browser.** At 1280px, run `contentSlack(buttonSel)` on each button the change adds
or moves, and compare the button's width with its parent's content width. A button within 2px of
its parent's content width, with more than about 48px of blank space, is a finding. Check again at
768 and 1024px.

**Fix.** Set `align-self: flex-start` on the button (`flex-end` for a trailing action), or
`align-items: flex-start` on the column. Remove `width: 100%`, or move it into the phone media
query.

**Not a finding.** A button in an option card or a choice list. A button in a narrow container,
such as a popover or a sidebar under about 320px, where the label fills most of the width. A
select or input that shares the width of its form column
([`row-controls-share-edge`](#row-controls-share-edge)): it is a field, not an action button.

### one-row-one-height

**Rule.** Controls that sit on one line, such as a link chip, a menu trigger and a button in a
page's header row, share one height and one vertical centre. Use the app's control height token.

**Why.** Three heights on one line read as three unrelated parts, and the eye checks each one
again. The usual cause is a mix of components with their own padding: a chip, a "ghost" menu and a
bordered button that each set their own height.

**Check in code.** On a row that mixes components (a chip, a select or menu trigger, a button),
look for a `height`, `min-height` or vertical `padding` that differs between them, or for a control
with no height token next to one that has it.

**Check in the browser.** Run `snapshot(rowChildrenSel, "rest")` on the row and compare each
control's `height` and its centre (`top + height / 2`). A height difference over 2px, or a centre
difference over 1px, is a finding. Check at desktop and phone widths: on a phone a control that
reaches 44px with a taller drawn box, not an invisible hit area
([`targets-and-shift`](#targets-and-shift)), breaks the row's height.

**Fix.** Give each control on the row the control height token and `align-items: center` on the
row. Make a chip that only shows status the same height, or move it off the control row.

**Not a finding.** Plain text or a label on the row, which only needs the same centre. A control
row that wraps, where each line is compared on its own.

### helper-does-not-size-control

**Rule.** A button, input or select keeps its own width, whatever the width of the helper, hint,
reason or error text under it. In a row, the control shares one centre line and one height with
its sibling controls, whatever text hangs below it. The helper goes on its own line, below the
control or below the row. For example, a "Try on recent asks" button stays as wide as its label
when a longer helper line sits under it, and the Accept and Discard draft buttons beside it stay
on its centre line. A pager's Previous button stays as wide as its label above "This is the first
page.", and it shares one centre line with "Page 1 of 38" and Next.

**Why.** A control that grows to the width of its helper reads as a banner or as a different kind
of control. A control that sits higher than its siblings, because its wrapper is taller, looks
detached from its row, and the eye checks each control again.

**Check in code.** Look for a wrapper that holds a control and its text: a `display: grid` or
`inline-grid` with no `justify-items: start`, or a column flex (`flex-direction: column`) with the
default `align-items: stretch`. The grid or the flex column stretches the control to the width of
the widest child, which is the text. Then look at the row that holds the wrapper. When the row
centres its children, it centres the taller wrapper, so the control sits above the row's centre
line. A shared button, field or wrapper component with this shape puts the defect on every screen
that uses it.

**Check in the browser.** Run `contentSlack(ctlSel)` on each control that has text under it. A
`slack` above about 4px is a finding when the text under the control is wider than the control's
label. Then run `rowControls(rowSel)` on the row that holds the control. An `offCenter` above 1px
or a `heightSpread` above 1px is a finding. Where the row holds one control and plain text, such
as "Page 1 of 38", run `rowControls(rowSel, "button, " + textSel)` with a selector for the text.
An `offCenter` above 1px is a finding. Ignore its `heightSpread`, because the text is shorter than
the controls. Check in the state where the
helper shows, such as the first page of a pager, or a disabled button with its reason.

**Fix.** Set `justify-items: start` on the grid wrapper, or `align-items: flex-start` on the column
flex, so the control keeps its own width. Move the helper out of the control's wrapper and put it
on its own line below the row, so the row holds only the controls and centres them on one line.
When the helper must stay under its control, align the row's items to the controls' line (for
example `align-items: start` with one control height), not to the wrapper's centre. In a dense
area with little room (a toolbar, a table or list row, an icon-only button, a chip or tab strip),
where a disabled control's reason would wrap, stretch the control or push its siblings, put the
reason in the control's tooltip instead, with no info icon. The tooltip opens on hover and on
keyboard focus, the reason stays the control's accessible description, and pressing the control
still announces it.

**Not a finding.** A field that shares its form column's width by design
([`buttons-fit-their-label`](#buttons-fit-their-label)). A row where every control carries a
helper line of the same height, so the wrappers have one height and the controls stay on one line.

### moving-part-centered

**Rule.** The moving part of a control, such as the knob of a switch or the thumb of a slider,
sits at its track's center on the cross axis, within 1px. The insets above and below the part,
and the inset at the end where it rests, agree within 1px. This holds in each state: On and Off,
at rest, on hover and on focus, in light and dark, at desktop and phone widths.

**Why.** A knob 2px off center reads as a broken control, and the eye sees the offset on a small
part. The offset often shows in one state only, such as On, or on hover when a border grows, so a
check at rest in one state misses it.

**Check in code.** Read the CSS of the track and of the part in each state. Look for:

- a part placed with a fixed `top` or `left` that leaves out the track's border (an absolute
  `::after` is placed from the track's padding box, inside the border);
- an On `translate` that does not give the same end inset as Off;
- a hover or focus rule that changes the track's border, padding or height and not the part;
- a target-size rule that makes the track taller while the part keeps its size and `top`.

`top: 50%` with `translate: 0 -50%`, or a flex track with `align-items: center`, keeps the part
centered in every state.

**Check in the browser.** Run `centered(sel)` on each switch track. Pass `"::before"` or a child
selector when the knob is not the track's `::after`. An `offCenter` or a `spread` past 1px is a
finding. Run it at 1440 and 390px, in light and dark, with the control On and Off, then with the
pointer on the control, then with keyboard focus on it. A native range thumb
(`::-webkit-slider-thumb`) has no box that a script can read, and `centered` throws for a
pseudo-element that a flex track places, so measure those on a screenshot at 2x zoom. For a slider
thumb that overhangs its track, read `offCenter`; `spread` then compares the two cross-axis insets
only.

**Fix.** Center the part on the cross axis with `top: 50%` and `translate: 0 -50%`, or with a
flex track and `align-items: center`. Set the end inset from one value that the On `translate`
uses too. Keep the track's border width the same in each state, or draw the hover and focus ring
with `outline` or `box-shadow`, which take no space. To meet the 24px target size of
[`targets-and-shift`](#targets-and-shift) (WCAG 2.5.8), enlarge the label or the row around the
control, not the track alone.

**Not a finding.** A shadow under the knob that makes it look lower. The helper measures the
knob's box, not its shadow.

### no-cramped-controls

**Rule.** Adjacent buttons, pills and links have at least 8px between them. Two siblings that each
draw a box (a fill, border or shadow, in any state such as hover or selected) never touch. Items
that wrap to a second line keep the same gap as items on one line. The gap between groups (sections,
menu groups split by a divider, a banner and the block above it) is larger than the gap between
items in a group. Consecutive sections of a page keep the page's section gap: a pager, toolbar or
footer row under a list card starts below the card with that gap, not flush against its bottom
edge. A control or form that opens in place under an item, such as a reply box under a comment
or an inline editor under a row, starts at least 8px below that item's content, and closer to it
than to the next item ([`spacing-follows-grouping`](#spacing-follows-grouping)). It never touches the
item's text or box. A label is closer to its own field than to the next field. In a form or a
pane, each stacked block starts at least 8px below the one above it: a button or helper line at
the end of a field keeps the same gap from the next field's label as the other fields keep. In a
narrow container, such as a folded side strip or a rail, a chip, badge or title does not overlap
another item, and a chip's box keeps at least 4px from the container's inner edges. Padding and line height
come from the repo's tokens, and body line height is at least 1.3. A box has equal top and bottom
padding.

**Why.** Touching boxes read as one control. Cramped controls cause wrong clicks and look
unfinished. When the gap between groups equals the gap inside them, the reader cannot see the
groups. A reply box glued to the comment above it reads as part of that comment's text, and the
page looks unfinished at the moment the user starts to write. A button flush with the next
field's label reads as part of that field. A chip that runs into a strip's title covers its
words, and a chip box that touches the strip's edges looks clipped.

**Check in code.** Look for lists of boxed items with no `gap` on the container. Look for
`:hover` or selected rules that add a background or shadow to items that sit flush. Look for
spacing set with a margin on one side of an item, which breaks when the row wraps. Look for a
pager, toolbar or footer row rendered after a card or list in a parent with no `gap`, and with no
top margin of its own. For each control that opens a form or editor in place (Reply, Edit,
Add), find where the opened element renders. An element placed inside the item's container, or
directly after it, with no `gap` on the parent and no top margin of its own fails. Look for a
form that spaces its fields with a margin on one side, where a field ends in a button or helper
line, and for negative margins between fields. Look for a narrow strip (about 64px wide or less)
whose children have a fixed width equal to the strip's, a negative margin, or no padding on the
strip.

**Check in the browser.** Run `gaps` on the items of each list, at rest and with each item
hovered and selected, and at a width where the row wraps. A gap of 0 between two boxed items is a
finding. Run `gaps` on the consecutive sections of each page too, such as the direct children of
the main column: `gaps("main > *")`, or a selector for the list card and the pager under it. A
`y` of 0, or a `y` below the gap between the page's other sections, is a finding. A pager after a
list is the common case, because the pager often renders outside the list's own spaced
container. Compare the gaps around each divider and section heading with the gaps inside the group,
and each label's gap to its field with its gap to the field before it.
Read the computed `line-height` of body text and the padding of each box. Open each form that
opens in place: under the first item, the last item, a nested reply, and in edit mode. Then run
`openedGap(opened, item)`, with `opened` set to the opened form and `item` to the list's items.
The helper measures from the item's last text line, because the item's text often draws no box
and its box can end at a different y. A `textGap` under 8px is a finding. A `boxGap` of 0 or less
is a finding. A `textGap` larger than the gap from the opened element to the next item is a
finding, because the form then reads as part of the next item. Run `gaps` on the direct children
of each form and pane body (`gaps("form > *")`). A `y` under 8px, or under the gap between the
form's other fields, is a finding. Run `crowding(stripSel)` on each narrow strip or rail, folded
and open, in each theme. An `overlaps` entry or an `edges` entry is a finding.

**Fix.** Put a `gap` on the list container, not a margin on the active item. Use a larger spacing
token between groups than inside them. Give the container that holds an item and its opened form
the group's `gap`, so the form keeps it wherever it opens. Space a form's fields with `gap` on the
form, so a button at the end of a field keeps the gap. Give a narrow strip inner padding, stack
its title and chips with `gap`, and let a chip size to the strip (`max-width: 100%; box-sizing:
border-box`).

**Not a finding.** Parts of one joined control touch by design: a segmented control, a
split button, a button group with a shared border, and an input with an attached button. Measure
the gap between that control and its neighbors, not between its parts. Each segment of a
segmented control still shows its own boundary
([`segments-show-their-edges`](#segments-show-their-edges)). The padding inside a box, between
its text and its own edge, is in [`text-clears-its-box`](#text-clears-its-box).

### text-clears-its-box

**Rule.** Text inside a drawn box (a fill, a border or a shadow) keeps inner padding on every
side. This covers badges, counts, chips, tags, pills, buttons, inputs and bordered table cells. On
the left and the right, the padding is at least a third of the font size, and never under 4px. A
box that holds one character, such as a count, has a `min-width` equal to its height, so it shows
as a circle or a square and grows evenly when the content gets longer. One kind of box (each
count badge, each status pill) uses one padding everywhere it shows.

**Why.** A digit that touches the edge of its badge looks clipped, and the badge looks like a
rendering error, not a designed part. A one-digit count with almost no side padding is a narrow
oval, and its neighbor with two digits is a wider pill of a different shape, so a list of counts
looks uneven. One kind of badge with two paddings reads as two kinds.

**Check in code.** For each class or component that draws a box around text, read its
`padding`. A horizontal padding of 0, 1px or 2px, or under a third of the font size, is a
finding. Look for a count or badge with no `min-width`, or with a fixed `width` that a longer
count overflows. Compare the padding of each use of one kind of box: a local override that
changes the padding of one badge is a finding.

**Check in the browser.** Run `textInsets(sel)` on the badges, chips, pills, buttons and inputs
of the surface, with one-digit, two-digit and three-digit counts where the data allows. A
`tight: true` entry is a finding, and so is `narrow: true`. A `clipped: true` entry goes to
[`text-fits`](#text-fits). Compare the computed `padding-left` and `padding-right` of the entries
of one kind of box: a difference above 1px is a finding. Do not compare `gap`: a `min-width`, such
as the one the fix sets on a count, gives a short label a larger gap by design. Check in each theme, because a theme can add a
border that changes the inner box.

**Fix.** Set the horizontal padding from the repo's spacing tokens, at least a third of the font
size and never under 4px. For a count, set `min-width` to the badge's height, `box-sizing:
border-box`, and center the text (`display: inline-flex; justify-content: center`). Give each
kind of box one class or component, and remove local padding overrides.

**Not a finding.** Text with no box around it, such as a plain count after a label. An icon-only
control, which has no text to pad. A dot badge with no text.

### text-fits

**Rule.** Each piece of text wraps or truncates by its kind:

- Prose, descriptions and messages wrap.
- Button labels, dates, short ids in a table column, status pills and table header cells stay on
  one line, or on two lines at most for a header. The layout makes room for them.
- A long value that must stay on one line (a name in a rail, an id in a column) truncates with an
  ellipsis, in the middle when its end tells items apart. Its full value shows on hover and on
  focus in the product's tooltip.
- Text that truncates or clamps never clips the descenders of `g`, `y` and `p`.
- A title of any length leaves its row's controls visible and in place.
- An input in a flex row keeps a usable width. A search field does not shrink below about
  200px, or below its placeholder.
- A short label in a row or table cell (one phrase, no sentence punctuation) stays on one line
  while the row has room for it. Room the row wastes, such as a column wider than its control or
  wide padding, goes to the label first.

**Why.** A date or a button label split over two lines reads as two items. A name cut at its end
hides the part that tells it from its neighbors. A long title that pushes the actions off screen
hides them.

**Check in code.** Look for `white-space: nowrap` on prose and for no `nowrap` on buttons, dates
and pills. Look for `text-overflow: ellipsis` with no tooltip component that holds the full value.
Look for `overflow: hidden` with a `line-height` below 1.2. Look for an input or search
field in a flex row with no `min-width` or `flex-shrink: 0`. Check that a title next to actions has
`min-width: 0` and the actions have `flex-shrink: 0`.

**Check in the browser.** At each supported width, find buttons, pills, dates and header cells
whose height is larger than one line (two for a header). Run `clippedText()` at each width. It
reports a `<select>` or `<input>` whose value is wider than the control, which `overflowing()`
misses. Hover each truncated text and read the tooltip. Set a title to 200 characters and check that the row's controls stay inside the row. At each width, read the width of
each search field and input in a toolbar. One under 200px, or narrower than its placeholder, is a
finding.
Zoom a screenshot on truncated text with descenders. In each settings row and table-like list,
run `avoidableWraps(rowSel, labelSel, ctlSel)`. A label that wraps although it fits in the row's
width minus its controls' own width is a finding.

**Fix.** Set `nowrap` on short values and wrap on prose. Truncate long values with a tooltip of
the full value. Let the title shrink, not the actions. For a short label that wraps, give it the
room the row wastes: shrink the oversized columns or padding, or widen a container that is
narrower than its sibling view. Do not shrink the font.

**Not a finding.** At phone width a search field may collapse to an icon button that opens
the full field. Measure the field when it is open.

### no-horizontal-overflow

**Rule.** At each supported width (for example 375, 768 and 1440), the document and its
containers do not scroll sideways, unless the container is a deliberate horizontal scroller with
a visible affordance. Long identifiers, URLs and code inside prose wrap. A list of ids wraps
between ids, not inside one. Text on one line follows [`text-fits`](#text-fits).

**Why.** Sideways scroll hides content off screen, and readers rarely find it.

**Check in code.** Look for `white-space: nowrap` and long unbroken tokens in narrow panels, and
fixed widths in px inside fluid columns. Code identifiers in prose need `overflow-wrap: anywhere`
or `word-break: break-word`.

**Check in the browser.** Run `overflowing` at each width. Report each element with its
`scrollWidth` and `clientWidth`.

**Fix.** Let the text wrap, or give the block its own scroll with a visible edge.

### fits-the-viewport

**Rule.** The main scroll area's height equals the viewport minus every fixed bar above it,
including banners and PSAs that show only sometimes. Sticky offsets and side rails follow that
header height. A site-wide banner pushes down the sidebars too. A side pane's height and layout
follow [`clear-scroll-areas`](#clear-scroll-areas).

**Why.** A header height fixed in CSS cuts off the bottom of the page when a banner adds height,
and sticky elements slide under the header.

**Check in code.** Look for `height: calc(100vh - 52px)` and other fixed header heights, and
sticky `top` values in px. Check that a banner sets a CSS variable or that the layout uses flex or
grid rows instead.

**Check in the browser.** Turn on the banner or PSA. Scroll to the end of each scroll area and
check that its last content shows. Compare the rail's bottom with the viewport's bottom.

**Fix.** Lay out the shell as a flex or grid column, or set the header height in one CSS variable
that every offset reads.

### opened-content-fits

**Rule.** Content that opens inline (a form, a disclosure, an expanded row, a panel under a
composer) shows inside its container. A container with a fixed height grows while the content is
open, or it scrolls the region that holds the content. The opened content does not draw past the
container's bottom over the page background.

**Why.** A form that draws past its pane looks broken. Its last fields and its submit button sit on
the page background, and at a short height they fall below the viewport with nothing to scroll.

**Check in code.** For each control that opens inline content, find the containers above it. Look
for a fixed height (`height: calc(100vh - …)`, `height: 100%` in a flex column, a `max-height` in
px) with `overflow: visible` or `overflow: hidden`. Check that the opened content sits in a child
with `overflow: auto` and `min-height: 0`, or that the height is a `min-height`.

**Check in the browser.** Open the content: click each "Add", "Make a request", "Show more" or
disclosure control. Then run `overflowOnOpen(sel)` on the opened content, at 1280x800 and at
390x844. A returned ancestor is a finding. The first one is the container to fix, and the
others sit outside it. Scroll to the content's last control and click it.

**Fix.** Let the container grow while the content is open (`min-height` in place of `height`), or
give the region that holds the content `overflow: auto` and `min-height: 0` so it scrolls.

**Not a finding.** A popover, menu or tooltip that sits on its own layer (`position: absolute` or
`fixed`, or a portal). [`overlay-sizing`](#overlay-sizing) and
[`popover-anchoring`](#popover-anchoring) cover those.

### no-empty-body

**Rule.** A collapsed card or disclosure draws no empty body: when its content is hidden, the box
that holds it is gone too. A card that has only its head line to show is its head line alone,
with no padded area, divider or border under it.

**Why.** An empty padded box under a card's head reads as content that failed to load, or as a
card with nothing in it. The reader looks for what is missing instead of reading the head line.

**Check in code.** Find each card or disclosure whose body wraps content that can be hidden. A
body container rendered around a child with `hidden`, `display: none` or a condition that renders
nothing is a finding. So is a test such as `children && <div className="body">`, when the
children are an array or components that can each render nothing: the array is truthy. An
`aria-controls` that points at an element the page does not render is a finding too.

**Check in the browser.** Collapse each card and disclosure. For each box with padding or a
border, check that it has a visible child with a size: a box with no visible child, or a head with
a divider that touches the card's border, is a finding. Expand it again and check the content and
the toggle's `aria-expanded`.

**Fix.** Render the body only when it has visible content. Count the children after dropping
`null` and `false`, and add `.body:empty { display: none }` for children that render nothing.
Point `aria-controls` at the content only while it is in the page. Drop the head's bottom
divider when the head is the card's last part.

### no-interaction-shift

**Rule.** An action on one element moves or resizes nothing above it or beside it. Content that
the action inserts in the flow (an expanded row, an accordion, "show more") may push the content below it.
These actions move nothing at all: opening a menu, popover or tooltip; hovering or focusing a
row or a control, which can show a hint; switching the tabs of one panel (Write and Preview); showing a notice strip in one pane of a
multi-pane layout. A write moves nothing on the row of the control that ran it, when its result
shows on that row: a label change ("Turn off" becomes "Turn on"), an inline result or Undo, or a
row that changes state. The clicked control and each other control on its row keep their
position and size. A control that shows only in some states (Remove once a picture is chosen,
Clear once a filter is set) keeps its space when it is hidden, or sits where its arrival moves
nothing: when it appears, a column sized by its content keeps its width, and the text beside it
keeps its wrap. A panel keeps one height across its tabs. A drawer that opens beside a list
leaves the list's text wrap as it was, or drops low-priority columns.

`toggle-stays-put` covers the toggle itself. `targets-and-shift` covers content that arrives late.
`columns-align` covers the space of hover-only parts in a row. `layer-order` covers how a floating layer renders.

**Why.** Content that jumps under the pointer makes the next click land on the wrong item. A
modal that grows when a tooltip opens inside it moves its own buttons.

**Check in code.** Look for menus and tooltips rendered in the flow, with no `position: absolute`
or `fixed`. Look for hover, focus or toggle rules that change `display`, `height`, `padding`,
`margin` or `border-width`. Look for tab panels with no shared `min-height`, and a notice strip
rendered inside one pane's column of a shared grid. Look for expandable items in a grid or flex row
that stretches its items (`align-items: stretch`, the default), where an open item stretches its
row neighbors. Look for help text, hints or errors that render in the flow from hover or focus
state (`{hovered && <p>…</p>}`, `onMouseEnter` that sets state), most of all inside a flex or grid
row of buttons, where the text widens its cell and the row rewraps. Look for a write handler that
sets state which renders on the row of its button: an inline result or Undo before or beside the
button in a flex row, or a button label read from that state with no fixed width.

**Check in the browser.** Run `snapshot(sel, "before")` on the surface's main blocks and on the
siblings of the element. Do the action, run `snapshot(sel, "after")`, and compare with
`moved("before", "after")`. For the actions that must move nothing, any other block that moved or
resized is a finding. For an expand action, a block above or beside the element that moved or
resized is a finding. For a write, snapshot the clicked control, each control on its row and the
row's card. Click, and snapshot again. A control on the row that moved or resized is a finding,
the clicked control included. Report the action and the deltas.

**Fix.** Float menus and tooltips. Show a hover or focus hint as a tooltip, or render it at all
times in a reserved line below the row, so it never changes the size of its cell. Give changing labels and tab panels a fixed width or a minimum
height. Show a write's inline result in a slot reserved after the row's controls, so it never
pushes them. Give a button whose label changes the width of its longer label, as
`toggle-stays-put` describes. Put a notice strip above all panes, or inside the pane as an overlay. Lay out expandable
cards in independent columns, or set `align-items: start` on the row.

**Not a finding.** A write that removes, moves or reorders the item (Remove, Archive,
Done, a sort) changes the list by design. Check that the change animates or that the focus moves to
a sensible item, not that the row stays. A slot reserved for an inline result stays empty most of
the time. Reserve it only on a row where the result shows, and prefer a slot after the controls
over an empty gap between them.

### toggle-stays-put

**Rule.** A toggle (show filters, expand all, a view switch, a sidebar collapse, a theme switch,
a checkbox or switch in a form) stays at the same position and size when the user clicks it, in
both of its states. Its label sits in a slot of fixed width, so "Show" and "Hide" take the same
space. The toggle changes only the region it controls: it opens that region below or beside
itself, or over the content as an overlay. It does not insert content before itself, move to
another toolbar, or change the layout of the page around it (a one-column page that becomes two
columns, a header that wraps). When the toggle changes the label of another control, that
control keeps its size. For example, a "Wait for an answer" checkbox renames "Send" to "Send and
wait". The row around the renamed control does not rewrap, and its card keeps its height. The
toggle stays next to the control it sits beside, at the same height in both states. When its
container changes shape, such as a sidebar that collapses to a rail, the toggle may move along
that row.

**Why.** The user looks for the toggle where they last clicked it, to undo or check the change.
When the toggle moves, they lose it and have to search the page. A drastic layout change also
discards the user's place in the content.

**Check in code.** For each control with two states (`aria-pressed`, `aria-expanded`, a boolean
in state that it flips), read what renders on each side of it in both states. Look for content
rendered before the toggle in the same row or column, a label with no fixed width, a toggle
rendered in two places (one for each state), and a state that changes `grid-template-columns`,
`flex-direction` or the parent container of the toggle. Search for other elements whose text
reads the toggle's state, such as `{wait ? "Send and wait" : "Send"}` on a button.

**Check in the browser.** Run `snapshot` on the toggle and on the page's main blocks, click the
toggle, run `snapshot` again, and compare with `moved`. Click it again and compare the third
snapshot with the first. Include each control whose label reads the toggle's state, the text in
its row, and its card. Any movement or size change of the toggle itself is a finding. A control
outside the toggled region whose width changed is a finding. So is a block that moved, resized
or rewrapped. Report each delta.

**Fix.** Render the toggle once, in a fixed slot. Put the region it opens after it in the flow,
or overlay the region. Give the label a fixed width, or use an icon whose shape changes. For a
control that the toggle renames, put both labels in one grid cell and hide one with
`visibility: hidden`. The cell then keeps the width of the longer label. As an alternative, keep
the label the same and show the mode beside the toggle. Keep the toggle on its row, beside its
neighbor. A fix that gives the toggle a row of its own, or moves it away from its neighbor, breaks
[`no-lone-icon-row`](#no-lone-icon-row).

**Not a fix.** A sidebar collapse button moved to a full-width row of its own under Help, so that
it has one y in both states. The rule holds, but a lone icon now takes a whole row. Keep the button
on the row of the control it was beside, such as the account or Help row, and let it move along
that row when the sidebar collapses.

### layer-order

**Rule.** A modal and its overlay sit above every sticky or fixed element. A floating widget
(feedback, chat, toast) never covers a primary action. Menus and popovers near the screen edge
stay on screen and on top.

**Why.** A sticky header over a modal hides its title or close button. A widget over Save blocks
the main task.

**Check in code.** Check that modals render in a portal at the document root. List the `z-index`
values of sticky headers, toasts and widgets and compare them with the modal layer.

**Check in the browser.** Open each modal with the page scrolled so a sticky header is active.
Use `document.elementFromPoint` at the modal's title and close button. Open each menu, dropdown and
popover next to the content that follows it (a card, a sticky bar, the next row). Run
`elementFromPoint` at the center of each of its items. An item that returns another element is a
finding. At narrow widths, check
what sits on top of the primary action.

**Fix.** Render overlays and menus in a portal. Use the repo's layer tokens. Remove a
`z-index` or `overflow: hidden` on a card that traps its menu under the next card.

### side-panel-is-overlay

**Rule.** A side panel that opens over a page (a transcript, a run view, a detail drawer) is an
overlay: fixed to the viewport at its edge, full height, above every page layer including
sticky columns and headers, and scrolling inside itself. Opening it does not reflow the page
into columns. At phone widths it covers the page.

[`layer-order`](#layer-order) covers modals and menus over sticky parts. This rule covers a
panel that a page opens beside its content.

**Why.** A panel drawn as a column in the page scrolls away with the page, so the reader loses
it while reading the page it describes. Beside or under a sticky column, it competes with the
column for the same space.

**Check in code.** Find the panel's container. A panel rendered inside the page's layout grid,
or with `position: sticky` or `static`, is a finding. A `z-index` lower than a sticky column's
is a finding. Check that the repo's drawer component (a Drawer or `useDrawer`) draws it, in a
portal under `<body>`.

**Check in the browser.** Open the panel with the page scrolled so the sticky column is stuck.
Read the panel's rect, then scroll the page under it and read it again: a change is a finding.
Run `elementFromPoint` inside the panel's rect over the sticky column: anything outside the
panel is a finding. Check that the panel's body scrolls on its own, and that Escape closes it
and returns focus to its opener.

**Fix.** Draw the panel with the repo's drawer, fixed to the viewport edge at the drawer layer.
Remove any grid or sticky rule that makes it a column. Put `overscroll-behavior: contain` on its
scroll area.

**Not a finding.** A pane the user docks into the layout on purpose, such as a resizable split
view.

### overlay-sizing

**Rule.** A popover, menu, tooltip or modal has a max width and shows in full inside the
viewport, at least 8px from each edge. A popover, menu or listbox opens on the side of its
trigger with more room. Its height is capped by the room on that side, and its list of options
scrolls inside it while its header, search field and footer actions stay in place. It places
itself again when the window resizes or the page scrolls. A focused option scrolls into view in
that list. A tooltip wraps at its max width and does not run across the page. A dropdown menu or
popover list hugs its content: it is as wide as its widest item needs (`width: max-content`), with
a small floor (the trigger's width, or about 8rem) and a `max-width` that keeps it inside the
viewport. A fixed or minimum width is set only where the content needs it, and then leaves no more
than about 16px empty beside the widest item. A menu does not start or end with a divider. A description or a
disabled item's reason wraps inside that width; it never widens the menu, and a menu that opens
from a pointer click shows no focus ring on its first item. A menu with
no items does not open. A popover may extend past the edge of its trigger. It aligns with the trigger's start
edge, or with its end edge when the trigger sits right of center
([`row-controls-share-edge`](#row-controls-share-edge)). A box around a chart, image or diagram hugs it. An image never displays
wider than its real width.

**Why.** A popover stretched to its input's width wastes space. A popover that runs past the
bottom of the window cuts off its lower options, and scrolling the page moves the trigger and
the popover with it, so the user cannot reach them. A modal taller than the screen hides its
actions. A tooltip as wide as the editor is hard to read. A menu wider than its items leaves an
empty strip on its right, so the items look short and the menu looks unfinished.

**Check in code.** Look for popovers with `width: 100%` of their anchor, tooltips with no
`max-width`, and modals with no `max-height` and inner scroll. Look for a popover, menu or
listbox placed below its trigger with no flip to the other side, no `max-height` tied to the
room on that side (a positioning library's size middleware, or `--available-height`), and no
`overflow-y: auto` on its option list. Look for images with `width: 100%` and no
`max-width`. Check what renders when a menu's item list is empty. A `min-width` or `width` over
about 12rem (192px) on a menu, popover or listbox class, with no `max-content` or `fit-content`, is
a finding unless its items need that width.

**Check in the browser.** Open each popover, menu, tooltip and modal at each width, with the
longest content you can make. Check its rect is inside the viewport and its actions are visible.
At 1280x600 and 390x844, open each popover, menu and listbox from a trigger near the bottom of the
window and from one near the top, and run `popupFit(popup, trigger)`. A finding is one of these:

- A `past` value above 0.
- `opened` names the side with less room, and the popup does not fit on that side.
- Content taller than the popup with no `scrollArea`, or a `scrollArea` that holds the header
  or the footer actions.

Resize the window and scroll the page with the popup open, and run `popupFit` again. Press the
arrow keys to the last option, and check that the option is inside the scroll area's rect.
Read the first and last child of each menu. Compare an image's rendered width with
`naturalWidth`. Open each menu and popover list at desktop width and at 375px, and run
`menuFit(menuSel, itemSel, triggerSel)`. A `slack` above about 16px is a finding; its
`minWidth` and `cssWidth` name the CSS that causes it.

**Fix.** Set a max width on the popover and tooltip. Give the modal a max height with a scrolling
body. Place popovers with the repo's positioning helper, with flip, shift and a size step that
sets `max-height` to the room on the chosen side minus 8px. Make the popover a flex column, and
give its option list `overflow-y: auto` and `min-height: 0`, so the header and footer stay in
place. Remove the edge dividers. Hide the menu trigger when the list is empty. Size a menu with
`width: max-content; min-width: max(8rem, var(--trigger-width)); max-width: calc(100vw - 16px)`, and
drop a `min-width` that its items do not need. Position is in
[`popover-anchoring`](#popover-anchoring).

### popover-anchoring

**Rule.** A popover, menu or tooltip renders hidden until it has its position, so it never paints
at the top-left corner first. It attaches to its trigger, or to the selected text it is about,
and does not follow the pointer. It moves with its trigger when an ancestor scrolls, or it
closes when the trigger leaves the view. Scrolling inside it, or scrolling the page while the
trigger stays in view, does not close an open dropdown. A
hover popover stays open while the pointer crosses the gap to it and while it is over the
popover's padding. A tooltip does not flicker while the pointer moves inside one hit region. A
tooltip on a control hides while that control's own menu is open. A popover inside a modal or a
container with `overflow: hidden` shows in full, not cut off by that container. A dropdown inside a
popover or a modal opens under its own field, and the layer that holds it stays open: opening the
dropdown does not run the app's close-all-overlays step on its parent. Tooltips use the
product's tooltip component, not the `title` attribute. Stacking order is in
[`layer-order`](#layer-order).

**Why.** A menu that flashes in the corner, chases the pointer or closes when the page moves a few
pixels feels broken, and the user cannot reach the item they aimed for. The `title` attribute shows
late, cannot be styled and does not show on focus or touch.

**Check in code.** Check that floating layers use the repo's shared popover or a positioning
library, with the layer hidden until its first position. Look for positions computed from mouse
events, `scroll` listeners that close the layer, popovers rendered inside an `overflow: hidden`
parent, and `title=` on interactive elements.

**Check in the browser.** Open each layer and take a screenshot right away: a layer at (0, 0) is a
finding. Open each dropdown inside a popover or a modal: its list sits under or over its field, and
the popover or modal is still open. Move the pointer inside the trigger and read the layer's rect: it should stay still.
Scroll the nearest scroll ancestor and compare the offset from the trigger. Move the pointer from
the trigger into the popover's padding and check it stays open. Open a menu inside a modal and
check its rect is not cut by the modal's edge.

**Fix.** Use the shared popover component with collision handling and a portal. Anchor to the
trigger, not the pointer. Add a hover-intent delay that covers the gap.

### sticky-meets-edge

**Rule.** A side pane's header is static ([`clear-scroll-areas`](#clear-scroll-areas)). Elsewhere, a sticky header, filter bar or toolbar, once stuck, meets the edge of its scroll container,
or the bottom of the element stuck above it, with no gap. Content that scrolls under it never shows
between it and that edge. A sticky or fixed bar that content scrolls under also:

- has an opaque fill, the same as the page background unless the bar is a band on purpose;
- spans its scroll container from side to side, across the side gutter, so no scrolled content
  shows beside it;
- puts its text at the same left and right inset as the content below it;
- keeps vertical padding of at least about 8px between its text and its edges;
- draws a divider or shadow only while it is stuck, not at rest.

**Why.** A scroll container with top padding and a child at `position: sticky; top: 0` sticks the
child inside the padding, so a strip of scrolled rows shows above the bar. It reads as broken, and
the half-row there looks clickable. A bar with its own fill and no padding reads as a strip
glued over the text: its words touch its edge, and the fill stops short of the gutter, so rows
slide past in the gap beside it. A bar that matches the page needs no visible edge at rest, and a
divider that shows while stuck tells the reader that content runs under it.

**Check in code.** For each `position: sticky` element, find its scroll container (the nearest
ancestor with `overflow` auto or scroll, else the page). If that container has `padding-top` (or
`padding-bottom` for a bottom-stuck element) and the sticky `top` is 0 or larger, it is a finding.
Also check that the stuck element has an opaque background. For each `position: sticky` or
`fixed` rule with a `background`, a `padding` of 0 or none on any side is a finding, and so is a
width, `max-width` or horizontal margin that leaves it narrower than its scroll container while
the container has side padding. A `border-bottom` or `box-shadow` on the bar at rest, with no
stuck state that adds it, is a finding.

**Check in the browser.** Scroll each scroll container that holds a sticky element past the
element's start. Measure the gap between the stuck element's top and the container's top edge (or
the stuck element above it). A gap over 0px is a finding. Look for content inside that gap in a
screenshot.

Then, with the bar stuck (`stuck: true`), run `stuckBars(barSel)`, and run it once more at rest
(scrolled to the top). Do this at desktop width and at 375px, in light and dark. Each of these is
a finding:

- `opaque: false`;
- an entry in `showsThrough`, which is scrolled content beside the bar;
- `matchesBackground: false` with `sideGaps` above 0, unless the bar is a band on purpose that
  the layout gives its own edge on every side;
- a `textInset` more than 1px from `contentInset`, or a `textInset` under about 8px when the bar
  has its own fill;
- a `padding.top` or `padding.bottom` under about 6px;
- an `edge` at rest.

**Fix.** Move the container's padding into the sticky element: give it `margin-top` equal to minus
the padding and the same amount of `padding-top`, so it rests where it did and sticks at the edge.
Or set `top` to minus the padding, as long as the element's own padding covers the gap. To span the
gutter, give the bar a negative horizontal margin equal to the container's side padding and the
same amount of horizontal padding, so its text lines up with the content. Give it the page
background, vertical padding from the spacing tokens, and a divider or shadow from a class that an
IntersectionObserver (or a scroll check) adds only while the bar is stuck.

**Stacked sticky elements.** When more than one element sticks in one scroll container (a filter
row, then a group heading, then a toolbar), they form one band: each sticks at the bottom of the
one above it (`top` equal to the sum of the heights above), each is opaque, and none clips the
text of another. Better, put them in one sticky wrapper. In the browser, scroll to several
positions and, at each one, check that the stuck elements touch with a 0px gap, that each text
box lies inside its element, and that no scrolled row's box intersects the band. A heading cut off
at the top, or a row showing between two stuck elements, is a finding.

**Height budget.** What sticks stays small: one row of controls (a filter box, a sort and its pills),
plus at most one thin section heading. A sub-heading, a second row of pills or a count line scrolls
with the content. In the browser, measure the stuck band's height: more than about 64px on desktop,
or more than two rows on a phone, is a finding, because it leaves too little of the list in view.

### sticky-title-with-sticky-side

**Rule.** When a page has a sticky side column, its object's title and main actions are sticky
too: once the title scrolls away, a compact bar at the main column's top holds the object's key
or name, its title on one line, its status and its main menu. The bar sits at the side column's
sticky top offset, below any app header and under overlays. It appears only after the full title
has scrolled out of view, and appearing moves nothing below it.

**Why.** A sticky column of facts (owner, dates, links) with no title beside it floats free of
the object it describes, so a reader halfway down the page cannot tell what the facts are about
or reach the object's actions.

**Check in code.** Find each page with a `position: sticky` side column. A page whose title and
main actions have no sticky counterpart is a finding. A sticky bar placed in the flow, so it
pushes content down when it shows, is a finding. A hidden bar whose controls stay in the
accessibility tree (two More buttons, two status chips) is a finding.

**Check in the browser.** Scroll a long page to the middle and the bottom. Read the bar's top
and the side column's top: more than 1px apart is a finding. Read the top of the content under
the bar before and after it shows: any change is a finding. Press the bar's title and its
menu; check focus stays without a page jump. At phone widths, check the bar sits under the app
header and keeps the key, the status and the menu.

**Fix.** Draw the bar as a zero-height sticky row with the bar absolutely positioned in it, so
it takes no space. Show it from an IntersectionObserver on the title. While hidden, render it
empty or `inert` with `visibility: hidden`.

### floating-control-stays-put

**Rule.** A floating control, such as a chat bubble or a floating action button, sits at its
corner of the visible area (the page, or the pane that holds it) whatever the content's height. If
people can move it, it stays inside that area, keeps its place, and has a way to move it without a
drag.

**Why.** A bubble built with `position: sticky` after the content pins itself only while the
content overflows. On a short page it sits right under the last section, in the middle of the
screen, and reads as part of that section.

**Check in code.** Find each floating control. A `position: sticky` element with `bottom` that comes
after the content in the flow, with nothing that makes its container at least as tall as the
visible area, is a finding. For a movable control, look for: a clamp to the area on drop and on
resize, a click that still opens it when there was no move, a stored place wrapped in try/catch,
and a keyboard or single-pointer way to move it (WCAG 2.5.7).

**Check in the browser.** Open the screen with short content and with long content, at desktop and
phone widths. Measure the control's distance from the area's bottom and end edges. The distance
must be the same in both cases. For a movable control, drag it to each corner, reload, and resize
the window; it must stay inside the area each time.

**Fix.** Position the control against the visible area (`position: fixed` to the viewport, or
`absolute` in a wrapper as tall as the scroll area), not after the content. Keep the bottom padding
that lets the last controls scroll clear of it.

### clear-scroll-areas

**Rule.** When the user picks another item in a list, the detail pane scrolls to its top, and the
list keeps its own scroll offset ([`scroll-survives-redraw`](#scroll-survives-redraw)). An embedded read-only editor, code view or graph passes the
mouse wheel to the page, or passes it at its scroll limit. A list short enough to show in full
shows in full. Nested scroll areas do not scroll the same way. A fade at the end of a scroll area
does not cover the last item when the area is scrolled to the end. Nor does a sticky
header or foot inside the area, such as an account block at the bottom of a sidebar. In a feed that grows (chat,
logs), new content scrolls the view only when the reader is already at the bottom, and the
user's own new message scrolls into view. While a drawer or modal is open, the page under it does
not scroll.

A side pane, such as a detail pane beside a list, is a flex column with a fixed height. Its
header and footer are static, flush with the pane's edges, and its body is the only scroll
container (`flex: 1; min-height: 0; overflow: auto`). The pane is no taller than the viewport
minus the fixed bars above it, and it stays in view while the page scrolls: it sticks below
those bars, or the page frame does not scroll. The main content alone sets how far the page
scrolls.

An area that scrolls one way does not trap the other axis. A vertical list, chat log or menu
uses `overscroll-behavior-y: contain`, never the two-axis `overscroll-behavior: contain`, and
clips or wraps its content so it has no sideways scroll. A horizontal swipe then reaches the
page and the browser's back and forward gesture.

A chat or activity pane with a composer fills the height left in its frame. Its messages scroll
inside it, the composer sits at the bottom of the frame, and a short thread sits next to the
composer, not above a block of empty space.

When the page is too narrow for the chat beside the content, the chat becomes a floating bubble
that opens over the page, with minimize and maximize, and not a tab. Parts of the content
(its comments, its history) stay on the main page in place; they do not move to tabs of their own.

**Why.** A detail pane that keeps the previous item's scroll opens in the middle. A read-only
editor that captures the wheel traps the reader. A feed that jumps to the bottom while the reader
reads an older message loses their place. A sticky header inside a pane that scrolls floats
with a gap above it, inside the pane's border, and content shows around it. A pane taller than
the viewport adds page height, so at the end of the list the page has scrolled the pane's
header out of view, with blank space under both columns.

**Check in code.** Look for a detail pane that does not reset `scrollTop` when the selected id
changes. Look for read-only Monaco or CodeMirror instances that consume the wheel, such as Monaco's
`alwaysConsumeMouseWheel`. Look for nested `overflow: auto` containers. Look for `overscroll-behavior: contain` (both axes) on a box that
scrolls one way, and for `overflow-y: auto` with content wider than the box. Look for a fade overlay
with no bottom padding on the list under it. Check that auto-scroll reads whether the reader is
at the bottom first. Look for `position: sticky` on a side pane's header where the pane itself
has `overflow: auto`. Look for a side pane with no `height` or `max-height` tied to the viewport
minus the header's height variable.

**Check in the browser.** Scroll the detail pane, pick another item, and read `scrollTop` of the
pane and of the list. Scroll the wheel over the read-only editor and check that the page moves.
Shrink the window to 600px high. Scroll each area to its end and run `elementFromPoint` at the
last item's center. Another element there is a finding. Scroll a feed up, add an
item, and read `scrollTop`. Send a message and check it is in view. Open a drawer, scroll over it
past its end, and read the page's `scrollY`. For each side pane, run `sidePane(paneSel, mainSel)`
with a short list and with a long one, at desktop width. It is a finding when:

- `headerGap` is not 0 at rest and after the scroll;
- `scrollers` names the pane, or more than one element, instead of its body alone;
- `height` is larger than `room`, or `headerInViewAtEnd` is false;
- `pageExtra` is larger than the page's bottom padding.

**Fix.** Reset scroll on selection change. Turn off wheel capture in read-only mode. Pad the end
of a faded list by the fade's height, and a list under a sticky foot by the foot's height. Auto-scroll only from the bottom. Lay out a side pane as a
flex column with a static header and footer and a body that scrolls, cap its height at the
viewport minus the top bars (`height: calc(100dvh - var(--header-height))`), and stick it below
those bars (`position: sticky; top: var(--header-height); align-self: start`).

**Not a finding.** A sticky header of the page or of a list in the main content, where
[`sticky-meets-edge`](#sticky-meets-edge) applies. In a short window, a pane's header and footer
still leave the body at least a few rows of content at 600px high.

### scroll-survives-redraw

**Rule.** A list, panel or pane that scrolls on its own keeps its scroll position when the user
clicks a row, changes a field or saves, and the view redraws. The row or field the user acted on
stays in view. Related: [`clear-scroll-areas`](#clear-scroll-areas) for a detail pane that
scrolls to its top when a new item opens, and [`refresh-in-place`](#refresh-in-place) for new
data from a server.

**Why.** A user scrolls down a long list and clicks a row, or edits a weight. The view redraws
and the container jumps back to the top. The user loses their place, and the row they clicked is
out of view, so they cannot see the result of the click.

**Check in code.** Find each handler that runs on a click, an input or a save in a region with a
scroll container, and read what it redraws:

- `innerHTML`, `replaceChildren` or a template render on the container's parent or an ancestor.
  This makes a new container node at `scrollTop` 0.
- A `key` on the list or panel that changes with the selection or the data, or a parent that
  unmounts and mounts it again (a conditional render, a loading branch, a route-level remount).
- A list that shrinks to empty or to a skeleton while it loads, then refills. The browser clamps
  `scrollTop` to 0 when the content gets short.

`innerHTML` on the container's own children keeps the position in Chrome while the content keeps
its height, so read which node the render replaces. A finding is a redraw that replaces the
container, or empties it, with no code that saves each container's `scrollTop` before and sets it
again after.

**Check in the browser.** For each surface with a scroll container:

1. Run `scrollPlaces("before", regionSel, "middle")` to scroll each container to the middle of its
   range and save it.
2. With the browser tool, click a row in the container, away from its controls. Run
   `scrollPlaces("after", regionSel)` and `scrollKept("before", "after", rowSel)`.
3. Do the same for a change to a field in a row (type, then press Tab), and for each save control
   in the region.

A container with `reset: true`, or a `targetInView` of false, is a finding. Run it at desktop and
phone widths: a panel that scrolls at one width can fit at the other.

**Fix.** Update the changed rows in place: toggle a class, set a value, or patch one row, and keep
the container node. Keep the list's `key` stable across a selection change. Where the region has
to redraw, save each container's `scrollTop` before the render and set it again after, keyed by
the container's id. Keep the old rows on screen while new data loads, instead of an empty or
skeleton list.

**Not a finding.** A navigation to another page or item, which [`clear-scroll-areas`](#clear-scroll-areas)
and [`navigation-keeps-place`](#navigation-keeps-place) cover. A "Back to top" control, or a filter or
sort change that puts a new set of rows at the top.

### mobile-layout

**Rule.** At phone width the nav collapses into a menu, a wide table becomes cards or a stacked
list, two-column panels become one column, and page padding shrinks so the content gets the
space. Header controls fold into icons or a menu of navigation and actions before the product name
gets cut off; per-person settings go to the settings page
([`one-entry-point`](#one-entry-point)).
A segmented switcher keeps its content width. On touch devices, keyboard shortcut hints do not
show, and a drag starts only after a long press, so a swipe scrolls the page.

**Why.** A desktop layout shrunk to 375px leaves tiny text, sideways scroll and no room for the
content.

**Check in code.** Look for a media query or container query for the nav, tables and multi-column
layouts.

**Check in the browser.** Load each changed surface at 375px with touch emulation. Run
`overflowing` and `smallTargets`. Check that the product name in the header is not clipped
(`scrollWidth <= clientWidth`) and that no `kbd` hint is visible. Check that each segmented
switcher is narrower than its container. Swipe over a draggable list and check that the page
scrolls. Take a screenshot.

**Fix.** Add the phone layout for each part that fails.

### tablet-layout

**Rule.** Between the phone and the desktop layouts (about 600 to 1300px, with the sidebar open),
each column of a multi-column layout keeps the width its content needs. A list row shows its whole
title in one or two lines, and a card shows its text. When a column gets narrower than that, the
columns stack. A block that is left-aligned at this width starts at the page's left edge, as the
blocks above and below it do.

**Why.** A desktop split into two columns still fits next to the sidebar at 1024px, but each column
is about 300px wide. A row's status column then takes half of it, and a title shows two words with
an ellipsis. A block that keeps its centred desktop box after its text turns left-aligned starts
at a different x from the list under it.

**Check in code.** Look for a two- or three-column grid that collapses only at the phone
breakpoint, under a sidebar that takes 200 to 300px. For each one, work out the column width at
the narrowest viewport that still shows the columns. Look for a block with a `max-width` and
`margin: auto` whose `text-align` turns left at a smaller breakpoint.

**Check in the browser.** Load each changed surface at 768, 820, 1024 and 1180px, and at the
narrowest width that shows each multi-column layout. Measure each column's width and its rows'
clipped text (`scrollWidth > clientWidth`, or a line clamp in use on a title). Run
`startEdges(sel)` on the page's blocks. A title cut to a few words, or a `dx` past 2px between
blocks on one left edge, is a finding.

**Fix.** Stack the columns until each column is wide enough for its rows, with a breakpoint or a
container query on the column's parent. Remove the centred `max-width` box at the width where the
block turns left-aligned.

### wide-layout

**Rule.** At wide widths (1440, 1920 and 2560px), the page frame can grow, but a form, a
settings card or a column of body text keeps a maximum width of about 1040px. A control on a
settings row sits within about 600px of its label. Body text wraps at about 90 characters per
line or fewer. A toast, banner or other transient feedback shows near the content column or the
action that caused it, not in a page corner more than about 600px from the content's edge.

**Why.** A form stretched to 1600px puts its "Turn on" 1700px from the label it controls, and
the eye loses the row. Long lines of text are slow to read. A toast in the far corner of a wide
screen goes unseen.

**Check in code.** Look for forms, settings sections and text columns with no `max-width`
inside a page frame that grows with the viewport. Look for rows that push the control to the far
end with `justify-content: space-between` or `margin-left: auto` and no width cap on the row.
Look for a toast container fixed to a page corner with no cap at wide widths.

**Check in the browser.** Load each changed surface at 1440, 1920 and 2560px. Run
`wideBlocks()` for forms, cards and text columns wider than 1040px. Run `rowSpread(sel)` on the
settings rows, and `lineChars(sel)` on body text. Trigger a toast and measure the distance from
its box to the content column's edge.

**Fix.** Cap the form or text column with `max-width` and keep the frame as it is. Put a row's
control next to its label, or cap the row. Place toasts at the top or bottom center of the
content column, or next to the action.

**Not a finding.** These surfaces need the width, and the caps do not apply: a data table, a
dashboard or chart grid, a code or diff view, an editor, a canvas, a board, a map, and a multi-pane
tool. `wideBlocks()` matches a page `section` and every `p`, so read each match: a section that holds
a table or a grid of cards is not a finding. A toast placed at the content column must still keep
clear of the primary action (`layer-order`).

### targets-and-shift

**Rule.** The floor: at any width, the hit area of every pointer target is at least 24x24 CSS px,
or a 24px circle on its center reaches no other target (WCAG 2.2 AA, 2.5.8 Target Size
(Minimum)). The whole editable element is the click target, not only a small icon in it. A list item or card
that opens one page is a click target as a whole, and has no extra button ("Open", "Reply",
"View") that only opens that same page. A different action on the item stays its own button.
A quick action on a row (File, Don't file, Accept) belongs there only when a person can decide
from the row alone. When the decision needs what the detail page shows (a draft to check, a
proposal to read), the row has no action button, and the action lives on the detail page.
Content that loads late (images, async data, fonts, banners) does not move content already on
screen. An item stays where it first rendered. The page's cumulative layout shift stays under 0.1.

The phone default: the main touch controls get a hit area of about 44px. These are primary and
secondary buttons, menu items, nav rows, a notification bell, pickers and segmented controls. In a
dense row, row actions, chips, inline links and icon buttons inside text may sit between 24px and
44px, when the spacing keeps neighbors apart.

A touch target grows the hit area, not the drawn box. On a phone a control keeps its compact
drawn height (its border, fill or shadow), and an invisible hit area around it brings it to 44px.
A read-only label, such as a size or status pill, gets no touch target. Hit areas of neighboring
controls do not overlap.

**Why.** Small targets cause missed clicks and wrong clicks. Shifting content makes users click
the wrong thing and lose their place while they read. A drawn box grown to 44px with `min-height`
and padding breaks the spacing system on phones: controls, pills and labels on one row get
different heights, text floats in tall boxes, and the page gets longer. A read-only label drawn at
44px looks like a button. Overlapping hit areas send a tap to the wrong control.

**Check in code.** Flag icon buttons with no padding or a size under 24px and no hit area that brings them to 24px. Flag a list item whose only link is a
button that goes where the item's title goes. Flag images without
`width` and `height` or `aspect-ratio`. Flag async regions that render nothing while loading and
then a full block, with no skeleton or reserved height. Flag a banner that renders in one place
while loading and in another after. In each phone media query, flag a `min-height` or a vertical
padding that grows a control's drawn box to 44px, and any touch-target size on a non-interactive
element (a pill, a tag, a status label).

**Check in the browser.** Run `smallTargets` at each width the app supports (for example 375,
768 and 1440). Reload, paste `scripts/measure.js` at once, wait for the data, and read `layoutShift()`.
Report the total and the elements it names as sources.

Run `touchTargets(sel)` on the controls and labels of each changed row, at each width and at
phone width (390px). Each entry gives `drawn` (the box with a border, fill or shadow), `need` (the
height its content takes), `hit` (its own box plus an absolutely positioned `::before` or
`::after`), and the flags `main`, `under24` and `under44main`. Then:

- Each entry in the `under24` list is a finding at any width. This is the floor, and
  `touchTargets` decides it: `smallTargets` lists every control under 24px, including ones that
  the spacing exception lets pass.
- At phone width, each entry in the `under44main` list is a finding, unless it sits in a dense
  row (row actions, chips, inline links, icon buttons inside text) and clears the floor. Pass the
  repo's main controls as `main` when the default selector names too many or too few.
- A control whose `drawn.height` at phone width is 44px or more and about 8px or more above its
  `drawn.height` at desktop width is a finding: the drawn box grew for touch. A control drawn at
  one height at every width, such as a 48px button from the design system, is not. Form fields
  (`need: null`) are left out of this check.
- An entry with `interactive: false` and a `drawn.height` or `hit.height` of 44px or more is a
  finding.
- Each pair in `overlaps` is a finding.

**Fix.** Bring each target's hit area to 24px, or space it 24px from its neighbors. On phones, keep the control's drawn height and add the hit
area with a transparent `::after` on the positioned control (`position: absolute; inset: -8px 0`),
sized so the hit area reaches 44px and stops before the neighbor's. In a stacked list, such as nav
rows or menu items, give each row a 44px box at every width, with its fill on that box, or keep
compact rows and split the gap between neighbors so their hit areas meet without overlapping.
Remove touch-target sizing
from read-only labels. Reserve space for late content with fixed dimensions, an
`aspect-ratio` or a skeleton of the final size.

## Controls and icons

### icon-matches-action

**Rule.** An icon promises an action, and the control does that action. A toggle icon (eye,
star, pin, bell) toggles state in place and has `aria-pressed`. A control that goes to another
page is a link (`<a href>`) and uses an arrow or chevron, or no icon. An icon that points a
direction (previous, next) points the right way. A button that opens a panel closes it on a
second click. One action has one icon across the app, one icon has one meaning, and all icons
come from one icon set. Two controls side by side never share an icon for two meanings, such as an
eye for "who can see this" next to an eye for "view as another role". An external-link mark (an
arrow out of a box, or `↗`) promises a new tab. It appears only on a link that opens a new tab,
usually a link to another origin. A link that opens in the same tab, such as a link to another
page of the app, carries no external-link mark.

**Why.** An eye next to a name reads as "show or hide this item". If a click opens another page,
the user loses their place and stops trusting the other icons. Two controls with the same icon
read as one control twice, so a person cannot tell which one changes what. A user who sees an
external-link mark expects the current page to stay open in its tab. When the link replaces the
page, the user loses the page they wanted to come back to, and stops trusting the mark on the
links that do open a new tab.

**Check in code.** For each icon button in the diff, compare the icon name with the handler. A
handler that calls `navigate`, `router.push` or sets `location` behind a toggle icon fails. A
toggle without `aria-pressed` fails. Navigation done in a `<button onClick>` and not in an
`<a href>` fails, because it loses middle-click and "open in new tab". List the icon imports in
the changed files: more than one icon package fails, and so does one action with two icon names,
or one icon name on two controls with different meanings in one region. Search the diff for the
repo's external-link icon (names such as `ExternalLink`, `OpenInNew`, `Launch`, `ArrowUpRight`)
and for a `↗` or `⧉` in link text or CSS `content`. Each one must sit in a link with
`target="_blank"`. A mark on a router `Link`, on an `<a>` with no `target`, or on a link built
from an in-app path fails. Also check a shared link component that adds the mark: it must add it
from the same condition that sets `target="_blank"`, not from a prop that the caller can set on
its own.

**Check in the browser.** Click the control. Check whether the URL changes or a state flips in
place. Read `aria-pressed` before and after a toggle. Click a panel's open button twice and check
that the panel closes. Run `linkMarks(sel)` on each surface the change touches. An entry with
`finding: true` is a finding. Then click that link and check that the page changes in the same
tab. The helper finds a mark by its name, so an icon set that draws unnamed paths gives no match:
there, the check in code is the one to rely on.

**Fix.** Use a link with a chevron for navigation, or make the toggle a real toggle with
`aria-pressed` and an accessible name that says what it toggles. For an in-app link with an
external-link mark, remove the mark. When the link must open a new tab, set `target="_blank"` and
follow [`references-link-out`](#references-link-out) for `rel` and the accessible name.

**Not a finding.** A chevron or arrow that points right on an in-app link, which promises "go
there" and not a new tab.

### no-decorative-icons

**Rule.** An icon adds meaning. A text link or button whose label is clear needs no icon. A type
icon is not repeated on every row when a filter or header already shows the type.

**Why.** Repeated and decorative icons add noise, and they make the meaningful icons harder to
find.

**Check in code.** List the icons the diff adds. For each, ask what the reader learns from it that
the label next to it does not say.

**Check in the browser.** Count the icons per row in a list. Check whether one value repeats on
every row.

**Fix.** Remove the icon, or move one copy to the filter or header.

**Not a finding.** Icons in a nav, a sidebar or a toolbar that let the user find an item
by shape, where the repo puts an icon on each item of that kind.

### no-lone-icon-row

**Rule.** An icon-only control (a collapse button, a settings gear, a close or more button) sits on
the row of its nearest sibling control or text. It does not take a full-width row of its own, or a
column or strip of its own, such as a 44px strip left of a pane that holds only a "Show list" button.

Status badges and other trailing marks (a status pill, a priority, a count, a state icon) share a
row with the first content line: the title, or the first line of text when the card kind has no
title. A card does not reserve a header row that holds only marks. Its top padding matches its
bottom padding ([`no-cramped-controls`](#no-cramped-controls)).

**Why.** A lone icon on a wide row wastes the row and reads as a stray element. With no label and
no neighbor, the user cannot tell what it acts on. A header row with only two badges at its end
leaves a tall empty band above the card's first line. The card looks as if its title failed to
load, and the badges sit apart from the text they describe.

**Check in code.** Look for a flex or grid container, or a block, with one child that is an icon
button with no visible text. Look for a fix that moved a control to a new wrapper to hold its
position. Look for a card header row that renders the title and the badges, where the title is
optional: with no title, the row holds only the badges. Look for a card kind with no title that
still renders the header row.

**Check in the browser.** Run `loneIconRows(sel)` on each sidebar, toolbar, card and footer, in
each state of the surface (a sidebar open and collapsed, a list shown and hidden). Each match is a
finding. Also measure each narrow column or strip: one that holds a single icon button and nothing
else is a finding. Run `markOnlyRows(sel)` on each card and list row, for each card kind,
including a kind with no title. Each match is a finding: a row whose only children are badges or
marks, and whose marks fill under half its width. Pass the repo's badge class as `mark` when the
default selector does not match it. Compare the card's top and bottom padding: a difference above
2px is a finding.

**Fix.** Move the control onto the row of its nearest sibling control, such as the account row or
the section header. Put it at the row's end. For a list that hides, put the hide button at the end of
the list's heading row, and the show button at the start of the next region's header row, such as
before the open item's key. With no title, render the badges at the end of the first content
line's row, on that line's center, and drop the empty header row.

**Not a finding.** A collapsed rail, where every row holds one icon for a navigation item; a strip
that holds only its own expand button is not such a rail. A floating action button. A
close button in a dialog header with no title. A row of marks that is itself the content, such as
a list of tags or a legend.

### no-dead-controls

**Rule.** Each visible control does what it shows: a button has a handler that changes something
the user can see, a link has a target that exists, each menu item acts, and a command or nav item
lands on the page its label names. A control for a feature the current context does not support
(an upload button where uploads do not work, a kill switch for a flag that does not exist) is not
rendered. A dot or badge shows only for a real state, such as unread or new. Every screen has a
visible way out: back, close or a parent link. A control whose handler only sets a URL parameter
or opens another view works only where that view still reads the parameter: after a page is
redesigned, press each such control on the new page and check that it opens its view or sends
its request.

`disabled-says-why` covers a control that the user cannot use now but could later.

**Why.** A control that does nothing, or a toast as its only result, teaches the user that the
UI cannot be trusted. A dot with no meaning pulls attention to nothing. A screen with no exit
traps the user.

**Check in code.** For each button and menu item in the diff, find its handler and what it
changes. A no-op, a `TODO` or a toast with no other effect fails. For each link and nav command,
check that the route exists and renders the named page. Check the condition behind each badge and
dot. Check that controls for optional features read the feature's availability.

**Check in the browser.** Click each control on the surface and record what changed: URL, view,
state. A click with no visible change is a finding. Compare each landing page's heading with the
label that led there. On each screen, find the way back or out.

**Fix.** Wire the control, remove it, or hide it where its feature is not available. Add a back,
close or parent link to each screen.

### controls-follow-status

**Rule.** When an item's status changes, the callouts and controls that belong only to the earlier status go away or become read-only text. A closed item offers no transfer, triage or decline.

**Why.** A Re-triage, Decline or Transfer button on a closed item invites an action the status no longer allows, and the user doubts that the close worked.

**Check in code.** For each callout or control group, read the condition that renders it. A condition on a flag that is set once, such as a low-confidence mark, and not on the current status, is a finding.

**Check in the browser.** Move one item through each status with the page open. List the controls that stay after their status has ended.

**Fix.** Render the group from the current status. Keep one line of what the earlier status found, with no controls.

### context-scoped-actions

**Rule.** An action on a page about one entity names that entity and acts on it, not on the user's default or home entity. A link out of a multi-step flow returns to the step.

On a page that shows an entity and its child objects (a request and its design, plan or PR), the
page's header actions act on the entity only. Each child object's actions sit on that object's
card, next to its own state, and a child action that also changes the parent says so in its
confirm or toast.

**Why.** A dialog that names another team, or a link that opens another team's settings, sends a change to the wrong place, and the user does not notice the switch.

**Check in code.** For each handler and link on an entity page, find the id it reads. A read of a global "my team" or "current user's default" value, where the page holds its own entity id, is a finding.

**Check in the browser.** Open the page for an entity that is not the user's default. Click each link and open each dialog, and check that every name and destination is that entity.
Read the header's action row and name the object each action changes. An action that changes a
child object (accept a design, share a report), or a label that could mean either ("Decline…"),
is a finding.

**Fix.** Pass the page's entity id to the handler or link. Open a sub-task of a flow in a dialog or in place, with a way back.

### one-surface-per-action-kind

**Rule.** Actions of one kind open the same kind of surface. On one page, every action button that
asks for input or confirmation before it applies (assign, put on hold, link, close, decline,
transfer) opens a dialog, whether its button sits in a toolbar, a status bar or a More menu. A
popover holds a picker for a field (an assignee, a priority, a size) or a filter, where the value
applies at once. The same action opens the same surface from every place that offers it; the one
exception is a field's own picker in a properties panel.

Every floating surface of one kind (a menu, a popover or a dropdown panel opened from a control)
uses one surface component or one set of styles. Its border, radius, shadow, background, padding
and theme decoration (corner accents, a top rule, a texture) match on every surface of that kind.
A sort menu and a filter popover from one toolbar look the same.

**Why.** When some actions open a popover beside their button and others a centred dialog, the
user cannot predict where the form appears or how it is dismissed, and the page looks assembled
from different products. Two menus from one toolbar with different corners or decoration read as
parts of two different apps, and the one without the theme's decoration looks unfinished.

**Check in code.** List the actions on the surface and what each one opens (the repo's popover and
dialog helpers). A mix of popovers and dialogs among actions that ask first is a finding, as is
one action that opens a popover from one button and a dialog from another. Then find each menu,
popover and dropdown panel the change adds or edits. Markup that draws its own floating box (a
positioned `div` with its own border, radius or shadow, or a copy of the surface's class names)
instead of the repo's shared menu or popover component is a finding. So is a local override of
the shared surface's border, radius, shadow, padding or decoration.

**Check in the browser.** Press each action button on the page and note the surface it opens. Two
actions that ask first and open different surfaces are a finding. Then open each menu, popover and
dropdown panel on the page in turn, and run `surfaceLook(sel)` on it while it is open. Compare the
entries of surfaces of one kind: a difference in `border`, `radius`, `shadow`, `background`,
`padding` or `deco` is a finding. Do this in each theme, because a theme often adds its decoration
through the shared component only.

**Fix.** Move the popover actions into the repo's dialog. Keep popovers for field pickers and
filters. Render every menu, popover and dropdown panel through the repo's shared surface
component, and remove local copies and overrides of its styles.

**Not a finding.** A surface of another kind, such as a dialog, a tooltip or a toast, that looks
different from a menu. A difference in width or height that comes from the content.

### no-single-item-menu

**Rule.** A "…" menu, overflow menu or dropdown holds two or more actions. A single action shows as
its own button in the toolbar or row, with an icon and a label or tooltip. A menu whose items
depend on state shows the lone remaining action as a button when only one applies.

**Why.** A menu with one item costs two presses and a hunt for an action that could have been one
press. It also hides what the control does: "…" says nothing until it opens.

**Check in code.** Find each menu trigger (`…`, `aria-haspopup="menu"`, a menu component) and count
the items it renders in each state, including items hidden by permission or status.

**Check in the browser.** Open every menu in each role and state. A menu with one item is a
finding.

**Fix.** Replace the trigger with the action's own button, for example a trash icon button with the
label "Delete this rule". Keep a confirm or Undo the action already has.

### one-highlighted-menu-item

**Rule.** A menu, listbox or command list highlights one item at a time. Pointer hover and
keyboard focus show one highlight on one item: when the pointer moves onto an item, that item
takes focus or becomes the active descendant. A focus ring shows only for keyboard focus
(`:focus-visible`), not after a pointer click, and the fill stays the main mark. Items have a gap
of at least 2px, or the fill is inset, so that two items in a state never touch. The highlight
fill differs from the menu surface in every theme. A selected option shows a check mark, not the
highlight fill.

**Why.** When hover and focus draw the same fill on two items, the menu shows two items that look
selected, and the person cannot tell which one Enter picks. A heavy ring on top of the fill makes
the focused item look pressed. Items with no gap merge into one block when two states sit next to
each other. A hover fill equal to the menu surface in one theme gives no feedback in that theme.

**Check in code.** In the menu's styles, compare the `:hover` rule with the `:focus`,
`:focus-visible`, `[data-highlighted]` and `[aria-selected]` rules. A pair of selectors that
each draw a fill, with no handler that moves focus on `pointermove` or `mouseenter`, is a finding. A menu
library that sets `data-highlighted` or `aria-activedescendant` on pointer move already handles
it, so style that attribute alone. A ring on `:focus` instead of `:focus-visible` is a finding.
Look for item fills on a list with no `gap`. Look up the hover fill token and the menu surface
token in each theme, and compare their values.

**Check in the browser.** Open the menu with the keyboard and press Down to focus the second item.
Move the pointer onto the fourth item. Run `menuHighlight(menuSel)`. More than one entry in `lit`
is a finding. Open the menu with a pointer click: an item with a `ring` is a finding
([`overlay-sizing`](#overlay-sizing)). Run `gaps(itemSel)`: 0px between two lit items is a finding
([`no-cramped-controls`](#no-cramped-controls)). Hover one item in each theme and scheme, and run
`menuHighlight` again. A hovered item that is not in `lit`, or that has a `ratio` under about 1.05,
is a finding.

**Fix.** Style the menu library's highlight state (`data-highlighted`, `aria-activedescendant`) as
the one look for hover and focus, or move focus to the item on `pointermove`. Draw the ring on
`:focus-visible` only, at 1 to 2px. Add `gap: 2px` to the list, or inset the fill. Give the
highlight a token with a value per theme that differs from the menu surface.

**Not a finding.** A selected option that shows its check mark while the highlight is on another
item: the check marks the value, and the fill marks the cursor.

### cta-lands-on-the-action

**Rule.** A call to action does what its label says in one press. It opens the dialog, focuses
the field or does the action. It never scrolls to, or moves focus to, another control that the
user must press next. Where one action shows in two places on one screen (a status band and an
activity item, a list row and its detail), each copy does the same thing in one press. A copy that
adds nothing is removed. After the press, the focused element and what the user needs next (the
questions they answer, the form they fill) are on screen.

**Why.** "Answer in Work" that scrolls to a band whose "Answer…" then moves to the composer costs
two presses and a search for the second control. It also teaches the user that labels lie about
what happens.

**Check in code.** Find handlers that only scroll or focus another control: `scrollIntoView` or
`focus()` on a button or link, not on a field or a dialog. Find two triggers for one action that
call different handlers.

**Check in the browser.** Press each call to action. Then read `document.activeElement`: a button
or link that starts the same action is a finding. Check that the focused element is inside the
viewport.

**Fix.** Call the action's own handler from every trigger, or remove the extra trigger. An action
that only leads to a control already in view is a duplicate
([`one-control-per-concept`](#one-control-per-concept)).

### one-control-per-concept

**Rule.** A screen has one control per concept, such as one entity type filter. The same kind of
input uses the same control across a form. Each action has one trigger, not a hover pencil plus a
click on the row, and not a hover button that does what a click on the row does. A row shows each
badge once. A page shows one breadcrumb. A pair of actions that shows on several surfaces keeps
one order. New pages reuse the design system's components and patterns.

Each kind of switch has one look, chosen by its job and its neighbours. Underline tabs (text
labels, a bar under the selected one, one line under the row) switch between views of one thing,
and they are the choice next to a row of buttons, where a pill switch would read as more buttons.
A segmented pill switch picks a filter or a small either-or choice.

An action that only leads to a control already in view is a duplicate too: a "Reply" button above
the open reply box, a "Read your ask" link next to the ask's text
([`cta-lands-on-the-action`](#cta-lands-on-the-action)). A button that opens a tool's home page
("Ask for a directory change" to the directory's home page) beside a sentence that already links the person or the
page that can fix it is a duplicate too: keep the specific link and drop the generic one. The actions in one group share
one style ladder: at most one primary, and the rest in one secondary style, not a link, an
outlined button and a plain-text button side by side.

**Why.** Two controls for one concept make the user wonder which one wins. A custom control next
to a design-system one looks unfinished.

**Check in code.** List the filters, toggles and inputs on the surface and group them by what they
set. More than one per concept fails. Flag local components that copy a design-system component.
Flag a row with a hover button and a row click handler that go to one place.

**Check in the browser.** Change one of two duplicate controls and check whether the other
follows. Count the breadcrumb elements on the page and the copies of each badge in a row. Compare
the order of a repeated action pair (Copy and Open, Save and Cancel) across surfaces.

**Fix.** Keep one control. Replace local copies with the shared component. Remove an action that
only points at a control in view, and give the rest of the group one style.

### one-selection-system

**Rule.** A control that switches a view or a mode is one of three kinds, drawn the same way
everywhere:

- A boxed control (a bordered or filled container) is a pill switch: the selected option sits on
  a pill.
- A tab row marks the selected tab with an underline and has no box around it.
- Tabs on a box's top edge open into the box: the selected tab takes the box's border and fill,
  and covers the line under the tab row.

**Why.** Mixed systems make the reader learn each control again. An underline inside a box, or a
folder tab that does not join its box, reads as a different control or a layout bug.

**Check in code.** List each segmented control, toggle group and tab list the diff adds or
changes. Check that each one uses the repo's shared component for its kind and not local CSS.

**Check in the browser.** For each such control, read the computed `border`, `background` and
`box-shadow` of the selected option and of its container. An underline (`border-bottom` or an
inset bottom shadow) on a selected option inside a bordered container fails. A selected folder
tab whose bottom edge does not overlap the box's top border fails.

**Fix.** Use the kind that matches the container: pill inside a box, underline in an open row,
joined tab on a box's edge.

### segments-show-their-edges

**Rule.** Each segment of a segmented control (a radio group, toggle group or pill switch drawn
as joined segments) shows its own boundary at rest. A divider between each pair of neighbors, an
outline on each segment, or a fill on each segment that differs from the control's background
draws it. A reader can count the options without a hover, with the selection on any position and
in every theme. The segments of one control all share one width, or all size to their labels with
the same padding. Labels never touch: each segment pads its label by at least 8px on each side, so
the text of two neighbors sits at least 16px apart.

By default, every segmented filter and status-tab strip sizes to its labels. This covers a
two-option "All / Unread" filter in a popover and a list page's status tabs above a full-width
list. With equal segments, each one is as wide as the widest label plus its padding. The strip
aligns to its container's start edge. It does not stretch to the container's width, or to line up
with the edge of a toolbar or of the list under it. One case spans the width: a segmented control
that is a form field, with the same width as the form column's fields above and below it. A
product theme or look that draws full-width strips on purpose may keep them, when it draws every
strip in that look full width.

**Why.** The selected pill marks only its own edges. With three or more options, two unselected
segments sit next to each other, and with no divider their labels read as one run of text: "Ask
each time  Always  Never" can be two options, three or five. A reader who hovers to find the
edges can find them only with a pointer, and a touch user cannot find them at all. A segment wider
or narrower than its siblings reads as more or less important, or as a separate control. A
two-option filter stretched across a popover or a panel puts its labels far apart, reads as a
banner or a header bar, and takes more attention than the content it filters.

**Check in code.** For each segmented control, toggle group and radio group drawn as segments,
read the styles of an unselected segment at rest. With three or more options, a segment with no
border, no fill that differs from the control's background, and no divider (a `border-left`, a
`::before` or `::after`, or a separator element) is a finding. A rule that hides the divider next
to the selected segment (`[aria-checked="true"] + *::before { opacity: 0 }`) is correct only when
each pair of unselected neighbors keeps its divider. Look up each border and fill token in each
theme: a token with the same value as the control's background in one theme draws no edge in that
theme. Check that all segments use one width rule: equal grid columns (`grid-auto-columns: 1fr`), or the same horizontal padding on each one and no fixed width on any. Read the horizontal
padding of each segment. Then read what sets the control's width: `width: 100%`, `display: flex`
(not `inline-flex`) as a block in a column, a grid cell or a flex column with the default
`align-items: stretch`, or `flex: 1` on the control. Each one stretches the control. A stretched
filter or status-tab strip is a finding in the app's default look, and in any look that also
draws content-sized strips. A form field at the form column's width is not.

**Check in the browser.** Run `segments(sel)` on each segmented control. Select each position in
turn (the first, each middle one and the last), move the pointer off the control, and run it
again. Do this in each theme and scheme. Then:

- `countable: false` at any selection position is a finding. The `boundaries` entry with
  `drawn: false` names the two segments that read as one.
- A `labelGap` under 16px is a finding.
- A `sizing` of `"mixed"` is a finding.
- Run `contentSlack(segSel)` on the segments. The segment with the widest label
  has the smallest `slack`, the blank space inside its padding. A smallest `slack` above about 4px
  is a finding, because every segment then holds blank space beyond its label and padding.
  Compare the control's width with its container's inner width (`insets(containerSel)`): a
  control that spans the container with stretched segments is the same finding. Check this at
  phone width too. In a look other than the default, report it only when another strip in that
  look sizes to its labels.

The helper counts a fill at a contrast ratio of 1.08 against the control's background, and a line
at 1.25. A value near those limits needs a look: take a screenshot with no pointer over the
control, and count the options in it.

**Fix.** Draw a 1px divider between neighbors in the control's border token, and hide it only on
the two sides of the selected segment. Or give each segment an outline or a fill. Give the token a
value per theme that differs from the control's background. For one width, set `display:
inline-grid; grid-auto-flow: column; grid-auto-columns: 1fr` on the control (`flex: 1 1 0` on an
`inline-flex` control sizes the segments to their labels, not to one width), or one horizontal padding token on every segment for label widths. Pad each label by at
least 8px on each side. To stop a stretch, set `display: inline-flex` on the control, or
`justify-self: start` in a grid and `align-self: flex-start` in a flex column, and remove
`width: 100%` and `flex: 1` from it.

**Not a finding.** A two-option control where the selected pill marks the one boundary, and the
labels sit 16px or more apart. An underline tab row or a row of separate buttons: they are not
joined segments, and [`no-cramped-controls`](#no-cramped-controls) covers the gaps between them.
Icon-only segments narrower than text segments in the same control, when all icon-only segments
share one width. A segmented control that is a form field, at the form column's width. Full-width
strips in a product theme or look that draws every strip full width, when that look is not the
app's default.

### control-on-first-line

**Rule.** In a row whose main text can span more than one line (a title with a description under
it, or a title that wraps), each leading mark and each trailing control sits on the main text's
first line. Leading marks are avatars, icons, team pictures, checkboxes, radios and switches.
Trailing controls are buttons, links and menu triggers. The vertical center of each one sits on
the first line's center, within 1px. It never sits on the center of the whole text block. A row
whose text is one line centers its items ([`aligned-edges`](#aligned-edges)), and both rules give
the same position there.

**Why.** A mark or control belongs to the row's title. In a list row, an avatar and a button
centered on a two-line title sit between the two lines, so the row's start and end no longer line
up with the words the reader scans first, and rows with one-line and two-line titles put their
avatars and buttons at different heights. In an option, the control belongs to the option's title. Centered on a two-line block, the box floats
between the title and the description, so it reads as a mark on neither line. In a list of options
with descriptions of different lengths, each box sits at a different height relative to its title,
and the column of boxes looks ragged. A reader scans titles and boxes together, so a box off the
title's line slows that scan.

**Check in code.** Find each option row that puts a control beside a label with a title and a
description, and each list row that puts an avatar, icon or button beside text that can wrap. A flex row with `align-items: center`, or a grid cell
with `align-self: center`, around such a label is a finding. So is `vertical-align: middle` on the
control. Check that the row uses `align-items: flex-start` (or `start`), and that each mark and
control has a top offset that puts its center on the first line: about
`(line-height - element height) / 2` of the title's line, which is negative for an element taller
than the line. A shared row, checkbox, radio or switch component with this layout puts the defect
on every screen that uses it.

**Check in the browser.** Run `firstLine(sel)` on the options of each group and on the rows of
each list, with the selector of one row. When the native input is hidden and a span draws the box,
pass that span's selector as `ctl`. For a trailing link, add `a[href]` to `ctl`. When the row holds
a meta line or a description you do not want counted as main text, the first line is still the
title's line, so `text` is needed only when other text sits above the title. An `off` above 1px on
any entry of `controls` is a finding. Use a title long enough to wrap, or a narrow width. Check at the phone width too, where a one-line
label wraps to two lines and a centered control moves off its first line. Check each state of the
control (checked, unchecked, disabled), because a state style can change its size or margin.

**Fix.** Set `align-items: flex-start` on the row. Give each mark and control a `margin-top` of
`(line-height - element height) / 2` of the title's line, from the line-height token, so its
center sits on the first line. A negative `margin-top` for a mark taller than the line stays
within the row's top padding, so the mark does not reach the row above. Alternatively, wrap each one in a box with the title's line-height
and center it inside that box. Fix it in the shared component when the
defect comes from one.

**Not a finding.** A row whose text is always one line, where centering on the text and on its
first line give the same result. A large option card whose control sits in the card's top corner by
design, apart from the text.

### control-fits-the-data

**Rule.** A form input matches the kind of value it takes:

- A choice among a few options (about four or fewer) shows them all, as a segmented control,
  radio cards or radio buttons. In a dialog's form, a plain value with three or more options is a
  dropdown ([`dialog-forms-wide-and-short`](#dialog-forms-wide-and-short)).
- A choice from a longer list is the product's dropdown or combobox, with type-ahead when the
  list is long. A native `<select>` is used only where the repo's design system uses one.
- A value that has known options but also accepts others is a combobox that accepts free text.
- A field that takes several values accepts several, and wraps its chips inside its width.
- A pick of several items from a large set, where the app suggests some, shows the suggested
  items already selected, each one removable, and a combobox that searches the rest of the set
  to add more. A switch per item fits only a short list that holds every option.
- Long text gets a textarea. Code, JSON and queries get a monospace editor.
- A value the app can derive is filled in for the user.

An open combobox shows the full list with the current value marked, not only the current value.
Clicking the field itself opens and closes it. An option whose name is not clear has a short
description under it.

**Why.** A free-text field for a value from a known list invites typos. A dropdown for two
options hides a choice that fits on screen. A native select ignores the app's theme and search.

**Check in code.** For each field in the changed forms, compare the control with the field's
type and its option source. Search for `<select` in the changed files. Look for text inputs bound
to enums or to values that a list endpoint returns. Check the combobox's filter on open.

**Check in the browser.** Open each combobox that has a value and count the options shown. Click
the field twice and check that the list opens and closes. Add several values to a multi-value
field and check that it wraps, not scrolls.

**Fix.** Swap the control for the one that fits the value, from the repo's component library.

### select-shows-value-only

**Rule.** A select or combobox shows the chosen value only when it is closed, such as
"Approver". The description of each option ("also reviews and decides") shows in the open menu
only, as a second line under the option's name.

**Why.** A closed value that carries its description repeats the same sentence in every row of a
list. That text widens each control and pushes the row's other content. A reader who already
knows the roles reads the description again on each row.

**Check in code.** Look for option labels that join a name and an explanation with a separator
(" · ", " - ", " – ", " — " or ": "). Look for a native `<select>`, which cannot show a second line
in its menu and so puts the description in the label.

**Check in the browser.** Run `describedOptions()`. For each match, read the closed value and the
open menu. A closed value that holds a description is a finding.

**Fix.** Use the repo's combobox with an option description slot. Show the name in the closed
control, and the name with its description in the menu.

**Not a finding.** A separator that is part of the value, such as a range ("Mon – Fri"), a path
("Payments / Risk") or a name with a code ("PT-1057 · Checkout"). A compact pill that shows a
short label and its menu shows the full one (`labels-name-the-action`).

### inline-choice-in-popover

**Rule.** A choice inside a sentence, such as "It reads as **a question**", shows only the
current value. The value is a button that opens a popover. The popover holds a selector made for
the subject: a list of options with a short description each, a date picker for a date, a people
picker for a person. When the user picks a value, the sentence shows the new value and holds no
space for the other options.

**Why.** Options shown inline turn one sentence into a form, and the reader must find the
sentence among the options. When the unchosen options hide but keep their space, a blank gap
stays inside the sentence. The gap reads as missing text, and it can push the line onto a second
row. When the unchosen options are removed, the rest of the sentence jumps.

**Check in code.** Look for a sentence that renders each option of a choice as an inline
element, then marks one as current. Look for the unchosen options hidden with
`visibility: hidden` or `opacity: 0`, or for a slot with a fixed width or `min-width` sized to
the longest option.

**Check in the browser.** Run `snapshot(sel, "before")` and `inlineGaps(sel)` on the sentence.
Change the choice, then run `snapshot(sel, "after")`, `inlineGaps(sel)` and
`moved("before", "after")`. A `hidden` entry, a gap between two words, or a sentence whose
height changed is a finding.

**Fix.** Render the current value as a button with `aria-haspopup`, and open the repo's popover
with a selector for the subject. Remove the inline options. Do not hide them.

**Not a finding.** The value's own width changes when its text changes, and the words after it
move along the line. A segmented control or a radio group that sits on its own row, outside a
sentence.

### hover-also-focus-touch

**Rule.** A control that appears on hover also appears on keyboard focus (`:focus-visible` or
`:focus-within` on its row). On touch devices it is always visible.

Hover-only is for a secondary action on a dense list. The main controls of an editor, the ones a
person uses to change the thing on screen (edit, reorder, delete a rule, a step or a field), are
always visible, in a quiet row that covers no text. A person should see what they can do without
moving the pointer over each item.

**Why.** Keyboard users cannot hover, and touch screens have no hover. Without these cases, the
control cannot be reached.

**Check in code.** For each `:hover` rule that changes `opacity`, `visibility` or `display`,
check for a matching `:focus-within` or `:focus-visible` rule and a
`@media (hover: none)` rule.

```css
.row .action { opacity: 0; }
.row:hover .action,
.row:focus-within .action { opacity: 1; }
@media (hover: none) {
  .row .action { opacity: 1; }
}
```

**Check in the browser.** Tab to the control and read its computed `opacity` and `visibility`.
Emulate a touch device (mobile viewport with touch) and read them again.
In an editor, read each item's controls at rest, with no hover and no focus. An edit, reorder or
delete control with `opacity: 0` at rest is a finding.

**Fix.** Add the focus and `hover: none` rules.

### shortcuts-leave-browser-keys

**Rule.** An app shortcut uses a key combination that the browser and the OS leave free. A
handler compares the full set of modifiers (⌘ or Ctrl, Shift, Alt) with the binding, so ⌘B does
not also match ⌘⇧B. A single-key shortcut, such as `/` or J and K, does nothing while focus is in
a text field, and the user can turn single-key shortcuts off.

**Why.** Users rely on the browser's shortcuts in every tab: ⌘⇧B shows the bookmarks bar, ⌘L
goes to the address bar, ⌘D bookmarks the page, and in Firefox ⌘B opens the bookmarks
sidebar. An app that cancels one of them breaks a habit
the user had before they opened the app, and they cannot tell why the key stopped working. A
single-key shortcut fires while the user types, and speech input sends letter keys too
([WCAG 2.1.4](https://www.w3.org/WAI/WCAG21/Understanding/character-key-shortcuts.html)).

**Check in code.** Find each `keydown` and `keyup` handler and each shortcut library binding.
A finding is one of these:

- A test of `metaKey || ctrlKey` and a key that does not also test `shiftKey` and `altKey`.
- A binding on a combination that the browser or the OS uses: ⌘ or Ctrl with B, D, F, G, H, L,
  N, O, P, R, S, T, W, Q, 0, = or -, and ⌘⇧ or Ctrl Shift with B, D, I, J, N, P, T, W or C.
- A single-key binding with no check of the event target for `input`, `textarea`, `select` or
  `[contenteditable]`, or with no setting to turn it off.

**Check in the browser.** With focus on the page body, run `shortcutTakeovers()`. Focus a text
field and run `shortcutTakeovers(["/", "j", "k"])` with the app's single-key shortcuts. Reload the
page after each run, because each handler that fires also does its action. A listed combination
is a finding.

**Fix.** Pick a free combination, or offer the action through a menu or a command palette with
no shortcut. Compare all modifiers in the handler:

```js
if (e.key === "b" && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) { … }
```

Skip single-key shortcuts when `e.target.closest("input, textarea, select, [contenteditable]")`
matches.

**Not a finding.** A text editor's formatting keys (⌘B bold, ⌘I italic, ⌘U underline) while
focus is inside the editor. Escape that closes the app's own overlay.

### no-native-dialogs

**Rule.** The UI does not call `window.alert`, `window.confirm` or `window.prompt`. It asks in an
in-app dialog. The dialog's primary button names the action ("Start 3 reviews", "Delete
branch"), not "OK".

**Why.** Native dialogs block the page, ignore the app's theme and focus handling, cannot be
styled or tested well, and some embedded browsers suppress them. "OK" does not tell the user what
they agree to.

**Check in code.** Search the changed files:

```bash
grep -rnE '\b(window\.)?(alert|confirm|prompt)\s*\(' <changed files>
```

Ignore method calls on other objects (`session.prompt(...)`), comments and strings. Check each
dialog's primary button label.

**Check in the browser.** Trigger each destructive or confirming action. A native dialog shows
as a `dialog` event in the browser tool. Check that the in-app dialog traps focus, closes on
Escape and returns focus to the trigger.

**Fix.** Use the repo's dialog component. Name the primary button with the verb and the object.

## Content and forms

### no-empty-blocks

**Rule.** An element that draws a box (a border, a background, padding or a divider) has visible
content: text, an image, an icon or a control. A card header, a section heading row, a list row
or a toolbar with nothing in it is not rendered.

**Why.** An empty header reads as a row that failed to load, and its divider makes the box look
as if it holds a blank first item. It also pushes the real content down. These blocks come from
a component that always renders its header slot, or a heading whose text the caller left empty.

**Check in code.** Find components that render a header, title or toolbar slot unconditionally
(`<div class="card-head">{title}</div>`, `<CardHeader>{props.title}</CardHeader>`), and callers
that pass no title, an empty string or `null`. Check that the slot and its divider render only
when they have content.

**Check in the browser.** On each page and state, list the elements in the main area that have a
border, a non-transparent background, a box shadow or vertical padding of at least 8px, a height
of at least 8px, and no visible descendant with text, an image, an SVG or a form control:

```js
[...document.querySelectorAll("main *")].filter((el) => {
  const cs = getComputedStyle(el), r = el.getBoundingClientRect();
  if (r.height < 8 || cs.display === "none" || cs.visibility === "hidden") return false;
  const boxed = cs.borderTopWidth !== "0px" || cs.borderBottomWidth !== "0px"
    || (cs.backgroundColor !== "rgba(0, 0, 0, 0)" && cs.backgroundColor !== "transparent")
    || cs.boxShadow !== "none" || parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom) >= 8;
  const content = el.innerText.trim() || el.querySelector("img, svg, input, button, select, textarea, video, canvas");
  return boxed && !content;
});
```

Each match is a finding: report the element, its size and the box it sits in. Run it after a load,
an empty state and an error state, because a header often empties only in one of them.

**Fix.** Render the header slot only when it has content, or give the box a real heading. Drop the
divider that went with the empty block.

**Not a finding.** A spacer with no border, background or padding; a progress bar, a meter or a
skeleton block, which draws a box on purpose; and a decorative divider between two filled rows.

### no-empty-filler

**Rule.** A stat or a sentence shows only when its value can change what the reader does next. A
section whose rows are all zero or empty is hidden. A count with no data does not get a sentence
of its own. Helper copy does not explain the rule a second time.


A banner that only points at a card further down the page ("An agent drafted a fix for you to
review · Go to the fix") is filler too. Put what it says, and its main action, in the card's own
header. A problem with the card (a failed check) shows in that header with its next step, and
the card's status badge agrees with it: a PR with a failed required check does not say "Ready
for review".

**Why.** "You dismissed none of the last 4 findings" uses two lines to say nothing. Filler pushes
the useful content down and teaches the reader to skip the area.

**Check in code.** Find text built from a count or a list. Check what renders when the count is 0
or the list is empty. A template like `` `You dismissed ${n === 0 ? "none" : n} of …` `` with no
guard fails. Check sections that render a list of stats for an all-zero guard.

**Check in the browser.** Load the surface with empty or zero data (a fixture, a new account, a
filter that matches nothing). Read the text of the surface. Report each line that states a zero or
an absence the reader cannot act on.

**Orphan separators.** A separator (` · `, ` - `, ` | `, ` / `) shows only between two values.
When one value is empty, the separator goes too. In code, look for a template that joins optional
values with a literal separator, such as `` `${a} · ${b}` ``, instead of filtering the empty ones
and joining the rest. In the browser, run `orphanSeparators()` with the data empty and full.

**A past state repeated in the header.** A disclosure or second progress bar for an earlier round
of the same item (a reopened ticket's "Done 28 Nov" with its own steps) is filler: the current
state and one label ("Reopened 3 Dec · done before on 28 Nov") say it, and the earlier round's steps
belong in the item's history. A progress bar for a finished round never draws its steps empty. In
the browser, open an item that was reopened, and check that the header shows one bar.

**Read-only content from another owner.** A list the reader can neither change nor act on, such
as platform-wide settings shown to every team, collapses to one line that says it exists and what
it does, with a link only for the people who can edit it. In the browser, find each read-only
section and ask what the reader would do with it; if nothing, it is a finding.

**Fix.** Return `null` for the zero case, or merge the zero case into a short empty state that
says what to do next.

**Not a finding.** A separator that is part of the
value itself: a range ("10 - 20"), a path ("a / b"), a date or a code sample. Read each
`orphanSeparators()` match before you report it.

### lists-say-where-items-come-from

**Rule.** A list of settings or rules that people do not add on that page says where each item
comes from (the action, the place and the person) and how to add one. Each item names its source,
with a link to it. An empty list says how the first item gets there.

**Why.** A list like "Services you said aren't yours" with no add control reads as configured
somewhere the reader cannot find. They cannot check an item or add the next one.

**Check in code.** For each list without an add control on the page, look for copy that names the
action that adds an item, and for a per-item link to its source.

**Check in the browser.** Read the list's heading, description and one item. If you cannot say
from them how an item got there, it is a finding. Load the list empty and read its empty state.

**Fix.** Name the action and where it is ("added with Not our service… on an ask"), link each
item to its source, and give the empty list one line that says how to add the first item.

### edits-as-one-diff

**Rule.** When the app proposes several edits to one text that people own (rules, a config, a
template), show them as one diff of that text, opened from one control in the text's own editor.
Each edit gets at most one control to drop it, and the whole proposal gets one decision (add to
the draft, or not now). The text's existing save and approval flow takes it from there.

**Why.** A card per edit, each with its own Accept, Edit and Decline, multiplies the buttons by the
number of edits and puts the edits away from the text they change. People then judge each edit
without seeing the result, and the page reads as crowded.

**Check in code.** Look for a list that renders one action group (accept, edit, decline) per
proposed change to the same document, on a page apart from that document's editor.

**Check in the browser.** Count the buttons that the proposals add to the page. More than one per
edit plus two for the whole proposal is a finding. Check that the reviewer can see the edited text
as a whole before deciding.

**Fix.** Move the proposals into the editor behind one trigger with a count. Show a text diff
(added, removed, unchanged collapsed), one remove control per edit, and one primary action that
puts the rest into the draft.

### action-rows-lead-with-ask

**Rule.** In a list of items, a row that waits on the user leads with one line that names who
asks and what they ask for, such as "Partner Platform needs your answer" or "Ana Ruiz asked you
to review the design". The item's title comes after it. A row that needs nothing from the user
keeps its title first. A group named for the user's action ("Needs you", "To review") holds only
items that wait on the user; an optional nudge ("ask for an update", "rate it") does not put an
item there. Two pages that list the same kind of item group them by the same states, in the
same order, with the same main filter and the same row component.

**Why.** A user opens a "needs you" list to learn what to do next. A row that starts with the
item's title makes them read the status line to find the ask, and a group that mixes real asks
with optional ones teaches them to ignore it. Two lists of the same items with different
groupings and filters make the user learn each page again.

**Check in code.** Find each list that groups items by state. For the action group, check the
row template: the first line names the asker and the action. List the states that the code puts
in the action group, and check that each one blocks work until the user acts. Compare the group
order, the filters and the row component of each page that lists the same items.

**Check in the browser.** Open each page in a state with items in every group. Read the first
line of each row in the action group. A row that leads with the item's title, or a row whose
status says nothing waits on the user ("Done", "No one picked this up"), is a finding. Compare
the section heads and the filter chips of the two pages.

**Fix.** Add an action header line to rows that wait on the user. Move rows that need nothing
from the user out of the action group. Use one grouping, one filter row and one row component
for every page that lists the same items, and one page layout: when one of those pages has a list
column and a detail pane, the others have them too. A sentence under the heading that restates the
tab counts is a finding.

### user-text-apart

**Rule.** Text the user wrote, or text written for them to send (an ask, a message to post, a
reply draft), sits in its own labeled block, set off as quoted content. The app's notices, status
and help sit outside that block, in the app's notice style, and say each fact once. An action that
changes one block sits with that block: "Change the ask" by the ask, "Copy message" and "Open the
channel" under the message they act on. A dismiss or discard action ("Don't file") sits apart from
the main actions, as a quiet button.

**Why.** When the user's sentence and the app's sentence look the same, the user cannot tell which
words they wrote, which words go to the other team, and which words only explain. A row that mixes
buttons for different blocks with text links makes every action look equal, so the main action and
the discard action compete.

**Check in code.** Find each card that shows user-written or to-be-sent text. Check that the text
renders in a block of its own (a quote, a panel or a labeled field), and that no notice or help
sentence is a sibling paragraph inside that block in the same style. Find each action row and list
which block each action changes; a row whose actions change different blocks is a finding. Find an
action drawn as an underlined text link next to buttons in one row.

**Check in the browser.** Read the card at desktop and phone widths. For each paragraph, say who
wrote it: the user, the app, or the user for another person. Two authors in one block, in one
style, is a finding. Check that each button sits next to the block it changes.

**Fix.** Split the card into the user's block, one notice, and the block to send. Move each action
next to its block. Make secondary actions outline buttons in the same row as the primary, and put
the discard action apart, as a ghost button.

### rows-scan-fast

**Rule.** A row in a list is read in a glance. It has a title, one meta line and at most one
extra line, such as the newest event, clamped to one line in the secondary text style. No part
of a row repeats another part: an event line that restates the title, or a name that the meta line
already gives, is left out. Nothing repeats across the rows of one group either: a word every
row carries ("asked for this", the same end action), or a status the group's heading already
names, says nothing new; state it once in the heading, or vary it by row. A group heading shows
its name and count once, not the same state in a second label at the row's end. Bold is for the title only; a name inside a line is medium weight at
most. A row of one list is at most one line taller than a row of the same list in another view.

A row that reports an event ("Jordan Tate needs your feedback…") starts with the avatar of the
actor of that event: the person, the agent, the assistant or the app. The avatar shows who acted,
not the container the row belongs to (the team, the project): the container goes in the meta line.
Every row of the list keeps the avatar slot, so titles share one start edge.

Pick the avatar from the same event that writes the row's sentence, so the two agree: the avatar
is the sentence's subject. When a team acted with no named person ("A person at Partner Platform
is checking"), the team's badge is the actor. Use a square for a team and a circle for a person.
The viewer's own avatar leads a row only when the sentence's subject is the viewer, never on a
row about someone else. Each kind of actor keeps one container (size, shape, background) on every
list and in every hover, focus and selected state.

**Why.** A list is for choosing what to open. When each row carries two or three lines of
clamped prose with bold names, the eye cannot find the titles, and the list reads as one block of
text.

**Check in code.** Find each row renderer. Count the lines it can draw and the parts that can hold
the same text (the title and an event summary, the requester in the meta line and in an event).
Look for bold or `font-weight` of 600 or more on text that is not the title.

**Check in the browser.** Measure the height of the rows in each view of the list and compare them.
Read five rows in order and say what each one adds; a line that adds nothing new is a finding.
For event rows, check that each row has an avatar and that it matches the actor the row names. A
row with no avatar, or an avatar of the team or project when a person or agent acted, is a finding.

**Fix.** Keep one extra line, the newest. Drop lines that repeat the row. Set the extra line in the
secondary style, and move callouts into the meta line.

### labels-name-the-action

**Rule.** A button names what it does and whether it saves: "Confirm" for a step that stages a
change, "Save" only for a step that saves. One concept has one term across the product. Labels
use human words, not identifiers (`key_metrics`), service names or implementation details ("Written
to fence"). A short tier or category name carries its noun ("High risk call", not "High call"), and
a bare number carries its unit ("97% confidence", not "97%"). A column header names what its cells
hold. A section heading says what the section means for the reader ("Services you said aren't
yours"), not the name of the mechanism behind it ("Not ours"), so it needs no paragraph to explain it. A compact pill may use a short label when its menu shows the full one. A notification's title says what happened and why, in the item's own terms ("Closed: already tracked as EXP-1 in Jira"); "<actor> closed it." or "<actor> accepted it." alone fails, because the reader must open the item to learn anything. Where the notification links is in
[`notification-opens`](#notification-opens).

**Why.** A label that overstates the action ("Save rule" that saves nothing) scares or misleads
the user. Two terms for one concept make them look for a difference that is not there.

**Check in code.** Read every new label and button text in the diff. Compare terms with the
labels on related pages. Flag identifiers rendered as text.

**Check in the browser.** Click each button and compare what happens with its label.

**Fix.** Rename to the verb and object of the real action. Pick one term and use it everywhere.

### picker-names-scope

**Rule.** A people or entity picker names the set it searches in its trigger and in its search
field: "Add anyone at Acme" and "Search people at Acme" for a company directory, "Add from
Payments team" for one team. A trigger whose text fits does not end with "…".

**Why.** "Add a member…" on a team page reads as "pick from this team". A user who wants someone
from another team does not try it, and a user who expects a short team list meets the whole
company. A trailing "…" on a label that fits reads as cut-off text.

**Check in code.** For each search combobox, find the source of its options: the endpoint or the
list it filters (directory, org, team, project). Compare that source with the trigger label, the
placeholder and the nearest heading. Look for labels and placeholders that name no set ("Add a
member", "Search"). Look for a literal "…" or "..." at the end of a button or trigger label.

**Check in the browser.** Open the picker and type a name from outside the current team or
project. Compare the results with the scope that the label names. Run `ellipsisTriggers()` for
labels that end with an ellipsis and fit their control.

**Fix.** Name the scope in the trigger and the placeholder, in the product's terms. Remove the
trailing "…" from the trigger.

**Not a finding.** A scope that the heading right above the picker names ("Invite from the Acme
directory"). A menu item that ends with "…" to say it opens a dialog, in a repo that follows that
convention. A placeholder such as "Search…" in a field the user types into.

### safe-traceable-defaults

**Rule.** A default value is valid, safe and explainable: a future date for a future action, 0%
exposure rather than 100%, a team the user can trace. A value the app found for the user, such as
a help channel read from a team's docs, says where it was found, links to that source, and has a
control to pick another value. A dependent field clears when the field it
depends on changes. A list with one choice selects it. A required field with no safe default
starts empty, with no value chosen for the user. A list of people starts with a person
checked only when a stated rule picks that person, such as "the team's manager", and the hint
names the rule; it never fills a quota with the next person in the list. Nothing on a page shows as selected or
highlighted on first load unless the user chose it or the URL names it. Opening a page does not
open a menu. Error placement is in [`errors-lead-to-fix`](#errors-lead-to-fix).

**Why.** A wrong prefill gets saved unread. A dependent field that keeps an old value creates a
mismatch the user does not see. A highlight with no cause makes the user look for a reason.

**Check in code.** Read each `defaultValue` and initial state. Check the effect or handler that
runs when a parent field changes. Look for `autoFocus` on a combobox and for an initial selected
id that comes from neither the user nor the URL. For a people list, find the code that builds
the checked set: a slice to a fixed count (`[:2]`) over a list that falls back to "first
members" is a finding.

**Check in the browser.** Open the form fresh. Change each parent field and read its dependents.
Load each page and check for open menus and highlighted items.

**Fix.** Use safe defaults, clear dependents on change, and start with no selection.

### evidence-matches-input

**Rule.** A suggestion's reason cites a fact that is in the user's input. An input with no such fact, such as a bare link, gets no suggestion, or a suggestion from what the app read behind the link.

**Why.** A confident reason that does not match the input sends the user to the wrong place, for example "They own goalie-playbooks" for a link to a doc about payouts.

**Check in code.** Find the matcher that builds the suggestion. A match on a URL host, a file extension or another part of the input that says nothing about the subject is a finding.

**Check in the browser.** Type inputs that hold only a link (a doc, a sheet, a ticket, a thread) and only a few words, and read each suggestion and its reason.

**Fix.** Match on the words the user typed and on content the app read. Drop matches on URL hosts. Show "No match yet" when nothing in the input names the subject.

### facts-beside-their-input

**Rule.** When the app makes a choice from what the user typed or sent, the facts that decided
the choice sit beside the input they came from. For example, a team picked from a typed message
shows the words or the channel that picked it next to the message: the matched words marked in
the message, and one line under it such as "Matched 'payout' and #payments-help". Each fact names
its source: the words, the channel or the linked doc. The facts do not sit in a separate panel,
tab or card ("Why this team") away from the input. A mark highlights the user's words and leaves
them unchanged. The line sits outside the user's block, in the app's style
([`user-text-apart`](#user-text-apart)).

[`evidence-matches-input`](#evidence-matches-input) covers what the reason says.
[`no-dead-end-states`](#no-dead-end-states) covers the reason and the next step beside the
decision. [`safe-traceable-defaults`](#safe-traceable-defaults) covers the source link of a value
the app found.

**Why.** The user checks a choice against what they wrote. With the facts in another panel, they
read the panel and then look back for their words. A fact that does not match the words goes
unnoticed. Beside the input, a wrong match shows at a glance, and the user corrects it before the
item moves on.

**Check in code.** Find each component that renders a choice the app made from the user's input,
and the fields that hold its facts (matched terms, the source channel, signals). Find where each
field renders. A field that renders only in another component than the input's block (a side
panel, a details tab, a tooltip on the choice) is a finding. So is a choice that keeps only a
score, with no matched terms to show.

**Check in the browser.** Open a surface with a choice the app made from typed input. Find the
block that shows the input and the element that names the facts, and run:

```js
const input = document.querySelector(".message"), facts = document.querySelector(".match-facts");
const card = (el) => el.closest("section, article, dialog, [role=region], [class*=card], [class*=panel]");
({ sameCard: card(input) === card(facts), gap: gaps(".message, .match-facts")[0] });
```

`sameCard: false` is a finding, and so is a vertical gap of more than about 24px with another
block between the two. Run it again at 390px, where a side panel often moves below the content and
takes the facts away from the input.

**Fix.** Render the facts in the input's block: mark the matched words in the input, and add one
line under it that names each fact and its source. Remove the separate panel, or keep one link in
it to that line.

**Not a finding.** A choice from facts that are not in the user's input, such as a team's on-call
schedule or the item's history. Those facts go with the decision (`no-dead-end-states`). Longer
detail behind a "Show details" link on the line beside the input.

### found-lists-take-additions

**Rule.** A list the app filled for the user, such as members, approvers, brains or repos, has an add control beside the found items that searches the full set. It says how many items the source holds when the list shows only some.

**Why.** If the user can only accept or correct the list, the item the app did not find stays out, and the user cannot finish the task.

**Check in code.** For each list built from a lookup, look for an add control whose search source is the full set, not only the found items.

**Check in the browser.** Try to add an item the app did not suggest to each found list. Compare the count shown with the count the source gives.

**Fix.** Add the product's people or item picker beside the list, scoped by name ("Add anyone at Acme").

### same-data-same-view

**Rule.** Two views of the same value show the same value in the same format: the same phases,
the same names, the same links. One status has one label and one color on every surface, and
severity colors (warning, error, success) come from the repo's status tokens. One person has one
avatar everywhere. A relative time ("3h ago") shows the full date and time on hover, in the
user's locale. Items of one kind in one row behave the same (all clickable, or none). One rule
behaves the same on every entity type.

**Why.** When the summary and the detail disagree, the user trusts neither. A status that is
green in the list and gray in the header reads as two states.

**Check in code.** Find where each view reads the value. Two formatters or two derivations of one
value fail. Compare the props passed to sibling items in a row. Find each place that maps a
status to a color and check that they share one map.

**Check in the browser.** Open both views of one item and compare the values, their format and
their colors. Hover each relative time.

**Fix.** Share one formatter, one status map and one source for the value.

### posted-text-matches-preview

**Rule.** Text that a person writes in a Markdown composer renders through the same renderer as
the composer's Preview, everywhere it shows later: the posted message, a reply, a comment, an
edit of it, a notification and an activity row. Bold shows as bold, a link as a link and a list
as a list. A surface that shows plain text only (a push notification, an email subject, a
one-line excerpt) shows the text with the Markdown syntax removed. No surface shows raw `**`,
`__`, `[text](url)` or `#`.

**Why.** The Preview tells the writer what readers will see. When the posted text shows raw
`**text**`, the writer's message looks broken to every reader, and the writer stops trusting the
Preview. Readers also have to read past the marks to get the message.

**Check in code.** Find the component that the composer's Preview uses to render Markdown. Then
find each place that renders the stored body: message lists, reply threads, comment cards,
notification items and activity rows. Each one must call that same renderer, with the same
options. A body rendered as `{text}`, `{body}` or `textContent`, or through a second Markdown
library or a second set of options, fails. Each plain-text surface must strip the syntax through
one shared helper.

**Check in the browser.** Post a message with bold text, a link and a list. Post it only under
the condition in `SKILL.md` for a click that writes. Open each surface where the message shows:
the thread, the reply under it, the notification, and the activity row. Run `rawMarkdown(sel)` on
each one. An entry is a finding. Compare each surface with the Preview of the same text.

**Fix.** Export the Preview's renderer as one component, and render every stored body through
it. For a plain-text surface, strip the syntax with one shared helper.

**Not a finding.** Syntax inside a code block or inline code, where the marks are the content. A
field that does not take Markdown and has no Preview, where the text shows as typed. The same
value in two other formats is in [`same-data-same-view`](#same-data-same-view).

### references-link-out

**Rule.** A reference to another entity (a PR, a repo, a metric, a flag, a translation key)
shows its canonical name or id, not a generic phrase ("acme/web", not "the web repository"),
and links to its page in the system that owns it. Where the name alone does not say enough, hover
or focus shows a short preview. Code, queries, commands, branch names and ids have a copy
control. Prose does not. A link to another origin opens in a new tab with `rel="noopener"`. A link
inside the app opens in place, unless leaving would lose unsaved work. A link that opens in place
carries no external-link mark ([`icon-matches-action`](#icon-matches-action)). Copy that sends the user to
another tool or place ("Reply below or in Slack", "on the Jira ticket", "in #payments-oncall")
makes those words the link to the thread, ticket or channel it means. When the UI names a resource
outside the app (a ticket key, a doc, a file, a PR, a channel), the name itself is the link to the
original. The link is inline, not on a separate "Open in …" line. It shows an external-link mark,
and its accessible name ends with "(opens <tool> in a new tab)", in visually hidden text. In a
card or row that names a resource, such as a PR card reading "payouts-email-templates #2511: Typo
in the footer", the key itself is that link. An open icon button at the card's end, with the key
as plain text, is a separate control too.

**Why.** A reader who sees a bare id has to search for it. A generic phrase hides which entity it
means. A copy button on prose is noise, and a missing one on a query makes the user select text by
hand. "Reply in Slack" with no link makes the user find the thread by hand. A source that says
"Read from Jira epic PAYTOOL-990" with no link makes the user copy the key into another tool. A
separate "Open in …" line splits the name from its link, and the reader has to match them.

**Check in code.** For each reference the diff renders, check that it is a link to the owning
system and that its text is the canonical name. Check each `pre`, code block and id field for a
copy control. Compare each link's origin with its `target`. Search the changed strings for the
names of other tools and places ("Slack", "Jira", "GitHub", "#channel", "the doc") with no `<a>`
around them. Search them for ticket keys (`[A-Z][A-Z0-9]+-\d+`), PR references (`repo#123`), file
names (`refunds.md`) and "Read from …" with no `<a>` around them. In each card or row that
renders an external `href` on an icon-only button, check whether the card's key or title is plain
text; if it is, the key is the link that is missing.

**Check in the browser.** Hover each reference. Click each copy control and read the clipboard.
Click each external link and check that a new tab opens. Run `unlinkedMentions(sel)` on each
callout, status line and empty state. Add the repo's own tool names to `words`. Open each source
list, citation and popover that names where data came from, and run `unlinkedResources(sel)` and
`externalLinks(sel)` on it. A link with `newTab`, `mark` or `named` false is a finding.

**Fix.** Render references through one component that takes the id and builds the link, the
label and the preview. For a mention of a tool, wrap the words that name it (`in
<a href="…">Slack</a>`) and link to the thread or channel, in a new tab. For a resource, wrap its
name in the link, add the repo's external-link icon, and add visually hidden text such as
"(opens Jira in a new tab)". Remove the separate "Open in …" line.

**Not a finding.** A tool name with no target the app knows, such as "Slack" in setup help before
a channel exists. Say where to find it instead ("in #payments-oncall"). A name in a heading or a
settings label that names an integration, such as "Slack notifications". A standard or encoding
name that matches the ticket key pattern, such as "UTF-8" or "ISO-8601". A resource the app cannot
build a URL for. Show its name as code instead.

### filters-show-state

**Rule.** An active filter shows on screen, with a control that clears it. The filter trigger names
its current scope ("All surfaces" when nothing is picked). A filter removes the items that do not
match; it does not dim them. Counts, stats and summaries on the page follow the active filter. A
filtered view opened from a link shows its filter and the way to clear it. Clearing a search resets
its pagination. A filter, a sort and a grouping are three different controls. A row of tabs filters
on one dimension, and that row stays the same whatever the sort, so a change of order never swaps
the filter tabs for tabs on another dimension. A sort is a menu ("Sort: Status"), not a view tab.
A control sits with the area it changes: tabs that pick the set of items go in the page header,
and controls that only change how one list shows that set (sort, search, read and owner toggles) go
at the top of that list's column.

**Why.** A filter the user cannot see makes the list look incomplete. A count that ignores the
filter disagrees with the list next to it.

**Check in code.** Find the filter state and each component that reads the list. A count or stat
computed from the unfiltered list fails. Check that the trigger label reads the filter state.

**Check in the browser.** Apply each filter. Read the trigger label, the counts and the number of
rows. Look for the clear control and use it. Open a filtered link in a new tab. Change the sort or
the view, and check that the filter tabs keep their labels and their place.

**Fix.** Show active filters with a clear control. Compute counts from the filtered list.

### chart-legibility

**Rule.** In a chart, no label, legend or value overlaps another label or a mark it does not
belong to. A label that does not fit its segment is shortened or hidden, and its full text shows on
hover. A hover label or tooltip stays inside the chart, near the mark it describes, and does not
cover the chart's own controls. A chart is no taller than it is wide, unless it is a list of
horizontal bars with one bar per row. A color, width or size that carries meaning has a legend.

**Why.** Overlapping labels cannot be read. A tooltip over the toolbar blocks the controls. A tall
narrow bar chart makes small differences look large.

**Check in code.** Check the label layout for collision handling or a rule that hides small
labels. Check the chart's aspect ratio or height rule. Check for a legend when color or size
encodes a field.

**Check in the browser.** Run `overlaps` on the chart's text nodes and on its controls together
with its tooltip. Hover the first and last marks and check the tooltip rect is inside the chart.
Compare each chart's height with its width.

**Fix.** Use collision handling or hide labels below a size. Clamp the tooltip inside the plot.
Cap the chart's aspect ratio. Add the legend.

### ai-mark

**Rule.** Content an AI wrote (a summary, a suggested reply, a generated title) carries the
repo's AI mark, placed before its title, or before the text when it has no title. Text a person
wrote carries no mark. A person's edit of AI text follows the repo's rule for edited content.

**Why.** Readers weigh AI text differently from a colleague's words. A missing mark misleads. A
mark on human text accuses the author.

**Check in code.** For each new text surface, trace where its string comes from. Generated text
without the mark component fails. The mark on a field a person fills in (a PR description, a
comment, a renamed title) fails.

**Check in the browser.** Find the mark element on each AI surface. Check that its accessible
name or tooltip says it is AI-written, and from what source if the repo records one.

**Fix.** Add the mark to AI surfaces and remove it from human ones.

### no-summary-before-content

**Rule.** A detail page leads with what identifies the item (its title, status and owner) and
then its content. It shows no excerpt of that content ("Rin Okafor wrote: …" with "See it in the
conversation") and no "Next: …" line above the content. The full text lives in its own section,
and the next step sits where the history ends or on the control that takes it. That first section
shows the item's content in full, so a reader who is new to it learns what it is about.

**Why.** A quote and a next step above the content ask the reader to judge a step before they
know what the item is. The excerpt repeats the section below it, so the page says the same
thing twice and the first real content moves down.

**Check in code.** In a detail view, find blocks between the header and the first content
section that quote a field the page shows in full later, or that render a next-step sentence.

**Check in the browser.** Read the text between the title block and the first section heading.
A line that also appears, whole or cut, in a section below it, or a line that starts with
"Next", is a finding.

**Fix.** Remove the excerpt. Move the next step to the end of the activity or history, or into
the label of the control that takes it.

**Not a finding.** A list row's one-line excerpt, which helps pick the item. A status line in
the header that names who has the item now.

### short-help-text

**Rule.** One input carries at most two lines of help text under it. A hint that applies only
while the user types (a keyboard hint, a character count) shows only while the input has focus,
in a line reserved for it, so it does not move the content below. Other help goes into a
tooltip, a "Learn more" link, or the placeholder.

Help text reads as secondary to the label and options it explains: a lighter weight or the muted
help colour, never the label's own weight and colour. It sits closer to its control than to the
next field, no farther from the options than the label is. A form rule that sets a weight on a
whole field also reaches its help paragraphs, so give help text its own weight.

A card or section works the same way: between its heading and its content, at most one sentence
that says what the section is for, plus a link to the help page. A list of what the feature can
do, its limits, or how it works inside goes to the help page, or next to the control it applies
to (a picker's unavailable reason, a field's hint). A cost or a side effect sits next to the
button that causes it, in one muted line.

A status chip or badge works the same way. The reason behind a status (why an item is marked
sensitive, why it waits, why a check did not run) goes in a toggletip on the chip, with an info
mark, and not in a paragraph under it. A toggletip opens on hover, on keyboard focus and on a
tap. The chip and its one-line status stay visible.

An action carries no paragraph that explains it. When a control needs a sentence before people
understand what it does, the flow is the defect: give the control a label that says what happens,
split the action, or remove the step. At most one short line stays, and only where a wrong press
costs something (it sends, spends or cannot be undone).

**Why.** Five lines of hints under one composer form a wall that the user stops reading, and
the one hint that matters gets lost.

**Check in code.** Count the text elements that render below each input or composer, outside
its label: hints, links, notes and checkbox descriptions. More than two fails.

**Check in the browser.** For each input, read the text lines between the input and the next
field or action. Count the lines at desktop and phone width. More than two is a finding.
For each card, count the help blocks between its heading and its first piece of content (the
first rule, row or field) at phone width. More than one sentence and a link, or content that
starts below the first screen at desktop width because of help text, is a finding.

**Fix.** Keep the one or two hints the user needs to act. Move the others into a tooltip or a
link. Show typing-only hints on focus in a reserved line. The help text that stays does not set
its control's width or move it off its row
([`helper-does-not-size-control`](#helper-does-not-size-control)).

**Not a finding.** Text that the user needs before they act stays visible, even when the
input then carries more than two lines: who sees the content, what cannot be undone, and legal or
privacy text. An error message does not count toward the two lines. Move only the secondary hints.
A tooltip does not show on touch, so do not move needed text into one.

### dialog-forms-wide-and-short

**Rule.** A dialog's form stays wide and short on desktop. Two to four choices that each need a
short line of explanation are choice cards, two to a row, each card with its label and one muted
line; at phone widths the cards stack. A pick of a value with a plain label (a size, a teammate, a
team, what happens next) is a dropdown. Three or more cards to a row are too narrow to read, and a
single column of radios with large row gaps makes the form tall.

**Why.** A tall, narrow column of radios and fields leaves most of a desktop dialog empty and
pushes its buttons down, and wide rows of tiny cards wrap every label. Cards that say what each
choice means make the choice faster than a bare list.

**Check in code.** Find radio groups inside dialogs. A group of two to four explained choices
stacked one per row on desktop, a group of three or more cards in one row, or a radio group that
picks a plain value from three or more options is a finding.

**Check in the browser.** Open each dialog at 1440 px and 390 px. On desktop, a radio group that
takes more height than two rows of cards, or a card whose label wraps to two lines because of a
three-column row, is a finding. At 390 px, cards stack one to a row.

**Fix.** Use a two-column card grid for explained choices, and the repo's select or combobox for a
plain value.

## Navigation

### navigation-keeps-place

**Rule.** Back returns to the page the user came from, at the scroll position they left. Where a
page has more than one way in, a breadcrumb shows the path, and each of its parts except the last
is a link to a real parent page. A list's filter, tab or status is view state, not a parent
page, so it is not a breadcrumb part (Home > Your asks > PC-1074, not Home > Your asks > All >
PC-1074); the list's link keeps the filter. A breadcrumb part opens its page at the top, with no
`#fragment` that scrolls it to an anchor. A part names the object the user is in, such as the team
("Home > Payments Tooling > Asks"), not the app's section word ("Back office") as a parent. A
section's home page is the last part ("Home > Payments Tooling > Back office"). No part links to
the page it is on. A multi-step flow has a Back control on every step after the
first. A mode, alternate form or panel the user switches into ("Ask the team directly", an
advanced editor, a compose view) shows a visible way back to where they were, and Escape leaves it
when it holds no input. A top-level nav item opens its index page, not an item in it. A reload keeps the view,
because its state is in the URL. A link that filters a list lands on results. Filter state is in
[`filters-show-state`](#filters-show-state).


A breadcrumb crumb leads to the page it names within the same area of the app. On an admin or
team-internal page, the team's crumb opens that team's internal overview, not its public page.

**Why.** A back button that always goes to one fixed page loses the user's place. State held only
in memory is lost on reload and cannot be shared.

**Check in code.** Find back buttons with a fixed target and no `history.back()`. Find view
state (tab, filter, selected item) kept in component state and not in the URL. Check each
breadcrumb part for an `href` with no `#fragment`, and for a part built from a filter, tab or
status value.

**Check in the browser.** Reach the page from two different places and press back from each, and
read `scrollY` after back. Reload each view. Open each filter link and check the result count.
Click each top-level nav item and each breadcrumb part. Enter each mode or alternate form and leave it with a visible control. Step through each multi-step flow and look
for Back on each step after the first.

**Fix.** Use history back or a breadcrumb. Put view state in the URL. Drop a breadcrumb part
that names a filter, and carry the filter in the parent part's link.

### overlays-close-on-navigation

**Rule.** A panel, drawer, popover or dialog that a page opened closes when the user goes to
another page. Focus moves to the new page: its main heading or its `main` region.

**Why.** A panel left open after navigation shows details of an item that is not on the new
page. The user reads it as part of the new page, or must find the close button for a page they
already left. Focus stays on a removed element or falls to `<body>`, so a keyboard or screen
reader user starts again from the top of the document.

**Check in code.** Find the open state of each overlay a page opens. A finding is an open state
held above the route (in an app store, a context or the shell layout) that no route change
clears. Look for a listener on the router's location, `popstate` or `hashchange` that closes
the overlay, or for the overlay rendered inside the route's own component, which unmounts on
navigation. Check that the new route moves focus.

**Check in the browser.** Open each overlay that a page opens. Run `openOverlays()`. Go to
another page with the sidebar or another nav link, then run `openOverlays()` again. A finding is
one of these after the navigation:

- The overlay is still in `overlays`.
- `focusOnBody` is `true`, or `focus` names an element of the old page.

Do this for back and forward too.

**Fix.** Close page-owned overlays when the location changes, or render each overlay inside its
route. After navigation, move focus to the new page's main heading with `tabindex="-1"`.

**Not a finding.** An overlay that the app shell owns and that the user opened outside any page,
such as a global assistant drawer or a notifications tray. An overlay whose state is in the URL
and that the new route also shows. A dialog that asks to save or discard changes before the
navigation runs.

### one-entry-point

**Rule.** An account menu, overflow menu or popover holds navigation and actions: links to pages,
and commands such as Sign out or Switch account. Per-person settings (theme, density,
notifications, language, keyboard shortcuts) live on a settings page, and the menu holds one link
to that page. A switch, checkbox, radio group or select in a menu that saves a per-person choice
is a defect. The menu holds no entry that the navigation, the page or another page already
offers, such as a Help link next to a Help item in the sidebar, or system details that a status
page shows. A setting that has to stay reachable, such as the switch that turns off single-key
shortcuts (WCAG 2.1.4), sits on the settings page, and the menu does not repeat it.

**Why.** Each repeated entry makes the menu longer, until its actions scroll out of view. Two
entry points to one place also drift apart: one gets new copy or a new state and the other keeps
the old one. A setting in a menu has no room for its label, its options or what it changes. The
menu closes on the first click outside it, so the user cannot see the result of the change. A user
who looks for the setting later looks on the settings page first.

**Check in code.** List the entries of each menu and popover the change adds or edits. For each
link, search the navigation, the page headers and the other pages for the same route or the same
label. For each block of details, search for another view that renders the same value. Each
match is a finding, unless the menu is the only way to it at the width the menu shows. For each
control in the menu that changes a value (a switch, a checkbox, a radio group, a select, a
`menuitemradio` or `menuitemcheckbox`), find what it writes. A write to the user's preferences or
profile is a finding.

**Check in the browser.** Open the menu and collect its links and labels. Then compare them with
the links on the page behind it:

```js
const menu = document.querySelector("[role=menu], [role=dialog], .menu, .popover");
const inMenu = [...menu.querySelectorAll("a[href]")].map((a) => new URL(a.href).pathname + new URL(a.href).hash);
const outside = new Set([...document.querySelectorAll("a[href]")].filter((a) => !menu.contains(a))
  .map((a) => new URL(a.href).pathname + new URL(a.href).hash));
inMenu.filter((h) => outside.has(h));
```

Each returned path is a repeated entry. Also read each block of details in the menu, and look
for the same values on the page they describe. Then list the controls in the menu that hold a
value:

```js
[...menu.querySelectorAll("input, select, textarea, [role=switch], [role=checkbox], [role=radio], [role=radiogroup], [role=menuitemradio], [role=menuitemcheckbox], [aria-pressed]")]
  .map((el) => label(el));
```

Change each one, close the menu and reload the page. A control whose value stays after the reload
saves a per-person choice. Each such control is a finding.

**Fix.** Remove the repeated entry from the menu. Move each per-person setting to the settings
page, and keep one link to that page in the menu.

**Not a finding.** A control that changes only the open view and saves nothing for the person,
such as a sort order or a filter in a toolbar popover ([`filters-show-state`](#filters-show-state)).

### notification-opens

**Rule.** Each notification row, digest line and chat message (such as a Slack message) links to
the thing it is about: a request, a health page, an overview, a settings tab. It does not link to
the app's home page, to the list it sits in, or to a generic list of that kind of item. Its text
names that thing in plain words ("Platform health has an alert. Open Health"), so the user knows
where the link goes before they press it. A notification about one item opens that item. A
notification about a group of items opens the list, filtered to that group.
[`labels-name-the-action`](#labels-name-the-action) covers what the title says happened.

**Why.** The user opens a notification to act on what it reports. A link to "/" drops them on the
home page, and they must find the item by hand, often with no name to search for. Text such as
"Health has it" does not say which page or item it means, so the user cannot tell whether to open
it.

**Check in code.** Find where each notification type gets its link: a map from type to route, a
`url` or `href` field that the server sends, or a link builder. A type with no entry, a fallback
to `"/"`, `""` or `"#"`, or a route with no id or named page for a type about one item is a
finding. Read each type's copy template: copy that names no page or item, or that uses only a
pronoun for it ("it", "this"), is a finding. Check the digest and chat templates too, not only the
in-app list.

**Check in the browser.** Open the notification list with at least one notification of each type
the change adds or edits. Run `notificationTargets(rowSel)`. A row with `target` `none`, `root` or
`self` is a finding. A row with `named: false` is a finding unless its text names the target in
other words. Then press each row, and read the landed page's heading
(`document.querySelector("h1")?.textContent`) and the selected tab. A heading that names another
thing than the notification text, or a page that shows a list with no item or filter for the
notification, is a finding. Press Back and check that the list keeps its place
([`navigation-keeps-place`](#navigation-keeps-place)).

**Fix.** Give each notification type its own target: the item's route with its id, or the named
page and tab. Have the server send the target with the notification, so the list, the digest and
the chat message use one value. Rewrite the text to name the target and the next step ("Platform
health has an alert. Open Health"), not "Health has it".

**Not a finding.** A notification that reports an account-wide event with no page of its own,
such as "Your export finished. Download", whose action is a button in the row. A system
announcement that links to a changelog or release notes page.

### page-titles

**Rule.** Each route sets a document title that names its content, in one pattern across the app
("Order 1042 · Orders · Admin").

**Why.** Users find tabs, history entries and bookmarks by title. One title on every page makes
them all look alike.

**Check in code.** Check that each route sets `document.title` or uses the repo's title helper.

**Check in the browser.** Visit each changed route and read `document.title`.

**Fix.** Set the title per route with the shared pattern.

### section-permalinks

**Rule.** On a long document page (a report, a doc, a help page), each `h2` to `h4` has a stable
`id` and a permalink control that shows on hover and on keyboard focus. A table of contents links
to the same ids and marks the section in view. Opening a URL with a `#id` scrolls to that section
after the content that comes before it has rendered. A jump to a target (a footnote, a search
hit) highlights the target for at least one second after the scroll ends.

**Why.** A reader who wants to point a colleague at one section has to send the whole page and a
description. A `#id` link that scrolls before late content renders lands in the wrong place.

**Check in code.** Check that headings get ids, that ids are unique, and that a permalink anchor
renders inside each heading. Check that the hash scroll runs after the async content loads.

**Check in the browser.** Tab to a heading's permalink and read its `opacity`. Load the page with
a `#id` on a slow network and read the heading's `getBoundingClientRect().top` after the content
loads. Click a table of contents entry and check the marked entry.

**Fix.** Generate ids from heading text, render the permalink, and scroll to the hash after load.

## Visual system

### type-tokens

**Rule.** Font size, line height and weight come from the repo's type tokens, not raw values.
One heavy weight (for example 600) sets the view's one title. Emphasis inside text uses a lighter
weight (for example 500). A section title is smaller than the page title and larger than the
controls next to it. Monospace is for code, diffs, file paths, commit shas, commands and keyboard
keys. Labels, headers, counts, prose and the value a control shows (a menu or chip that reads "No
priority", "P2" or "S · Small fix") use the sans face, with tabular numerals where numbers line up
or change in place. A ticket or issue key uses the sans face with tabular numerals, unless a column
of keys must align and only monospace does that. The font
is plain and legible. A new link matches the size and color of the links next to it.

**Why.** Raw values drift, and several bold elements in one view compete with the title and with
each other.

**Check in code.** In changed CSS and `style` props, flag `font-size`, `line-height` and
`font-weight` set to a literal where the repo has tokens. Count the heavy weights per view. Find
each use of the monospace token or family and check that it renders code, a path, a sha, a command
or a key. A select, menu trigger or chip in monospace is a finding.

**Check in the browser.** Collect the computed `font-weight` of every visible text element in the
view. More than one element group at the heavy weight is a finding, unless the repo's rules allow
it. Compare the computed `font-size` of each section title with the page title and with the
controls in its row. List the elements whose `font-family` is monospace and read their text.

**Fix.** Use the tokens. Drop emphasis to the lighter weight. Move labels and counts to the sans
face.

### theme-contrast

**Rule.** Every changed surface works in light and dark and in every theme the app offers. Body
text has a contrast ratio of at least 4.5:1 against its background. Large text (24px, or 18.66px
bold) and UI parts such as icons and borders need at least 3:1. A logo, favicon or app icon keeps its main shape at
3:1 against light and dark backgrounds at 16, 32 and 180px.

**Why.** A change is usually built and checked in one theme. Hard-coded colors break the others.

**Check in code.** Flag literal colors (`#hex`, `rgb()`, named colors) in changed CSS and `style`
props where the repo has color tokens. Check that each new token has a value in every theme and
scheme.

**Check in the browser.** Load the surface in each theme and scheme. For each visible text
element, run `contrast(getComputedStyle(el).color, backgroundOf(el))`. Report the element, theme,
scheme, both colors and the ratio for each failure. Draw each favicon and app icon at 16, 32 and
180px on `#ffffff` and on `#1f1f1f`, take a screenshot, and check that its main shape shows. Read
the icon's fill colors and run `contrast` against both backgrounds.

**Fix.** Use the theme tokens. Add the missing theme values. Give an icon an outline, or a
light and a dark variant (`<link rel="icon" media="(prefers-color-scheme: dark)">`).

**Not a finding.** Do not redraw a brand logo or icon to pass the check. Report it, and
fix it with an asset the brand owner made, such as a dark variant or an outlined version.

### no-edge-stripe

**Rule.** A callout or card shows its kind (info, warning, error, source) with an icon, a pill, a
dot or a tinted header. It does not use a thick colored left border, an inset shadow drawn as an
edge stripe, or a narrow bar element at its left edge. A blockquote's left rule is fine.

**Why.** The stripe is the default look of generated UI. It is easy to miss, it carries meaning
by color alone, and stacked cards with different stripes look noisy.

**Check in code.** In changed CSS and `style` props, look for `border-left` or
`border-inline-start` wider than 1px, a fourth `border-width` value over 1px, an inset
`box-shadow` with an x offset of 2px or more and no blur, and an absolutely placed element 2 to
6px wide at `left: 0` with full height.

**Check in the browser.** Read `getComputedStyle(card).borderLeftWidth` and compare it with the
other three sides.

**Fix.** Replace the stripe with an icon or pill in the card's header, or a tinted header row.

**Not a finding.** The rail of a run's timeline: a 2px line drawn by the list's `::before` or by
each step row's left border, which joins the steps
([`run-steps-one-timeline`](#run-steps-one-timeline)).

### no-nested-boxes

**Rule.** A bordered or shadowed container does not sit inside another one. Group content with
space, a heading or a tint instead. A figure, chart or screenshot inside a card gets no bordered
wrapper of its own.
Two borders do not touch to form a double line. A copy or icon button inside a box has no box of
its own. Inputs, code blocks and controls inside a card are not counted.

**Why.** Boxes inside boxes add lines without adding meaning. They use up the width, and the
reader cannot tell which box is the group.

**Check in code.** Look for a card, panel or bordered `div` rendered as a child of another card
or panel, and for wrapper elements whose only job is a border around a figure.

**Check in the browser.** Run `nestedBoxes` on the main area. Report each inner and outer pair.
Look for two adjacent elements whose touching sides both have a border.

**Fix.** Remove the inner border and keep the spacing, or merge the two boxes.

### no-edge-dividers

**Rule.** Inside a box with a border or a shadow, a divider separates two rows. The first row
draws no top divider and the last row draws no bottom divider, because the box's own edge is
already there. Between two blocks there is one divider: a header's bottom border and the next
block's top border do not both draw. A list's boundaries use one kind of separation each: a
heading above a boxed group of rows needs no rule under the heading and no divider between
groups, and a toolbar above the list needs no rule of its own when the list's box starts below
it. Count the horizontal lines between the page title and the first row; more than one is a
finding. Every horizontal line in one column shares one left and one
right x, and a full-width line meets the column's vertical divider with no gap.

**Why.** A row divider a few pixels inside the box's border reads as a doubled edge. It adds a
line that separates nothing, and it makes the box look as if it holds an empty first row. Rows
that each draw `border-top` get this on the first row in every box, and it shows on every page
that reuses the row.

**Check in code.** Look for a row class with `border-top` (or `border-bottom`) on every row,
placed in a card, panel or section with its own border or shadow. Check that a
`:first-child` (or `:last-child`) rule, a `* + *` sibling selector or a `gap` on the list keeps
the first and last rows clear of the box's edge.

**Check in the browser.** Run `edgeDividers(main)` at desktop and phone widths, and again after
a filter, a tab or a state change that can make another row come first. Each match is a finding:
report the box, the row, the side and the gap in px.

**Fix.** Draw dividers between rows only: `.row + .row { border-top: 1px solid }`, or
`.row:first-child { border-top: 0 }`. A heading above the first row can keep its own rule under
the heading.

**Not a finding.** A divider under a heading or a toolbar at the top of the box, which separates
the heading from the rows. A divider more than about 16px from the box's edge with content
between them.

### one-raised-item

**Rule.** In a sidebar or nav list, only the current item has the selected style: its fill,
shadow or border. A resting control in the same list, such as a search field or a "New" button,
has a style that the current item does not use.

**Why.** A resting control drawn like the selected item reads as a second selection. Next to the
current item, the two read as two bars, and the eye cannot tell which one is the current page.

**Check in code.** Compare the classes and tokens of the selected nav item with those of each
other control in the nav: the search trigger, a "New" button, a workspace switcher. Look for one
shared surface token, such as a raised white fill with a shadow.

**Check in the browser.** Run `lookalikes("[aria-current]", navSel)`, or pass the selected item's
class where the nav does not set `aria-current`. A match that is not the current item is a
finding. A match that touches the current item is the worst case.

**Fix.** Give the resting control a flat nav-row style: a transparent fill, the nav rows' hover
fill and a keyboard hint where it has a shortcut. Or give the current item a style that no resting
control uses.

**Not a finding.** A primary action that uses the product's button style, such as a filled
"Compose" button, when the current item uses another style. A field with a visible border on a
flat nav, which reads as an input.

### one-type-step-per-row

**Rule.** The text in one header row, status row or toolbar uses one type step. The status
sentence, the chips, the meta text and the button labels on that row share one font size, within
1px. The row's own title is larger ([`headings-outrank-rows`](#headings-outrank-rows)). An icon in a
button, chip or meta line is no larger than its label's font size plus about 2px, and it is
centered on the label's line.

**Why.** A sentence 2px larger than the chips beside it reads as a second title, so the eye jumps
between the two. An icon larger than its label pulls the eye from the words and makes the control
look heavier than its neighbors. The usual cause is one element with its own size, such as a body
token on the sentence or an icon component's default 16px, on a row that uses a small token.

**Check in code.** In each header row, status row and toolbar that the diff changes, list the font
size token or value of each text element. More than one size, apart from the title, is a finding.
For each icon in a button, chip or meta line, compare its `size`, `width` or `height` with the
label's font size. An icon component with no size prop often renders at its default of 16 or 20px.

**Check in the browser.** Run `rowTypeSteps(rowSel)` on each row. A `spread` above 1px is a finding.
An icon with `over` above 2 is a finding.

**Fix.** Give each text on the row the same type token. Move a sentence that needs body size to its
own line. Size inline icons from the label: `1em` plus about 2px, or the repo's small icon size.

**Not a finding.** The row's title. An icon-only button, where the icon is the label and its size
follows the target size ([`targets-and-shift`](#targets-and-shift)). An avatar, which is content,
not an inline icon. A status sentence on its own line under the title.

### no-stray-corners

**Rule.** A corner radius shows only on a box the user reads as whole: one with a full border, a
fill or a shadow. A row divider (a top or bottom border alone) has square ends. Where a row gets a
rounded fill on hover or when selected, the radius goes on that fill, not on the element that
draws the divider. A row's divider runs to the same edges as the dividers of its siblings.

**Why.** A divider with a radius curls up at both ends, so at rest each row shows two small arcs and
a line that stops short of the list's edge. It reads as a rendering glitch, and it appears only in
the state that nobody designed: the row when it is not hovered.

**Check in code.** Look for a list row with `border-radius` and a one-side border
(`border-top` or `border-bottom`), often because the radius was added for a hover fill. Look for a
`:hover` or selected rule that adds a radius to an element that already draws a divider.

**Check in the browser.** Run `strayCorners(sel)` on the rows at rest, then again with each row
hovered and selected. Any match is a finding. Report the radius and the sides that draw a border.

**Fix.** Draw the dividers on the list (a `gap` with a background, or a border on each row's
wrapper), or on a full-width pseudo-element. Put the radius and the fill on the hover state alone,
or inset the fill with a pseudo-element so that it does not touch the divider.
