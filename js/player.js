// First-person player: AABB world (spatial hash), floor finding with step-up (stairs walkable), gravity, sliding collisions,
// desktop (WASD / arrows + mouse look with pointer lock, Shift run, Space jump) and phone (left joystick, drag to look, jump button).
const THREE = window.THREE;
export const EYE = 1.6, R = 0.3, STEP = 0.45, HEAD = 1.75;

export class World {
  constructor(cell = 8) { this.cell = cell; this.grid = new Map(); this.dyn = []; this.n = 0; }
  key(i, j) { return i * 100003 + j; }
  add(list, tag) {
    const c = this.cell;
    for (const b of list) {
      const e = { b, tag };
      for (let i = Math.floor(b[0] / c); i <= Math.floor(b[3] / c); i++) for (let j = Math.floor(b[2] / c); j <= Math.floor(b[5] / c); j++) {
        const k = this.key(i, j); let a = this.grid.get(k); if (!a) this.grid.set(k, (a = [])); a.push(e);
      }
      this.n++;
    }
  }
  remove(tag) {
    for (const [k, a] of this.grid) { const f = a.filter((e) => e.tag !== tag); if (f.length !== a.length) { this.n -= (a.length - f.length); if (f.length) this.grid.set(k, f); else this.grid.delete(k); } }
  }
  near(x, z, r, fn) {
    const c = this.cell, seen = new Set();
    for (let i = Math.floor((x - r) / c); i <= Math.floor((x + r) / c); i++) for (let j = Math.floor((z - r) / c); j <= Math.floor((z + r) / c); j++) {
      const a = this.grid.get(this.key(i, j)); if (!a) continue;
      for (const e of a) { if (seen.has(e)) continue; seen.add(e); fn(e.b); }
    }
    for (const b of this.dyn) fn(b);
  }
  // highest walkable top under (x, z) within the player's radius, no higher than y + STEP
  floorAt(x, z, y) {
    let best = 0;   // the paved ground everywhere
    this.near(x, z, R, (b) => {
      if (x + R * 0.7 < b[0] || x - R * 0.7 > b[3] || z + R * 0.7 < b[2] || z - R * 0.7 > b[5]) return;
      if (b[4] <= y + STEP && b[4] > best) best = b[4];
    });
    return best;
  }
  blocked(x, z, y) {
    let hit = false;
    this.near(x, z, R, (b) => {
      if (hit) return;
      if (x + R <= b[0] || x - R >= b[3] || z + R <= b[2] || z - R >= b[5]) return;
      if (b[4] > y + STEP && b[1] < y + HEAD) hit = true;
    });
    return hit;
  }
}

export class Player {
  constructor(camera, world, dom) {
    this.cam = camera; this.world = world; this.dom = dom;
    this.pos = new THREE.Vector3(0, 0, -46); this.vel = new THREE.Vector3(); this.yaw = 0; this.pitch = 0; this.onGround = true;
    this.keys = {}; this.move = { x: 0, y: 0 }; this.jumpQ = false; this.speed = 4.2; this.run = 2.0;
    this.bounds = { x0: -132, x1: 132, z0: -944, z1: 80 };
    this.dist = 0;
    this.bind();
  }
  place(x, y, z, yaw, pitch) { this.pos.set(x, y, z); this.vel.set(0, 0, 0); if (yaw != null) this.yaw = yaw; this.pitch = pitch || 0; }
  bind() {
    const d = this.dom;
    addEventListener("keydown", (e) => { if (e.target && e.target.tagName === "INPUT") return; this.keys[e.code] = true; if (e.code === "Space") this.jumpQ = true; });
    addEventListener("keyup", (e) => { this.keys[e.code] = false; });
    addEventListener("blur", () => { this.keys = {}; });
    d.addEventListener("click", () => { if (!matchMedia("(pointer: coarse)").matches && d.requestPointerLock) d.requestPointerLock(); });
    addEventListener("mousemove", (e) => {
      if (document.pointerLockElement !== d) return;
      this.yaw -= e.movementX * 0.0024; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - e.movementY * 0.0024));
    });
    // touch: left half = joystick, right half = look; the jump button is its own element
    const stick = document.getElementById("stick"), knob = document.getElementById("knob");
    let jId = null, jx = 0, jy = 0, lId = null, lx = 0, ly = 0;
    d.addEventListener("touchstart", (e) => {
      for (const t of e.changedTouches) {
        if (t.clientX < innerWidth * 0.42 && jId === null) { jId = t.identifier; jx = t.clientX; jy = t.clientY; if (stick) { stick.style.left = jx - 60 + "px"; stick.style.top = jy - 60 + "px"; stick.hidden = false; } }
        else if (lId === null) { lId = t.identifier; lx = t.clientX; ly = t.clientY; }
      }
      e.preventDefault();
    }, { passive: false });
    d.addEventListener("touchmove", (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === jId) {
          let dx = t.clientX - jx, dy = t.clientY - jy; const l = Math.hypot(dx, dy), m = 55; if (l > m) { dx *= m / l; dy *= m / l; }
          this.move.x = dx / m; this.move.y = -dy / m; if (knob) knob.style.transform = `translate(${dx}px, ${dy}px)`;
        } else if (t.identifier === lId) {
          this.yaw -= (t.clientX - lx) * 0.0055; this.pitch = Math.max(-1.45, Math.min(1.45, this.pitch - (t.clientY - ly) * 0.0055)); lx = t.clientX; ly = t.clientY;
        }
      }
      e.preventDefault();
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === jId) { jId = null; this.move.x = this.move.y = 0; if (knob) knob.style.transform = ""; if (stick) stick.hidden = true; }
        if (t.identifier === lId) lId = null;
      }
    };
    d.addEventListener("touchend", end); d.addEventListener("touchcancel", end);
    const bj = document.getElementById("btnJump");
    if (bj) { bj.addEventListener("touchstart", (e) => { e.preventDefault(); this.jumpQ = true; }, { passive: false }); bj.addEventListener("click", () => { this.jumpQ = true; }); }
  }
  update(dt) {
    dt = Math.min(dt, 0.05);
    const k = this.keys;
    let f = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0) + this.move.y;
    let s = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0) + this.move.x;
    const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
    const sp = this.speed * (k.ShiftLeft || k.ShiftRight ? this.run : 1);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const vx = (-sin * f + cos * s) * sp, vz = (-cos * f - sin * s) * sp;
    const W = this.world, p = this.pos;
    // horizontal move in sub-steps with axis sliding; a step up is allowed when the floor ahead is within STEP
    const n = Math.max(1, Math.ceil((Math.hypot(vx, vz) * dt) / 0.15));
    for (let i = 0; i < n; i++) {
      const dx = (vx * dt) / n, dz = (vz * dt) / n;
      const tryMove = (nx, nz) => {
        if (nx < this.bounds.x0 || nx > this.bounds.x1 || nz < this.bounds.z0 || nz > this.bounds.z1) return false;
        if (W.blocked(nx, nz, p.y)) return false;
        const fy = W.floorAt(nx, nz, p.y);
        if (fy > p.y + STEP) return false;
        return true;
      };
      const x0 = p.x, z0 = p.z;
      if (tryMove(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; }
      else if (tryMove(p.x + dx, p.z)) p.x += dx;
      else if (tryMove(p.x, p.z + dz)) p.z += dz;
      this.dist += Math.hypot(p.x - x0, p.z - z0);
      if (this.onGround) { const fy = W.floorAt(p.x, p.z, p.y); if (fy > p.y && fy <= p.y + STEP) p.y = fy; }
    }
    // vertical
    const fy = W.floorAt(p.x, p.z, p.y);
    if (this.jumpQ && this.onGround) { this.vel.y = 4.6; this.onGround = false; }
    this.jumpQ = false;
    if (this.onGround && p.y - fy > 0.6) this.onGround = false;   // walked off an edge
    if (!this.onGround || this.vel.y > 0) {
      this.vel.y -= 14 * dt; p.y += this.vel.y * dt;
      if (p.y <= fy) { p.y = fy; this.vel.y = 0; this.onGround = true; }
      // head bump
      if (this.vel.y > 0 && W.blocked(p.x, p.z, p.y + 0.3)) this.vel.y = 0;
    } else { if (p.y > fy) p.y = Math.max(fy, p.y - 9 * dt * 0.5); if (Math.abs(p.y - fy) < 0.05) p.y = fy; }
    this.cam.position.set(p.x, p.y + EYE, p.z);
    this.cam.rotation.set(this.pitch, this.yaw, 0, "YXZ");
  }
}
