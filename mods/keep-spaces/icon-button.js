import { svg } from "gpui-kit";
import { h_flex } from "gpui-base";

export function iconButton({ id, icon, label, color, faint, theme, onClick }) {
  return h_flex()
    .id(id)
    .size(20)
    .flex_none()
    .rounded(5)
    .items_center()
    .justify_center()
    .cursor_pointer()
    .text_color(color ?? theme.dim)
    .hover((s) => s.bg(theme.raised).text_color(color ?? theme.foreground))
    .tooltip(label)
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click((_e, cx) => {
      cx.stop_propagation();
      onClick(cx);
    })
    .when(Boolean(faint), (el) => el.opacity(0.4).hover((s) => s.opacity(1)))
    .child(svg(icon.includes("/") ? icon : `mods/workspace-chrome/${icon}.svg`).size(13).flex_none());
}
