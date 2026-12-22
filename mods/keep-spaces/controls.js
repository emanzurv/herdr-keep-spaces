import { iconButton } from "./icon-button.js";
import { ORANGE } from "./plan.js";

export function controls({ space, pinned, hovered, theme, on }) {
  const pin = iconButton({
    id: `pin-${space.id}`, icon: pinned ? "mods/keep-spaces/pinned.svg" : "pin", color: pinned ? ORANGE : theme.foreground, faint: !pinned, theme, onClick: on.pin,
    label: pinned ? "Unpin: closes with its last tab again" : "Pin: stays open when its last tab closes",
  });
  if (pinned || !hovered) return [pin];
  return [iconButton({ id: `close-${space.id}`, icon: "x", label: "Close", theme, onClick: on.close }), pin];
}
