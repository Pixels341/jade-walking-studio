// Two-player link. The computers talk directly to each other (WebRTC). A public PeerJS server is used
// only to introduce them: the host waits there under a 4-digit code, and both sides leave it once joined.
const CLOUD = 'wss://0.peerjs.com/peerjs', PREFIX = 'jade-drive-1-', VERSION = 19;
/** The longest message that is taken from the other side. */
export const LONGEST = 6000;
const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
export const isCode = (s) => typeof s === 'string' && /^\d{4}$/.test(s);
const random = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => (b % 36).toString(36)).join('');
export function newCode() { const a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= 4294960000); return String(a[0] % 10000).padStart(4, '0'); }
export const REASONS = {
  nobody: 'No game is waiting with that code. Check the four digits and that the other player is still waiting.',
  direct: 'Found the game, but the two networks would not connect directly. Try another network, such as home Wi-Fi.',
  service: 'Could not reach the service that matches codes. Check the internet connection and try again.',
  busy: 'Could not get a free code. Please try again.',
  version: 'The other player has a different version of the app.',
  left: 'The other player left.', lost: 'The connection to the other player was lost.',
};

export class Link {
  /** on: { waiting(code), connecting(), open(), message(ArrayBuffer), event(object), closed(reason) } */
  constructor(on, broker) { this.on = on; this.broker = broker || CLOUD; this.ice = broker ? [] : ICE; this.state = 'new'; this.tries = 0; }
  host() { this.role = 'host'; this.register(newCode()); }
  join(code) { this.role = 'guest'; this.code = code; this.dst = PREFIX + code; this.on.connecting?.(); this.enter(`${PREFIX}${code}-${random(8)}`, () => this.offer()); this.timer = setTimeout(() => this.end(this.answered ? 'direct' : 'nobody'), 20000); }
  register(code) { this.code = code; this.enter(PREFIX + code, () => { this.state = 'waiting'; this.on.waiting?.(code); }); }
  enter(id, ready) {
    let live = false; const ws = this.ws = new WebSocket(`${this.broker}?key=peerjs&id=${encodeURIComponent(id)}&token=${random(12)}&version=1.5.4`);
    const slow = setTimeout(() => { if (!live && this.ws === ws) this.end('service'); }, 12000);
    ws.onmessage = (e) => {
      if (this.ws !== ws || typeof e.data !== 'string' || e.data.length > 40000) return; let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'OPEN') { live = true; clearTimeout(slow); this.beat = setInterval(() => ws.readyState === 1 && ws.send('{"type":"HEARTBEAT"}'), 5000); ready(); }
      else if (m.type === 'ID-TAKEN' && this.role === 'host') { clearTimeout(slow); this.dropBroker(); ++this.tries < 15 ? this.register(newCode()) : this.end('busy'); }
      else if (m.type === 'ERROR') this.end('service');
      else this.signal(m).catch((err) => { console.warn('two-player signal', err.message); });
    };
    ws.onclose = () => { clearTimeout(slow); if (this.ws !== ws) return; clearInterval(this.beat); this.ws = null; if (this.state === 'open' || this.state === 'ended' || this.pc) return; if (live && this.role === 'host' && ++this.tries < 6) setTimeout(() => { if (this.state !== 'ended' && !this.ws) this.enter(id, () => { this.state = 'waiting'; }); }, 1500); else this.end('service'); };
    ws.onerror = () => {};
  }
  dropBroker() { clearInterval(this.beat); const ws = this.ws; this.ws = null; try { ws?.close(); } catch { /* closed */ } }
  tell(type, payload) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify({ type, dst: this.dst, payload })); }
  connect() {
    const pc = this.pc = new RTCPeerConnection({ iceServers: this.ice }); this.early = []; this.state = 'connecting'; this.line = null; pc.ontrack = (e) => { if (this.pc === pc && e.track.kind === 'audio') this.on.voice?.(new MediaStream([e.track])); };
    this.fast = pc.createDataChannel('state', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 }); this.sure = pc.createDataChannel('event', { negotiated: true, id: 1 }); this.fast.binaryType = 'arraybuffer';
    pc.onicecandidate = (e) => { if (e.candidate && this.pc === pc) this.tell('CANDIDATE', { candidate: e.candidate.toJSON(), type: 'data', connectionId: this.id }); };
    pc.onconnectionstatechange = () => { if (this.pc !== pc) return; if (pc.connectionState === 'failed') this.broken('direct'); clearTimeout(this.gone); if (pc.connectionState === 'disconnected') this.gone = setTimeout(() => this.broken('lost'), 9000); };
    this.sure.onopen = () => this.sure.send(JSON.stringify({ t: 'hello', app: 'jade-drive', v: VERSION }));
    this.sure.onclose = () => { if (this.pc === pc) this.broken('lost'); };
    this.sure.onmessage = (e) => {
      if (this.pc !== pc || typeof e.data !== 'string' || e.data.length > LONGEST) return; let m; try { m = JSON.parse(e.data); } catch { return; } if (!m || typeof m !== 'object') return;
      if (m.t === 'hello') { if (m.app !== 'jade-drive' || m.v !== VERSION) { this.end('version'); return; } clearTimeout(this.timer); this.state = 'open'; this.dropBroker(); this.on.open?.(); this.measure(); }
      else if (m.t === 'bye') this.end('left'); else if (m.t === 'ping') { if (Number.isFinite(m.n)) this.tellOther({ t: 'pong', n: m.n, c: performance.timeOrigin + performance.now() }); } else if (m.t === 'pong') this.pong(m.n, m.c); else if (this.state === 'open') this.on.event?.(m);
    };
    this.fast.onmessage = (e) => { if (this.state === 'open' && e.data instanceof ArrayBuffer) this.on.message?.(e.data); };
    return pc;
  }
  async offer() { this.id = 'dc_' + random(10); const pc = this.connect(); this.line = pc.addTransceiver('audio', { direction: 'sendrecv' }); await pc.setLocalDescription(await pc.createOffer()); this.tell('OFFER', { sdp: pc.localDescription.toJSON(), type: 'data', connectionId: this.id, label: this.id, reliable: false, serialization: 'binary' }); }
  async signal(m) {
    const p = m.payload;
    if (m.type === 'EXPIRE' && this.role === 'guest' && !this.answered) { this.end('nobody'); return; }
    if (m.type === 'OFFER' && this.role === 'host') {
      if (this.pc || typeof m.src !== 'string' || !m.src.startsWith(PREFIX + this.code + '-') || typeof p?.sdp?.sdp !== 'string') return;       // one guest at a time
      this.dst = m.src; this.id = String(p.connectionId).slice(0, 40); const pc = this.connect(); this.on.connecting?.(); this.timer = setTimeout(() => this.broken('direct'), 20000);
      await pc.setRemoteDescription({ type: 'offer', sdp: p.sdp.sdp }); this.line = pc.getTransceivers().find((t) => t.receiver.track.kind === 'audio') ?? null; if (this.line) this.line.direction = 'sendrecv'; await pc.setLocalDescription(await pc.createAnswer()); this.tell('ANSWER', { sdp: pc.localDescription.toJSON(), type: 'data', connectionId: this.id }); await this.flush(pc); return;
    }
    if (m.src !== this.dst || !this.pc || p?.connectionId !== this.id) return;
    if (m.type === 'ANSWER' && this.role === 'guest' && typeof p.sdp?.sdp === 'string') { this.answered = true; const pc = this.pc; await pc.setRemoteDescription({ type: 'answer', sdp: p.sdp.sdp }); await this.flush(pc); }
    if (m.type === 'CANDIDATE' && p.candidate) { if (this.pc.remoteDescription) await this.pc.addIceCandidate(p.candidate); else if (this.early.length < 60) this.early.push(p.candidate); }
  }
  async flush(pc) { for (const c of this.early.splice(0)) await pc.addIceCandidate(c); }
  /** The direct connection failed. A host that has not been joined yet goes back to waiting. */
  broken(reason) {
    if (this.state === 'ended') return; clearTimeout(this.timer); if (this.role === 'host' && this.state === 'connecting' && this.ws) { const pc = this.pc; this.pc = null; this.dst = null; pc?.close(); this.state = 'waiting'; this.on.waiting?.(this.code); return; } this.end(this.state === 'open' ? 'lost' : reason);
  }
  /** How long a message there and back takes, in milliseconds: the middle one of the last five. */
  measure() { clearInterval(this.pinger); this.took = []; const ask = () => { if (this.state !== 'open') { clearInterval(this.pinger); return; } this.asked = performance.now(); this.tellOther({ t: 'ping', n: this.asked }); }; ask(); this.pinger = setInterval(ask, 1500); }
  pong(n, c) { if (n !== this.asked) return; if (this.role === 'guest' && Number.isFinite(c)) { const now = performance.now(), to = c + (now - n) / 2 - performance.timeOrigin - now; this.skew = this.skew === undefined || Math.abs(to - this.skew) > 400 ? to : this.skew + (to - this.skew) * .1; } this.asked = null; this.took = [...(this.took ?? []), performance.now() - n].slice(-5); this.ping = Math.round([...this.took].sort((a, b) => a - b)[this.took.length >> 1]); }
  send(buffer) { if (this.state === 'open' && this.fast.readyState === 'open' && this.fast.bufferedAmount < 60000) this.fast.send(buffer); }
  tellOther(m) { if (this.state === 'open' && this.sure.readyState === 'open') this.sure.send(JSON.stringify(m)); }
  end(reason) {
    if (this.state === 'ended') return; const pc = this.pc; if (!reason) this.tellOther({ t: 'bye' }); this.state = 'ended'; clearInterval(this.pinger); clearTimeout(this.timer); clearTimeout(this.gone); this.dropBroker(); this.pc = null; setTimeout(() => pc?.close(), reason ? 0 : 250); this.on.closed?.(reason || null);
  }
}
