import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { closeOverlay, openOverlay, props, run, spaces, theme } from "herdr";
import { close, isPinned, toggle } from "./pins.js";

const worktree = (space, action) => openOverlay({
  mod: "worktree", kind: "dialog", width: action === "open" ? 560 : 440, height: action === "open" ? 480 : 260, props: { space: space.id, action },
});

function items(space) {
  const pinned = isPinned(space);
  return [
    { icon: pinned ? "pin-off" : "pin", label: pinned ? "Unpin" : "Pin", act: () => toggle(space) },
    { icon: "square-pen", label: "Rename", act: () => run("space.rename", { id: space.id }) },
    ...(space.branch ? [
      { icon: "git-branch", label: "New worktree", rule: true, act: () => worktree(space, "new") },
      { icon: "git-branch", label: "Open worktree", act: () => worktree(space, "open") },
      ...(props().linked ? [{ icon: "git-branch", label: "Remove worktree", act: () => worktree(space, "remove") }] : []),
    ] : []),
    { icon: "x", label: pinned ? "Unpin and close" : "Close", rule: true, act: () => close(space) },
  ];
}

export class Menu {
  constructor(cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.at = -1;
  }

  choose(item, cx) {
    closeOverlay(props().overlay);
    item.act();
    cx.stop_propagation();
  }

  key(e, list, cx) {
    if (e.key === "down") this.at = (this.at + 1) % list.length;
    else if (e.key === "up") this.at = (Math.max(this.at, 0) - 1 + list.length) % list.length;
    else if (e.key === "enter" && list[this.at]) return this.choose(list[this.at], cx);
    else if (e.key === "escape") closeOverlay(props().overlay);
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  render() {
    const t = theme();
    const space = spaces().find((s) => s.id === props().space);
    if (!space) return div();
    const list = items(space);
    return v_flex().id("space-menu").track_focus(this.handle).on_key_down((e, cx) => this.key(e, list, cx)).w_full().p(5).bg(t.popover).text_size(12.5).text_color(t.foreground)
      .children(list.map((item, i) =>
        v_flex().flex_none()
          .when(Boolean(item.rule), (el) => el.child(div().h(1).my(4).bg(t.border)))
          .child(h_flex().id(`item-${i}`).h(28).px(8).gap(9).items_center().rounded(6).cursor_pointer()
            .when(i === this.at, (el) => el.bg(t.hover)).hover((s) => s.bg(t.hover))
            .on_click((_e, cx) => this.choose(item, cx))
            .child(svg(`mods/workspace-chrome/${item.icon}.svg`).size(13).flex_none().text_color(t.muted))
            .child(item.label))));
  }
}
