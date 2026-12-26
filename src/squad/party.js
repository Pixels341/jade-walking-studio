// Up to four players in one game. The host waits under a 4-digit code and lets up to three others in; everybody is
// connected directly to the host's computer (WebRTC), which passes messages and voices on to the rest. The public PeerJS
// server only introduces them to each other, as for two players.
import { isCode, newCode } from '../drive/net.js';

const CLOUD = 'wss://0.peerjs.com/peerjs', PREFIX = 'jade-dusk-1-', APP = 'jade-dusk', VERSION = 1;
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
export const MOST = 4;
const random = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => (b % 36).toString(36)).join('');
const text = (v, n) => String(v ?? '').replace(/[^\p{L}\p{N} .,'!?-]/gu, '').trim().slice(0, n);
export const REASONS = {
  nobody: 'No squad is waiting with that code. Check the four digits and that the host is still waiting.', full: 'That squad already has four players, or has started.',
  direct: 'Found the squad, but the two networks would not connect directly. Try another network, such as home Wi-Fi.', service: 'Could not reach the service that matches codes. Check the internet connection and try again.',
  busy: 'Could not get a free code. Please try again.', version: 'The host has a different version of the app.', left: 'The host ended the game.', lost: 'The connection to the host was lost.',
};

/** One direct connection. The host has one for each guest, a guest has one to the host. */
class Wire {
  constructor(party, src, id) {
    Object.assign(this, { party, src, id, slot: null, ready: false, early: [] }); const pc = this.pc = new RTCPeerConnection({ iceServers: party.ice });
    this.fast = pc.createDataChannel('state', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }); this.sure = pc.createDataChannel('event', { negotiated: true, id: 1 }); this.fast.binaryType = 'arraybuffer';
    pc.onicecandidate = (e) => { if (e.candidate && !this.closed) party.tell(src, 'CANDIDATE', { candidate: e.candidate.toJSON(), type: 'data', connectionId: id }); };
    pc.onconnectionstatechange = () => { if (this.closed) return; clearTimeout(this.gone); if (pc.connectionState === 'failed') party.broken(this, 'direct'); else if (pc.connectionState === 'disconnected') this.gone = setTimeout(() => party.broken(this, 'lost'), 9000); };
    pc.ontrack = (e) => { if (!this.closed && e.track.kind === 'audio') party.sounded(this, e); };
    this.sure.onopen = () => { if (party.role === 'guest') this.sure.send(JSON.stringify({ t: 'hello', app: APP, v: VERSION, name: party.name, who: party.who })); };
    this.sure.onclose = () => { if (!this.closed) party.broken(this, 'lost'); };
    this.sure.onmessage = (e) => { if (this.closed || typeof e.data !== 'string' || e.data.length > 16000) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (m && typeof m === 'object') party.told(this, m); };
    this.fast.onmessage = (e) => { if (!this.closed && this.ready && e.data instanceof ArrayBuffer) party.quickly(this, e.data); };
  }
  send(m) { if (this.sure.readyState === 'open') this.sure.send(typeof m === 'string' ? m : JSON.stringify(m)); }
  quick(b) { if (this.ready && this.fast.readyState === 'open' && this.fast.bufferedAmount < 60000) this.fast.send(b); }
  /** The lines for voices: 0 between the two ends, 1 and 2 bring the other guests from the host. */
  get lines() { return this.pc.getTransceivers().filter((t) => t.receiver.track.kind === 'audio'); }
  async candidate(c) { if (this.pc.remoteDescription) await this.pc.addIceCandidate(c); else if (this.early.length < 60) this.early.push(c); }
  async flush() { for (const c of this.early.splice(0)) await this.pc.addIceCandidate(c); }
  close(soon = 0) { if (this.closed) return; this.closed = true; clearTimeout(this.gone); clearTimeout(this.timer); setTimeout(() => this.pc.close(), soon); }
}

export class Party {
  /** on: { waiting(code), connecting(), list(people), message(m, from), quick(buffer, from), voice(from, stream or null), left(person), closed(reason) } */
  constructor(on, broker) { Object.assign(this, { on, broker: broker || CLOUD, ice: broker ? [] : ICE, state: 'new', tries: 0, wires: [], people: [], me: 0, mic: null, voices: new Map() }); }
  get wire() { return this.wires[0]; }
  host(name, who) { this.role = 'host'; this.people = [{ id: 0, name: text(name, 16) || 'Host', who }]; this.register(newCode()); }
  join(code, name, who) {
    if (!isCode(code)) return this.end('nobody'); Object.assign(this, { role: 'guest', code, name: text(name, 16), who }); this.on.connecting?.(); this.enter(`${PREFIX}${code}-${random(8)}`, () => this.offer()); this.timer = setTimeout(() => this.end(this.answered ? 'direct' : 'nobody'), 20000);
  }
  register(code) { this.code = code; this.enter(PREFIX + code, () => { this.state = 'waiting'; this.on.waiting?.(code); this.on.list?.(this.people); }); }
  enter(id, ready) {
    let live = false; const ws = this.ws = new WebSocket(`${this.broker}?key=peerjs&id=${encodeURIComponent(id)}&token=${random(12)}&version=1.5.4`), slow = setTimeout(() => { if (!live && this.ws === ws) this.end('service'); }, 12000);
    ws.onmessage = (e) => {
      if (this.ws !== ws || typeof e.data !== 'string' || e.data.length > 40000) return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'OPEN') { live = true; clearTimeout(slow); this.beat = setInterval(() => ws.readyState === 1 && ws.send('{"type":"HEARTBEAT"}'), 5000); ready(); }
      else if (m.type === 'ID-TAKEN' && this.role === 'host') { clearTimeout(slow); this.quit(); ++this.tries < 15 ? this.register(newCode()) : this.end('busy'); }
      else if (m.type === 'ERROR') this.end('service'); else this.signal(m).catch((err) => console.warn('squad signal', err.message));
    };
    ws.onclose = () => { clearTimeout(slow); if (this.ws !== ws) return; clearInterval(this.beat); this.ws = null; if (this.state === 'ended' || this.locked || (this.role === 'guest' && this.wires.length)) return; if (live && this.role === 'host' && ++this.tries < 8) setTimeout(() => { if (this.state !== 'ended' && !this.locked && !this.ws) this.enter(id, () => {}); }, 1500); else if (this.role === 'guest' || this.people.length < 2) this.end('service'); };
    ws.onerror = () => {};
  }
  quit() { clearInterval(this.beat); const ws = this.ws; this.ws = null; try { ws?.close(); } catch { /* closed */ } }
  tell(dst, type, payload) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ type, dst, payload })); }
  async offer() {
    const id = 'dc_' + random(10), w = new Wire(this, PREFIX + this.code, id); this.wires = [w]; w.pc.addTransceiver('audio', { direction: 'sendrecv' }); for (let i = 0; i < MOST - 2; i++) w.pc.addTransceiver('audio', { direction: 'recvonly' });
    await w.pc.setLocalDescription(await w.pc.createOffer()); this.tell(w.src, 'OFFER', { sdp: w.pc.localDescription.toJSON(), type: 'data', connectionId: id, label: id, reliable: false, serialization: 'binary' });
  }
  async signal(m) {
    const p = m.payload; if (m.type === 'EXPIRE' && this.role === 'guest' && !this.answered) return this.end('nobody');
    if (m.type === 'OFFER' && this.role === 'host') {
      if (typeof m.src !== 'string' || !m.src.startsWith(PREFIX + this.code + '-') || typeof p?.sdp?.sdp !== 'string' || this.wires.some((w) => w.src === m.src) || this.wires.length > MOST + 2) return;
      const w = new Wire(this, m.src, String(p.connectionId).slice(0, 40)); this.wires.push(w); w.timer = setTimeout(() => this.broken(w, 'direct'), 20000); await w.pc.setRemoteDescription({ type: 'offer', sdp: p.sdp.sdp }); for (const l of w.lines) l.direction = l.direction === 'recvonly' || l === w.lines[0] ? 'sendrecv' : 'sendonly';
      await w.pc.setLocalDescription(await w.pc.createAnswer()); this.tell(w.src, 'ANSWER', { sdp: w.pc.localDescription.toJSON(), type: 'data', connectionId: w.id }); await w.flush(); return;
    }
    const w = this.wires.find((q) => q.src === m.src && q.id === p?.connectionId); if (!w) return;
    if (m.type === 'ANSWER' && this.role === 'guest' && typeof p.sdp?.sdp === 'string') { this.answered = true; await w.pc.setRemoteDescription({ type: 'answer', sdp: p.sdp.sdp }); await w.flush(); }
    if (m.type === 'CANDIDATE' && p.candidate) await w.candidate(p.candidate);
  }
  /** Everything that must arrive, in order. */
  told(w, m) {
    if (this.role === 'host') {
      if (!w.ready) {
        if (m.t !== 'hello') return; const free = [1, 2, 3].find((i) => !this.people.some((q) => q.id === i)), no = m.app !== APP || m.v !== VERSION ? 'version' : this.locked || !free ? 'full' : null; if (no) { w.send({ t: 'no', why: no }); this.wires = this.wires.filter((q) => q !== w); w.close(400); return; }
        clearTimeout(w.timer); w.slot = free; w.ready = true; this.people.push({ id: free, name: text(m.name, 16) || `Player ${free + 1}`, who: String(m.who ?? '').slice(0, 12) }); this.people.sort((a, b) => a.id - b.id); w.send({ t: 'yes', id: free }); this.roll(); this.voice(); return;
      }
      if (m.t === 'bye') return this.broken(w, 'left'); if (m.t === 'who') { const q = this.people.find((x) => x.id === w.slot); if (q) { q.who = String(m.who ?? '').slice(0, 12); this.roll(); } return; } if (m.t === 'talk') { const q = this.people.find((x) => x.id === w.slot); if (q) { q.talk = !!m.on; this.roll(); } return; }
      if (m.t !== 'm') return; this.on.message?.(m.m, w.slot); if (m.all) for (const o of this.wires) if (o !== w && o.ready) o.send({ t: 'm', f: w.slot, m: m.m }); return;
    }
    if (m.t === 'yes' && !w.ready) { clearTimeout(this.timer); this.me = Math.min(3, Math.max(1, m.id | 0)); w.ready = true; this.state = 'open'; this.quit(); this.voice(); return; }
    if (m.t === 'no') return this.end(m.why === 'version' ? 'version' : 'full'); if (!w.ready) return; if (m.t === 'bye') return this.end('left');
    if (m.t === 'list' && Array.isArray(m.people)) { const was = this.people; this.people = m.people.slice(0, MOST).filter((q) => Number.isInteger(q?.id) && q.id >= 0 && q.id < MOST).map((q) => ({ id: q.id, name: text(q.name, 16) || 'Player', who: String(q.who ?? '').slice(0, 12), talk: !!q.talk })); for (const q of was) if (!this.people.some((x) => x.id === q.id)) { this.hush(q.id); this.on.left?.(q); } this.lined = Array.isArray(m.lines) ? m.lines : []; this.hear(); this.on.list?.(this.people); return; }
    if (m.t === 'm') this.on.message?.(m.m, Number.isInteger(m.f) ? m.f : 0);
  }
  quickly(w, b) { this.on.quick?.(b, this.role === 'host' ? w.slot : 0); }
  /** The host tells everybody who is there, and whose voice comes over which line. */
  roll() { for (const w of this.wires) if (w.ready) w.send({ t: 'list', people: this.people, lines: this.others(w) }); this.on.list?.(this.people); }
  others(w) { return [1, 2, 3].filter((i) => i !== w.slot); }
  // ---------------------------------------------------------------- what the game uses
  /** Reliable. A guest's message goes to the host, and with all also to the other guests. */
  send(m, all = false) { if (this.role === 'host') { for (const w of this.wires) if (w.ready) w.send({ t: 'm', f: 0, m }); } else if (this.wire?.ready) this.wire.send({ t: 'm', all: all ? 1 : 0, m }); }
  /** Only to one of them; from the host. */
  only(id, m) { this.wires.find((w) => w.slot === id && w.ready)?.send({ t: 'm', f: 0, m }); }
  /** Fast, may get lost. */
  quick(buffer) { for (const w of this.wires) w.quick(buffer); }
  /** Another person was chosen. */
  person(who) { this.who = who; if (this.role === 'host') { this.people[0].who = who; this.roll(); } else if (this.wire?.ready) this.wire.send({ t: 'who', who }); }
  /** Nobody else gets in from now on. */
  lock() { this.locked = true; this.quit(); for (const w of this.wires) if (!w.ready) w.close(); this.wires = this.wires.filter((w) => w.ready); this.state = 'open'; }
  // ---------------------------------------------------------------- voices
  /** track: the microphone, or null. */
  speak(track) { this.mic = track ?? null; const on = !!track; if (this.role === 'host') { if (this.people[0]) this.people[0].talk = on; this.roll(); } else if (this.wire?.ready) this.wire.send({ t: 'talk', on }); this.voice(); }
  /** Puts every voice on its line. */
  voice() { for (const w of this.wires) { if (!w.ready) continue; const l = w.lines, set = (t, track) => t && t.sender.track !== track && t.sender.replaceTrack(track).catch(() => {}); set(l[0], this.mic); if (this.role === 'host') this.others(w).forEach((i, k) => set(l[k + 1], this.wires.find((q) => q.slot === i && q.ready)?.lines[0]?.receiver.track ?? null)); } }
  sounded(w, e) { w.streams ??= new Map(); w.streams.set(e.transceiver, new MediaStream([e.track])); this.hear(); }
  /** Whose voice is whose. */
  hear() { const say = (id, s) => { if (s && this.voices.get(id) !== s) { this.voices.set(id, s); this.on.voice?.(id, s); } }; if (this.role === 'host') { for (const w of this.wires) if (w.ready) say(w.slot, w.streams?.get(w.lines[0])); this.voice(); } else if (this.wire?.ready) { const l = this.wire.lines, s = this.wire.streams; say(0, s?.get(l[0])); (this.lined ?? []).slice(0, 2).forEach((id, k) => { if (this.people.some((q) => q.id === id)) say(id, s?.get(l[k + 1])); }); } }
  hush(id) { if (this.voices.delete(id)) this.on.voice?.(id, null); }
  // ---------------------------------------------------------------- the end
  broken(w, why) {
    if (this.state === 'ended' || w.closed) return; if (this.role === 'guest') return this.end(this.state === 'open' ? 'lost' : why); w.close(); this.wires = this.wires.filter((q) => q !== w); if (w.slot === null) return; const p = this.people.find((q) => q.id === w.slot); this.people = this.people.filter((q) => q !== p); this.hush(w.slot); this.roll(); this.voice(); if (p) this.on.left?.(p);
  }
  end(reason) { if (this.state === 'ended') return; if (!reason) for (const w of this.wires) w.send({ t: 'bye' }); this.state = 'ended'; clearTimeout(this.timer); this.quit(); for (const w of this.wires) w.close(reason ? 0 : 250); this.wires = []; for (const id of [...this.voices.keys()]) this.hush(id); this.on.closed?.(reason || null); }
}
