// Töne: hoho.mp3 und aua.mp3 sind Dateien, alles andere wird live erzeugt.
let ac, out, music, on = true, noiseBuf; const files = {};
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume?.(); return }
  try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch { return }
  out = ac.createGain(); out.gain.value = on ? .7 : 0; const comp = ac.createDynamicsCompressor(); out.connect(comp).connect(ac.destination); music = ac.createGain(); music.gain.value = .16; music.connect(out);
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const n of ['hoho', 'aua']) fetch(n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b)).then(b => files[n] = b).catch(() => { })
}
export function toggle() { on = !on; if (out) out.gain.value = on ? .7 : 0; return on }
let live = 0;
function sample(n, v) { if (!files[n] || live > 5) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = files[n]; g.gain.value = v; s.connect(g).connect(out); live++; s.onended = () => live--; s.start() }
function noise(f, q, len, g, type = 'bandpass', f2) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime; s.buffer = noiseBuf; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); b.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(a).connect(out); s.start(t, Math.random() * .4, len) }
function tone(f, len, g, type = 'sine', f2, at = 0, dst = out) { const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(a).connect(dst); o.start(t); o.stop(t + len + .05) }
const fx = {
  hoho: v => sample('hoho', v), aua: v => sample('aua', v), throw: v => noise(700, 1.2, .2, .35 * v, 'bandpass', 2200), plop: v => noise(400, .8, .16, .5 * v, 'lowpass', 120), bump: v => { noise(500, .6, .35, .9 * v, 'lowpass', 90); tone(90, .3, .5 * v, 'sine', 40) },
  boom: v => { noise(420, .4, 1.1, 1.3 * v, 'lowpass', 45); tone(75, .8, .9 * v, 'sine', 26); [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, .3, .1 * v, 'triangle', 0, .12 + i * .05)) },
  score: v => [784, 988, 1319].forEach((f, i) => tone(f, .35, .2 * v, 'triangle', 0, i * .06)), gold: v => [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, .5, .22 * v, 'triangle', 0, i * .07)), turbo: v => { noise(400, .8, .7, .5 * v, 'bandpass', 3000); for (let i = 0; i < 6; i++) tone(2600 + (i % 2) * 500, .12, .08 * v, 'triangle', 0, i * .08) },
  cookie: v => [660, 880].forEach((f, i) => tone(f, .18, .2 * v, 'square', 0, i * .08)), win: v => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .5, .25 * v, 'triangle', 0, i * .14)), tick: (v, n = 0) => { tone(900 * 2 ** (n / 24), .07, .22 * v, 'square'); tone(110, .12, .5 * v, 'sine', 55) }
};
export function play(n, v = 1) { if (ac && on && v > .04) try { fx[n](Math.min(1, v)) } catch { } }
// Jingle Bells (James Lord Pierpont, 1857)
const E = 659, F = 698, H = 784, C = 523, D = 587, S = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [H, 1], [C, 1.5], [D, .5], [E, 4], [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1], [E, .5], [E, .5], [E, 1], [D, 1], [D, 1], [E, 1], [D, 2], [H, 2], [E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [H, 1], [C, 1.5], [D, .5], [E, 4], [F, 1], [F, 1], [F, 1.5], [F, .5], [F, 1], [E, 1], [E, 1], [E, .5], [E, .5], [H, 1], [H, 1], [F, 1], [D, 1], [C, 4]];
let going = false;
export function startMusic() { if (!ac || going) return; going = true; let i = 0, next = ac.currentTime + .3, beat = 0; const bass = [131, 131, 131, 131, 175, 131, 147, 196]; setInterval(() => { if (next < ac.currentTime - 1) next = ac.currentTime + .1; while (next < ac.currentTime + 1.2) { const [f, l] = S[i], at = next - ac.currentTime, b = .27; tone(f * 2, .7, .3, 'sine', 0, at, music); tone(f * 4, .35, .1, 'sine', 0, at, music); if (beat % 4 === 0) tone(bass[beat / 4 % 8], 1, .5, 'triangle', 0, at, music); beat = (beat + l) % 64; next += l * b; if (++i >= S.length) { i = 0; beat = 0; next += 1.6 } } }, 250) }
