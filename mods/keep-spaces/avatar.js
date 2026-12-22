import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";

const loud = (status) => status === "blocked" || status === "done";

export function avatar({ face, fill, status, theme }) {
  return h_flex()
    .relative()
    .size(26)
    .flex_none()
    .rounded(7)
    .items_center()
    .justify_center()
    .when(!face.emoji, (el) => el.bg(fill).text_color(theme.chrome).text_size(12.5).font_semibold().child(face.letter))
    .when(Boolean(face.emoji), (el) => el.bg(theme.raised).text_size(14).child(face.emoji))
    .when(loud(status), (el) => el.child(div().absolute().right(-3).top(-2).size(10).rounded(5).border_2().border_color(theme.chrome).bg(theme[status])))
    .when(status === "working", (el) =>
      el.child(
        h_flex().absolute().right(-4).top(-3).size(13).rounded(7).bg(theme.chrome).items_center().justify_center()
          .child(svg("mods/workspace-chrome/spinner.svg").size(10).text_color(theme.working).spin(900)),
      ),
    );
}
