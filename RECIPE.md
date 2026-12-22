# Keep Spaces

A spaces list with pinned spaces that stay open. When the last tab of a pinned space closes, its row stays and a fresh shell opens in it right away.

![Keep Spaces](preview.png)

## What you see

- A `Pinned` section when anything is pinned, then `Spaces` with a + button. Headings are 30px, 12px `dim`, with a count; a folded one gets a chevron.
- Rows 42px high, radius 8, 2px apart: a 26px avatar, then two lines. The active row has a 3px `accent` bar on its left edge.
- Avatar: two initials in the space's color on the same color at 16% (30% when active), or the name's leading emoji on `raised`. Radius 7. Initials come from the first and last word, so `api-server` is AS.
- Line one: the name, 13px, `foreground` when active, else `muted`; then `Needs you` or `Finished` in the status color; then the pin. A leading 📌 is not repeated.
- Line two, 11px `dim`: the machine, the branch or the last folders, `↑n` in `ansi2`, `↓n` in `ansi1`; at the right up to three agent icons, most urgent first, then `+n`. Without agents, the tab count above one.
- Worktree rows, under their repo's: 28px, a 1px `border` line from the avatar's center, a branch icon, the name, the branch in `dim` when it differs, then status words, agents and pin.
- Under 160px wide: a rail of 38px cells with the avatar, and a 9px pin on pinned ones.

## How it behaves

- Every row has a pin: filled orange (`#fb923c`) when pinned, an outline in `foreground` at 40% when not. Hover adds a × on spaces that aren't pinned.
- Pinning moves the space after the other pinned ones of its machine.
- Agent icons: working gets a spinner, blocked and done a dot in the status color, idle is drawn at 45%. A click runs `agent.focus`. In the rail the avatar carries the spinner or dot.
- A click on a heading folds its section; the active space stays listed.
- A worktree goes under the first space of its main checkout, in that space's section. A pinned worktree of an unpinned repo stands alone in `Pinned`.
- The real space order is set to the drawn one, within each machine, once per new order.
- Worktree rows are not dragged; they follow their repo. Drag reorders within a section and a machine; a 2px `accent` line shows where it lands.
- Right-click: Pin or Unpin, Rename, New worktree and Open worktree in a repo, Remove worktree on a worktree, Close or Unpin and close.
- A space whose name starts with 📌 is pinned too. Unpinning removes the 📌.
- A pinned space that disappears while the mod is watching is reopened at once with `space.new`. At startup, or when it was its machine's only space, only after 500 ms with the layout `ready`.
- Meanwhile its row is drawn from the pin, in its place and still selected, and the new space stays hidden until it has taken over.
- A linked git worktree is reopened at once too, then watched for 15 seconds: when its folder goes, it is unpinned and closed, with a toast.
- A fourth revival within 5 seconds unpins the space.

## Built from

- One block: `{ "content": { "mod": "keep-spaces" } }` in place of the layout's spaces list. Props `part`: `list` (default), `watch` (draws nothing, only revives), `menu` (its own popup).
- `main.js` picks the part; `list.js`, `row.js`, `worktree-row.js`, `rail-cell.js`, `avatar.js`, `agent-strip.js`, `agent-mark.js`, `counts.js`, `controls.js`, `drop-line.js`, `icon-button.js` and `menu.js` draw; `shortcut.js` writes key hints; `pins.js` pins; `keeper.js` revives; `git.js` finds worktrees and counts commits; `plan.js` holds the decisions, tested with `npm test`.
- Shipped mods used: the icons of `workspace-chrome`, and the `worktree` dialog.
- Commands: `space.new`, `space.select`, `space.move`, `space.rename`, `space.close`, `agent.focus`.
- Programs: `sh` with `git rev-parse`, and `git rev-parse` and `git rev-list` every 15 seconds while the window is visible.
- Shared state: `keep-spaces.pins`; it carries a reopened space's entries over in `space.colors`, `space.icons` and `space.folders`.

## Watch out

- A mod cannot stop a space from closing, only reopen it. Use `space.new`: a terminal started with `hc run` and the old space's label brings the old id back, but Herdr takes half a second to notice it.
- `run()` returns nothing, so find the new space as the one that wasn't there before, by name and machine.
- `space.move` counts across all machines; a stored place must be within one.
- Several copies can run at once (a list, a `watch` block): the first to write the space's id to `keep-spaces.claims` reopens it, the others wait.
- Read `part` from `props()`; the first argument of `init` does not carry it.
- `"place": "bottom"` in `mod.json` can wrap the whole layout in a new root. Use `"none"`.
- Set the real order only when the drawn order changes. Reacting to every change makes two screens fight.
- Do not record a space while it is being revived, or its temporary name replaces the real one.
- Remote spaces and Windows are untested.

## Done when

- Typing `exit` in a pinned space's only tab leaves its row where it was, with a fresh shell.
- After unpinning, closing the space leaves it closed.
- Removing a pinned worktree does not bring its space back.
- At 44px wide the list is a rail, and every space is still reachable.
