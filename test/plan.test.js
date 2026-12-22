import assert from "node:assert/strict";
import test from "node:test";
import { attempt, byUrgency, colorOf, dropIndex, face, filed, GRACE, initials, LOOP_WINDOW, pinnedIndex, refile, runArgs, shortPath, snapshot, step } from "../mods/keep-spaces/plan.js";

const space = (id, more = {}) => ({ id, name: id, named: true, machine: null, folder: "/made", active: false, tabs: [{ id: `tab-${id}` }], ...more });
const pin = (more = {}) => ({ name: "a", named: true, machine: null, cwd: "/w", place: 0, color: null, filed: null, ...more });
const world = (more) => ({ pins: { a: pin() }, spaces: [], panes: [], machines: [{ name: null, layout: "ready" }], look: {}, now: 1000, ...more });

test("a missing pinned space is revived only after the grace period", () => {
  const first = step({}, world());
  assert.deepEqual(first.revive, []);
  assert.deepEqual(step(first.memory, world({ now: 1000 + GRACE })).revive, ["a"]);
});

test("a space whose machine is loading, offline or unknown is not closed", () => {
  for (const machines of [[], [{ name: null, layout: "loading" }], [{ name: null, layout: "unavailable" }], [{ name: "vps", layout: "ready" }]]) {
    assert.deepEqual(step({ missing: { a: 0 } }, world({ machines })).revive, []);
  }
});

test("the wait starts over when the space or its machine comes back", () => {
  assert.equal(step({ missing: { a: 0 } }, world({ spaces: [space("a")] })).memory.missing.a, undefined);
  assert.equal(step({ missing: { a: 0 } }, world({ machines: [] })).memory.missing.a, undefined);
});

test("a space being revived is left alone", () => {
  const r = step({ missing: { a: 0 } }, world({ busy: new Set(["a"]), spaces: [space("a", { name: "scratch" })] }));
  assert.deepEqual(r.revive, []);
  assert.equal(r.changed, false);
});

test("spaces nobody pinned are never revived", () => {
  assert.deepEqual(step({}, world({ pins: {}, now: 9e9 })).revive, []);
});

test("the shown space is remembered after it closes", () => {
  const live = step({}, world({ spaces: [space("a", { active: true })] }));
  assert.equal(step(live.memory, world()).memory.active.a, true);
});

test("a snapshot takes the live folder and the place on its own machine", () => {
  const all = [space("a"), space("vps/x", { machine: "vps" }), space("b")];
  const s = snapshot(all[2], all, [{ tab: "tab-b", cwd: "/live" }], { colors: { b: "ansi3" } });
  assert.deepEqual(s, { name: "b", named: true, machine: null, cwd: "/live", place: 1, color: "ansi3", filed: null });
});

test("a snapshot without a live folder keeps the last one", () => {
  assert.equal(snapshot(space("a"), [space("a")], [], {}, { cwd: "/last" }).cwd, "/last");
  assert.equal(snapshot(space("a"), [space("a")], [], {}).cwd, "/made");
});

test("the fourth revival within the window is a loop", () => {
  let times = [];
  for (const now of [1, 2, 3]) {
    const r = attempt(times, now);
    assert.equal(r.looping, false);
    times = r.times;
  }
  assert.equal(attempt(times, 4).looping, true);
  assert.equal(attempt(times, LOOP_WINDOW + 10).looping, false);
});

test("a remote space runs on its machine under its local id", () => {
  const args = runArgs("vps/sp1", pin({ machine: "vps" }), "tb1");
  assert.equal(args[args.indexOf("--on") + 1], "vps");
  assert.ok(args.includes("herdr.space=sp1"));
});

test("a revived space returns to its slot in the sidebar's list", () => {
  const folders = { root: ["a", "b", { id: "f", spaces: ["c"] }, "x"], projects: {} };
  assert.deepEqual(filed(folders, "c"), { folder: "f", at: 0 });
  assert.equal(filed(undefined, "c"), null);
  assert.deepEqual(refile(folders, "x", { folder: null, at: 1 }).root, ["a", "x", "b", { id: "f", spaces: ["c"] }]);
  assert.deepEqual(refile(folders, "x", { folder: "f", at: 0 }).root[2].spaces, ["x", "c"]);
  assert.equal(refile(folders, "x", { folder: "deleted", at: 0 }), folders);
});

test("a space named with the pin is kept, and let go when the pin leaves its name", () => {
  const kept = step({}, world({ pins: {}, spaces: [space("a", { name: "📌 api" })] }));
  assert.equal(kept.pins.a.by, "name");
  assert.deepEqual(step({ missing: { a: 0 } }, world({ pins: kept.pins })).revive, ["a"]);
  assert.deepEqual(step(kept.memory, world({ pins: kept.pins, spaces: [space("a", { name: "api" })] })).pins, {});
});

test("a pin set outside the name survives a rename", () => {
  assert.ok(step({}, world({ spaces: [space("a", { name: "other" })] })).pins.a);
});

test("a kept space keeps its pin while its name is being restored", () => {
  const pins = { a: pin({ name: "📌 api", by: "name" }) };
  assert.deepEqual(step({}, world({ pins, busy: new Set(["a"]), spaces: [space("a", { name: "scratch" })] })).pins, pins);
});

test("a folder that happens to start with the pin does not count", () => {
  assert.deepEqual(step({}, world({ pins: {}, spaces: [space("a", { name: "📌 api", named: false })] })).pins, {});
});

test("pinning places a space after the pinned ones of its machine", () => {
  const all = [space("a"), space("b"), space("c"), space("vps/x", { machine: "vps" }), space("vps/y", { machine: "vps" })];
  const pinnedOnes = (s) => s.id === "a";
  assert.equal(pinnedIndex(all, all[2], pinnedOnes), 2);
  assert.equal(pinnedIndex(all, all[4], pinnedOnes), 4);
});

test("a drop gives the final position, only within one machine", () => {
  const all = [space("a"), space("b"), space("c"), space("vps/x", { machine: "vps" })];
  assert.equal(dropIndex(all, "a", "c", true), 3);
  assert.equal(dropIndex(all, "a", "c", false), 2);
  assert.equal(dropIndex(all, "c", "a", false), 1);
  assert.equal(dropIndex(all, "a", "a", true), null);
  assert.equal(dropIndex(all, "a", "vps/x", true), null);
});

test("a face hides the pin and lifts a leading emoji out of the name", () => {
  assert.deepEqual(face(space("a", { name: "📌 api" })), { emoji: null, initials: "AP", text: "api" });
  assert.deepEqual(face(space("a", { name: "🚀 ship" })), { emoji: "🚀", initials: "SH", text: "ship" });
  assert.equal(face(space("a", { name: "📌" })).text, "📌");
  assert.equal(face(space("a", { name: "42 things" })).emoji, null);
});

test("colors come from shared state, else stay stable per space", () => {
  assert.equal(colorOf("a", { a: "#fff" }), "#fff");
  assert.equal(colorOf("sp1", {}), colorOf("sp1", undefined));
});

test("paths under home are shortened", () => {
  assert.equal(shortPath("/h/me/x", "/h/me"), "~/x");
  assert.equal(shortPath("/h/me", "/h/me"), "~");
  assert.equal(shortPath("/h/meow", "/h/me"), "/h/meow");
  assert.equal(shortPath("/h/me/a/b/c", "/h/me"), "…/b/c");
});

test("initials tell similar names apart", () => {
  assert.equal(initials("shop-api-server"), "SS");
  assert.equal(initials("shop-admin-web"), "SW");
  assert.equal(initials("PaymentRetryQueue"), "PQ");
  assert.equal(initials("~"), "?");
});

test("agents that need the person come first", () => {
  assert.deepEqual(byUrgency([{ status: "idle" }, { status: "working" }, { status: "blocked" }]).map((a) => a.status), ["blocked", "working", "idle"]);
});
