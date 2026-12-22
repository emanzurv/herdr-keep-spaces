# Keep Spaces

A spaces list with pinned spaces that stay open. When the last tab of a pinned space closes, the space comes back about a second later as the same space, with a fresh shell.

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

- Hover shows a pin and, on spaces that aren't pinned, a ×. A pinned space always shows its pin; on hover it becomes pin-off.
- Pinning moves the space after the other pinned ones of its machine.
- Agent icons: working gets a spinner, blocked and done a dot in the status color, idle is drawn at 45%. A click runs `agent.focus`. In the rail the avatar carries the spinner or dot.
- A click on a heading folds its section; the active space stays listed.
- A worktree goes under the first space of its main checkout, in that space's section. A pinned worktree of an unpinned repo stands alone in `Pinned`.
- The real space order is set to the drawn one, within each machine, once per new order.
- Worktree rows are not dragged; they follow their repo. Drag reorders within a section and a machine; a 2px `accent` line shows where it lands.
- Right-click: Pin or Unpin, Rename, New worktree and Open worktree in a repo, Remove worktree on a worktree, Close or Unpin and close.
- A space whose name starts with 📌 is pinned too. Unpinning removes the 📌.
- A pinned space missing for 500 ms while its machine's layout is `ready` is revived, and shown again if it was the shown space.
- A linked git worktree is revived only if it still exists 10 seconds later. A space whose folder is gone is unpinned, with a toast.
- A fourth revival within 30 seconds unpins the space.

## Built from

- One block: `{ "content": { "mod": "keep-spaces" } }` in place of the layout's spaces list. Props `part`: `list` (default), `watch` (draws nothing, only revives), `menu` (its own popup).
- `main.js` picks the part; `list.js`, `row.js`, `worktree-row.js`, `rail-cell.js`, `avatar.js`, `agent-strip.js`, `agent-mark.js`, `counts.js`, `controls.js`, `drop-line.js`, `icon-button.js` and `menu.js` draw; `pins.js` pins; `keeper.js` revives; `git.js` finds worktrees and counts commits; `plan.js` holds the decisions, tested with `npm test`.
- Shipped mods used: the icons of `workspace-chrome`, and the `worktree` dialog.
- Commands: `space.new`, `space.select`, `space.move`, `space.rename`, `space.close`, `agent.focus`.
- Programs: `hc run --bg --keep --no-parent --no-notify --label herdr.space=<id> --label herdr.tab=<new id>`, `sh` with `git rev-parse`, and `git rev-parse` and `git rev-list` every 15 seconds while the window is visible.
- Shared state: `keep-spaces.pins`; it reads `space.colors`, and restores a revived space's entry there and in `space.folders`.

## Watch out

- A mod cannot stop a space from closing. Starting a terminal labelled with the closed space's id brings that id back, but not its name.
- `hc run` without `--bg` waits for the program to end.
- Only one `list` or `watch` block per layout: two would each start a shell.
- `"place": "bottom"` in `mod.json` can wrap the whole layout in a new root. Use `"none"`.
- Set the real order only when the drawn order changes. Reacting to every change makes two screens fight.
- Do not record a space while it is being revived, or its temporary name replaces the real one.
- Labels on another machine use the id without the `<machine>/` prefix.
- Remote spaces and Windows are untested.

## Done when

- Typing `exit` in a pinned space's only tab brings it back with the same id, name and place.
- After unpinning, closing the space leaves it closed.
- Removing a pinned worktree does not bring its space back.
- At 44px wide the list is a rail, and every space is still reachable.
