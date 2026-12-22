import assert from "node:assert/strict";
import test from "node:test";
import { formatShortcut } from "../mods/keep-spaces/shortcut.js";

test("shortcuts read as Herdr writes them", () => {
  assert.equal(formatShortcut("cmd-shift-n", true), "⇧⌘N");
  assert.equal(formatShortcut("ctrl-shift-n", false), "Ctrl ⇧ N");
  assert.equal(formatShortcut("ctrl-b r", true), "⌃B, R");
  assert.equal(formatShortcut("cmd--", true), "⌘-");
  assert.equal(formatShortcut(undefined, true), "");
});
