import { exec, machines, notify, panes, run, setShared, shared, spaces } from "herdr";
import { attempt, filed, heirOf, kept, placeIndex, refile, step, succeed } from "./plan.js";

const PINS = "keep-spaces.pins";
const CLAIMS = "keep-spaces.claims";
const CLAIM_MS = 10_000;
const COLORS = "space.colors";
const ICONS = "space.icons";
const FOLDERS = "space.folders";
const BRANCH_HOLD = 4000;
const WORKTREE_WATCH = 15_000;
const PROBE = `[ -d "$1" ] || { echo gone; exit 0; }
cd "$1" && a=$(git rev-parse --absolute-git-dir 2>/dev/null) && b=$(cd "$(git rev-parse --git-common-dir)" && pwd -P) && [ "$a" != "$b" ] && echo linked || echo plain`;

const pinned = () => shared(PINS) ?? {};
const look = () => ({ colors: shared(COLORS), folders: shared(FOLDERS) });
const find = (id) => spaces().find((s) => s.id === id);

const forget = (id) => {
  const { [id]: _gone, ...rest } = pinned();
  setShared(PINS, rest);
};

const claim = (id) => {
  const now = Date.now();
  const live = Object.fromEntries(Object.entries(shared(CLAIMS) ?? {}).filter(([, at]) => now - at < CLAIM_MS));
  if (live[id]) return false;
  setShared(CLAIMS, { ...live, [id]: now });
  return true;
};

const probe = async (pin) => {
  if (!pin.cwd) return "plain";
  const r = await exec("sh", ["-c", PROBE, "sh", pin.cwd], { on: pin.machine }).catch(() => null);
  return r?.stdout.trim() || "plain";
};

export class Keeper {
  constructor() {
    this.memory = {};
    this.busy = new Map();
    this.times = {};
    this.held = {};
  }

  start(cx) {
    cx.timer.every(500, (cx) => this.check(cx));
  }

  heirs() {
    return new Set([...this.busy.values()].map(({ pin, before }) => heirOf(spaces(), pin, before)?.id).filter(Boolean));
  }

  view() {
    const hidden = this.heirs();
    const now = Date.now();
    const listed = spaces().filter((s) => !hidden.has(s.id)).map((s) => (!s.branch && this.held[s.id]?.until > now ? { ...s, branch: this.held[s.id].branch } : s));
    return kept(listed, pinned(), { machines: machines(), busy: this.busy, active: this.memory.active });
  }

  notice(cx) {
    const live = new Set(spaces().map((s) => s.id));
    const lost = Object.keys(pinned()).some((id) => !live.has(id) && !this.busy.has(id) && this.memory.active?.[id] !== undefined);
    if (lost) cx.spawn(async (cx) => this.check(cx));
  }

  check(cx) {
    const pins = pinned();
    const result = step(this.memory, {
      pins, spaces: spaces(), panes: panes(), machines: machines(),
      look: look(), now: Date.now(), busy: new Set([...this.busy.keys(), ...this.heirs()]),
    });
    this.memory = result.memory;
    if (result.changed) setShared(PINS, result.pins);
    for (const id of result.revive) {
      const pin = result.pins[id];
      this.busy.set(id, { pin, before: new Set(spaces().map((s) => s.id)) });
      const mine = claim(id);
      if (mine) this.reopen(id, pin, result.memory.active[id]);
      cx.spawn(async (cx) => {
        try {
          if (mine) await this.settle(cx, id, pin, result.memory.active[id]);
          else await this.until(cx, () => !pinned()[id], CLAIM_MS);
        } catch (e) {
          this.giveUp(id, pin, String(e?.message ?? e));
        } finally {
          this.busy.delete(id);
          cx.notify();
        }
      });
    }
  }

  giveUp(id, pin, why) {
    forget(id);
    notify({ title: `Unpinned ${pin.name}`, body: why, level: "warning" });
  }

  reopen(id, pin, wasActive) {
    const { times, looping } = attempt(this.times[id], Date.now());
    this.times[id] = times;
    this.busy.get(id).looping = looping;
    if (looping) return;
    run("space.new", {
      ...(pin.named ? { name: pin.name } : {}), ...(pin.cwd ? { folder: pin.cwd } : {}),
      machine: pin.machine ?? "", focus: Boolean(wasActive),
    });
  }

  async settle(cx, id, pin, wasActive) {
    const { before, looping } = this.busy.get(id);
    if (looping) return this.giveUp(id, pin, "Its shell kept closing right away.");
    const heir = () => heirOf(spaces(), pin, before);
    if (!(await this.until(cx, heir))) {
      return this.giveUp(id, pin, (await probe(pin)) === "gone" ? "Its folder was removed." : "The space did not come back.");
    }
    const next = heir().id;
    this.times[next] = this.times[id];
    this.held = { [next]: { branch: pin.branch, until: Date.now() + BRANCH_HOLD } };
    this.memory.active = { ...this.memory.active, [next]: wasActive };
    run("space.move", { id: next, index: placeIndex(spaces(), pin) });
    if (pin.color) setShared(COLORS, { ...shared(COLORS), [next]: pin.color });
    const icon = shared(ICONS)?.[id];
    if (icon) setShared(ICONS, { ...shared(ICONS), [next]: icon });
    if (!pinned()[id]) return;
    setShared(PINS, succeed(pinned(), id, next));
    await this.until(cx, () => spaces()[placeIndex(spaces(), pin) - 1]?.id === next, 500);
    cx.spawn(async (cx) => this.refile(cx, next, pin));
    cx.spawn(async (cx) => this.watchWorktree(cx, next, pin));
  }

  async refile(cx, id, pin) {
    if (!pin.filed || !(await this.until(cx, () => filed(shared(FOLDERS), id)))) return;
    const now = filed(shared(FOLDERS), id);
    if (now.folder !== pin.filed.folder || now.at !== pin.filed.at) setShared(FOLDERS, refile(shared(FOLDERS), id, pin.filed));
  }

  async watchWorktree(cx, id, pin) {
    const end = Date.now() + WORKTREE_WATCH;
    if ((await probe(pin)) === "plain") return;
    while (Date.now() < end) {
      if (!pinned()[id]) return;
      if ((await probe(pin)) !== "linked") {
        this.giveUp(id, pin, "Its folder was removed.");
        if (find(id)) run("space.close", { id, confirmed: true });
        return;
      }
      await cx.sleep(1000);
    }
  }

  async until(cx, done, limit = 5000) {
    const end = Date.now() + limit;
    while (Date.now() < end) {
      if (done()) return true;
      await cx.sleep(10);
    }
    return false;
  }
}
