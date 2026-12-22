import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";

const loud = (status) => status === "blocked" || status === "done";

export function avatar({ face, fill, status, strong, theme }) {
  return h_flex()
    .relative()
    .size(26)
    .flex_none()
    .rounded(7)
    .items_center()
    .justify_center()
    .child(div().absolute().left(0).top(0).size(26).rounded(7).bg(face.emoji ? theme.raised : fill).opacity(face.emoji ? 1 : strong ? 0.3 : 0.16))
    .child(div().text_size(face.emoji ? 14 : 11).font_semibold().text_color(fill).child(face.emoji ?? face.initials))
    .when(loud(status), (el) => el.child(div().absolute().right(-3).top(-2).size(10).rounded(5).border_2().border_color(theme.chrome).bg(theme[status])))
    .when(status === "working", (el) =>
      el.child(
        h_flex().absolute().right(-4).top(-3).size(13).rounded(7).bg(theme.chrome).items_center().justify_center()
          .child(svg("mods/workspace-chrome/spinner.svg").size(10).text_color(theme.working).spin(900)),
      ),
    );
}
