import { div, image, svg } from "gpui-kit";
import { h_flex } from "gpui-base";
import { run } from "herdr";

const SAYS = { working: "working", blocked: "needs you", done: "finished", idle: "idle" };

export function agentMark(agent, theme) {
  const { program, status } = agent;
  const icon = program.icon ?? "icons/agent.svg";
  const quiet = status === "idle";
  return h_flex()
    .id(`agent-${agent.address}`)
    .h(16)
    .px(3)
    .gap(3)
    .flex_none()
    .items_center()
    .rounded(4)
    .cursor_pointer()
    .hover((s) => s.bg(theme.raised))
    .tooltip(`${agent.title || program.name}: ${SAYS[status] ?? status}`)
    .on_mouse_down("left", (_e, cx) => cx.stop_propagation())
    .on_click((_e, cx) => {
      cx.stop_propagation();
      run("agent.focus", { terminal: agent.address });
    })
    .child(h_flex().flex_none().opacity(quiet ? 0.45 : 1)
      .child(program.tint || !program.icon ? svg(icon).size(12).flex_none().text_color(theme.muted) : image(icon).w(12).h(12).flex_none()))
    .when(status === "working", (el) => el.child(svg("mods/workspace-chrome/spinner.svg").size(10).flex_none().text_color(theme.working).spin(900)))
    .when(status === "blocked" || status === "done", (el) => el.child(div().size(6).rounded(3).flex_none().bg(theme[status])));
}
