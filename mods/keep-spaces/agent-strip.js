import { div } from "gpui-kit";
import { agentMark } from "./agent-mark.js";

const SHOWN = 3;

export function agentStrip(agents, theme) {
  const more = agents.length - SHOWN;
  return [
    ...agents.slice(0, SHOWN).map((agent) => agentMark(agent, theme)),
    ...(more > 0 ? [div().flex_none().text_size(10.5).text_color(theme.dim).child(`+${more}`)] : []),
  ];
}
