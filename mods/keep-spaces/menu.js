import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { closeOverlay, keys, openOverlay, props, run, spaces, theme, window } from "herdr";
import { close, isPinned, toggle } from "./pins.js";
import { ORANGE } from "./plan.js";
import { formatShortcut } from "./shortcut.js";

const worktree = (space, action) => openOverlay({
  mod: "worktree", kind: "dialog", width: action === "open" ? 560 : 440, height: action === "open" ? 480 : 260, props: { space: space.id, action },
});

const hint = (name) => formatShortcut(keys().find((k) => k.section === "global" && k.action === name)?.keys, window()?.platform === "macos");

function items(space, git) {
  const pinned = isPinned(space);
  return [
    { icon: pinned ? "mods/keep-spaces/pinned.svg" : "pin", color: pinned ? ORANGE : null, label: pinned ? "Unpin" : "Pin", act: () => toggle(space) },
    { icon: "square-pen", label: "Rename", rule: true, hint: hint("space.rename"), act: () => run("space.rename", { id: space.id }) },
    ...(git ? [
      { icon: "git-branch", label: "New worktree", act: () => worktree(space, "new") },
      { icon: "git-branch", label: "Open worktree", act: () => worktree(space, "open") },
    ] : []),
    ...(git === "linked" ? [{ icon: "git-branch", label: "Remove worktree", act: () => worktree(space, "remove") }] : []),
    { icon: "x", label: pinned ? "Unpin and close" : "Close", rule: true, hint: hint("space.close"), act: () => close(space) },
  ];
}

export class Menu {
  constructor(cx) {
    this.handle = cx.focus_handle();
    this.handle.focus();
    this.at = 0;
  }

  choose(item) {
    closeOverlay(props().overlay);
    item.act();
  }

  key(e, list, cx) {
    if (e.key === "down") this.at = (this.at + 1) % list.length;
    else if (e.key === "up") this.at = (this.at + list.length - 1) % list.length;
    else if (e.key === "enter") this.choose(list[this.at]);
    else if (e.key === "escape") closeOverlay(props().overlay);
    else return;
    cx.stop_propagation();
    cx.notify();
  }

  render() {
    const t = theme();
    const space = spaces().find((s) => s.id === props().space);
    if (!space) return div();
    const list = items(space, props().git);
    return v_flex().id("space-menu").track_focus(this.handle).on_key_down((e, cx) => this.key(e, list, cx)).w_full().min_h(0).p(5).bg(t.popover).text_size(12.8)
      .children(list.map((item, i) =>
        v_flex().flex_none()
          .when(Boolean(item.rule), (el) => el.child(div().mx(7).my(4).h(1).bg(t.border)))
          .child(h_flex().id(`item-${i}`).h(31).px(8).gap(9).rounded(7).items_center().text_color(t.foreground)
            .when(i === this.at, (el) => el.bg(t.selected)).hover((s) => s.bg(t.hover))
            .on_click(() => this.choose(item))
            .child(svg(item.icon.includes("/") ? item.icon : `mods/workspace-chrome/${item.icon}.svg`).size(14).flex_none().text_color(item.color ?? t.muted))
            .child(div().flex_1().child(item.label))
            .child(div().text_size(11).text_color(t.dim).child(item.hint ?? "")))));
  }
}
