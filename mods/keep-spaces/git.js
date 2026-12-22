import { exec, window } from "herdr";

const EVERY = 15_000;

export class Git {
  constructor() {
    this.known = {};
    this.latest = {};
    this.asked = {};
    this.running = false;
  }

  key = (place) => JSON.stringify([place.machine, place.cwd, place.branch]);

  spot = (place) => JSON.stringify([place.machine, place.cwd]);

  of(place) {
    return this.known[this.key(place)] ?? this.latest[this.spot(place)] ?? null;
  }

  refresh(places, cx) {
    if (this.running) return;
    const visible = window()?.visible ?? false;
    const now = Date.now();
    const due = places.filter((p) => p.cwd && (!this.asked[this.key(p)] || (p.branch && visible && now - this.asked[this.key(p)] > EVERY)));
    if (!due.length) return;
    this.running = true;
    cx.spawn(async (cx) => {
      let changed = false;
      const ask = (place, args) => exec("git", args, { cwd: place.cwd, on: place.machine }).catch(() => null);
      try {
        for (const place of due) {
          const key = this.key(place);
          this.asked[key] = Date.now();
          const dirs = await ask(place, ["rev-parse", "--path-format=absolute", "--git-dir", "--git-common-dir"]);
          const [own, common] = dirs?.code === 0 ? dirs.stdout.trim().split("\n") : [];
          const r = common ? await ask(place, ["rev-list", "--left-right", "--count", "HEAD...@{upstream}"]) : null;
          const [ahead, behind] = r?.code === 0 ? r.stdout.trim().split(/\s+/).map(Number) : [0, 0];
          const next = { ahead, behind, repo: common ? JSON.stringify([place.machine, common]) : null, linked: own !== common };
          if (JSON.stringify(this.known[key]) !== JSON.stringify(next)) changed = true;
          this.known[key] = next;
          this.latest[this.spot(place)] = next;
        }
      } finally {
        this.running = false;
      }
      if (changed) cx.notify();
    });
  }
}
