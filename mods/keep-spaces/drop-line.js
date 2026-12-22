import { div } from "gpui-kit";

export function dropLine(drop, theme) {
  const line = div().absolute().left(8).right(8).h(2).rounded(1).bg(theme.accent);
  return drop === "before" ? line.top(-1) : line.bottom(-1);
}
