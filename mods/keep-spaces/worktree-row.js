import { div, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { agentStrip } from "./agent-strip.js";
import { controls } from "./controls.js";
import { countMarks } from "./counts.js";
import { dropLine } from "./drop-line.js";
import { NEEDS } from "./plan.js";

export function worktreeRow(item) {
  const { space, face, git, last, hovered, theme, drop, agents, on } = item;
  const branch = space.branch && space.branch !== face.text ? space.branch : null;
  return h_flex()
    .relative()
    .id(`space-${space.id}`)
    .h(28)
    .flex_none()
    .pl(44)
    .pr(8)
    .gap(6)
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
    .child(div().absolute().left(20).top(-2).w(1).h(last ? 16 : 30).bg(theme.border))
    .child(div().absolute().left(20).top(14).w(8).h(1).bg(theme.border))
    .when(space.active, (el) => el.child(div().absolute().left(0).top(6).w(3).h(16).rounded(2).bg(theme.accent)))
    .when(Boolean(drop), (el) => el.child(dropLine(drop, theme)))
    .child(h_flex().absolute().left(30).child(svg("mods/workspace-chrome/git-branch.svg").size(11).flex_none().text_color(space.active ? theme.foreground : theme.dim)))
    .child(div().flex_initial().min_w(40).truncate().text_size(12.5).text_color(space.active ? theme.foreground : theme.muted).child(face.text))
    .child(h_flex().flex_1().min_w(0).gap(5).items_center().text_size(11).text_color(theme.dim)
      .when(Boolean(branch), (el) => el.child(div().min_w(0).truncate().child(branch)))
      .children(countMarks(git, theme)))
    .when(Boolean(NEEDS[space.status]) && !hovered, (el) => el.child(div().flex_none().text_size(11).font_medium().text_color(theme[space.status]).child(NEEDS[space.status])))
    .children(agentStrip(agents, theme))
    .children(controls(item));
}
