import { div } from "gpui-kit";

export function countMarks(git, theme) {
  const mark = (color, text) => div().flex_none().text_color(color).child(text);
  return [
    ...(git?.ahead > 0 ? [mark(theme.ansi2, `↑${git.ahead}`)] : []),
    ...(git?.behind > 0 ? [mark(theme.ansi1, `↓${git.behind}`)] : []),
  ];
}
