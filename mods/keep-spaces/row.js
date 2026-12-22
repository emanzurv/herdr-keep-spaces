import { div } from "gpui-kit";
import { h_flex, v_flex } from "gpui-base";
import { agentMark } from "./agent-mark.js";
import { avatar } from "./avatar.js";
import { iconButton } from "./icon-button.js";

const AGENTS = 3;
const NEEDS = { blocked: "Needs you", done: "Finished" };

function detail({ space, path, counts, agents, theme }) {
  const tabs = space.tabs.length;
  const part = (color, text) => div().flex_none().text_color(color).child(text);
  return h_flex()
    .flex_1()
    .min_w(0)
    .gap(5)
    .items_center()
    .text_size(11)
    .text_color(theme.dim)
    .when(Boolean(space.machine), (el) => el.child(part(theme.muted, space.machine)))
    .child(div().min_w(0).truncate().child(space.branch || path))
    .when(counts?.ahead > 0, (el) => el.child(part(theme.ansi2, `↑${counts.ahead}`)))
    .when(counts?.behind > 0, (el) => el.child(part(theme.ansi1, `↓${counts.behind}`)))
    .when(tabs > 1 && !agents.length, (el) => el.child(part(theme.dim, `${tabs} tabs`)));
}

export function row(item) {
  const { space, face, fill, pinned, hovered, theme, drop, agents, on } = item;
  const shown = agents.slice(0, AGENTS);
  const line = (el) => el.absolute().left(8).right(8).h(2).rounded(1).bg(theme.accent);
  return h_flex()
    .relative()
    .id(`space-${space.id}`)
    .h(42)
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
    .when(space.active, (el) => el.child(div().absolute().left(0).top(11).w(3).h(18).rounded(2).bg(theme.accent)))
    .child(avatar({ face, fill, strong: space.active, theme }))
    .child(
      v_flex().flex_1().min_w(0)
        .child(h_flex().h(20).gap(2).items_center()
          .child(div().flex_1().min_w(0).truncate().text_size(13).text_color(space.active ? theme.foreground : theme.muted).when(space.active, (el) => el.font_medium()).child(face.text))
          .when(Boolean(NEEDS[space.status]) && !hovered, (el) => el.child(div().flex_none().text_size(11).font_medium().text_color(theme[space.status]).child(NEEDS[space.status])))
          .when(hovered && !pinned, (el) => el.child(iconButton({ id: `close-${space.id}`, icon: "x", label: "Close", theme, onClick: on.close })))
          .when(hovered || pinned, (el) =>
            el.child(iconButton({
              id: `pin-${space.id}`, icon: hovered && pinned ? "pin-off" : "pin", theme, onClick: on.pin,
              color: theme.dim,
              label: pinned ? "Unpin: closes with its last tab again" : "Pin: stays open when its last tab closes",
            }))))
        .child(h_flex().h(16).gap(4).items_center().child(detail(item)).children(shown.map((agent) => agentMark(agent, theme)))
          .when(agents.length > shown.length, (el) => el.child(div().flex_none().text_size(10.5).text_color(theme.dim).child(`+${agents.length - shown.length}`)))),
    );
}
