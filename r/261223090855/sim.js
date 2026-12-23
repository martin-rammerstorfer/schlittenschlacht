// Spielregeln, Dorfkarte und Bots. Die Regeln laufen nur beim Gastgeber, die Karte nutzen alle.
export const BX = 142, BZ = 96, GRAV = 16, ROUND = 60, PLAYERS = 20, SACK = 5;
export const CD = { a: .38, turbo: 5, ho: 1.1 };
export const SPEED = 18, TURBO = 31, FLING = 34, FLOW = 2.1; // FLING: Wucht beim Wegschleudern, FLOW: wie schnell sie nachlässt
export function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
export const rim = (x, z) => Math.hypot(x / BX, z / BZ); // 1 = Rand der Stadt
export const ground = (x, z) => { const d = Math.hypot(x, z); return smooth(12, 40, d) * (1.4 + 1.2 * Math.sin(x * .11 + 1) * Math.cos(z * .09)) + smooth(1, 1.6, rim(x, z)) * 19 };
export const LOW = -2, HIGH = 7; // erlaubte Flughöhe rund um die normale Bahn
export const flyY = (x, z) => 15.5 + ground(x, z) * .35;

export const MAP = (() => {
  const r = rng(2412), m = { houses: [], trees: [], stalls: [], lamps: [], snowmen: [], pillars: [], tower: null, wheel: null, rink: null }, used = [];
  const free = (x, z, d) => used.every(u => Math.hypot(u.x - x, u.z - z) > u.r + d), use = (x, z, rad) => used.push({ x, z, r: rad });
  const cols = ['#a8452f', '#d9a441', '#3f7f8d', '#a3425f', '#c96f3b', '#4f8a5e', '#b8513c', '#6f60a0', '#d08a3e'];
  use(0, 0, 8); m.pillars.push({ x: 0, z: 0, r: 4, h: 30 });
  const ta = .9, tx = Math.sin(ta) * 29, tz = Math.cos(ta) * 29; m.tower = { x: tx, z: tz, a: ta + Math.PI, y: ground(tx, tz) }; use(tx, tz, 7); m.pillars.push({ x: tx, z: tz, r: 3, h: 24 });
  const house = (a, d, dir) => { const x = Math.sin(a) * d, z = Math.cos(a) * d; if (!free(x, z, 5)) return; const i = m.houses.length, hw = 3.4 + r() * 1.1, hd = 3 + r() * .8, wall = r() < .35 ? 5.6 + r() * .9 : 3.1 + r() * .9, roof = 2.6 + r() * .8, w = (dir ?? a + Math.PI) + (r() - .5) * .4, y = ground(x, z); use(x, z, 5);
    const lx = hw * .5 * (r() < .5 ? -1 : 1), cx = x + lx * Math.cos(w), cz = z - lx * Math.sin(w); m.houses.push({ i, x, z, y, hw, hd, wall, roof, a: w, col: cols[i % cols.length], lx, cx, cz, cy: y + wall + roof + 1.5 }) };
  const wa = 3.6, wx = Math.sin(wa) * 50, wz = Math.cos(wa) * 50; m.wheel = { x: wx, z: wz, a: wa + 2.2, y: ground(wx, wz) }; use(wx, wz, 9); m.pillars.push({ x: wx, z: wz, r: 4.5, h: 25 });
  const ka = 5.3, kx = Math.sin(ka) * 58, kz = Math.cos(ka) * 58; m.rink = { x: kx, z: kz, r: 9, y: ground(kx, kz) }; use(kx, kz, 9);
  for (const [n, d, o] of [[6, 21, .15], [11, 38, 0]]) for (let i = 0; i < n; i++) house(i / n * 6.283 + o + r() * .12, d + r() * 4);
  // Außenbezirke als lockeres Straßenraster
  for (let gx = -120; gx <= 120; gx += 20) for (let gz = -80; gz <= 80; gz += 20) { const x = gx + (r() - .5) * 6, z = gz + (r() - .5) * 6; if (Math.hypot(x, z) > 49 && rim(x, z) < .93 && r() > .1) house(Math.atan2(x, z), Math.hypot(x, z), Math.floor(r() * 4) * 1.5708) }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.283 + .4, x = Math.sin(a) * 10.5, z = Math.cos(a) * 10.5; use(x, z, 1.8); m.stalls.push({ x, z, a: a + Math.PI, i }) }
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283 + .1, x = Math.sin(a) * 14.5, z = Math.cos(a) * 14.5; if (!free(x, z, .3)) continue; use(x, z, .4); m.lamps.push({ x, z }) }
  for (let i = 0; i < 300 && m.snowmen.length < 16; i++) { const a = r() * 6.283, d = 8 + r() * 82, x = Math.sin(a) * d * 1.4, z = Math.cos(a) * d; if (!free(x, z, 1.4)) continue; use(x, z, 1); m.snowmen.push({ x, z, a: Math.atan2(-x, -z) }) }
  for (let i = 0; i < 2200 && m.trees.length < 380; i++) { const a = r() * 6.283, d = 17 + Math.sqrt(r()) * 118, x = Math.sin(a) * d * 1.42, z = Math.cos(a) * d; if (d < 90 && r() < .6 || !free(x, z, 1.6)) continue; use(x, z, .8); m.trees.push({ x, z, s: (d > 90 ? 1.2 : .8) + r() * .9 }) }
  return m;
})();
export function resolve(p, rad = 1.6) {
  for (const c of MAP.pillars) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz) || .001, m = c.r + rad; if (d < m) { p.x = c.x + dx / d * m; p.z = c.z + dz / d * m } }
  const d = rim(p.x, p.z); if (d > 1) { p.x /= d; p.z /= d }
}
// Fliegt ein Schlitten gegen Turm, Riesenrad, Weihnachtsbaum oder hohe Tannen? Liefert die Richtung, in die er abprallt.
const TALL = MAP.trees.map((q, i) => ({ x: q.x, z: q.z, r: q.s * .8, h: ground(q.x, q.z) + q.s * (1 + (i % 5) * .06) * 5.2 })).filter(q => q.h > flyY(q.x, q.z) + LOW - .6);
export function crash(x, y, z) {
  for (const l of [MAP.pillars, TALL]) for (const c of l) { const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || .001; if (d < c.r + 1.75 && y - .6 < c.h) return [dx / d, dz / d] }
  return null;
}
export const BOUNCE = 20;
// Weihnachtszug: Lage hängt nur von der Spielzeit ab, deshalb sehen ihn alle an derselben Stelle. u ist der Winkel auf der Strecke.
export const CARS = 7, trainU = (t, i = 0) => t * .1 - i * .066 - (i ? .012 : 0), trainAt = u => { const x = Math.sin(u) * 108, z = Math.cos(u) * 72; return [x, flyY(x, z) + 1.4 + Math.sin(u * 3) * 1.3, z] };
// Berührt ein Schlitten den Zug? Liefert die Richtung, in die er weggeschleudert wird: zur Seite und mit dem Zug mit.
export function hitTrain(x, y, z, t, pad = 0) {
  for (let i = 0; i < CARS; i++) {
    const u = trainU(t, i), [cx, cy, cz] = trainAt(u); if (y + 2.4 + pad < cy || y > cy + 4 + pad) continue; const [ax, , az] = trainAt(u + .03), l = Math.hypot(ax - cx, az - cz), fx = (ax - cx) / l, fz = (az - cz) / l, dx = x - cx, dz = z - cz, f = dx * fx + dz * fz, s = dx * fz - dz * fx;
    if (Math.abs(f) < 4.6 + pad && Math.abs(s) < 2.7 + pad) { const k = s < 0 ? -1 : 1, a = Math.atan2(fz * k + fx * .7, -fx * k + fz * .7); return [Math.sin(a), Math.cos(a)] }
  }
  return null;
}
// Trifft ein Geschenk Dach, Boden oder Turm?
export function solid(x, y, z) {
  if (y < ground(x, z)) return true;
  for (const c of MAP.pillars) if (y < c.h && Math.hypot(x - c.x, z - c.z) < c.r * .8) return true;
  for (const b of MAP.houses) { const dx = x - b.x, dz = z - b.z; if (dx * dx + dz * dz > 40) continue; const c = Math.cos(b.a), s = Math.sin(b.a), u = Math.abs(dx * c - dz * s), v = Math.abs(dx * s + dz * c); if (u < b.hw && v < b.hd && y < b.y + b.wall + b.roof * (1 - v / b.hd)) return true }
  return false;
}
// Wurfgeschwindigkeit, mit der ein Geschenk nach T Sekunden am Ziel ankommt.
export const lob = (f, t, T) => [(t.x - f.x) / T, (t.y - f.y) / T + GRAV * T / 2, (t.z - f.z) / T];
export const flight = d => .38 + d / 36;
export const angDiff = (a, b) => { let d = (a - b) % 6.2832; if (d > Math.PI) d -= 6.2832; if (d < -Math.PI) d += 6.2832; return d };

const COLORS = ['#e5322d', '#2f8cff', '#23b26d', '#ffb000', '#b04cff', '#ff6fae', '#12b5c9', '#ff7a1a', '#7bc424', '#5a6cff'];
export const SKINS = 8, ITEMS = 26;
// Items: 0 Keks, 1 Schild, 2 Knallgeschenk, 3 doppelte Punkte, 4 Dreifachwurf, 5 Eiskristall. Zahlen sind aufsteigende Grenzen.
const LOOT = [[.095, 2], [.255, 1], [.405, 3], [.555, 4], [.69, 5], [1, 0]];
const BOTS = ['Rudolf', 'Glühwein-Gerd', 'Zimtstern', 'Keks-Kathi', 'Rodel-Rudi', 'Lawinen-Lisl', 'Punsch-Peter', 'Flocke', 'Stollen-Steffi', 'Eiszapfen-Edi', 'Lametta-Lotte', 'Krampus-Karl', 'Vanille-Vroni', 'Nussknacker-Norbert', 'Schnee-Schorsch', 'Maroni-Mizzi', 'Tannen-Toni', 'Kipferl-Kurt', 'Glocken-Gitti', 'Socken-Sepp'];
const num = v => Number.isFinite(v) ? v : 0, r2 = a => Math.round(a * 100) / 100;

export class Server {
  constructor() {
    Object.assign(this, { t: 0, P: new Map(), by: new Map(), shots: [], ev: [], nid: 1, sid: 1, phase: 'play', end: ROUND, bots: 5, old: new Map(), dirty: true, winners: [], gold: -1, goldAt: 5 });
    this.ch = MAP.houses.map(() => 0); this.cookies = Array.from({ length: ITEMS }, () => this.cookie());
  }
  cookie(delay = 0) { const a = Math.random() * 6.283, q = Math.random(), c = { x: 0, z: 0, at: this.t + delay, k: LOOT.find(l => q < l[0])[1] }; for (let i = 0; i < 9; i++) { const d = 10 + Math.random() * 78; c.x = Math.sin(a + i) * d * 1.45; c.z = Math.cos(a + i) * d; if (MAP.pillars.every(p => Math.hypot(p.x - c.x, p.z - c.z) > p.r + 3)) break } return c }
  humans() { return [...this.P.values()].filter(p => !p.bot) }
  add(cid, name, bot, skin) {
    const n = this.nid++, p = { n, cid, name, bot, h: 0, skin: Number.isInteger(skin) && skin >= 0 && skin < SKINS ? skin : Math.floor(Math.random() * SKINS), col: COLORS[n % COLORS.length], x: 0, y: 0, z: 0, yaw: 0, score: this.old.get(cid) || 0, ep: 0, cd: 0, turboCd: 0, hoCd: 0, turbo: 0, spin: 0, shield: 0, bomb: 0, dbl: 0, tri: 0, slow: 0, prot: 0, gifts: SACK, load: 0, streak: 0, del: 0, seen: this.t, vx: 0, vz: 0, moved: this.t, ai: { h: -1, t: 0, f: 0 } };
    this.P.set(n, p); this.by.set(cid, p); this.place(p); this.dirty = true; return p;
  }
  remove(p) { this.old.set(p.cid, p.score); this.P.delete(p.n); this.by.delete(p.cid); this.dirty = true }
  place(p) { const a = Math.random() * 6.283, d = 28 + Math.random() * 50; p.x = Math.sin(a) * d * 1.4; p.z = Math.cos(a) * d; resolve(p); p.h = 0; p.y = flyY(p.x, p.z); p.yaw = a + 1.9; Object.assign(p, { spin: 0, shield: 0, bomb: 0, dbl: 0, tri: 0, slow: 0, prot: this.t + 2, gifts: SACK, streak: 0, turbo: 0, ep: p.ep + 1, moved: this.t }) }
  msg(m) {
    if (!m || typeof m !== 'object' || typeof m.c !== 'string' || m.c.length > 24) return;
    const p = this.by.get(m.c);
    if (m.t === 'j') { if (p) { p.seen = this.t; return } const name = String(m.n || '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Santa'; if (this.humans().length < 40) this.add(m.c, name, false, m.k); return }
    if (!p) return; p.seen = this.t;
    if (m.t === 'q') return this.remove(p);
    if (m.t !== 'i' || m.ep !== p.ep) return;
    const el = Math.max(.05, this.t - p.moved), dx = num(m.x) - p.x, dz = num(m.z) - p.z, d = Math.hypot(dx, dz), max = (p.spin > this.t ? FLING + 6 : TURBO * 1.3) * Math.min(1, el + .1) + .6, k = d > max ? max / d : 1;
    p.vx = clamp(dx * k / el, -TURBO, TURBO); p.vz = clamp(dz * k / el, -TURBO, TURBO); p.x += dx * k; p.z += dz * k; p.moved = this.t; resolve(p); p.yaw = num(m.w); p.h = clamp(num(m.y), LOW, HIGH);
    if (Array.isArray(m.a)) for (const a of m.a.slice(0, 6)) if (Array.isArray(a)) this.act(p, a[0], a.slice(1).map(num));
  }
  act(p, k, v) {
    const t = this.t;
    if (k === 'h') { if (t < p.hoCd) return; p.hoCd = t + CD.ho * .85; this.ev.push(['o', p.n]); return }
    if (k === 'b') { if (t < (p.bumpCd || 0)) return; p.bumpCd = t + .8; this.ev.push(['b', p.n]); return }
    if (k === 'z') { if (t < (p.zugCd || 0) || !hitTrain(p.x, p.y, p.z, t, 9)) return; this.ride(p); return }
    if (this.phase !== 'play' || p.spin > t) return;
    if (k === 't') { if (t < p.turboCd) return; p.turboCd = t + CD.turbo * .85; p.turbo = t + 1.8; this.ev.push(['t', p.n]); return }
    if (k !== 'a' || v.length < 3 || t < p.cd || p.gifts < 1) return;
    p.cd = t + CD.a * .8; p.gifts--; p.prot = Math.min(p.prot, t);
    const l = Math.hypot(v[0], v[1], v[2]), c = l > 48 ? 48 / l : 1, b = p.bomb, fan = p.tri > t ? [0, -.24, .24] : [0], g = { n: fan.length, hit: 0 }; p.bomb = 0;
    for (const w of fan) {
      const cs = Math.cos(w), sn = Math.sin(w), s = { id: this.sid++, o: p.n, x: p.x, y: p.y + .6, z: p.z, x0: p.x, z0: p.z, vx: (v[0] * cs + v[2] * sn) * c, vy: v[1] * c, vz: (v[2] * cs - v[0] * sn) * c, t, g, b: w ? 0 : b, f: w ? 0 : v[3] | 0 };
      this.shots.push(s); this.ev.push(['s', s.id, p.n, r2(s.x), r2(s.y), r2(s.z), r2(s.vx), r2(s.vy), r2(s.vz), s.b]);
    }
  }
  ride(p) { const t = this.t; p.zugCd = t + 2; p.spin = t + 1.2; p.prot = t + 2.6; p.turbo = 0; this.ev.push(['z', p.n]) }
  freeze(p) { for (const q of this.P.values()) if (q !== p && q.prot < this.t && q.shield < this.t && Math.hypot(q.x - p.x, q.z - p.z) < 26) { q.slow = this.t + 3.5; q.turbo = 0 } }
  gain(p, n) { n *= p.dbl > this.t ? 2 : 1; p.score += n; return n }
  sleep() { return clamp(17 - this.P.size * .4, 8, 14) }
  // Schleudert einen getroffenen Schlitten weg. Handys bewegen sich selbst und bekommen nur die Richtung.
  fling(p, dx, dz) { const a = Math.atan2(dx, dz); p.kx = Math.sin(a) * FLING; p.kz = Math.cos(a) * FLING; return r2(a) }
  step(dt) {
    this.t += dt; const t = this.t;
    if (t > this.end) {
      if (this.phase === 'play') { this.phase = 'end'; this.end = t + 8; this.shots = []; this.winners = [...this.P.values()].sort((a, b) => b.score - a.score).slice(0, 5).map(p => [p.n, p.name, p.score, p.col, p.del, p.skin]) }
      else { this.phase = 'play'; this.end = t + ROUND; this.old.clear(); this.ch.fill(0); this.gold = -1; this.goldAt = t + 5; for (const p of this.P.values()) { p.score = 0; p.del = 0; this.place(p) } }
    }
    if (t > this.goldAt && this.phase === 'play') { if (this.gold < 0) { this.gold = Math.floor(Math.random() * this.ch.length); this.ch[this.gold] = 0; this.goldAt = t + 12; this.ev.push(['G', this.gold]) } else { this.gold = -1; this.goldAt = t + 6 } }
    for (const p of [...this.P.values()]) {
      if (!p.bot && t - p.seen > 12) { this.remove(p); continue }
      if (p.bot) p.h = Math.sin(t * .45 + p.n * 2) * 2.2 + 1.2; p.y = flyY(p.x, p.z) + p.h; if (t - p.moved > .4) p.vx = p.vz = 0;
      if (p.gifts < SACK && (p.load += dt) > .8) { p.load = 0; p.gifts++ }
      this.cookies.forEach((c, i) => { if (c.at < t && Math.hypot(c.x - p.x, c.z - p.z) < 3) { p.gifts = SACK; if (c.k === 1) p.shield = t + 10; else if (c.k === 2) p.bomb = 1; else if (c.k === 3) p.dbl = t + 10; else if (c.k === 4) p.tri = t + 9; else if (c.k === 5) this.freeze(p); else p.turbo = t + 3.5; this.ev.push(['c', p.n, i, c.k]); this.cookies[i] = this.cookie(3.5) } });
      if (p.bot && this.phase === 'play') this.think(p, dt);
    }
    this.ram();
    if (t > (this.hoAt || 0) && this.P.size) { this.hoAt = t + 2.5 + Math.random() * 3.5; const l = [...this.P.keys()]; this.ev.push(['o', l[Math.floor(Math.random() * l.length)]]) }
    for (const s of this.shots) for (let i = 0, h = dt / 3; i < 3 && !s.dead; i++) {
      const foe = s.f && this.P.get(s.f); if (foe && foe.n !== s.o) { const dx = foe.x - s.x, dz = foe.z - s.z, d = Math.hypot(dx, dz), v = Math.hypot(s.vx, s.vz), q = Math.min(1, h * 2.6); if (d > 1 && d < 30) { s.vx += (dx / d * v - s.vx) * q; s.vz += (dz / d * v - s.vz) * q; if (d < 12) s.y += (foe.y + .8 - s.y) * Math.min(1, h * 5) } } // Zielhilfe
      const y0 = s.y; s.x += s.vx * h; s.z += s.vz * h; s.vy -= GRAV * h; s.y += s.vy * h; const o = this.P.get(s.o); if (!o) { s.dead = 1; break }
      if (s.vy < 0) for (const b of MAP.houses) if (y0 >= b.cy - .3 && s.y <= b.cy + .5 && Math.hypot(s.x - b.cx, s.z - b.cz) < 1.5) {
        s.dead = 1; if (this.ch[b.i] > t) { this.ev.push(['x', s.id, r2(s.x), r2(s.y), r2(s.z)]); break }
        const gold = this.gold === b.i, dist = Math.hypot(b.cx - s.x0, b.cz - s.z0); let pts = 100 + Math.round(clamp((dist - 10) * 3, 0, 60) / 10) * 10 + Math.min(5, o.streak) * 20; if (gold) { pts *= 3; this.gold = -1; this.goldAt = t + 6 }
        s.g.hit = 1; o.streak++; o.del++; pts = this.gain(o, pts); this.ch[b.i] = t + this.sleep(); this.ev.push(['k', s.id, b.i, o.n, pts, o.streak, gold ? 1 : 0]); break;
      }
      if (s.dead) break;
      if (t - s.t > .08) for (const p of this.P.values()) if (p !== o && p.prot < t && p.shield < t && Math.hypot(p.x - s.x, p.z - s.z) < 3.1 && s.y > p.y - 2.6 && s.y < p.y + 4.2) {
        const loss = Math.min(50, p.score); p.score -= loss; this.gain(o, 50); p.spin = t + 1.3; p.prot = t + 3; p.streak = 0; p.turbo = 0; o.turbo = t + 2.5; s.dead = 1; this.ev.push(['d', s.id, p.n, o.n, loss, this.fling(p, s.vx, s.vz)]); break;
      }
      if (!s.dead && (solid(s.x, s.y, s.z) || t - s.t > 6)) { s.dead = 1; this.ev.push(['x', s.id, r2(s.x), r2(s.y), r2(s.z)]) }
    }
    // Explodierendes Geschenk: wirft bis zu sechs Schlitten in der Nähe aus der Bahn.
    for (const s of this.shots) if (s.dead && s.b) { const o = this.P.get(s.o); if (!o) continue; let n = 0; this.ev.push(['B', r2(s.x), r2(s.y), r2(s.z)]); for (const p of this.P.values()) if (p !== o && n < 6 && p.prot < t && p.shield < t && Math.hypot(p.x - s.x, p.z - s.z) < 17) { n++; const loss = Math.min(40, p.score); p.score -= loss; this.gain(o, 40); p.spin = t + 1.3; p.prot = t + 3; p.streak = 0; p.turbo = 0; this.ev.push(['r', p.n, o.n, loss, 1, this.fling(p, p.x - s.x, p.z - s.z)]) } }
    // Landet von einem Wurf kein einziges Geschenk in einem Kamin, ist die Serie vorbei.
    for (const s of this.shots) if (s.dead && !--s.g.n && !s.g.hit) { const o = this.P.get(s.o); if (o) o.streak = 0 }
    this.shots = this.shots.filter(s => !s.dead);
    const h = this.humans().length, bots = [...this.P.values()].filter(p => p.bot), want = Math.max(0, Math.min(this.bots, PLAYERS - h));
    if (bots.length < want) { const u = new Set(bots.map(b => b.name)); this.add('bot' + this.nid, BOTS.find(n => !u.has(n)) || 'Bot', true) } else if (bots.length > want) this.remove(bots[bots.length - 1]);
  }
  // Wer beim Zusammenstoß schneller ist, wirft den anderen aus der Bahn.
  ram() {
    const t = this.t, l = [...this.P.values()]; if (this.phase !== 'play') return;
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
      let a = l[i], b = l[j]; if (a.prot > t || b.prot > t || a.shield > t || b.shield > t || Math.abs(a.y - b.y) > 4.8 || Math.hypot(a.x - b.x, a.z - b.z) > 4.2) continue;
      const push = p => p.turbo > t ? 30 : Math.hypot(p.vx, p.vz); if (push(b) > push(a)) [a, b] = [b, a]; if (push(a) < 6) continue;
      const loss = Math.min(30, b.score); b.score -= loss; this.gain(a, 30); b.spin = t + 1.3; b.prot = t + 3; a.prot = t + 1.2; b.streak = 0; b.turbo = 0; this.ev.push(['r', b.n, a.n, loss, 0, this.fling(b, b.x - a.x, b.z - a.z)]);
    }
  }
  think(p, dt) {
    const t = this.t, ai = p.ai;
    if (t > ai.t || ai.h < 0 || this.ch[ai.h] > t) { let best = -1, bs = 1e9; MAP.houses.forEach((b, i) => { if (this.ch[i] > t) return; const s = Math.hypot(b.cx - p.x, b.cz - p.z) * (this.gold === i ? .4 : 1) + Math.random() * 26; if (s < bs) { bs = s; best = i } }); ai.h = best; ai.t = t + 5 }
    const b = MAP.houses[ai.h], w = b ? Math.atan2(b.cx - p.x, b.cz - p.z) : p.yaw + .5, d = b ? Math.hypot(b.cx - p.x, b.cz - p.z) : 99, spin = p.spin > t;
    if (!spin) p.yaw += clamp(angDiff(w, p.yaw), -1.9 * dt, 1.9 * dt); const sp = spin ? 4 : p.slow > t ? 5 : p.turbo > t ? TURBO * .8 : d < 10 ? 6 : SPEED * .78, ox = p.x, oz = p.z;
    p.x += Math.sin(p.yaw) * sp * dt; p.z += Math.cos(p.yaw) * sp * dt; if (!spin && t > (p.bumpCd || 0)) { const n = crash(p.x, p.y, p.z); if (n) { p.kx = n[0] * BOUNCE * .7 - n[1] * 10; p.kz = n[1] * BOUNCE * .7 + n[0] * 10; p.bumpCd = t + 3; this.ev.push(['b', p.n]) } } if (p.prot < t) { const n = hitTrain(p.x, p.y, p.z, t); if (n) { p.kx = n[0] * FLING; p.kz = n[1] * FLING; this.ride(p) } } if (p.kx || p.kz) { p.x += p.kx * dt; p.z += p.kz * dt; const f = Math.exp(-FLOW * dt); p.kx *= f; p.kz *= f; if (Math.hypot(p.kx, p.kz) < 1) p.kx = p.kz = 0 } resolve(p); p.vx = (p.x - ox) / dt; p.vz = (p.z - oz) / dt; p.moved = t;
    if (spin || t < ai.f) return; ai.f = t + 1 + Math.random() * 1.1; const f = { x: p.x, y: p.y + .6, z: p.z }, r = e => (Math.random() - .5) * 2 * e;
    if (Math.random() < .3) for (const q of this.P.values()) { const e = Math.hypot(q.x - p.x, q.z - p.z); if (q !== p && q.prot < t && e < 20 && Math.abs(angDiff(Math.atan2(q.x - p.x, q.z - p.z), p.yaw)) < .8) { const T = flight(e); return this.act(p, 'a', lob(f, { x: q.x + q.vx * T * .7 + r(2), y: q.y + .6, z: q.z + q.vz * T * .7 + r(2) }, T).concat(Math.random() < .5 ? q.n : 0)) } }
    if (b && d < 21 && Math.abs(angDiff(w, p.yaw)) < .9) { const T = flight(d); this.act(p, 'a', lob(f, { x: b.cx + r(1.7), y: b.cy, z: b.cz + r(1.7) }, T)) } else if (Math.random() < .04) this.act(p, 'h', []); else if (d > 30 && Math.random() < .2) this.act(p, 't', []);
  }
  snap() {
    const t = this.t, m = { t: 's', n: Math.round(t * 1000), ph: this.phase === 'play' ? 0 : 1, l: Math.max(0, Math.ceil(this.end - t)), le: Math.round((this.end - t) * 1000), g: this.gold, h: this.ch.map(c => c > t ? 0 : 1).join(''), k: this.cookies.map(c => c.at < t ? [Math.round(c.x), Math.round(c.z), c.k] : 0), p: [], e: this.ev };
    for (const p of this.P.values()) m.p.push([p.n, Math.round(p.x * 100), Math.round(p.z * 100), Math.round(((p.yaw % 6.2832) + 6.2832) % 6.2832 * 100), p.score, (p.spin > t ? 1 : 0) | (p.turbo > t ? 2 : 0) | (p.prot > t ? 4 : 0) | (p.shield > t ? 8 : 0) | (p.bomb ? 16 : 0) | (p.slow > t ? 32 : 0) | (p.dbl > t ? 64 : 0) | (p.tri > t ? 128 : 0), p.ep, p.gifts, p.streak, p.del, Math.round(p.h * 10)]);
    if (this.phase === 'end') m.w = this.winners; this.ev = []; return m;
  }
  roster() { return { t: 'r', r: [...this.P.values()].map(p => [p.n, p.name, p.col, p.bot ? 1 : 0, p.bot ? '' : p.cid, p.skin]) } }
}
