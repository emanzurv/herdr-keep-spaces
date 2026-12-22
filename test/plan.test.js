import assert from "node:assert/strict";
import test from "node:test";
import { attempt, byUrgency, colorOf, drawnOrder, dropIndex, face, filed, flat, GRACE, group, heirOf, initials, kept, LOOP_WINDOW, moves, pinnedIndex, placeIndex, refile, shortPath, snapshot, step, succeed } from "../mods/keep-spaces/plan.js";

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
  assert.deepEqual(s, { name: "b", named: true, machine: null, cwd: "/live", branch: null, place: 1, color: "ansi3", filed: null });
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

const repo = (linked) => ({ repo: "r", linked });
const shape = (entries) => entries.map((e) => [e.space.id, ...e.kids.map((k) => k.id)]);

test("worktrees go under their repo, wherever they are in the order", () => {
  const all = [space("w1"), space("x"), space("main"), space("w2")];
  const git = { w1: repo(true), main: repo(false), w2: repo(true) };
  const g = group(all, () => false, (s) => git[s.id]);
  assert.deepEqual(shape(g.rest), [["x"], ["main", "w1", "w2"]]);
  assert.deepEqual(drawnOrder(all, g), ["x", "main", "w1", "w2"]);
});

test("a worktree without its repo open stands alone", () => {
  assert.deepEqual(shape(group([space("w1"), space("w2")], () => false, () => repo(true)).rest), [["w1"], ["w2"]]);
});

test("a pinned repo brings its worktrees; a pinned worktree leaves an unpinned repo", () => {
  const all = [space("main"), space("w")];
  const gitOf = (s) => repo(s.id === "w");
  assert.deepEqual(shape(group(all, (s) => s.id === "main", gitOf).pinned), [["main", "w"]]);
  const alone = group(all, (s) => s.id === "w", gitOf);
  assert.deepEqual([shape(alone.pinned), shape(alone.rest)], [[["w"]], [["main"]]]);
});

test("every space is drawn once", () => {
  const all = [space("main"), space("main2"), space("w"), space("x")];
  const g = group(all, (s) => s.id === "x", (s) => (s.id === "x" ? null : repo(s.id === "w")));
  assert.deepEqual(flat([...g.pinned, ...g.rest]).map((s) => s.id).sort(), ["main", "main2", "w", "x"]);
});

test("moves turn one order into the other and stop there", () => {
  const order = ["a", "b", "c", "d"], target = ["d", "a", "c", "b"];
  const now = [...order];
  for (const { id, index } of moves(order, target)) now.splice(index - 1, 0, now.splice(now.indexOf(id), 1)[0]);
  assert.deepEqual(now, target);
  assert.deepEqual(moves(target, target), []);
});

test("the drawn order keeps each machine's block together", () => {
  const all = [space("a"), space("b"), space("vps/x", { machine: "vps" })];
  assert.deepEqual(drawnOrder(all, group(all, (s) => s.id === "vps/x", () => null)), ["a", "b", "vps/x"]);
});

const seen = (more = {}) => ({ machines: [{ name: null, layout: "ready" }], busy: new Set(), active: {}, ...more });

test("a space closed while watched is revived at once", () => {
  const live = step({}, world({ spaces: [space("a"), space("b")] }));
  assert.deepEqual(step(live.memory, world({ spaces: [space("b")] })).revive, ["a"]);
  assert.deepEqual(step(live.memory, world({ spaces: [] })).revive, []);
});

test("a closed pinned space keeps its row, place and selection", () => {
  const rows = kept([space("x", { active: true }), space("y")], { a: pin({ place: 1, branch: "main" }) }, seen({ active: { a: true } }));
  assert.deepEqual(rows.map((s) => [s.id, s.active]), [["x", false], ["a", true], ["y", false]]);
  assert.equal(rows[1].branch, "main");
});

test("a returning space shows its own name while it is restored", () => {
  assert.equal(kept([space("a", { name: "sh" })], { a: pin({ name: "api" }) }, seen({ busy: new Set(["a"]) }))[0].name, "api");
});

test("no row is drawn for a machine that is away", () => {
  assert.deepEqual(kept([], { a: pin({ machine: "vps" }) }, seen()), []);
});

test("the heir is the new space with the pin's name on its machine", () => {
  const before = new Set(["b"]);
  const all = [space("b", { name: "api" }), space("n", { name: "api" }), space("vps/n", { name: "api", machine: "vps" })];
  assert.equal(heirOf(all, pin({ name: "api" }), before).id, "n");
  assert.equal(heirOf(all, pin({ name: "api", machine: "vps" }), before).id, "vps/n");
  assert.equal(heirOf(all, pin({ name: "other" }), before), undefined);
});

test("a revived space goes back to its place on its own machine", () => {
  const all = [space("a"), space("b"), space("vps/x", { machine: "vps" }), space("vps/y", { machine: "vps" })];
  assert.equal(placeIndex(all, pin({ place: 1 })), 2);
  assert.equal(placeIndex(all, pin({ machine: "vps", place: 0 })), 3);
  assert.equal(placeIndex(all, pin({ place: 9 })), 2);
});

test("the pin passes to the new space without losing others", () => {
  assert.deepEqual(succeed({ a: 1, b: 2 }, "a", "n"), { n: 1, b: 2 });
  assert.deepEqual(succeed({ a: 1, n: 3 }, "a", "n"), { n: 1 });
});
