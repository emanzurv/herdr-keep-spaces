import { svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { avatar } from "./avatar.js";
import { ORANGE } from "./plan.js";

export function railCell({ space, face, fill, pinned, theme, on }) {
  return h_flex()
    .relative()
    .id(`space-${space.id}`)
    .size(38)
    .flex_none()
    .rounded(9)
    .items_center()
    .justify_center()
    .cursor_pointer()
    .when(space.active, (el) => el.bg(theme.selected))
    .when(!space.active, (el) => el.hover((s) => s.bg(theme.hover)))
    .tooltip(face.text)
    .on_click(on.select)
    .on_mouse_down("right", on.menu)
    .child(avatar({ face, fill, status: space.status, theme }))
    .when(pinned, (el) => el.child(h_flex().absolute().right(1).bottom(1).child(svg("mods/keep-spaces/pinned.svg").size(10).text_color(ORANGE))));
}
