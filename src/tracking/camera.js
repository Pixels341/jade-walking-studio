// Owns the webcam / video source and feeds frames to the tracking workers. The body has a worker of its own, face and hands share a second one;
// both always take the newest picture, and every part counts as soon as it is known.
async function resolvePaths() {return window.jadeTrackingAssets();}

const LANES = [{ parts: ['pose'], gpu: true }, { parts: ['face', 'hands'], gpu: true }];

export class CameraTracker {
  constructor({ onResult, onStatus, onError }) {
    this.onResult = onResult;
    this.onStatus = onStatus;
    this.onError = onError;
    this.video = document.createElement('video');
    this.video.muted = true;
    this.video.playsInline = true;
    this.video.loop = true;
    this.stream = null;
    this.running = false;
    this.ready = false;
    this.enable = { face: true, pose: true, hands: true };
    this.fps = 0;
    this.delegates = [];
    this._frames = 0;
    this._fpsT = performance.now();
    this._objectUrl = null;
    this._readyWaiters = [];
    this.fastResponse = false;
    this.processingMs = 0;
    this._sourceEpoch = 0;
    this._frameId = 0;
    this.layout = LANES;
    this._lanes = [];
    this._forget();
    this._job=0;
    this._failures=0;
  }
  get worker() { return this._lanes[0]?.worker ?? null; }
  get busy() { return this._lanes.some((l) => l.busy); }
  /** Nothing has been seen yet. */
  _forget() {
    this._shot = null;                                     // the newest camera picture: { id, at }
    this._last = { pose: null, face: null, hands: [], poseAt: -Infinity, faceAt: -Infinity, handsAt: -Infinity };
    for (const l of this._lanes) { l.busy = false; l.inflight = 0; l.shot = 0; }
  }
  _disposeWorker(){
    this._lanes.splice(0).forEach((l) => l.worker?.terminate());
    this.ready=false;
    this._readyWaiters.splice(0).forEach(w=>w.reject(Error('Tracker restarted.')));
  }
  async init({gpu,poseModel,enable}){
    const job=++this._job;
    this._disposeWorker();
    this.enable={...enable};
    const paths=await resolvePaths();
    for(const useGPU of gpu?[true,false]:[false]){
      if(job!==this._job) throw Error('Tracker start cancelled.');
      try {
        const url=URL.createObjectURL(new Blob([paths.wasm.js],{type:'text/javascript'}));
        try{for(const group of this.layout){const own=group.parts.filter(p=>this.enable[p]);if(!own.length&&(group!==this.layout[0]||Object.values(this.enable).some(Boolean)))continue;
          const lane={group,parts:own,worker:new Worker(url,{name:'Jade tracking '+(own.join(' and ')||'idle')}),ready:false,busy:false,inflight:0,shot:0,delegates:[]};this._lanes.push(lane);
          lane.worker.onmessage=e=>{if(this._lanes.includes(lane))this._onMessage(e.data,lane)};
          lane.worker.onerror=e=>{if(this._lanes.includes(lane))this._onMessage({type:'error',message:e.message||'Tracking engine failed to load.'},lane)};
        }}finally{URL.revokeObjectURL(url)}
        const waiting=this._waitReady(),copy={...paths,wasm:{bin:paths.wasm.bin}};
        for(const lane of this._lanes)lane.worker.postMessage({type:'init',paths:copy,gpu:useGPU&&lane.group.gpu,poseModel,enable:this._only(lane)});
        await waiting;
        this._failures=0;
        return;
      } catch(e) {
        if(job!==this._job)throw e;
        this._disposeWorker();
        if(!useGPU)throw e;
        this.onStatus?.('Retrying with CPU tracking…');
      }
    }
  }
  /** What is switched on, as far as this worker is concerned. */
  _only(lane) { return Object.fromEntries(['pose', 'face', 'hands'].map((p) => [p, !!this.enable[p] && lane.parts.includes(p)])); }

  configure(options) {
    if(!this.ready||!this._lanes.length||this.layout.some(g=>g.parts.some(p=>options.enable[p])&&!this._lanes.some(l=>l.group===g)))return this.init(options);
    this.ready=false;
    this.enable={...options.enable};
    const waiting=this._waitReady();
    for(const lane of this._lanes){lane.parts=lane.group.parts.filter(p=>this.enable[p]);lane.ready=false;lane.worker.postMessage({type:'configure',...options,gpu:options.gpu&&lane.group.gpu,enable:this._only(lane)})}
    return waiting.catch(()=>this.init({...options,gpu:false}));
  }
  _waitReady() {
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{this._readyWaiters=this._readyWaiters.filter(w=>w!==item);reject(Error('Tracking took too long to start.'))},16000);
      const item={resolve:()=>{clearTimeout(timer);resolve()},reject:e=>{clearTimeout(timer);reject(e)}};
      this._readyWaiters.push(item);
    });
  }

  _onMessage(msg, lane) {
    if (msg.type === 'status') {
      this.onStatus?.(msg.message);
    } else if (msg.type === 'ready') {
      lane.ready = true;
      if (msg.delegates?.length) lane.delegates = msg.delegates;
      if (!this._lanes.every((l) => l.ready)) return;
      this.ready = true; this.delegates = this._lanes.flatMap((l) => l.delegates);
      this.onStatus?.('');
      this._readyWaiters.splice(0).forEach((w) => w.resolve());
    } else if (msg.type === 'error') {
      this.ready=false;for(const l of this._lanes)l.busy=false;if(!this._readyWaiters.length)this.onError?.(msg.message);
      this._readyWaiters.splice(0).forEach((w) => w.reject(new Error(msg.message)));
    } else if (msg.type === 'part') {
      if (!this.running || msg.frameId !== lane.inflight) return;
      this._deliver(msg.part, msg.value, msg, lane);
    } else if (msg.type === 'result') {
      if (!this.running || msg.frameId !== lane.inflight) return;
      lane.busy = false;
      if(msg.error && ++this._failures>=3){this.ready=false;this.onError?.(msg.error);return}
      const r = msg.result;
      if (r) {
        this._failures=0;
        if (this.enable.hands && lane.parts.includes('hands')) this._deliver('hands', r.handsSampled ? r.hands : null, { capturedAt: msg.capturedAt, width: r.width, height: r.height }, lane);
      }
      this._send(lane);                                    // a newer picture may be waiting already
    }
  }
  /** One part of the person is known: hand it on at once, together with what was last seen of the rest for whoever needs that. */
  _deliver(part, value, { capturedAt, width, height }, lane) {
    const now = performance.now(), last = this._last, fresh = (p, ms) => now - last[p + 'At'] < ms;
    if (part === 'pose') { last.before = { pose: last.pose, taken: last.taken }; last.taken = capturedAt; }
    if (part === 'pose' || part === 'face') { last[part] = value; last[part + 'At'] = now; } else if (value) { last.hands = value; last.handsAt = now; }
    if (part === lane.parts[0]) {
      if (lane === this._lanes[0]) {
        this._frames++;
        if (now - this._fpsT > 1000) { this.fps = (this._frames * 1000) / (now - this._fpsT); this._frames = 0; this._fpsT = now; }
      }
      if (lane === this._lanes[0]) this._setProcessingMs(capturedAt);
    }
    const hands = part === 'hands' && value ? value : [], seen = { pose: fresh('pose', 260) ? last.pose : null, face: fresh('face', 260) ? last.face : null, hands: this.enable.hands && fresh('hands', 260) ? last.hands : [] };
    this.onResult?.({ pose: part === 'pose' ? value : null, face: part === 'face' ? value : null, hands, handsSampled: part === 'hands' && !!value, associationPose: seen.pose, associationFace: seen.face, width, height, capturedAt },
      { ...seen, width, height, capturedAt });
  }

  _setProcessingMs(capturedAt) {
    if (!Number.isFinite(capturedAt)) return;
    const measured = Math.max(0, performance.now() - capturedAt);
    this.processingMs = this.processingMs ? this.processingMs * 0.8 + measured * 0.2 : measured;
  }

  async listCameras() {
    if(!navigator.mediaDevices?.enumerateDevices)return [];const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.filter((d) => d.kind === 'videoinput');
  }

  async startCamera(deviceId, resolution) {
    this.stop();
    if(!navigator.mediaDevices?.getUserMedia)throw Error('Open Jade directly in Chrome or Edge with webcam access enabled.');
    const epoch=this._sourceEpoch;
    const [w, h] = resolution.split('x').map(Number);
    const constraints = {
      audio: false,
      video: {
        width: { ideal: w },
        height: { ideal: h },
        frameRate: { ideal: 60 },
        ...(deviceId ? { deviceId: { exact: deviceId } } : {}),
      },
    };
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia(constraints);
    } catch (err) {
      if(epoch!==this._sourceEpoch) return;
      if (err.name==='OverconstrainedError' || err.name==='NotFoundError' || err.name==='NotReadableError') {
        const missing=err.name!=='NotReadableError';
        stream=await navigator.mediaDevices.getUserMedia({audio:false,video:deviceId&&!missing?{deviceId:{exact:deviceId}}:true});
      } else throw err;
    }
    if(epoch!==this._sourceEpoch){stream.getTracks().forEach(t=>t.stop());return}
    stream.getVideoTracks()[0]?.addEventListener('ended',()=>{
      if(epoch===this._sourceEpoch){this.stop();this.onError?.('Camera disconnected. Select your webcam and press Start camera.')}
    },{once:true});
    await this._startSource(() => {
      this.stream = stream;
      this.video.srcObject = stream;
    });
  }

  async startFile(file) {
    this.stop();
    this._objectUrl = URL.createObjectURL(file);
    await this._startSource(() => {
      this.video.srcObject = null;
      this.video.src = this._objectUrl;
    });
  }

  /** Any MediaStream (e.g. canvas.captureStream()); handy for testing. */
  async startStream(stream) {
    this.stop();
    await this._startSource(() => {
      this.stream = stream;
      this.video.srcObject = stream;
    });
  }

  async _startSource(attach) {
    const epoch=this._sourceEpoch;
    attach();
    let timer;
    try{
      await Promise.race([this.video.play(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('No frames. Pick another webcam or close the app using it.')),9500)})]);
    }catch(e){if(epoch===this._sourceEpoch)this.stop();throw e}
    finally{clearTimeout(timer)}
    if(epoch!==this._sourceEpoch)return;
    this._fpsT=performance.now();this._frames=0;
    this._failures=0;
    this._forget();
    this.running = true;
    this._pump(epoch);
    this._watch=setInterval(()=>{
      if(!this.running||!this.ready||epoch!==this._sourceEpoch)return;
      const now=performance.now();
      if(this._lanes.some(l=>l.busy&&now-l.sentAt>5500)){this.ready=false;for(const l of this._lanes)l.busy=false;this.onError?.('The tracker stopped receiving frames.');return}
      if(now-(this._shot?.seen??0)>180&&this.video.currentTime!==this.lastTime)this._picture();
    },200);
  }

  get active() {
    return this.running;
  }

  stop() {
    this.running = false;
    clearInterval(this._watch);
    this._sourceEpoch++;
    this._forget();
    this.processingMs = 0;
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    this.video.pause();
    this.video.srcObject = null;
    this.video.removeAttribute('src');
    this.video.load();
    if (this._objectUrl) {
      URL.revokeObjectURL(this._objectUrl);
      this._objectUrl = null;
    }
    this.fps = 0;
  }

  _pump(epoch) {
    if (!this.running || epoch !== this._sourceEpoch) return;
    if ('requestVideoFrameCallback' in HTMLVideoElement.prototype) {
      this.video.requestVideoFrameCallback((now, info) => {
        if (epoch !== this._sourceEpoch) return;
        this._picture(info);
        this._pump(epoch);
      });
    } else {
      requestAnimationFrame(() => {
        if (epoch !== this._sourceEpoch) return;
        if (this.video.currentTime !== this.lastTime) this._picture();
        this._pump(epoch);
      });
    }
  }

  /** A new camera picture is there. info: what the browser knows about it, such as when it was taken. */
  _picture(info) {
    const now = performance.now(), taken = info?.captureTime;
    this.lastTime = this.video.currentTime;
    this._shot = { id: (this._shot?.id ?? 0) + 1, seen: now, at: Number.isFinite(taken) && taken <= now && now - taken < 250 ? taken : now };
    for (const lane of this._lanes) this._send(lane);
  }
  /** Where the body should be by the time `at`: the hands and the face are looked for there. */
  _place(at) {
    const { pose, taken, before } = this._last; if (!pose) return null;
    const dt = taken - (before?.taken ?? -Infinity), f = before?.pose && dt > 5 && dt < 120 ? Math.min(60, Math.max(0, at - taken)) / dt : 0;
    return f ? pose.landmarks.map((p, i) => { const q = before.pose.landmarks[i]; return { x: p.x + (p.x - q.x) * f, y: p.y + (p.y - q.y) * f, z: p.z, visibility: p.visibility }; }) : pose.landmarks;
  }
  /** Gives the newest picture to a worker that has nothing to do and has not had it yet. */
  async _send(lane) {
    const v = this.video, shot = this._shot;
    if (!this.running || !this.ready || !shot || !lane.parts.length || lane.busy || lane.shot === shot.id || v.readyState < 2 || !v.videoWidth) return;
    lane.busy = true; lane.shot = shot.id;
    const epoch = this._sourceEpoch, frameId = lane.inflight = ++this._frameId;
    lane.sentAt = performance.now();
    try {
      const picture = await createImageBitmap(v);
      if (epoch !== this._sourceEpoch || !this.running || !this._lanes.includes(lane)) { picture.close(); return; }
      const place = lane.parts.includes('pose') || performance.now() - this._last.poseAt > 260 ? null : this._place(shot.at);
      lane.worker.postMessage({ type: 'frame', bitmap: picture, ts: lane.sentAt, at: shot.at, frameId, fast: this.fastResponse, enable: this._only(lane), place }, [picture]);
    } catch (err) {
      if (epoch !== this._sourceEpoch) return;
      lane.busy = false;
      if(++this._failures>=3){this.ready=false;this.onError?.('Could not capture video frames. '+err.message)}
    }
  }
}
