# SwapPass design

SwapPass uses the common XIUSoft design system and its confirmed components (variant A+, 2026-12-18), written as plain
CSS. This document records the SwapPass values, where each component lives, and what stays SwapPass's own. When a value
here and the code differ, fix the code.

## Colour

SwapPass green. Confirmed on 2026-12-18.

| Token | Dark | Light | Used for |
|---|---|---|---|
| `--grad` | `#0A560A` → `#107C10` (55%) → `#168516` | the same | the main action, the checked switch |
| `--onGrad` | `#FFFFFF` | the same | text on the gradient, never translucent |
| `--primary` | `#107C10` | the same | progress, the ring around the signed-in account |
| `--primaryText` | `#6AD18A` | `#0B5E0B` | accent text, focus |
| `--disabled`, `--onDisabled` | `#26282E`, `#7A808B` | `#E5E8EB`, `#8B929C` | buttons that cannot be used |
| `--fieldEdge` | `#6E7384` | `#7C808A` | the edge of an input |

White on the lightest gradient stop, `#168516`, is 4.77:1. The earlier end, `#178A17`, was 4.48:1, below the 4.5:1 that
text needs. Neutral and status colours are the design system's and are not changed here.

The pages carry their own copy of the tokens: `extension/popup.html` and `extension/switching.html`. Change both.
`extension/theme.js` puts `data-theme="light"` or `"dark"` on them; the light values hang on that, not on a media query. The move
guide on Riot's pages (`extension/guide.js`) has no tokens: its buttons run from `#0A560A` to `#168516`, and the ring
around Riot's button is `#168516`.

## Components

| Component | Where | Notes |
|---|---|---|
| Button A | `.btn`, `.btn2`, `.pickbtn`, `.iconbtn`, `.more`, `.mini`, `.solid`, `.line` in `popup.html` | Pressed: 0.97 and one step darker. Disabled: grey surface and faint text, no transparency. Busy: `aria-busy="true"` on the button that started the work; a spinner takes the place of its icon and the label stays. Keyboard focus: a 2px outline. A long label wraps; it is not cut. |
| Input A1 | `.field` | Edge 1px; focus 2px in `--primaryText` with a soft 4px ring. The note field has the floating label. The search field has the leading icon and no floating label, as the search form on the sample page. |
| Toast A2 | `#toasts`, `.toast`; `toast()` in `popup.js` | Only for browser pages that take no script; everywhere else the result is a notice on the page. One line of success is on the gradient, the rest on the card surface. Newest in front, one older seen behind. Each stays 8 s and can be closed. |
| Getting started A2 | `.hero.first`, `.way`; `renderStart()` in `popup.js` | No account saved yet. The rows do what the footer's buttons do, so those are hidden meanwhile. The first row is the recommended one. The picture is SwapPass's own XIU with an empty safe, without a border. |

### Compact sizes

The popup is 380px wide and Chrome allows 600px of height, so the components are smaller than on a phone: footer buttons
44 (40 in the dense list), the button in the Game Pass card 34, the note field 48, the search field 36. Corners shrink
with them.

### Not used

These common components have no matching situation in SwapPass. Add one only together with the feature that needs it.

- **Status card**: the Game Pass card is SwapPass's own (below).
- **Popup and sheet**: the question before a move is a page of its own. Deleting an account does not ask; it can be undone.
- **Step progress**: "Check all accounts" has as many steps as there are accounts and shows `1/5` in the header. A move
  has its own three steps (below).
- **Connection checklist**: there is no screen that only says "could not connect".

## SwapPass's own

These were confirmed with 1.0.7 and win over the common components.

- **The quiet Game Pass card**: a surface with a thin green edge and a soft tint, not a solid green block. Because the
  card holds the main action, "Add account" in the footer is a tonal button while accounts are saved.
- **Dark glass on Riot's pages**: notices (`notice.js`) and the move guide (`guide.js`) sit
  on someone else's page, so they look the same in both themes and do not use the popup's tokens.
- **Pages over the home screen** (confirmed for 1.0.9): settings, past moves and the question before a move take the whole
  popup at 600px, with a back button and a title (`PAGES` in `popup.js`). Settings are rows in cards (`.set`): a row is a
  switch or goes somewhere.
- **The three steps of a move** (`.steps`; `renderMoving()` in `popup.js`, `stepsHtml()` in `guide.js`): the popup and the
  guide show the same step with the same words. A step done is green with a check, the one under way has a green ring. A
  first link has no steps, because no account is unlinked.
- **Undoing a delete** (`#undo`): above the footer for ten seconds, always in the popup and not on the page behind it.
  The home screen makes room for it, so it covers no account.
- **The band for sign-ins that end soon** (`#soon`): one line in the warning tint, between the Game Pass card and the list.
  A single account is named. Its button is plain text, so that the green button of the card stays the only one.
- **Moving back** (`.backline`): a second line in the Game Pass card with the account the link was on before.
- **The first-use guide** (`renderIntro()`): alone on the screen after a new install, three steps, always with "Skip".
- **The account list**: rows in one card; from 10 accounts one line each, with the search field. Every row ends in a ⋯
  button that is always seen (`.more`; `openMenu()` in `popup.js`), also opened with the right mouse button: pin, edit
  note, copy Riot ID, move up, move down, and delete below a line, each with an icon. A row can also be dragged.
  The tag of a Riot ID is never cut, the name is. Under the mouse a row says "Switch" (`.swap`). An entry that does nothing here (the first row's "Move up") is grey.

## Keyboard

Every row of the account list has two real buttons: the row itself (`.go`, or the button it shows instead, "Sign in" or
"Move here") and its menu (`.more`).

- **Reach**: Tab goes through them row by row, the up and down arrows go to the same button of the next row.
- **The menu** opens with the focus on its first entry. The up and down arrows, Home and End go through it; Escape and Tab
  close it and go back to the row's ⋯ button. Enter held down presses nothing in it. A click next to it only closes it.
- **Focus ring**: 2px in `--primaryText`. For switching it goes around the whole row, just inside its edge, because the
  list cuts off what is outside.
- **Delete** does not ask: it takes two steps (menu, delete) and can be undone for ten seconds.
- **Note**: Enter saves, Escape cancels, leaving the field keeps what was typed. Escape does not close the popup while a
  note is edited or a menu is open.
- **Focus after an action**: on the menu button of the row, also when the row has moved. After a delete it is on the menu
  button of the next row, or the row above, so that one press too many only opens a menu. With no row left it is on the
  title of the first-run message.
- **Pages**: opening one puts the focus on its title, so that Enter held down presses nothing. Escape and the back button
  go back and return the focus to where the page was opened from; Escape does not close the popup there.
- **Names**: the action and the account ("More XIU#KR1"); the second line and "Game Pass" are the description. Results
  shown on the page behind the popup are also said through `#say`.
- **The mouse** meets the row as before: `.go` takes no pointer events, and the focus is only moved after a key press.

## Themes, motion, languages

- Dark is the default and light follows the system, unless the settings say always light or always dark. Check both.
- **Movement tells what went where**, and nothing moves for decoration. Opening the popup is a fade of 0.12 s. Rows go to
  their new place in 0.24 s, the signed-in mark in 0.28 s (`moveRows()`), pages come in from the side in 0.2 s (deeper
  from the right, back from the left), "Game Pass" goes over to the other account in 0.42 s before a move starts
  (`showMove()`), a finished step fills its line in 0.32 s (popup and guide). Transform and opacity only.
- With reduced motion, movement stops and colours stay: spinners stand still and pressed buttons do not shrink.
- Nine languages. Check German and French at 380px; text wraps, only Riot IDs and notes may end in "…".
