// Oberfläche, Steuerung und Ablauf.
import * as THREE from 'three';
import { Server, MAP, rim, SPEED, TURBO, FLING, FLOW, LOW, HIGH, BOUNCE, crash, hitTrain, trainU, trainAt, SACK, CD, SKINS as NSKIN, resolve, flyY, ground, PLAYERS, lob, flight, angDiff, clamp } from './sim.js';
import { World, SKINS, skinPictures } from './world.js';
import { hostNet, guestNet } from './net.js';
import * as snd from './audio.js';
const params = new URLSearchParams(location.search);
const $ = id => document.getElementById(id), show = (id, on = true) => $(id).hidden = !on, store = (k, v) => { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v) } catch { } };
const preview = /claude|usercontent/.test(location.hostname), touch = matchMedia('(pointer:coarse)').matches, hash = location.hash.slice(1);
let cid = store('cid'); if (!cid) store('cid', cid = Math.random().toString(36).slice(2, 12));

let world, pics = [], server = null, net = null, host = false, playing = false, wantPlay = false, joined = false, lobby = false, meN = 0, name = '', skin = 0;
const G = { gold: -1, open: MAP.houses.map(() => 1), cookies: [], left: 0, endT: 0, end: 0, buf: new Map(), roster: new Map(), off: null, list: [] };
const me = { x: 0, z: 0, yaw: 0, ep: -1, v: SPEED, turbo: 0, turboCd: 0, cd: 0, spin: false, gifts: SACK, score: 0, streak: 0, acts: [], sent: 0, pend: [], stickX: 0, stickY: 0, h: 0, hv: 0 };
// Jede Version liegt in r/<Stempel>/. Der QR-Code führt genau zur Version des Beamers, damit Updates keine Runde stören.
const VER = import.meta.url.match(/\/r\/(\d+)\//)?.[1] || '', ROOT = location.href.split(/[?#]/)[0].replace(/r\/\d+\/(index\.html)?$|index\.html$/, '');
const now = () => performance.now() / 1000, DELAY = .2;

/* ---------- Nachrichten vom Gastgeber ---------- */
function receive(m) {
  if (m.t === 'r') { const ids = new Set(); for (const [n, nm, col, bot, c, sk] of m.r) { ids.add(n); G.roster.set(n, { n, name: nm, col, bot, skin: sk | 0 }); if (c === cid) meN = n } for (const n of [...G.roster.keys()]) if (!ids.has(n)) { G.roster.delete(n); G.buf.delete(n); world.drop(n); if (n === meN) meN = 0 } if (host) drawWho(); return }
  if (m.t !== 's') return; const t = m.n / 1000, o = now() - t; if (G.off === null || Math.abs(o - G.off) > 3) G.off = o; G.off = Math.min(G.off + .0008, o);
  world.setTime(m.tz | 0); G.gold = m.g; G.open = [...m.h].map(Number); G.cookies = m.k; G.left = m.l; { const e = t + (m.le ?? m.l * 1000) / 1000; G.endT = m.le === undefined && Math.abs(e - G.endT) < 1.1 ? Math.min(G.endT, e) : e } const was = G.end; G.end = m.ph; G.list = m.p;
  for (const p of m.p) {
    const b = G.buf.get(p[0]) || []; b.push({ t, x: p[1] / 100, z: p[2] / 100, w: p[3] / 100, f: p[5], ep: p[6], h: (p[10] || 0) / 10 }); if (b.length > 12) b.shift(); G.buf.set(p[0], b);
    if (p[0] === meN) { me.score = p[4]; me.spin = !!(p[5] & 1); me.boost = !!(p[5] & 2); me.prot = !!(p[5] & 4); me.shield = !!(p[5] & 8); me.bomb = !!(p[5] & 16); me.slow = !!(p[5] & 32); me.dbl = !!(p[5] & 64); me.tri = !!(p[5] & 128); if (now() - me.cd > .5 || p[7] < me.gifts) me.gifts = p[7]; me.streak = p[8]; if (me.ep !== p[6]) { me.ep = p[6]; me.x = p[1] / 100; me.z = p[2] / 100; me.yaw = p[3] / 100; me.h = me.hv = 0; me.hd = me.yaw } }
  }
  m.e.forEach(event); if (m.ph && !was) showEnd(m.w); if (!m.ph && world.pod) { world.podium(null); camP.set(0, playing ? 999 : 60, 90); camL.set(0, 6, 0) } if (!m.ph && was) { snd.play('go', host ? 1 : .6); show('end', false); if (playing) { show('hud'); tip() } }
}
const who = n => G.roster.get(n)?.name || '?', at = n => { if (n === meN && playing) return { x: me.x, z: me.z, h: me.h }; const b = G.buf.get(n); return b?.[b.length - 1] || { x: 0, z: 0 } };
const vol = p => { const e = playing ? me : { x: world.cam.position.x * .4, z: world.cam.position.z * .4 }; return clamp(1.15 - Math.hypot(p.x - e.x, p.z - e.z) / (playing ? 48 : 130), 0, 1) };
function event(e) {
  const k = e[0], drop = id => { const s = world.shots.find(s => s.id === id); if (s) world.kill(s); return s };
  if (k === 's') { const [, id, o, x, y, z, vx, vy, vz, bomb] = e; world.act(o, 'throw'); if (o === meN && playing && me.pend.length) { me.pend.shift().id = id; return } world.shot({ id, o, bomb, skin: G.roster.get(o)?.skin, x, y, z, vx, vy, vz }); snd.play('throw', vol({ x, z }) * .6) }
  else if (k === 'k') {
    const [, id, i, o, pts, streak, gold] = e, h = MAP.houses[i]; drop(id); world.chimney(i, gold); world.act(o, 'jig'); world.burst(h.cx, h.cy + .5, h.cz, gold ? ['#ffd23e', '#fff3b0', '#ff9a2e'] : ['#4dffa0', '#ffd23e', '#ff5c6c', '#6fb8ff'], gold ? 90 : 36, 6, 9, 1.4); const mine = o === meN && playing, v = mine ? 1 : vol({ x: h.cx, z: h.cz });
    snd.play('hoho', mine ? 1 : v * .75); snd.play(gold ? 'gold' : 'score', mine ? 1 : v * .4, mine ? streak : 0); if (mine) { me.v = Math.min(TURBO + 4, me.v + 5); bump($('score')); navigator.vibrate?.(gold ? [30, 40, 60] : 18) } if (mine) pop('+' + pts, gold ? 'Goldener Kamin!' : streak > 1 ? streak + ' in Serie' : '', gold ? '#ffc83d' : '#4dffa0', 1 + Math.min(streak, 8) * .07); if (gold) feed(`${who(o)} holt den goldenen Kamin: +${pts}`); else if (streak === 5 || streak === 9) joke('k', who(o))
  } else if (k === 'd' || k === 'r') {
    const [v, a, loss] = k === 'd' ? e.slice(2) : e.slice(1); if (k === 'd') drop(e[1]); const p = at(v), y = flyY(p.x, p.z) + (p.h || 0); world.burst(p.x, y + 1.5, p.z, ['#fff', '#cfe0ff', '#ffd23e'], 34, 8, 6); const V = v === meN && playing ? 1 : a === meN && playing ? 1 : vol(p); snd.play('aua', V); snd.play(k === 'd' ? 'fling' : 'bump', V);
    const how = k === 'd' ? ['trifft', 'getroffen'] : e[4] ? ['sprengt', 'weggesprengt'] : ['rammt', 'gerammt']; if (v === meN && playing) { const w = e[5] || 0; me.kx = Math.sin(w) * FLING; me.kz = Math.cos(w) * FLING; pop('Autsch!', `${who(a)} ${how[0]} dich: −${loss}`, '#ff8a8a'); world.shake = .6; bump($('hurt')); navigator.vibrate?.([80, 40, 120]) } else if (a === meN && playing) { pop('+' + (k === 'd' ? 50 : e[4] ? 40 : 30) * (me.dbl ? 2 : 1), `${who(v)} ${how[1]}`, '#ffc83d'); world.shake = .2 }
    joke(k === 'd' ? 'd' : e[4] ? 'B' : 'r', who(a), who(v)); if (G.roster.get(v)?.skin < 7) world.hat(p.x, y, p.z)
  } else if (k === 'x') { const s = drop(e[1]); world.burst(e[2], e[3], e[4], ['#fff', '#dfe8ff'], 12, 3, 4, .8); snd.play('plop', vol({ x: e[2], z: e[4] }) * .6) }
  else if (k === 'c') { const mine = e[1] === meN && playing; if (mine) pop(...[['Keks!', '', '#ffc83d'], ['Schutzschild!', '', '#7fe0ff'], ['Knallgeschenk!', '', '#ff8a3d'], ['Doppelte Punkte!', '', '#ffd23e'], ['Dreifachwurf!', '', '#c79bff'], ['Eis!', '', '#a8ecff']][e[3] || 0]); if (e[3] === 5) { joke('i', who(e[1])); const q = at(e[1]), y = flyY(q.x, q.z) + (q.h || 0); world.ringFx(q.x, y, q.z, '#a8ecff', 26); world.ringFx(q.x, y + .6, q.z, '#ffffff', 17); world.burst(q.x, y, q.z, ['#fff', '#a8ecff', '#6fb8ff'], 80, 15, 5, 1.2) } snd.play('item', mine ? 1 : vol(at(e[1])) * .35, e[3] || 0); if (mine && !e[3]) snd.play('hoho', .9) }
  else if (k === 'z') { if (e[1] !== meN || !playing) { const v = vol(at(e[1])); thud(e[1], v); snd.play('fling', v); snd.play('zug', v * .8) } joke('z', '', who(e[1])) }
  else if (k === 'B') { world.boom(e[1], e[2], e[3]); const v = vol({ x: e[1], z: e[3] }); snd.play('boom', v); if (playing && v > .3) { world.shake = Math.max(world.shake, v * .9); navigator.vibrate?.(150) } }
  else if (k === 'b') { if (e[1] !== meN || !playing) thud(e[1], vol(at(e[1])) * .7); if (!G.roster.get(e[1])?.bot) joke('b', '', who(e[1])) }
  else if (k === 't') { world.act(e[1], 'jig'); if (e[1] !== meN || !playing) snd.play('turbo', vol(at(e[1])) * .4) } else if (k === 'o') { world.act(e[1], 'jig'); snd.play('hoho', vol(at(e[1])) * .8) }
  else if (k === 'G') { snd.play('gold', .35); if (playing) pop('Goldener Kamin!', 'Dreifache Punkte', '#ffc83d'); feed('Goldener Kamin: dreifache Punkte') }
}
const knock = new Map(); function thud(n, v) { knock.set(n, now() + .55); const p = at(n), y = flyY(p.x, p.z) + (p.h || 0); world.burst(p.x, y + 1.4, p.z, ['#ffd23e', '#fff'], 16, 5, 4, .8); snd.play('bump', v); snd.play('aua', v * .7) }
const bump = e => { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump') };
function pop(a, b, col, size = 1) { const d = document.createElement('div'); d.style.color = col; d.style.fontSize = 40 * size + 'px'; d.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; s.style.color = '#fff'; d.append(s) } $('pop').replaceChildren(d) }
const JOKES = {
  z: ['{v} hatte keine Fahrkarte', '{v} wollte nur kurz mitfahren', '{v} hat den Zug nicht verpasst', 'Achtung am Gleis, {v}'],
  d: ['{a} liefert direkt an {v}', '{v} hat das nicht bestellt', 'Paket für {v}! Absender: {a}', '{a} packt {v} als Geschenk ein', '{v} fängt mit dem Gesicht', '{a} hat {v} beschenkt. Hart.'],
  r: ['{v} hatte keine Vorfahrt', '{a} parkt in {v}', '{a} und {v} kuscheln kurz', '{v} sucht jetzt den Schlitten', '{a} hupt {v} weg'],
  B: ['{v} war zu neugierig', '{a} schickt {v} auf Weltreise', '{v} fliegt heute First Class', 'Überraschung, {v}!'],
  b: ['{v} übt noch das Lenken', '{v} testet den Airbag', '{v} hat etwas übersehen'], i: ['{a} lässt den Kühlschrank offen', '{a} macht Eis für alle'], k: ['{a} brennt', '{a} braucht keinen Navi', 'Kann jemand {a} stoppen?']
}, joke = (k, a, v) => { const l = JOKES[k]; let i; do i = Math.floor(Math.random() * l.length); while (l.length > 1 && l.last === i); l.last = i; feed(l[i].replace('{a}', a).replace('{v}', v)) };
function feed(t) { if (!host || playing) return; const d = document.createElement('div'); d.textContent = t; $('feed').append(d); while ($('feed').children.length > 3) $('feed').firstChild.remove(); setTimeout(() => d.remove(), 4500) }

/* ---------- Eigener Schlitten ---------- */
const keys = {};
function drive(dt) {
  const t = now(), x = clamp((keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0) + me.stickX, -1, 1), climb = me.spin ? 0 : clamp((keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0) + (me.stickY || 0), -1, 1), turbo = !me.slow && (me.turbo > t || me.boost);
  const want = me.spin ? 3.5 : me.slow ? 5.5 : G.end ? 5 : turbo ? TURBO : SPEED - me.hv * .35; me.hv += (climb * 10 - me.hv) * Math.min(1, dt * 5); me.h = clamp(me.h + me.hv * dt, LOW, HIGH); if (me.h <= LOW && me.hv < 0 || me.h >= HIGH && me.hv > 0) me.hv *= Math.exp(-dt * 12); me.v += (want - me.v) * Math.min(1, dt * (turbo || me.slow ? 5 : 2.2)); me.lift = (me.lift || 0) + ((((turbo ? 1.6 : 0) + me.hv * .34) - Math.abs(me.turn || 0) * .7) - (me.lift || 0)) * Math.min(1, dt * 2.6); me.turn = (me.turn || 0) + ((me.spin ? 0 : x) - (me.turn || 0)) * Math.min(1, dt * 6.5); me.yaw -= me.turn * 2.45 * dt;
  me.hd = (me.hd ?? me.yaw) + angDiff(me.yaw, me.hd ?? me.yaw) * Math.min(1, dt * 5.5); me.x += Math.sin(me.hd) * me.v * dt; me.z += Math.cos(me.hd) * me.v * dt; if (me.kx || me.kz) { me.x += me.kx * dt; me.z += me.kz * dt; const f = Math.exp(-FLOW * dt); me.kx *= f; me.kz *= f; if (Math.hypot(me.kx, me.kz) < 1) me.kx = me.kz = 0 } if (!me.spin && !me.prot && G.off !== null && t > (me.zugCd || 0)) { const n = hitTrain(me.x, flyY(me.x, me.z) + me.h, me.z, t - G.off); if (n) { me.kx = n[0] * FLING; me.kz = n[1] * FLING; me.zugCd = t + 2.6; me.bumpCd = t + .5; me.re = me.yaw; me.v = 4; me.turbo = 0; me.acts.push(['z']); me.sent = 0; pop('Tuuut!', 'Vom Zug erwischt', '#ff8a8a'); world.shake = .7; bump($('hurt')); navigator.vibrate?.([80, 40, 120]); thud(meN, 1); snd.play('fling', 1); snd.play('zug', 1) } }
  if (!me.spin && t > (me.bumpCd || 0)) { const n = crash(me.x, flyY(me.x, me.z) + me.h, me.z); if (n) { const hx = Math.sin(me.hd), hz = Math.cos(me.hd), q = Math.min(0, hx * n[0] + hz * n[1]); me.kx = n[0] * BOUNCE; me.kz = n[1] * BOUNCE; me.re = Math.atan2(hx - 2 * q * n[0], hz - 2 * q * n[1]); me.bumpCd = t + .8; me.v = 4; me.turbo = 0; me.acts.push(['b']); thud(meN, 1); world.shake = .35; navigator.vibrate?.(70) } } if (me.bumpCd > t) me.yaw += angDiff(me.re, me.yaw) * Math.min(1, dt * 5);
  const ox = me.x, oz = me.z; resolve(me);
  if (rim(me.x, me.z) > .97) { const d = angDiff(Math.atan2(-me.x, -me.z), me.yaw); if (Math.abs(d) > 1) me.yaw += Math.sign(d) * dt * 2.2 } else if (Math.hypot(ox - me.x, oz - me.z) > .001) me.yaw += dt * 1.6 * (x < 0 ? 1 : -1);
  if (keys.Space || me.fire) shoot();
  if (t - me.sent > .07 && meN) { me.sent = t; send({ t: 'i', c: cid, ep: me.ep, x: +me.x.toFixed(2), z: +me.z.toFixed(2), w: +(me.yaw % 6.2832).toFixed(3), y: +me.h.toFixed(1), a: me.acts.splice(0) }) }
}
function target() {
  let best = null, bs = 1e9, near = false; const lag = .22;
  for (const p of G.list) { if (p[0] === meN || p[5] & 5) continue; const q = shown.get(p[0]); if (!q) continue; const d = Math.hypot(q.x - me.x, q.z - me.z), a = Math.abs(angDiff(Math.atan2(q.x - me.x, q.z - me.z), me.yaw)); if (d < 28 && a < (touch ? .52 : .4) && d + a * 14 < bs) { bs = d + a * 14; near = a < .28; const T = flight(d) + lag; best = { x: q.x + q.vx * T, y: flyY(q.x, q.z) + q.h + .7, z: q.z + q.vz * T, d, foe: 1, n: p[0], mx: q.x, my: flyY(q.x, q.z) + q.h + 1.4, mz: q.z } } }
  if (best && near) return best;
  MAP.houses.forEach((h, i) => { if (!G.open[i]) return; const d = Math.hypot(h.cx - me.x, h.cz - me.z), a = Math.abs(angDiff(Math.atan2(h.cx - me.x, h.cz - me.z), me.yaw)); if (d > 26 || a > (touch ? .6 : .5) && d > 4) return; const s = d + a * 16 - (G.gold === i ? 12 : 0); if (s < bs) { bs = s; best = { x: h.cx, y: h.cy, z: h.cz, d, gold: G.gold === i, mx: h.cx, my: h.cy + .6, mz: h.cz } } }); return best;
}
function shoot() {
  const t = now(); if (t < me.cd || me.spin || G.end || me.gifts < 1) return; me.cd = t + CD.a; me.gifts--; const f = { x: me.x, y: flyY(me.x, me.z) + me.h + .6, z: me.z }, g = me.tg; let v;
  if (g) { const e = Math.max(0, g.d - 11) * .13, r = () => (Math.random() - .5) * 2 * e; v = lob(f, { x: g.x + (g.foe ? 0 : r()), y: g.y, z: g.z + (g.foe ? 0 : r()) }, flight(g.d)) } else v = [Math.sin(me.yaw) * 18, 3, Math.cos(me.yaw) * 18];
  me.pend.push(world.shot({ id: 0, o: meN, bomb: me.bomb, skin, ...f, vx: v[0], vy: v[1], vz: v[2] })); if (me.pend.length > 6) me.pend.shift(); world.act(meN, 'throw'); me.bomb = false; me.acts.push(['a', ...v.map(a => +a.toFixed(2)), g?.foe ? g.n : 0]); me.sent = 0; snd.play('throw', 1); $('fire').classList.add('on'); setTimeout(() => $('fire').classList.remove('on'), 90); if ($('tip').dataset.on) $('tip').dataset.n = +($('tip').dataset.n || 0) + 1;
}
function turbo() { const t = now(); if (t < me.turboCd || me.spin || G.end || !playing) return; me.turboCd = t + CD.turbo; me.turbo = t + 1.8; me.v += 7; navigator.vibrate?.(25); me.acts.push(['t']); snd.play('turbo', 1); snd.play('hoho', .9) }
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT') return; if (!e.repeat) { keys[e.code] = 1; if (/Shift|KeyE/.test(e.code)) turbo() } if (playing && /Arrow|Space/.test(e.code)) e.preventDefault() });
addEventListener('keyup', e => delete keys[e.code]); addEventListener('blur', () => { for (const k in keys) delete keys[k]; me.fire = false });
{
  let id = null, sx = 0, sy = 0; const st = $('stick'), c = $('c');
  c.addEventListener('pointerdown', e => { snd.unlock(); if (!playing) return; if (e.pointerType === 'mouse') { me.fire = true; return } if (id !== null) return; id = e.pointerId; sx = e.clientX; sy = e.clientY; st.hidden = false; st.style.transform = `translate(${sx}px,${sy}px)`; c.setPointerCapture(id) });
  c.addEventListener('pointermove', e => { if (e.pointerId !== id) return; let dx = e.clientX - sx, dy = e.clientY - sy; const l = Math.hypot(dx, dy), m = Math.min(1, 50 / (l || 1)); if (l > 62) { sx += dx * (1 - 62 / l); sy += dy * (1 - 62 / l); st.style.transform = `translate(${sx}px,${sy}px)` } dx *= m; dy *= m; st.firstElementChild.style.transform = `translate(${dx}px,${dy}px)`; const k = clamp(dx / 42, -1, 1); me.stickX = Math.abs(k) < .1 ? 0 : Math.sign(k) * Math.abs(k) ** 1.3; me.stickY = Math.abs(dy) < 16 ? 0 : clamp(-(dy - Math.sign(dy) * 16) / 28, -1, 1) });
  const up = e => { if (e.pointerType === 'mouse') me.fire = false; if (e.pointerId !== id) return; id = null; me.stickX = 0; me.stickY = 0; st.hidden = true; st.firstElementChild.style.transform = '' }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  const f = $('fire'); f.addEventListener('pointerdown', e => { e.preventDefault(); snd.unlock(); me.fire = true; f.setPointerCapture(e.pointerId) }); for (const n of ['pointerup', 'pointercancel']) f.addEventListener(n, () => me.fire = false); $('turbo').addEventListener('pointerdown', e => { e.preventDefault(); snd.unlock(); turbo() }); addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
}
function tip() { const d = $('tip'); d.textContent = touch ? 'Links wischen, rechts werfen. Grüne Kamine treffen!' : 'Pfeiltasten fliegen, Leertaste wirft, Shift ist Turbo'; d.dataset.on = 1; d.dataset.n = 0; d.style.opacity = 1; clearTimeout(tip.t); tip.t = setTimeout(() => d.style.opacity = 0, 8000) }

/* ---------- Bild für Bild ---------- */
const shown = new Map(); let last = now(), hudT = 0, orbit = Math.random() * 6, camP = new THREE.Vector3(0, 30, 50), camL = new THREE.Vector3(), chase = null, chaseT = 0;
function sampleAt(b, t) { let i = b.length - 1; while (i > 0 && b[i - 1].t > t) i--; const q = b[i], p = b[i - 1] || q, k = q === p ? 1 : clamp((t - p.t) / (q.t - p.t || 1), 0, 1.6), dt = q.t - p.t || 1; if (Math.hypot(q.x - p.x, q.z - p.z) > 9) return { x: q.x, z: q.z, yaw: q.w, vx: 0, vz: 0, f: q.f, h: q.h }; return { x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, yaw: p.w + angDiff(q.w, p.w) * Math.min(1, k), vx: (q.x - p.x) / dt, vz: (q.z - p.z) / dt, f: q.f, h: p.h + (q.h - p.h) * k } }
function frame() {
  requestAnimationFrame(frame); step(Math.min(.05, now() - last));
}
function step(dt) {
  last = now(); let lead = 0, top = 0; for (const p of G.list) if (p[4] > top) { top = p[4]; lead = p[0] } world.crown.visible = false; const rt = now() - (G.off ?? 0) - DELAY; if (playing) drive(dt);
  for (const [n, r] of G.roster) { const b = G.buf.get(n); if (!b?.length) continue; const mine = n === meN && playing, s = mine ? { x: me.x, z: me.z, yaw: me.yaw, vx: 0, vz: 0, h: me.h } : sampleAt(b, rt), f = b[b.length - 1].f; s.spin = !!(f & 1); s.turbo = !!(f & 2) || mine && me.turbo > now(); s.prot = !!(f & 4); s.shield = !!(f & 8); s.bomb = !!(f & 16); s.slow = !!(f & 32); s.knock = (knock.get(n) || 0) > now(); s.me = mine; s.lead = n === lead && !G.end; s.fat = s.lead ? 1.15 + Math.min(.55, top / 2600) : 1; s.lift = mine ? me.lift || 0 : s.turbo ? 1.3 : 0; shown.set(n, s); world.pose(world.santa(r), s, dt) } for (const n of shown.keys()) if (!G.roster.has(n)) shown.delete(n);
  const cam = world.cam; world.dance(dt);
  if (world.pod) {
    world.mark.visible = world.arrow.visible = false; world.rush(0, dt); snd.blow(0); const [px, py, pz] = world.podAt, port = innerWidth < innerHeight, w = port ? 1.6 : 1, o = port ? 0 : 1.6, a = 1.22 + Math.sin(now() * .5) * .16, r = 17.5 * w; cam.position.set(px + Math.sin(a) * r, py + 2.6, pz + Math.cos(a) * r); cam.lookAt(px + o * Math.cos(1.22), py + (port ? 3.6 : 5.2), pz - o * Math.sin(1.22)); camP.copy(cam.position); camL.set(px, py + 5, pz);
  } else if (playing) {
    const y = flyY(me.x, me.z) + me.h, s = Math.sin(me.yaw), c = Math.cos(me.yaw), port = innerWidth < innerHeight, back = port ? 12.5 : 11, up = port ? 8.5 : 6.6; const p = new THREE.Vector3(me.x - s * back, y + up, me.z - c * back), l = new THREE.Vector3(me.x + s * 7, y - 1.6, me.z + c * 7), k = 1 - Math.exp(-dt * (me.v > SPEED + 2 ? 5 : 7.5)); if (camP.distanceTo(p) > 60) { camP.copy(p); camL.copy(l) } camP.lerp(p, k); camL.lerp(l, k * 1.3 > 1 ? 1 : k * 1.3); cam.position.copy(camP); cam.lookAt(camL); me.roll = (me.roll || 0) + ((me.turn || 0) * -.11 - (me.roll || 0)) * Math.min(1, dt * 5); cam.rotateZ(me.roll); world.rush(me.v, dt); snd.blow(G.end ? 0 : clamp((me.v - 6) / (TURBO - 4), 0, 1));
    me.tg = me.spin || G.end ? null : target(); const g = me.tg, mk = world.mark; mk.visible = !!g; if (g) { mk.position.set(g.mx, g.my, g.mz); mk.material.color.set(g.foe ? '#ff5a4d' : g.gold ? '#ffd23e' : '#ffffff'); const z = cam.position.distanceTo(mk.position) * .105 * (1 + Math.sin(now() * 8) * .06); mk.scale.set(z, z, 1); mk.material.rotation = now() * 1.2 }
    let bi = -1, bd = 1e9; MAP.houses.forEach((h, i) => { if (!G.open[i] && G.gold !== i) return; const d = Math.hypot(h.cx - me.x, h.cz - me.z) * (G.gold === i ? .3 : 1) + Math.abs(angDiff(Math.atan2(h.cx - me.x, h.cz - me.z), me.yaw)) * 6; if (d < bd) { bd = d; bi = i } }); const ar = world.arrow; ar.visible = bi >= 0 && !g && !G.end; if (ar.visible) { const h = MAP.houses[bi], a = Math.atan2(h.cx - me.x, h.cz - me.z); ar.position.set(me.x, y + 5.8 + Math.sin(now() * 6) * .15, me.z); ar.rotation.y = a; ar.scale.setScalar(1.35) }
  } else {
    world.mark.visible = world.arrow.visible = false; world.rush(0, dt); snd.blow(0); orbit += dt * .055; chaseT -= dt; if (chaseT < 0) { chaseT = chase || lobby ? 14 : 9; const top = [...G.list].sort((a, b) => b[4] - a[4]).slice(0, 4); chase = chase || lobby || !top.length ? null : top[Math.floor(Math.random() * top.length)][0] }
    if (view.n && !G.roster.has(view.n)) auto();
    if (view.free && watching()) { const f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0), r = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), v = dt * (18 + view.d * .7), s = Math.sin(view.a), c = Math.cos(view.a); view.x = clamp(view.x + (-s * f + c * r) * v, -140, 140); view.z = clamp(view.z + (-c * f - s * r) * v, -95, 95) }
    const own = watching() && (view.free || view.n), q = own ? view.n && shown.get(view.n) : chase && shown.get(chase); let p, l; if (own && (q || view.free)) { const x = q ? q.x : view.x, z = q ? q.z : view.z, y = q ? flyY(x, z) + q.h + 1 : ground(x, z) + 6, a = q ? q.yaw + Math.PI + view.a : view.a, h = Math.cos(view.up) * view.d; l = new THREE.Vector3(x, y, z); p = new THREE.Vector3(x + Math.sin(a) * h, y + Math.sin(view.up) * view.d, z + Math.cos(a) * h) } else if (q) { const y = flyY(q.x, q.z) + q.h, s = Math.sin(q.yaw), c = Math.cos(q.yaw); p = new THREE.Vector3(q.x - s * 13, y + 7, q.z - c * 13); l = new THREE.Vector3(q.x + s * 6, y - 1, q.z + c * 6) } else { p = new THREE.Vector3(Math.sin(orbit) * 118, 46 + Math.sin(orbit * 1.7) * 9, Math.cos(orbit) * 84); l = new THREE.Vector3(0, 6, 0) } const k = 1 - Math.exp(-dt * (own ? 9 : q ? 2.6 : 1.1)); camP.lerp(p, k); camL.lerp(l, k); cam.position.copy(camP); cam.lookAt(camL)
  }
  if (playing) clock($('time')); else if (host) clock($('clock'));
  if (!$('join').hidden) world.stageFrame(dt, $('stage').getBoundingClientRect()); else world.frame(dt, G); if ((hudT -= dt) < 0) { hudT = .15; hud() }
}
/* ---------- Zuschauen am Beamer: Name antippen folgt, Pfeile wechseln, Ziehen und Mausrad bewegen, Esc zurück ---------- */
let tod = 0; const view = { n: 0, free: false, a: 0, up: .5, d: 15, x: 0, z: 0 }, follow = n => Object.assign(view, { n, free: false, a: 0, up: .5, d: 15 }), auto = () => { view.n = 0; view.free = false; chaseT = 0 }, watching = () => host && !playing && !lobby && $('join').hidden && !G.end;
$('tod').onclick = () => { tod = 1 - tod; snd.play('chime', 1, tod); $('todT').textContent = ['Abend', 'Nacht'][tod]; $('tod').classList.toggle('late', !!tod) };
// Anzahl der Bots. Echte Spieler haben Vorrang, zusammen sind es höchstens 20.
function bots(d = 0) { const max = Math.max(0, PLAYERS - server.humans().length), n = clamp(Math.min(server.bots, max) + d, 0, max); if (d) { server.bots = n; snd.play('tap', 1); try { localStorage.setItem('sb-bots', n) } catch { } } const s = String(n); if ($('botN').textContent !== s) $('botN').textContent = s; $('less').disabled = n < 1; $('more').disabled = n >= max }
$('less').onclick = () => bots(-1); $('more').onclick = () => bots(1);
$('board').addEventListener('pointerdown', e => { const n = +e.target.closest('[data-n]')?.dataset.n; if (n) view.n === n ? auto() : follow(n) });
function loosen() { if (view.n || view.free) return; const dx = camP.x - camL.x, dz = camP.z - camL.z; Object.assign(view, { free: true, x: camL.x, z: camL.z, a: Math.atan2(dx, dz), d: clamp(camP.distanceTo(camL), 14, 150), up: clamp(Math.atan2(camP.y - camL.y, Math.hypot(dx, dz)), .15, 1.4) }) }
{
  let id = null, x = 0, y = 0; const c = $('c');
  c.addEventListener('pointerdown', e => { if (!watching()) return; id = e.pointerId; x = e.clientX; y = e.clientY; c.setPointerCapture(id) });
  c.addEventListener('pointermove', e => { if (e.pointerId !== id || !watching()) return; const dx = e.clientX - x, dy = e.clientY - y; if (!view.n && !view.free && Math.hypot(dx, dy) < 6) return; loosen(); view.a -= dx * .006; view.up = clamp(view.up + dy * .005, .12, 1.45); x = e.clientX; y = e.clientY });
  for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => { if (e.pointerId === id) id = null });
  c.addEventListener('wheel', e => { if (!watching()) return; loosen(); view.d = clamp(view.d * Math.exp(e.deltaY * .0011), 8, 170) }, { passive: true });
  addEventListener('keydown', e => { if (!watching()) return; if (e.key === 'Escape') return auto(); const s = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!s) return; e.preventDefault(); const l = [...G.list].sort((a, b) => b[4] - a[4]).map(p => p[0]); if (l.length) follow(l[(l.indexOf(view.n) + s + l.length + (view.n || s > 0 ? 0 : 1)) % l.length]) });
}
// Rangliste: Zeilen bleiben bestehen, gleiten beim Überholen und zählen Punkte hoch.
const rows = new Map(), CROWN = '<svg viewBox="0 0 24 18"><path fill="#ffc83d" stroke="#8a5a00" stroke-width="1.200" stroke-linejoin="round" d="M2 5l5 4 5-8 5 8 5-4-2 11.500H4z"/></svg>', FLAME = '<svg viewBox="0 0 16 20"><path fill="#ff6a1f" d="M8 0c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 2.500-7C6 6 7 4 8 0z"/><path fill="#ffd23e" d="M8 9c.500 2 3 3 3 5.500a3 3 0 0 1-6 0C5 12 7.500 11.500 8 9z"/></svg>';
function board(sorted) {
  const max = innerHeight < 520 ? 4 : innerWidth < 900 ? 5 : 8, top = Math.max(1, sorted[0]?.[4] || 0), el = $('board'); el.style.setProperty('--n', Math.min(max, sorted.length));
  sorted.forEach((p, i) => {
    const r = G.roster.get(p[0]); if (!r) return; let w = rows.get(p[0]);
    if (!w) { const d = document.createElement('div'); d.dataset.n = p[0]; d.innerHTML = '<i class="bar"></i><em></em><img alt=""><b></b><span class="fl"></span><span class="pt"></span>'; el.append(d); w = { d, show: p[4], was: p[4], rank: i }; d.children[2].src = pics[r.skin || 0]; d.children[3].textContent = r.name; d.children[4].innerHTML = FLAME; rows.set(p[0], w) }
    const { d } = w, diff = p[4] - w.was; d.style.setProperty('--i', i); d.style.setProperty('--p', p[4] / top); d.classList.toggle('off', i >= max); d.classList.toggle('on', view.n === p[0]); d.classList.toggle('first', i === 0 && p[4] > 0); d.children[4].hidden = p[8] < 3;
    if (w.icon !== (i === 0 && p[4] > 0)) { w.icon = i === 0 && p[4] > 0; d.children[1].innerHTML = w.icon ? CROWN : '' } if (!w.icon) d.children[1].textContent = i + 1;
    if (diff) { d.classList.remove('up', 'down'); void d.offsetWidth; d.classList.add(diff > 0 ? 'up' : 'down'); if (diff > 0) { const f = document.createElement('u'); f.textContent = '+' + diff; d.append(f); setTimeout(() => f.remove(), 900) } } if (i < w.rank && p[4] > 0) d.style.zIndex = 2; else if (i > w.rank) d.style.zIndex = 1; w.rank = i; w.was = p[4];
    w.show = Math.abs(p[4] - w.show) < 8 ? p[4] : Math.round(w.show + (p[4] - w.show) * .45); d.children[5].textContent = w.show;
  });
  for (const [n, w] of rows) if (!sorted.some(p => p[0] === n)) { w.d.remove(); rows.delete(n) }
}
// Uhr: ab 15 Sekunden rot und im Sekundentakt pulsierend, ab 10 mit Hundertsteln.
function clock(el) {
  const left = clamp(G.endT - (now() - G.off), 0, 999), hot = left <= 15 && !G.end, txt = lobby || G.off === null ? '' : hot && left <= 10 ? left.toFixed(2).replace('.', ',') : mmss(Math.ceil(left));
  if (el.dataset.t !== txt) { el.dataset.t = txt; while (el.children.length > txt.length) el.lastChild.remove(); while (el.children.length < txt.length) el.append(document.createElement('i')); [...txt].forEach((c, i) => { const e = el.children[i]; if (e.textContent !== c) { e.textContent = c; e.className = /\d/.test(c) ? '' : 'p' } }) }
  el.classList.toggle('hot', hot); el.style.transform = hot ? `${el.id === 'clock' ? 'translateX(-50%) ' : ''}scale(${(1 + Math.max(0, 5 - left) * .09) * (1 + .2 * Math.exp(-(1 - left % 1) * 6))})` : '';
}
const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
let lastLeft = 0;
function hud() {
  const sorted = [...G.list].sort((a, b) => b[4] - a[4]);
  if (playing) { $('score').textContent = me.score; $('score').style.color = me.dbl ? '#ffd23e' : ''; const r = sorted.findIndex(p => p[0] === meN) + 1; $('rank').textContent = r ? `Platz ${r} von ${sorted.length}` : ''; [...$('ammo').children].forEach((e, i) => e.className = i < me.gifts ? 'on' : ''); $('fire').classList.toggle('empty', me.gifts < 1); $('fire').classList.toggle('bomb', !!me.bomb); $('fire').classList.toggle('tri', !!me.tri); $('turbo').style.setProperty('--k', clamp(1 - (me.turboCd - now()) / CD.turbo, 0, 1)) }
  if (!G.end && G.left <= 15 && G.left !== lastLeft && G.left > 0 && !lobby) snd.play('tick', G.left <= 5 ? 1 : .6, 15 - G.left); lastLeft = G.left; snd.setTense(!G.end && !lobby && G.left <= 15);
  if (host && !playing) { bots(); $('board').hidden = lobby || !!world.pod; $('beamer').classList.toggle('pod', !!world.pod); if (!lobby) board(sorted) }
  if (G.end) $('endS').textContent = `Nächste Runde in ${G.left}`;
}
function showEnd(w) { if (!w || !$('join').hidden) return; const sky = !lobby; $('end').classList.toggle('sky', sky); if (sky) { const l = [...G.list].sort((a, b) => b[4] - a[4]).map(p => [who(p[0]), p[4], G.roster.get(p[0])?.skin || 0]); world.podium(l.slice(0, 3), l.length > 4 ? l[l.length - 1] : null); $('board').hidden = true } { const i = playing ? [...G.list].sort((a, b) => b[4] - a[4]).findIndex(p => p[0] === meN) : -1; $('mine').textContent = i < 0 ? '' : `Du: Platz ${i + 1}` } show('end'); show('hud', false); $('endT').textContent = w[0] ? `${w[0][1]} gewinnt!` : 'Runde vorbei'; const o = [1, 0, 2].filter(i => w[i]); $('podium').replaceChildren(...o.map(i => { const d = document.createElement('div'), im = new Image(), p = document.createElement('p'); im.src = pics[w[i][5] || 0]; im.alt = ''; p.textContent = w[i][2]; p.style.setProperty('--c', ['#ffc83d', '#dfe6f7', '#e8a26a'][i]); p.style.setProperty('--h', ['26vh', '18vh', '13vh'][i]); d.append(document.createTextNode(w[i][1]), im, p); return d })); snd.play('win', .8); setTimeout(() => snd.play('hoho', 1), 700); setTimeout(() => snd.play('hoho', 1), 2300) }

/* ---------- Ablauf ---------- */
const send = m => { if (host) server.msg(m); else net?.send(m) };
function drawWho() { if (lobby) $('who').replaceChildren(...[...G.roster.values()].filter(r => !r.bot).map(r => { const s = document.createElement('span'); s.textContent = r.name; return s })) }
function openHost() {
  host = true; lobby = !preview; let room = store('room'); if (!room) store('room', room = String(1000 + Math.floor(Math.random() * 9000))); server = new Server(); try { const n = localStorage.getItem('sb-bots'); if (n !== null) server.bots = clamp(+n || 0, 0, PLAYERS) } catch { } show('start', false); show('beamer'); $('beamer').classList.toggle('lobby', lobby); show('lobby', lobby); if (lobby) server.end = 1e9;
  const url = ROOT + (VER ? `r/${VER}/` : '') + (params.get('broker') || params.get('peer') ? location.search : '') + '#' + room; $('qrCode').textContent = room; $('qrUrl').textContent = ROOT.replace(/^https?:\/\//, '').replace(/\/$/, '');
  if (preview) show('qr', false); else { const q = qrcode(0, 'M'); q.addData(url); q.make(); const n = q.getModuleCount(), c = $('qr').firstElementChild, s = 10; c.width = c.height = (n + 2) * s; const x = c.getContext('2d'); x.fillStyle = '#f6f9ff'; x.fillRect(0, 0, c.width, c.width); x.fillStyle = '#16204f'; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (q.isDark(i, j)) x.fillRect((j + 1) * s, (i + 1) * s, s, s) }
  net = preview ? { send() { }, count: () => 1 } : hostNet(room, m => server.msg(m), k => { const s = $('link'); clearTimeout(s.t); if (k.length) s.textContent = ''; else s.t = setTimeout(() => s.textContent = 'Keine Verbindung', 9000) });
  let prev = now(), acc = 0, sn = 0, ro = 0; const tick = () => { const t = now(); acc = Math.min(.5, acc + t - prev); prev = t; while (acc >= 1 / 30) { server.step(1 / 30); acc -= 1 / 30; sn++; ro++; if (sn >= 3) { sn = 0; const m = server.snap(); m.lb = lobby ? 1 : 0; m.tz = tod; if (server.dirty || ro > 40) { ro = 0; server.dirty = false; const r = server.roster(); r.v = VER; receive(r); net.send(r) } receive(m); net.send(m) } } };
  try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)']))); w.onmessage = tick; w.onerror = () => setInterval(tick, 33) } catch { setInterval(tick, 33) }
}
function begin() { lobby = false; $('beamer').classList.remove('lobby'); show('lobby', false); server.phase = 'end'; server.end = 0; server.t += .01; camL.set(0, 6, 0) }
function openGuest(room) {
  openJoin(); let first = true; const t0 = now(); net = guestNet(room, m => { if (m.t === 's') lobby = !!m.lb; if (m.t === 'r' && m.v && VER && m.v !== VER && store('upd') !== m.v) { store('upd', m.v); store('auto', wantPlay ? '1' : ''); location.replace(ROOT + `r/${m.v}/${location.search}#${room}`); return } if (m.t !== 'h') receive(m); if (wantPlay && !meN && now() - me.sent > .8) { me.sent = now(); hello() } if (first && m.t === 's' && meN && wantPlay) { first = false } }, on => { if (!on && playing) { show('wait'); $('waitText').textContent = 'Verbinde …' } if (on) show('wait', false); net.on = on });
  setInterval(() => { if (!net.on && wantPlay) { show('wait'); $('waitText').textContent = now() - t0 > 12 ? `Spiel ${room} nicht gefunden` : 'Verbinde …' } }, 1000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && wantPlay) { G.off = null; hello(); lock() } });
}
const hello = () => send({ t: 'j', c: cid, n: name, k: skin }), lock = () => navigator.wakeLock?.request('screen').catch(() => { });
function enter() {
  name = $('name').value.trim() || SKINS[skin].short || SKINS[skin].name + '-Santa'; try { localStorage.setItem('sb-name', name); localStorage.setItem('sb-skin', skin) } catch { } snd.unlock(); if (host) snd.startMusic(); wantPlay = playing = true; show('join', false); show('beamer', false); show('hud', !world.pod); show('back', host && !preview); if (host && lobby) begin(); hello(); lock(); tip(); setTimeout(() => snd.play('hoho', 1), 250); camP.set(0, 999, 0); $('name').blur();
}
function fillSkins() { try { $('name').value = localStorage.getItem('sb-name') || ''; skin = clamp(+(localStorage.getItem('sb-skin') ?? Math.floor(Math.random() * 8)) | 0, 0, 7) } catch { } $('skins').replaceChildren(...SKINS.map((s, i) => { const b = document.createElement('button'), im = new Image(); im.src = pics[i]; im.alt = s.name; b.append(im); b.setAttribute('aria-pressed', i === skin); b.onclick = () => { if (i === skin) world.poke(); skin = i; stage();[...$('skins').children].forEach((c, j) => c.setAttribute('aria-pressed', j === i)); snd.unlock(); snd.play('hoho', .8) }; return b })) }
function stage() { if (!world.st) world.openStage(); world.setStage(skin); $('skinName').textContent = SKINS[skin].name }
{ // Ziehen dreht die Figur, Antippen lässt sie springen.
  const el = $('stage'); let id = null, x = 0, moved = 0, lt = 0; el.addEventListener('pointerdown', e => { id = e.pointerId; x = e.clientX; moved = 0; world.st.hold = true; world.st.vel = 0; lt = now(); el.setPointerCapture(id); snd.unlock() });
  el.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const d = e.clientX - x, t = now(); x = e.clientX; moved += Math.abs(d); world.st.rot += d * .011; world.st.vel = clamp(d * .011 / Math.max(.008, t - lt), -14, 14); lt = t });
  const up = e => { if (e.pointerId !== id) return; id = null; world.st.hold = false; if (now() - lt > .12) world.st.vel = 0; if (moved < 8) { world.poke(); snd.play('hoho', 1) } }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
const openJoin = () => { show('join'); stage() };
$('go').onclick = enter; $('name').onkeydown = e => { if (e.key === 'Enter') enter() }; $('newGame').onclick = () => { snd.unlock(); snd.play('tap'); snd.startMusic(); openHost() }; $('begin').onclick = () => { snd.unlock(); snd.startMusic(); snd.play('hoho', 1); begin() };
$('codeForm').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim(); if (/^\d{4}$/.test(c)) { location.hash = c; show('start', false); snd.unlock(); openGuest(c) } else $('code').focus() };
$('mePlay').onclick = () => { show('beamer', false); openJoin() }; $('back').onclick = () => { playing = wantPlay = false; server.msg({ t: 'q', c: cid }); show('hud', false); show('beamer') }; $('snd').onclick = () => { snd.unlock(); $('snd').textContent = snd.toggle() ? 'Ton aus' : 'Ton an' }; $('full').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => { }); addEventListener('hashchange', () => { if (!host && location.hash.slice(1) !== hash && !net) location.reload() });

world = new World($('c'), !touch); pics = skinPictures(); fillSkins(); document.fonts?.load('20px Lilita');
window.__g = { G, me, world, step, server: () => server };
if (/^\d{4}$/.test(hash)) { openGuest(hash); if (store('auto')) { store('auto', ''); enter() } } else if (preview) { openHost(); openJoin() } else show('start');
frame();
