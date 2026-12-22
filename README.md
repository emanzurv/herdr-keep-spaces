# Keep Spaces

![Keep Spaces](preview.png)

A spaces list for the [Herdr](https://herdr.dev) desktop app with pinned spaces that stay open.

Herdr closes a space when its last tab closes. Pin a space and it stays: when its last tab closes, by the × button, Cmd+W, `exit`, Ctrl+D or a script, its row never leaves the list and a fresh shell opens in it right away.

![A normal space closes with its last tab; a pinned one stays](media/demo.gif)

- **Pin:** click the pin on a space, or right-click → Pin. It turns orange. Click it again to unpin.
- **Pinned spaces** sit in their own section on top.
- **Two-line rows:** the name, then the branch, commits ahead and behind, and machine.
- **Worktrees** sit under their repo in short rows, even when the repo is pinned. Pin a worktree on its own to move it to the top.
- **Agents on each space:** their icons, with a spinner while they work and a dot when they stop. Click one to go to it. "Needs you" and "Finished" show beside the space's name.
- **Sections fold:** click a heading. The active space stays visible.
- **Drag** to reorder within a section; worktrees move with their repo. **Right-click** for Herdr's own space menu, with Pin on top.
- **Narrow sidebar:** the list becomes a rail of icons.

It needs no other community mod. It takes the place of the spaces list in your sidebar.

## Install

Ask your agent in Herdr: *"Add the mod at github.com/emanzurv/herdr-keep-spaces and use it as my spaces list"*.

By hand:

1. Copy `mods/keep-spaces` to `~/.config/herdr-app/mods/keep-spaces`.
2. If you use a layout that ships with Herdr, duplicate it first: `herdr-app do layout.clone --name main --as my-main`.
3. In your layout, `~/.config/herdr-app/layouts/<name>.json`, find the block with `"id": "spaces"` and set its content:

   ```json
   "content": { "mod": "keep-spaces" }
   ```

### Keep your own spaces list

To use only the pinning, leave your list alone and add this block to a column of your layout. It draws nothing.

```json
{ "id": "keep-spaces", "type": "block", "content": { "mod": "keep-spaces", "props": { "part": "watch" } }, "size": { "px": 0 } }
```

Then pin a space by starting its name with 📌. That works with the list above too. Use one of the two blocks in a layout, not both.

## Limits

- The space survives, not what ran in it. Programs in the closed tab are gone, and a new shell starts in the folder the space was last in.
- There are no folders for spaces.
- A worktree is grouped only while a space for its main checkout is open. Until git answers, about a second, a new one stands alone.
- Herdr's own space order is changed to match the list, so the next and previous space keys follow it.
- To really close a pinned space, right-click → Unpin and close.
- Herdr still asks "Close space?" on the last tab. Confirm it; the space stays.
- It works while the layout containing the block is shown. Spaces closed in the meantime come back when that layout is shown again.
- For a moment, about a tenth of a second, Herdr shows the next space's terminal before the fresh shell.
- A reopened space gets a new id inside Herdr. Its name, place, color, icon and sidebar folder carry over; another mod's own settings for it may not.
- If the space's folder was deleted, it is unpinned instead. Removing a pinned worktree works as usual: its space goes a second or so after the folder does.
- If the shell closes over and over (more than 3 times in 30 seconds), the mod lets that space go and says so.
- Spaces on other machines are supported in code but have not been tested. Windows has not been tested either.

## What it runs

`sh` with `git rev-parse` to check the folder, and `git rev-parse` and `git rev-list` for worktrees and commits ahead and behind, on the space's machine. No network access. It stores its list in Herdr's shared state under `keep-spaces.pins`, and restores the space's entry in `space.colors`, `space.icons` and `space.folders`.

## For sidebar authors

Optional: a sidebar can offer its own pin button by adding or removing `{ "<space id>": { "name", "named", "machine" } }` in the shared value `keep-spaces.pins`. The mod fills in the rest.

## Develop

```sh
npm test
herdr-app check mods/keep-spaces
```

MIT
