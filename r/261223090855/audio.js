// Töne: Dateien aus snd/ (CC0, sfx-kit von Wyzowl), hoho.mp3 (CC0, BigSoundBank), aua.mp3. Musik, Wind und Ticken entstehen live.
let ac, out, music, on = true, noiseBuf, wind; const files = {}, live = {};
const NAMES = ['throw', 'throw2', 'thud', 'boing', 'knock', 'fling', 'boom', 'burst', 'popper', 'ding', 'pop', 'spark', 'gold', 'coins', 'register', 'rush', 'bubble', 'inflate', 'fuse', 'magic', 'ice', 'cheer', 'rocket', 'go', 'bell', 'tap', 'tock'];
export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume?.(); return }
  try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch { return }
  out = ac.createGain(); out.gain.value = on ? .75 : 0; const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; const lim = ac.createDynamicsCompressor(), post = ac.createGain(); lim.threshold.value = -6; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .08; post.gain.value = .8; out.connect(comp).connect(lim).connect(post).connect(ac.destination); music = ac.createGain(); music.gain.value = .26; music.connect(out);
  noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  for (const n of ['hoho', 'aua', ...NAMES]) fetch((NAMES.includes(n) ? 'snd/' : '') + n + '.mp3').then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(b => ac.decodeAudioData(b)).then(b => files[n] = b).catch(() => { })
}
export function toggle() { on = !on; if (out) out.gain.value = on ? .75 : 0; return on }
// Spielt eine Datei: Lautstärke, Tempo/Tonhöhe, Verzögerung. Je Klang höchstens vier gleichzeitig.
function file(n, v = 1, rate = 1, at = 0) { if (!files[n] || (live[n] || 0) > 3) return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = files[n]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g).connect(out); live[n] = (live[n] || 0) + 1; s.onended = () => live[n]--; s.start(ac.currentTime + at) }
const vary = (k = .12) => 1 + (Math.random() * 2 - 1) * k;
function noise(f, q, len, g, type = 'bandpass', f2, at = 0, dst = out) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime + at; s.buffer = noiseBuf; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + len); b.Q.value = q; a.gain.setValueAtTime(g, t); a.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(b).connect(a).connect(dst); s.start(t, Math.random(), len) }
function tone(f, len, g, type = 'sine', f2, at = 0, dst = out) { const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len); a.gain.setValueAtTime(.0001, t); a.gain.exponentialRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(a).connect(dst); o.start(t); o.stop(t + len + .05) }
const sleigh = (v, n = 6) => { for (let i = 0; i < n; i++) noise(7200, 6, .09, .5 * v * (i % 2 ? .6 : 1), 'bandpass', 0, i * .085) };
const fx = {
  hoho: v => file('hoho', v), aua: v => file('aua', v, vary(.15)), tap: v => file('tap', v),
  throw: v => file(Math.random() < .5 ? 'throw' : 'throw2', .8 * v, vary(.18)), plop: v => file('thud', v, vary(.2)),
  bump: v => { file('knock', v, vary()); file('boing', .9 * v, vary(.2)) }, fling: v => { file('knock', v, vary()); file('fling', .9 * v, vary(.15), .05) },
  boom: v => { file('boom', 1.5 * v, .92); file('burst', 1.2 * v); file('popper', v, .9, .04); tone(70, .9, .9 * v, 'sine', 24) },
  score: (v, n = 0) => { const k = 2 ** (Math.min(n, 12) / 12); file('pop', v); file('ding', v, k); if (n > 1) file('spark', .7 * v, k); if (n > 3) file('ding', .7 * v, k * 1.26, .07); if (n > 5) file('ding', .7 * v, k * 1.5, .14) },
  zug: v => { for (const [at, l] of [[0, .22], [.3, .7]]) { for (const f of [466, 554, 740]) tone(f, l, .2 * v, 'sawtooth', f * .97, at); noise(1500, 1.2, l, .25 * v, 'bandpass', 0, at) } },
  gold: v => { file('gold', v); file('register', v); file('coins', v, 1, .25) }, turbo: v => { file('rush', v, 1.25); sleigh(v) },
  item: (v, k = 0) => [() => { file('bubble', v); file('throw2', .7 * v, .8, .06) }, () => { file('inflate', 2.4 * v); file('pop', .6 * v, .7, .5) }, () => { file('fuse', v); file('knock', .8 * v, .8, .34) }, () => { file('coins', 2 * v); file('ding', 1.1 * v, 1.5) }, () => { for (let i = 0; i < 3; i++) file('pop', v, 1 + i * .25, i * .08); file('magic', .8 * v) }, () => { file('ice', 2 * v, .75); file('spark', v, 1.6, .08) }][k]?.(),
  win: v => { file('bell', v); file('cheer', 1.1 * v, 1, .15); file('rocket', .8 * v, 1, .3); file('popper', v, 1, .2); file('rocket', .6 * v, 1.12, 1.7) }, go: v => { file('go', v); sleigh(v, 10) },
  chime: (v, late) => { for (let i = 0; i < (late ? 3 : 1); i++) [1, 2.01, 2.76, 5.4].forEach((q, j) => tone((late ? 196 : 392) * q, 2.4 / (j + 1), .3 * v / (j + 1), 'sine', 0, i * .75)) },
  tick: (v, n = 0) => { file('tock', 1.2 * v, 1 + n * .02); tone(700 * 2 ** (n / 18), .07, .16 * v, 'square'); if (n > 9) { tone(92, .16, .7 * v, 'sine', 46); tone(1400, .05, .1 * v, 'square', 0, .5) } }
};
export function play(n, v = 1, k) { if (ac && on && v > .04) try { fx[n](Math.min(1, v), k) } catch { } }
// Fahrtwind: k von 0 (steht) bis 1 (Turbo)
export function blow(k) {
  if (!ac) return; if (!wind) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = 'bandpass'; f.Q.value = .9; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); wind = { f, g } }
  wind.f.frequency.setTargetAtTime(260 + k * k * 1500, ac.currentTime, .12); wind.g.gain.setTargetAtTime(k <= 0 ? 0 : .03 + k * k * .3, ac.currentTime, .12);
}
// Musik: Jingle Bells (J. L. Pierpont, 1857) und Deck the Halls (traditionell), mit Bass, Schlagzeug und Schellen.
const N = { B: 494, C: 523, D: 587, E: 659, F: 698, g: 740, G: 784, A: 880, b: 988, c: 1047 }, song = (s, bass) => { let t = 0; const at = {}; for (const w of s.trim().split(/\s+/)) { const l = +w.slice(1) || 1; at[t * 2] = [N[w[0]], l]; t += l } return { at, bass, len: t * 2 } };
const SONGS = [
  song('E E E2 E E E2 E G C1.5 D.5 E4 F F F1.5 F.5 F E E E.5 E.5 E D D E D2 G2 E E E2 E E E2 E G C1.5 D.5 E4 F F F1.5 F.5 F E E E.5 E.5 G G F D C4', [131, 131, 131, 131, 175, 131, 147, 196, 131, 131, 131, 131, 175, 131, 196, 131]),
  song('G1.5 F.5 E D C D E C D.5 E.5 F.5 D.5 E1.5 D.5 C B C2 G1.5 F.5 E D C D E C D.5 E.5 F.5 D.5 E1.5 D.5 C B C2 D1.5 E.5 F D E1.5 F.5 G D E.5 g.5 G A.5 b.5 c b A G2 G1.5 F.5 E D C D E C A.5 A.5 A.5 A.5 G1.5 F.5 E D C2', [131, 131, 196, 131, 131, 131, 196, 131, 196, 131, 147, 196, 131, 131, 175, 131])];
let going = false, tense = 0; export function setTense(v) { tense = v }
export function startMusic() {
  if (!ac || going) return; going = true; let k = 0, i = 0, next = ac.currentTime + .15;
  setInterval(() => {
    if (next < ac.currentTime - 1) next = ac.currentTime + .1;
    while (next < ac.currentTime + .35) {
      const s = SONGS[k], at = next - ac.currentTime, h = tense ? .104 : .135, up = tense ? 1.0595 ** 2 : 1, m = s.at[i], r = s.bass[Math.floor(i / 8)] * up, M = music;
      if (m) { const f = m[0] * up, l = Math.max(.25, m[1] * h * 2 * .95); tone(f, l, .3, 'triangle', 0, at, M); tone(f * 2, l * .8, .16, 'square', 0, at, M); tone(f * 4, .22, .1, 'sine', 0, at, M); if (tense) tone(f * 1.26, l, .12, 'triangle', 0, at, M) }
      if (i % 4 === 0) { tone(150, .16, 1.5, 'sine', 42, at, M); tone(r / 2, h * 3, .8, 'triangle', 0, at, M) } if (i % 4 === 2) { tone(r, h * 1.4, .5, 'triangle', 0, at, M); noise(1900, .7, .13, .5, 'highpass', 0, at, M) }
      noise(8200, 5, .06, i % 2 ? .5 : 1, 'bandpass', 0, at, M); if (tense && i % 2) noise(9500, 4, .04, .5, 'highpass', 0, at, M);
      next += h; if (++i >= s.len) { i = 0; k = (k + 1) % SONGS.length }
    }
  }, 60);
}
