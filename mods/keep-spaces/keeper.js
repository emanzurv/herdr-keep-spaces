import { exec, hc, machines, notify, panes, run, setShared, shared, spaces } from "herdr";
import { attempt, filed, refile, runArgs, step } from "./plan.js";

const PINS = "keep-spaces.pins";
const COLORS = "space.colors";
const FOLDERS = "space.folders";
const WORKTREE_WAIT = 10_000;
const PROBE = `[ -d "$1" ] || { echo gone; exit 0; }
cd "$1" && a=$(git rev-parse --absolute-git-dir 2>/dev/null) && b=$(cd "$(git rev-parse --git-common-dir)" && pwd -P) && [ "$a" != "$b" ] && echo linked || echo plain`;

const pinned = () => shared(PINS) ?? {};
const look = () => ({ colors: shared(COLORS), folders: shared(FOLDERS) });
const find = (id) => spaces().find((s) => s.id === id);
const newTab = () => `tb${Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join("")}`;

const forget = (id) => {
  const { [id]: _gone, ...rest } = pinned();
  setShared(PINS, rest);
};

const probe = async (pin) => {
  if (!pin.cwd) return "plain";
  const r = await exec("sh", ["-c", PROBE, "sh", pin.cwd], { on: pin.machine }).catch(() => null);
  return r?.stdout.trim() || "plain";
};

export class Keeper {
  start(cx) {
    this.memory = {};
    this.busy = new Set();
    this.times = {};
    cx.timer.every(500, (cx) => this.check(cx));
  }

  check(cx) {
    const pins = pinned();
    const result = step(this.memory, {
      pins, spaces: spaces(), panes: panes(), machines: machines(),
      look: look(), now: Date.now(), busy: this.busy,
    });
    this.memory = result.memory;
    if (result.changed) setShared(PINS, result.pins);
    for (const id of result.revive) {
      this.busy.add(id);
      cx.spawn(async (cx) => {
        try {
          await this.revive(cx, id, result.pins[id], result.memory.active[id]);
        } catch (e) {
          this.giveUp(id, result.pins[id], String(e?.message ?? e));
        } finally {
          this.busy.delete(id);
        }
      });
    }
  }

  giveUp(id, pin, why) {
    forget(id);
    notify({ title: `Unpinned ${pin.name}`, body: why, level: "warning" });
  }

  async revive(cx, id, pin, wasActive) {
    const { times, looping } = attempt(this.times[id], Date.now());
    this.times[id] = times;
    if (looping) return this.giveUp(id, pin, "Its shell kept closing right away.");

    let folder = await probe(pin);
    if (folder === "linked") {
      await cx.sleep(WORKTREE_WAIT);
      folder = await probe(pin);
      if (folder !== "linked") folder = "gone";
    }
    if (folder === "gone") return this.giveUp(id, pin, "Its folder was removed.");
    if (!pinned()[id] || find(id)) return;

    const r = await hc(runArgs(id, pin, newTab()));
    if (r.code !== 0) return this.giveUp(id, pin, r.stderr.trim() || "Could not start a shell.");
    if (!(await this.until(cx, () => find(id)))) return this.giveUp(id, pin, "The space did not come back.");

    if (pin.named) run("space.rename", { id, name: pin.name });
    run("space.move", { id, index: pin.place + 1 });
    if (wasActive) run("space.select", { id });
    if (pin.color && shared(COLORS)?.[id] !== pin.color) setShared(COLORS, { ...shared(COLORS), [id]: pin.color });
    await this.until(cx, () => !pin.named || find(id)?.name === pin.name);
    if (pin.filed && (await this.until(cx, () => filed(shared(FOLDERS), id)))) {
      const now = filed(shared(FOLDERS), id);
      if (now.folder !== pin.filed.folder || now.at !== pin.filed.at) setShared(FOLDERS, refile(shared(FOLDERS), id, pin.filed));
    }
    await cx.sleep(500);
  }

  async until(cx, done) {
    for (let i = 0; i < 50; i++) {
      if (done()) return true;
      await cx.sleep(100);
    }
    return false;
  }
}
