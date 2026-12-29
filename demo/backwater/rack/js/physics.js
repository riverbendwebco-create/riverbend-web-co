// Spring motion for the rack. One unit of position is one hanger.
export class Spring {
  constructor(x = 0, k = 90, c = 14) { this.x = x; this.v = 0; this.t = x; this.k = k; this.c = c; }
  step(dt) {
    this.v += (-(this.x - this.t) * this.k - this.v * this.c) * dt;
    this.x += this.v * dt;
    return Math.abs(this.v) > 1e-3 || Math.abs(this.x - this.t) > 1e-3;
  }
  set(x) { this.x = this.t = x; this.v = 0; }
}

export class RackPhysics {
  constructor(count, start) {
    this.count = count;
    this.pos = new Spring(start, 70, 15);
    this.dragging = false;
    this.hand = start;
  }
  get index() { return Math.max(0, Math.min(this.count - 1, Math.round(this.pos.t))); }
  clamp(x) { return Math.max(0, Math.min(this.count - 1, x)); }
  grab() { this.dragging = true; this.hand = this.pos.x; }
  drag(d) {
    this.hand += d;
    const c = this.clamp(this.hand);
    this.pos.t = c + (this.hand - c) * .25;      // the rack resists past its last hanger
  }
  release(v) {
    this.dragging = false;
    this.pos.v = Math.max(-16, Math.min(16, v));
    this.pos.t = this.clamp(Math.round(this.pos.x + this.pos.v * .2));
  }
  go(i) { this.dragging = false; this.pos.t = this.clamp(i); }
  step(dt) {
    this.pos.k = this.dragging ? 420 : 70;
    this.pos.c = this.dragging ? 40 : 15;
    return this.pos.step(dt) || this.dragging;
  }
}

// Where a hanger sits and how far it is turned, by its distance from the middle.
export function place(d, open) {
  const s = Math.sign(d), u = Math.abs(d), th = Math.tanh(1.5 * u);
  return {
    x: s * ((.6 + open * .75) * th + 1.62 * (1 - Math.exp(-u / 6.2))),
    yaw: -s * 1.14 * Math.tanh(1.25 * u),
    near: Math.max(0, 1 - u * 1.6),
  };
}
