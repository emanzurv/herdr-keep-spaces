import { div, svg } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { avatar } from "./avatar.js";
import { iconButton } from "./icon-button.js";

function detail({ space, path, counts, theme }) {
  const tabs = space.tabs.length;
  const part = (color, text) => div().flex_none().text_color(color).child(text);
  const needs = space.status === "blocked" ? "Needs you" : space.status === "done" ? "Finished" : null;
  return h_flex()
    .gap(5)
    .items_center()
    .min_w(0)
    .text_size(11)
    .text_color(theme.dim)
    .when(Boolean(needs), (el) => el.child(part(theme[space.status], needs)))
    .when(Boolean(space.machine), (el) => el.child(part(theme.muted, space.machine)))
    .when(Boolean(space.branch), (el) => el.child(svg("mods/workspace-chrome/git-branch.svg").size(10).flex_none().text_color(theme.dim)))
    .child(div().min_w(0).truncate().child(space.branch || path))
    .when(counts?.ahead > 0, (el) => el.child(part(theme.ansi2, `↑${counts.ahead}`)))
    .when(counts?.behind > 0, (el) => el.child(part(theme.ansi1, `↓${counts.behind}`)))
    .when(tabs > 1, (el) => el.child(part(theme.dim, `· ${tabs} tabs`)));
}

export function row(item) {
  const { space, face, fill, pinned, hovered, theme, drop, on } = item;
  const line = (el) => el.absolute().left(8).right(8).h(2).rounded(1).bg(theme.accent);
  return h_flex()
    .relative()
    .id(`space-${space.id}`)
    .h(40)
    .flex_none()
    .px(8)
    .gap(10)
    .items_center()
    .rounded(8)
    .cursor_pointer()
    .when(space.active, (el) => el.bg(theme.selected))
    .when(!space.active, (el) => el.hover((s) => s.bg(theme.hover)))
    .on_hover(on.hover)
    .on_mouse_down("left", on.press)
    .on_mouse_move(on.move)
    .on_mouse_up("left", on.release)
    .on_mouse_down("right", on.menu)
    .when(drop === "before", (el) => el.child(line(div()).top(-1)))
    .when(drop === "after", (el) => el.child(line(div()).bottom(-1)))
    .child(avatar({ face, fill, status: space.status, theme }))
    .child(
      v_flex().flex_1().min_w(0).gap(0)
        .child(div().truncate().text_size(13).text_color(space.active || pinned ? theme.foreground : theme.muted).when(space.active, (el) => el.font_medium()).child(face.text))
        .child(detail(item)),
    )
    .when(hovered && !pinned, (el) => el.child(iconButton({ id: `close-${space.id}`, icon: "x", label: "Close", theme, onClick: on.close })))
    .when(hovered || pinned, (el) =>
      el.child(iconButton({
        id: `pin-${space.id}`, icon: hovered && pinned ? "pin-off" : "pin", theme, onClick: on.pin,
        color: pinned && !hovered ? theme.accent : theme.dim,
        label: pinned ? "Unpin: closes with its last tab again" : "Pin: stays open when its last tab closes",
      })));
}
