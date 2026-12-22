import { run, setShared, shared, spaces } from "herdr";
import { MARK, marked, pinnedIndex } from "./plan.js";

export const PINS = "keep-spaces.pins";

const all = () => shared(PINS) ?? {};

export const isPinned = (space) => Boolean(all()[space.id]) || marked(space);

export function pin(space) {
  run("space.move", { id: space.id, index: pinnedIndex(spaces(), space, isPinned) });
  setShared(PINS, { ...all(), [space.id]: { name: space.name, named: space.named, machine: space.machine ?? null } });
}

export function unpin(space) {
  if (marked(space)) run("space.rename", { id: space.id, name: space.name.slice(MARK.length).trim() });
  const { [space.id]: _gone, ...rest } = all();
  setShared(PINS, rest);
}

export const toggle = (space) => (isPinned(space) ? unpin(space) : pin(space));

export function close(space) {
  if (isPinned(space)) unpin(space);
  run("space.close", { id: space.id });
}
