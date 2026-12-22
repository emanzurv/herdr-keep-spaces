import { exec, window } from "herdr";

const EVERY = 15_000;

export class Counts {
  constructor() {
    this.known = {};
    this.asked = {};
    this.running = false;
  }

  key = (place) => JSON.stringify([place.machine, place.cwd, place.branch]);

  of(place) {
    return this.known[this.key(place)] ?? null;
  }

  refresh(places, cx) {
    if (this.running) return;
    const visible = window()?.visible ?? false;
    const now = Date.now();
    const due = places.filter((p) => p.branch && p.cwd && (!this.asked[this.key(p)] || (visible && now - this.asked[this.key(p)] > EVERY)));
    if (!due.length) return;
    this.running = true;
    cx.spawn(async (cx) => {
      let changed = false;
      try {
        for (const place of due) {
          const key = this.key(place);
          this.asked[key] = Date.now();
          const r = await exec("git", ["rev-list", "--left-right", "--count", "HEAD...@{upstream}"], { cwd: place.cwd, on: place.machine }).catch(() => null);
          const [ahead, behind] = r?.code === 0 ? r.stdout.trim().split(/\s+/).map(Number) : [0, 0];
          const before = this.known[key];
          if (before?.ahead !== ahead || before?.behind !== behind) changed = true;
          this.known[key] = { ahead, behind };
        }
      } finally {
        this.running = false;
      }
      if (changed) cx.notify();
    });
  }
}
