import { iconButton } from "./icon-button.js";

export function controls({ space, pinned, hovered, theme, on }) {
  if (!hovered && !pinned) return [];
  const pin = iconButton({
    id: `pin-${space.id}`, icon: hovered && pinned ? "pin-off" : "pin", color: theme.dim, theme, onClick: on.pin,
    label: pinned ? "Unpin: closes with its last tab again" : "Pin: stays open when its last tab closes",
  });
  if (pinned) return [pin];
  return [iconButton({ id: `close-${space.id}`, icon: "x", label: "Close", theme, onClick: on.close }), pin];
}
