import { div, svg } from "gpui-kit";
import { h_flex, ScrollHandle, v_flex } from "gpui-base";
import { agents, home, machines, openOverlay, panes, run, shared, spaces, theme } from "herdr";
import { Git } from "./git.js";
import { iconButton } from "./icon-button.js";
import { close, isPinned, toggle } from "./pins.js";
import { byUrgency, colorOf, drawnOrder, dropIndex, face, flat, group, moves, shortPath } from "./plan.js";
import { railCell } from "./rail-cell.js";
import { row } from "./row.js";
import { worktreeRow } from "./worktree-row.js";

const RAIL = 160;

function places(all, live) {
  return Object.fromEntries(all.map((space) => {
    const tabs = new Set(space.tabs.map((tab) => tab.id));
    const cwd = live.find((pane) => pane.cwd && tabs.has(pane.tab))?.cwd ?? space.folder;
    return [space.id, { cwd, machine: space.machine ?? null, branch: space.branch }];
  }));
}

export class List {
  constructor(cx, keeper) {
    this.keeper = keeper;
    this.git = new Git();
    this.width = null;
    this.hovered = null;
    this.drag = null;
    this.drop = null;
    this.scroll = ScrollHandle.new();
    this.revealed = null;
    this.folded = new Set(JSON.parse(localStorage.getItem("keep-spaces.folded") ?? "[]"));
    this.ordered = null;
    cx.timer.every(1000, (cx) => {
      const where = places(spaces(), panes());
      this.git.refresh(Object.values(where), cx);
      this.syncOrder(where);
    });
  }

  syncOrder(where) {
    const all = spaces();
    if (this.drag || this.keeper.busy.size || this.keeper.view().some((s) => s.ghost) || machines().some((m) => m.layout === "loading") || all.some((s) => where[s.id].cwd && !this.git.of(where[s.id]))) return;
    const target = drawnOrder(all, group(all, isPinned, (s) => this.git.of(where[s.id])));
    const key = JSON.stringify(target);
    if (key === this.ordered) return;
    this.ordered = key;
    for (const move of moves(all.map((s) => s.id), target)) run("space.move", move);
  }

  release(cx, space) {
    const { drag, drop } = this;
    this.drag = null;
    this.drop = null;
    if (drag && drop) {
      const index = dropIndex(spaces(), drag, drop.id, drop.pos === "after");
      if (index) run("space.move", { id: drag, index });
    } else if (drag && drag === space?.id) run("space.select", { id: drag });
    cx.notify();
  }

  aim(e, space, root, cx) {
    if (!this.drag) return;
    const from = spaces().find((s) => s.id === this.drag);
    const fits = from && from.id !== root.id && (from.machine ?? null) === (root.machine ?? null) && isPinned(from) === isPinned(root);
    const pos = space === root && (e.local_position?.y ?? 0) < (e.bounds?.height ?? 0) / 2 ? "before" : "after";
    const next = fits ? { id: root.id, pos } : null;
    if (next?.id === this.drop?.id && next?.pos === this.drop?.pos) return;
    this.drop = next;
    cx.notify();
  }

  handlers(space, root, git) {
    return {
      select: () => run("space.select", { id: space.id }),
      press: () => { this.drag = space.id; this.fixed = space !== root; this.drop = null; },
      move: (e, cx) => { if (!this.fixed) this.aim(e, space, root, cx); },
      release: (_e, cx) => { cx.stop_propagation(); this.release(cx, space); },
      menu: () => openOverlay({ mod: "keep-spaces", kind: "popup", width: 210, height: 280, props: { part: "menu", space: space.id, git } }),
      pin: (cx) => { toggle(space); cx.notify(); },
      close: () => close(space),
      hover: (inside, cx) => {
        const next = inside ? space.id : this.hovered === space.id ? null : this.hovered;
        if (next === this.hovered) return;
        this.hovered = next;
        cx.notify();
      },
    };
  }

  reveal(pinned, rest, rail, hasPinned) {
    const heads = hasPinned ? 1 : 0;
    const top = pinned.findIndex((s) => s.active);
    const low = rest.findIndex((s) => s.active);
    const at = top >= 0 ? (top === 0 ? 0 : top + (rail ? 0 : heads)) : low >= 0 ? pinned.length + low + heads + (rail ? 0 : 1) : -1;
    if (at === this.revealed) return;
    this.revealed = at;
    if (at >= 0) this.scroll.scroll_to_item(at);
  }

  heading(key, text, count, t, action) {
    const folded = this.folded.has(key);
    return h_flex().id(`section-${key}`).h(30).flex_none().px(8).gap(6).items_center().text_size(12).text_color(t.dim).cursor_pointer()
      .hover((s) => s.text_color(t.foreground))
      .on_click((_e, cx) => {
        folded ? this.folded.delete(key) : this.folded.add(key);
        localStorage.setItem("keep-spaces.folded", JSON.stringify([...this.folded]));
        cx.notify();
      })
      .child(text)
      .child(div().text_size(11).opacity(0.7).child(String(count)))
      .when(folded, (el) => el.child(svg("mods/workspace-chrome/chevron-right.svg").size(10).flex_none()))
      .child(div().flex_1())
      .when(Boolean(action), (el) => el.child(action));
  }

  visible(key, entries, rail) {
    if (rail || !this.folded.has(key)) return entries;
    return flat(entries).filter((space) => space.active).map((space) => ({ space, kids: [] }));
  }

  render() {
    const t = theme();
    const all = this.keeper.view();
    const rail = this.width !== null && this.width < RAIL;
    const where = places(all, panes());
    const colors = shared("space.colors");
    const gitOf = (space) => this.git.of(where[space.id]);
    const split = group(all, isPinned, gitOf);
    const pinned = this.visible("pinned", split.pinned, rail);
    const rest = this.visible("spaces", split.rest, rail);
    const working = agents();
    this.reveal(flat(pinned), flat(rest), rail, split.pinned.length > 0);
    const draw = ({ space: root, kids }) => [root, ...kids].map((space, i, rows) => {
      const color = colorOf(space.id, colors);
      const last = i === rows.length - 1;
      const pos = this.drop?.id === root.id ? this.drop.pos : null;
      const git = gitOf(space);
      return (rail ? railCell : i ? worktreeRow : row)({
        space, theme: t, face: face(space), fill: t[color] ?? color, pinned: isPinned(space), last,
        hovered: this.hovered === space.id && !this.drag, drop: (pos === "before" && i === 0) || (pos === "after" && last) ? pos : null,
        path: shortPath(where[space.id].cwd, space.machine ? null : home()), git,
        agents: byUrgency(working.filter((agent) => agent.space === space.id)), on: this.handlers(space, root, git?.linked ? "linked" : space.branch || git ? "main" : null),
      });
    });
    const add = iconButton({ id: "new-space", icon: "plus", label: "New space", theme: t, onClick: () => run("space.new") });
    return v_flex().id("keep-spaces").size_full().min_h(0).bg(t.chrome)
      .on_size_change((size, cx) => { if (size.width !== this.width) { this.width = size.width; this.revealed = null; cx.notify(); } })
      .on_mouse_up("left", (_e, cx) => { if (this.drag) this.release(cx, null); })
      .child(
        v_flex().id("keep-spaces-list").flex_1().min_h(0).px(rail ? 0 : 6).pb(6).gap(2).overflow_y_scrollbar().track_scroll(this.scroll)
          .when(rail, (el) => el.items_center())
          .when(!rail && split.pinned.length > 0, (el) => el.child(this.heading("pinned", "Pinned", flat(split.pinned).length, t)))
          .children(pinned.flatMap(draw))
          .when(rail && pinned.length > 0, (el) => el.child(div().h(1).w(22).my(4).flex_none().bg(t.border)))
          .when(!rail, (el) => el.child(this.heading("spaces", "Spaces", flat(split.rest).length, t, add)))
          .children(rest.flatMap(draw))
          .when(rail, (el) => el.child(add)),
      );
  }
}
