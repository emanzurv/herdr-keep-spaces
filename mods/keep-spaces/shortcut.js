const MODS = { ctrl: "control", control: "control", alt: "alt", shift: "shift", cmd: "platform", super: "platform", win: "platform" };
const MAC = { control: "⌃", alt: "⌥", shift: "⇧", platform: "⌘" };
const OTHER = { control: "Ctrl", alt: "Alt", shift: "⇧", platform: "Super" };

export function formatShortcut(keys, mac) {
  const names = mac ? MAC : OTHER;
  return (keys ?? "").split(/\s+/).filter(Boolean).map((stroke) => {
    const parts = stroke.endsWith("--") ? [...stroke.slice(0, -2).split("-"), "-"] : stroke.split("-");
    const key = parts.pop();
    const held = new Set(parts.map((p) => (p === "secondary" ? (mac ? "platform" : "control") : MODS[p])));
    return [...Object.keys(names).filter((m) => held.has(m)).map((m) => names[m]), key.charAt(0).toUpperCase() + key.slice(1)].join(mac ? "" : " ");
  }).join(", ");
}
