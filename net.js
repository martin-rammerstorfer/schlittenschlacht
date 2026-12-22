// Verbindung zwischen Gastgeber und Handys. Mehrere Wege laufen gleichzeitig, der erste funktionierende gewinnt:
// Firebase (falls eingetragen), Direktverbindung per WebRTC, öffentliche MQTT-Vermittler, Tabs im selben Browser.
const params = new URLSearchParams(location.search);
const FIREBASE = params.get('fb') || 'https://schlittenschlacht-default-rtdb.europe-west1.firebasedatabase.app';
const BROKERS = params.get('broker') ? [params.get('broker')] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder(), str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b] };
const pre = room => 'schneeballschlacht-w26/' + room;

class Mqtt {
  constructor(url, sub, onmsg, onstate) { Object.assign(this, { kind: 'MQTT', url, sub, onmsg, onstate, up: false, closed: false, wait: 1000, active: 0 }); this.open() }
  open() {
    let ws; try { ws = this.ws = new WebSocket(this.url, 'mqtt') } catch { return }
    ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    ws.onopen = () => this.send(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str('sb' + Math.random().toString(36).slice(2, 14))]);
    ws.onmessage = e => { const a = new Uint8Array(e.data), b = new Uint8Array(this.buf.length + a.length); b.set(this.buf); b.set(a, this.buf.length); this.buf = b; this.parse() };
    ws.onclose = () => { this.up = false; clearInterval(this.ping); this.onstate?.(); if (!this.closed) setTimeout(() => this.closed || this.open(), this.wait = Math.min(15000, this.wait * 1.7)) };
    ws.onerror = () => { };
  }
  send(type, body) {
    if (this.ws?.readyState !== 1) return; let n = body.length; const len = []; do { let b = n % 128; n = n >> 7; if (n) b |= 128; len.push(b) } while (n);
    const p = new Uint8Array(1 + len.length + body.length); p[0] = type; p.set(len, 1); p.set(body, 1 + len.length); this.ws.send(p);
  }
  parse() {
    for (; ;) {
      const b = this.buf; if (b.length < 2) return; let i = 1, n = 0, s = 0, x; do { if (i >= b.length) return; x = b[i++]; n |= (x & 127) << s; s += 7 } while (x & 128); if (b.length < i + n) return;
      const type = b[0] >> 4, body = b.subarray(i, i + n); this.buf = b.slice(i + n);
      if (type === 2) { if (body[1]) { this.ws.close(); return } this.send(0x82, [0, 1, ...str(this.sub), 0]); this.ping = setInterval(() => this.send(0xC0, []), 20000) }
      else if (type === 9) { this.up = true; this.wait = 1000; this.onstate?.() }
      else if (type === 3) { const tl = body[0] << 8 | body[1]; let m; try { m = JSON.parse(dec.decode(body.subarray(2 + tl))) } catch { continue } this.onmsg(m, this) }
    }
  }
  pub(topic, text) { const t = str(topic), p = enc.encode(text), b = new Uint8Array(t.length + p.length); b.set(t); b.set(p, t.length); if (this.ws?.bufferedAmount < 60000) this.send(0x30, b) }
  close() { this.closed = true; clearInterval(this.ping); try { this.ws.close() } catch { } }
}
// Gleiche Schnittstelle für mehrere Tabs im selben Browser.
class Tabs {
  constructor(sub, onmsg) { this.kind = 'Tab'; this.up = true; this.active = 0; this.ch = new BroadcastChannel('sb'); this.ch.onmessage = e => e.data[0] === sub && onmsg(JSON.parse(e.data[1]), this) }
  pub(topic, text) { this.ch.postMessage([topic, text]) } close() { this.ch.close() }
}
const script = src => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = no; document.head.append(e) });
let peerLib; const loadPeer = () => peerLib ||= script('vendor/peerjs.js');
const peerOpts = () => { const h = params.get('peer'); return { ...(h ? { host: h.split(':')[0], port: +h.split(':')[1], path: '/', secure: false } : {}), debug: 0, config: { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }, { urls: ['turn:eu-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] } } };
const peerId = room => 'schlittenschlacht-w26-' + room;
// Direktverbindung: Der PeerJS-Server vermittelt nur den Aufbau, danach reden die Geräte direkt miteinander.
class PeerHost {
  constructor(room, onmsg, onstate) { Object.assign(this, { kind: 'Direkt', up: false, active: 0, conns: new Set() }); loadPeer().then(() => this.open(room, onmsg, onstate)).catch(() => { }) }
  open(room, onmsg, onstate) {
    const p = this.peer = new Peer(peerId(room), peerOpts()); p.on('open', () => { this.up = true; onstate() }); p.on('disconnected', () => { this.up = this.conns.size > 0; onstate(); setTimeout(() => !p.destroyed && p.reconnect(), 1500) });
    p.on('error', e => { if (e.type === 'unavailable-id') { p.destroy(); setTimeout(() => this.open(room, onmsg, onstate), 2500) } });
    p.on('connection', c => { c.on('open', () => { this.conns.add(c); c.send('{"t":"h"}') }); c.on('data', d => { try { onmsg(JSON.parse(d), this) } catch { } }); const bye = () => this.conns.delete(c); c.on('close', bye); c.on('error', bye) });
  }
  pub(_, text) { for (const c of this.conns) if (c.open && (c.dataChannel?.bufferedAmount || 0) < 40000) c.send(text) }
}
class PeerGuest {
  constructor(room, onmsg) { this.kind = 'Direkt'; this.closed = false; loadPeer().then(() => this.open(room, onmsg)).catch(() => { }) }
  open(room, onmsg) {
    if (this.closed) return; const p = this.peer = new Peer(peerOpts()), again = () => { if (this.closed || p !== this.peer) return; this.peer = null; clearTimeout(t); p.destroy(); setTimeout(() => this.open(room, onmsg), 1200) }, t = setTimeout(() => { if (!this.c?.open) again() }, 12000);
    p.on('open', () => { const c = this.c = p.connect(peerId(room), { serialization: 'raw', reliable: true }); c.on('data', d => { try { onmsg(JSON.parse(d), this) } catch { } }); c.on('close', again); c.on('error', again) }); p.on('error', again);
  }
  pub(_, text) { if (this.c?.open) this.c.send(text) } close() { this.closed = true; try { this.peer?.destroy() } catch { } }
}
// Firebase Realtime Database: läuft komplett über Port 443.
let fbLib; const loadFb = () => fbLib ||= script('vendor/firebase-app-compat.js').then(() => script('vendor/firebase-database-compat.js')).then(() => { firebase.initializeApp({ databaseURL: FIREBASE }); return firebase.database() });
class Fire {
  constructor(room, host, onmsg, onstate) {
    this.kind = 'Firebase'; this.up = false; this.active = 0; const start = Date.now(); loadFb().then(db => {
      if (this.closed) return; const r = this.r = db.ref('spiel/' + room), got = (s, c) => { try { onmsg(JSON.parse(s.val()), this) } catch { } }; this.con = db.ref('.info/connected'); this.con.on('value', s => { this.up = !!s.val(); onstate?.() });
      if (host) { this.out = r.child('d'); r.remove(); r.onDisconnect().remove(); r.child('u').on('child_added', got); r.child('u').on('child_changed', got) } else { r.child('d').on('value', got); r.child('h').on('value', got); r.child('r').on('value', got) }
    }).catch(() => { })
  }
  pub(topic, text) { if (!this.r) return; if (this.out) (text === '{"t":"h"}' ? this.r.child('h').set('{"t":"h","z":' + Date.now() + '}') : text.startsWith('{"t":"r"') ? this.r.child('r').set(text) : this.out.set(text)); else { let c = 'x'; try { c = JSON.parse(text).c } catch { } this.r.child('u/' + c).set(text) } }
  close() { this.closed = true; this.r?.child('d').off(); this.r?.child('h').off(); this.r?.child('r').off(); this.con?.off() }
}

export function hostNet(room, onmsg, onstate) {
  const all = [], now = () => performance.now(), st = () => onstate(all.filter(l => l.up && l.kind !== 'Tab').map(l => l.kind)), on = (m, l) => { l.active = now(); onmsg(m) }, top = pre(room) + '/d';
  if (FIREBASE) all.push(new Fire(room, true, on, st)); all.push(new PeerHost(room, on, st)); for (const u of BROKERS) all.push(new Mqtt(u, pre(room) + '/u', on, st)); if (window.BroadcastChannel) all.push(new Tabs(pre(room) + '/u', on));
  setInterval(() => { for (const l of all) if (l.up) l.pub(top, '{"t":"h"}') }, 1000);
  return { send(m) { let s; for (const l of all) if (l.up && l.active && now() - l.active < 20000) l.pub(top, s ||= JSON.stringify(m)) } };
}
export function guestNet(room, onmsg, onlink) {
  let all = [], best = null, last = 0; const top = pre(room) + '/u';
  const start = () => {
    best = null; const mine = all = [], on = (m, l) => { if (all !== mine) return; if (!best) { best = l; for (const o of all) if (o !== l) o.close(); onlink(true, l.kind) } if (l !== best) return; last = performance.now(); onmsg(m) };
    if (FIREBASE) all.push(new Fire(room, false, on)); all.push(new PeerGuest(room, on)); for (const u of BROKERS) all.push(new Mqtt(u, pre(room) + '/d', on)); if (window.BroadcastChannel) all.push(new Tabs(pre(room) + '/d', on));
  };
  start(); setInterval(() => { if (best && performance.now() - last > 7000) { onlink(false); best.close(); start() } }, 1500);
  return { send(m) { best?.pub(top, JSON.stringify(m)) } };
}
