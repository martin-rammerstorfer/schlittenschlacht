// Kleine MQTT-Verbindung über WebSocket. Öffentliche Vermittler leiten Nachrichten zwischen Gastgeber und Handys weiter.
const params = new URLSearchParams(location.search);
const BROKERS = params.get('broker') ? [params.get('broker')] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
const enc = new TextEncoder(), dec = new TextDecoder(), str = s => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b] };
const pre = room => 'schneeballschlacht-w26/' + room;

class Mqtt {
  constructor(url, sub, onmsg, onstate) { Object.assign(this, { url, sub, onmsg, onstate, up: false, closed: false, wait: 1000, active: 0 }); this.open() }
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
  constructor(sub, onmsg) { this.up = true; this.active = 0; this.sub = sub; this.ch = new BroadcastChannel('sb'); this.ch.onmessage = e => e.data[0] === sub && onmsg(JSON.parse(e.data[1]), this) }
  pub(topic, text) { this.ch.postMessage([topic, text]) } close() { this.ch.close() }
}
const links = (sub, on, st) => { const l = BROKERS.map(u => new Mqtt(u, sub, on, st)); if (window.BroadcastChannel) l.push(new Tabs(sub, on)); return l };

export function hostNet(room, onmsg, onstate) {
  const all = links(pre(room) + '/u', (m, l) => { l.active = performance.now(); onmsg(m) }, () => onstate(all?.filter(l => l.up && l.url).length || 0)), top = pre(room) + '/d', now = () => performance.now();
  setInterval(() => { for (const l of all) if (l.up) l.pub(top, '{"t":"h"}') }, 1000);
  return { send(m) { let s; for (const l of all) if (l.up && l.active && now() - l.active < 20000) l.pub(top, s ||= JSON.stringify(m)) }, count: () => all.filter(l => l.up && l.url).length };
}
export function guestNet(room, onmsg, onlink) {
  let all, best = null, last = 0; const top = pre(room) + '/u';
  const start = () => { best = null; all = links(pre(room) + '/d', (m, l) => { if (!best) { best = l; for (const o of all) if (o !== l) o.close(); onlink(true) } if (l !== best) return; last = performance.now(); onmsg(m) }) };
  start(); setInterval(() => { if (best && performance.now() - last > 7000) { onlink(false); best.close(); start() } }, 1500);
  return { send(m) { best?.pub(top, JSON.stringify(m)) } };
}
