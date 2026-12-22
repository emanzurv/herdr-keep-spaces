export const GRACE = 500;
export const LOOP_WINDOW = 5_000;
export const LOOP_LIMIT = 3;
export const MARK = "📌";
export const ORANGE = "#fb923c";

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export const marked = (space) => space.named && space.name.startsWith(MARK);

const lists = (folders) => [
  [null, folders?.root ?? []],
  ...(folders?.root ?? []).filter((e) => e && typeof e === "object").map((f) => [f.id, f.spaces ?? []]),
];

export function filed(folders, id) {
  for (const [folder, list] of lists(folders)) {
    const at = list.indexOf(id);
    if (at >= 0) return { folder, at };
  }
  return null;
}

export function refile(folders, id, slot) {
  const next = JSON.parse(JSON.stringify(folders));
  const all = lists(next);
  const target = all.find(([folder]) => folder === slot.folder)?.[1];
  if (!target) return folders;
  for (const [, list] of all) if (list.includes(id)) list.splice(list.indexOf(id), 1);
  target.splice(slot.at, 0, id);
  return next;
}

export function snapshot(space, all, panes, { colors, folders } = {}, before) {
  const tabs = new Set(space.tabs.map((tab) => tab.id));
  const cwd = panes.find((pane) => pane.cwd && tabs.has(pane.tab))?.cwd;
  return {
    name: space.name,
    named: space.named,
    machine: space.machine ?? null,
    cwd: cwd ?? before?.cwd ?? space.folder ?? "",
    branch: space.branch ?? null,
    place: all.filter((s) => (s.machine ?? null) === (space.machine ?? null)).findIndex((s) => s.id === space.id),
    color: before?.color && !colors?.[space.id] ? before.color : colorOf(space.id, colors),
    filed: filed(folders, space.id) ?? before?.filed ?? null,
    ...(before?.by ? { by: before.by } : {}),
  };
}

export function step(memory, { pins, spaces, panes, machines, look, now, busy = new Set() }) {
  const next = { ...pins };
  const missing = {};
  const active = { ...memory.active };
  const revive = [];
  const beside = (name) => spaces.some((s) => (s.machine ?? null) === name);
  const ready = (name) => machines.some((m) => (m.name ?? null) === name && m.layout === "ready");
  for (const space of spaces) {
    if (!pins[space.id] && !busy.has(space.id) && marked(space)) {
      next[space.id] = snapshot(space, spaces, panes, look, { by: "name" });
      active[space.id] = space.active;
    }
  }
  for (const [id, pin] of Object.entries(pins)) {
    if (busy.has(id)) continue;
    const space = spaces.find((s) => s.id === id);
    if (space && pin.by === "name" && !marked(space)) {
      delete next[id];
      continue;
    }
    if (space) {
      next[id] = snapshot(space, spaces, panes, look, pin);
      active[id] = space.active;
      continue;
    }
    if (!ready(pin.machine)) continue;
    missing[id] = memory.missing?.[id] ?? now;
    const watched = memory.active?.[id] !== undefined && beside(pin.machine);
    if (watched || now - missing[id] >= GRACE) revive.push(id);
  }
  return { memory: { missing, active }, pins: next, changed: !same(next, pins), revive };
}

export function attempt(times = [], now) {
  const recent = times.filter((t) => now - t < LOOP_WINDOW);
  return { times: [...recent, now], looping: recent.length >= LOOP_LIMIT };
}

export function heirOf(all, pin, before) {
  return all.find((s) => !before.has(s.id) && machineOf(s) === pin.machine && (pin.named ? s.name === pin.name : !pin.cwd || s.folder === pin.cwd));
}

export function placeIndex(all, pin) {
  const mine = all.filter((s) => machineOf(s) === pin.machine).length;
  return Math.max(all.findIndex((s) => machineOf(s) === pin.machine), 0) + Math.min(pin.place, Math.max(mine - 1, 0)) + 1;
}

export const succeed = (pins, id, next) => Object.fromEntries(Object.entries(pins).filter(([key]) => key !== next).map(([key, pin]) => [key === id ? next : key, pin]));

export function kept(all, pins, { machines, busy, active }) {
  const out = all.map((space) => (busy.has(space.id) && pins[space.id] ? { ...space, name: pins[space.id].name, named: pins[space.id].named } : space));
  for (const [id, pin] of Object.entries(pins)) {
    if (pin.place === undefined || all.some((s) => s.id === id)) continue;
    if (!machines.some((m) => (m.name ?? null) === pin.machine && m.layout === "ready")) continue;
    const block = out.findIndex((s) => machineOf(s) === pin.machine);
    const size = out.filter((s) => machineOf(s) === pin.machine).length;
    const at = block < 0 ? out.length : block + Math.min(pin.place, size);
    out.splice(at, 0, { id, name: pin.name, named: pin.named, machine: pin.machine, folder: pin.cwd, branch: pin.branch ?? null, active: false, status: null, tabs: [], ghost: true });
  }
  const shown = Object.keys(pins).find((id) => active?.[id] && (busy.has(id) || out.some((s) => s.id === id && s.ghost)));
  return shown ? out.map((s) => ({ ...s, active: s.id === shown })) : out;
}

const machineOf = (space) => space.machine ?? null;

export function pinnedIndex(all, space, isPinned) {
  const before = all.filter((s) => s.id !== space.id && machineOf(s) === machineOf(space) && isPinned(s)).length;
  const first = all.findIndex((s) => machineOf(s) === machineOf(space));
  return first + before + 1;
}

export const NEEDS = { blocked: "Needs you", done: "Finished" };

export function group(all, isPinned, gitOf) {
  const mains = new Map();
  for (const space of all) {
    const git = gitOf(space);
    if (git?.repo && !git.linked && !mains.has(git.repo)) mains.set(git.repo, space);
  }
  const parent = (space) => {
    const git = gitOf(space);
    const main = git?.linked ? mains.get(git.repo) : null;
    return main && (isPinned(main) || !isPinned(space)) ? main : null;
  };
  const entries = all.filter((s) => !parent(s)).map((space) => ({ space, kids: all.filter((s) => parent(s) === space) }));
  return { pinned: entries.filter((e) => isPinned(e.space)), rest: entries.filter((e) => !isPinned(e.space)) };
}

export const flat = (entries) => entries.flatMap(({ space, kids }) => [space, ...kids]);

export function drawnOrder(all, { pinned, rest }) {
  const drawn = flat([...pinned, ...rest]);
  const hosts = [...new Set(all.map(machineOf))];
  return hosts.flatMap((host) => drawn.filter((s) => machineOf(s) === host)).map((s) => s.id);
}

export function moves(order, target) {
  const now = [...order];
  const out = [];
  target.forEach((id, i) => {
    const from = now.indexOf(id);
    if (from === i) return;
    now.splice(i, 0, now.splice(from, 1)[0]);
    out.push({ id, index: i + 1 });
  });
  return out;
}

export function dropIndex(all, id, target, after) {
  const from = all.find((s) => s.id === id);
  const to = all.find((s) => s.id === target);
  if (!from || !to || from === to || machineOf(from) !== machineOf(to)) return null;
  const rest = all.filter((s) => s.id !== id);
  return rest.indexOf(to) + (after ? 1 : 0) + 1;
}

const EMOJI = /^(?:\p{Regional_Indicator}{2}|\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F)(?:\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic}\uFE0F?)*/u;

export function initials(text) {
  const words = text.split(/[^\p{L}\p{N}]+|(?<=\p{Ll})(?=\p{Lu})/u).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words.at(-1)].map((w) => [...w][0]) : [...(words[0] ?? "?")].slice(0, 2);
  return picked.join("").toUpperCase();
}

const URGENCY = { blocked: 0, done: 1, working: 2, idle: 3 };

export const byUrgency = (agents) => [...agents].sort((a, b) => (URGENCY[a.status] ?? 4) - (URGENCY[b.status] ?? 4));

export function face(space) {
  const name = marked(space) ? space.name.slice(MARK.length).trim() || space.name : space.name;
  const emoji = EMOJI.exec(name)?.[0];
  const text = emoji ? name.slice(emoji.length).trim() || name : name;
  return { emoji: emoji ?? null, initials: initials(text), text };
}

const PALETTE = ["ansi6", "ansi3", "ansi4", "ansi5", "ansi2", "ansi1"];

export function colorOf(id, colors) {
  if (colors?.[id]) return colors[id];
  let sum = 0;
  for (const c of id) sum = (sum * 31 + c.codePointAt(0)) % 9973;
  return PALETTE[sum % PALETTE.length];
}

export function shortPath(path, home) {
  if (!path) return "";
  if (path === home) return "~";
  const short = home && path.startsWith(`${home}/`) ? `~${path.slice(home.length)}` : path;
  const parts = short.split("/").filter(Boolean);
  return parts.length > 3 ? `…/${parts.slice(-2).join("/")}` : short;
}
