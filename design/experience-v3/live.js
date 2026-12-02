// 나다르 사진관 촬영기(폰) 카메라 화면 → 태블릿 실시간 미리보기(WebRTC)
// 영상은 폰 ↔ 태블릿 직접(같은 와이파이면 기기끼리) — 서버는 연결 신호(SDP · ICE)만 Supabase 실시간 방송으로 주고받는다. 영상은 서버를 거치지 않고 남지도 않는다
// 채널 이름에 촬영기 키의 해시를 넣어 키를 아는 화면만 붙는다. 양쪽 화면에 '키 표식'(해시 앞 4자리)을 띄워 같은 키인지 눈으로 맞춰 볼 수 있다
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.112.4/+esm';

const sb = createClient('https://bttjtkhfyzapcsqocick.supabase.co', 'sb_publishable_0IErNY9FrSeZurr0goY5aA_FG3qftYs', { auth: { persistSession: false, autoRefreshToken: false } });
const ICE = [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }];
const room = () => new URLSearchParams(location.search).get('room') || 'c4';
async function chanName(key) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('m100-live:' + (key || '')));
  const hex = [...new Uint8Array(b)].slice(0, 6).map((x) => x.toString(16).padStart(2, '0')).join('');
  return { name: 'm100-nadar-live-' + room() + '-' + hex, tag: hex.slice(0, 4) };
}
function join(name, onSub) {
  const ch = sb.channel(name, { config: { broadcast: { self: false, ack: true } } });   // 12/2 ack: 서버가 받았다고 할 때까지 기다려 다음 장(밀려 쌓이며 늦어지지 않게)
  const ready = new Promise((res, rej) => ch.subscribe((s) => { onSub?.(s); if (s === 'SUBSCRIBED') res(); else if (s === 'CHANNEL_ERROR' || s === 'TIMED_OUT') rej(new Error(s)); }));
  return { ch, ready, send: async (event, payload) => { await ready; return ch.send({ type: 'broadcast', event, payload }); } };
}
// 후보 종류 세기: host(같은 망 직접) · srflx(공유기 밖 주소) · relay
const candType = (c) => (/ typ (\w+)/.exec(c?.candidate || '') || [])[1] || '?';
const tally = (o, t) => { o[t] = (o[t] || 0) + 1; };
const fmtC = (o) => Object.entries(o).map(([k, v]) => `${k} ${v}`).join(' · ') || '없음';
// 상대 설명(SDP)이 들어가기 전에 온 후보는 모아 뒀다가 넣는다
async function addCand(pc, q, c) { if (pc.remoteDescription) { try { await pc.addIceCandidate(c); } catch {} } else q.push(c); }
async function flushCand(pc, q) { while (q.length) { try { await pc.addIceCandidate(q.shift()); } catch {} } }

// 화질 설정 두 벌 — 태블릿에서 바꾸면 그 설정으로 연결을 처음부터 다시 맺어, 각 환경을 켰을 때 그대로(시작 화질 · 지연 포함) 비교한다
//   old = 11/19 처음 연결된 판(긴 변 1280 · 최대 3Mbps · 시작 2.5Mbps) / new = 지금(1920 · 8Mbps · 시작 6Mbps · 선명함 우선)
export const PROFILES = {
  old: { label: '예전 · 1280px · 3Mbps', long: 1280, bps: 3_000_000, hint: '', sdp: ';x-google-start-bitrate=2500;x-google-min-bitrate=800' },
  new: { label: '지금 · 1920px · 8Mbps', long: 1920, bps: 8_000_000, hint: 'detail', sdp: ';x-google-start-bitrate=6000;x-google-min-bitrate=1500;x-google-max-bitrate=8000' },
};
const prof = (p) => PROFILES[p] || PROFILES.old;

// ── 보내는 쪽(촬영기 폰). getStream: 지금 카메라 스트림, getMeta: 보는 쪽에 같이 줄 값(줌 배율 등), onDebug(글): 연결 상황 한 줄
// 12/2 현장: 같은 와이파이인데 '촬영기 찾음'에서 멈춤 — 공유기가 기기끼리 직접 연결을 막으면(손님용 와이파이 격리) WebRTC 가 안 붙는다(중계 TURN 없음).
//   그럴 때 보는 쪽이 'relay' 를 부르면 보내는 쪽이 카메라 화면을 작은 JPEG(초당 2장)로 Supabase 방송에 실어 보낸다(서버에 남지 않음). WebRTC 가 붙으면 멈춤
const RELAY_FPS = 10, RELAY_LONG = 480, RELAY_Q = 0.55;   // 12/2 사용자: 너무 느림 — 2장 → 10장(보내는 중이면 그 장은 건너뜀: 밀려서 늦어지지 않게), 크기 640 → 480
export async function liveSender(getStream, key, getMeta = () => ({}), onDebug = () => {}, getVideo = null) {
  const { name, tag } = await chanName(key);
  const D = { sub: '접속 중', peers: new Map() };
  const relayAsk = new Map();   // 12/2 서버 경유로 보는 화면 id → 마지막으로 부른 때   // 보는 화면 id → { pc, step, lc, rc, cq(후보 대기), prof, track }
  const say = () => {
    const ps = [...D.peers.values()];
    // 11/20: 직원이 볼 것만 — 태블릿 몇 대 붙었는지. 기술 용어 없이
    if (D.sub !== '접속됨') return onDebug('인터넷 연결 확인 중', false);
    if (relayAsk.size && !ps.some((p) => p.pc.connectionState === 'connected')) return onDebug(`${relayAsk.size}대 연결됨(서버 경유)`, true);
    if (!ps.length) return onDebug('연결 안 됨 — 태블릿을 처음 받은 연결 주소(QR)로 열었는지 확인', false);
    const ok = ps.filter((p) => p.pc.connectionState === 'connected').length, bad = ps.filter((p) => p.pc.connectionState === 'failed').length, mid = ps.length - ok - bad;
    const parts = [ok && `${ok}대 연결됨`, mid && `${mid}대 연결하는 중`, bad && `${bad}대 실패(같은 와이파이인지 확인)`].filter(Boolean);
    onDebug(parts.join(' · '), ok === ps.length);
  };
  const L = join(name, (s) => { D.sub = s === 'SUBSCRIBED' ? '접속됨' : s; say(); });
  const close = (vid) => { const P = D.peers.get(vid); try { P?.pc.close(); } catch {} try { P?.track.stop(); } catch {} D.peers.delete(vid); say(); };
  // 연결마다 카메라 트랙을 복제해 그 연결의 설정(선명함 우선 여부)을 따로 건다 — 원본 트랙(촬영용)은 건드리지 않음
  const clone = (tr, P) => { const c = tr.clone(); try { c.contentHint = prof(P.prof).hint; } catch {} return c; };
  async function encode(P) {
    const Q = prof(P.prof);
    try {
      const s = P.track.getSettings(), long = Math.max(s.width || 1280, s.height || 720);
      const p = P.sender.getParameters(); p.encodings = p.encodings?.length ? p.encodings : [{}];
      p.encodings[0].scaleResolutionDownBy = Math.max(1, long / Q.long); p.encodings[0].maxBitrate = Q.bps; p.degradationPreference = 'maintain-resolution';
      await P.sender.setParameters(p);
    } catch {}
  }
  async function connect(vid, pf) {
    const cur = D.peers.get(vid);
    if (cur && cur.prof === pf && Date.now() - cur.at < 8000 && !['failed', 'closed', 'disconnected'].includes(cur.pc.connectionState)) return;   // 같은 설정으로 이미 잇는 중 — 중복 부름 무시
    close(vid);
    const st = getStream(); const tr = st?.getVideoTracks()[0];
    if (!tr) { onDebug('태블릿이 찾는데 카메라가 아직 안 켜짐', false); return; }
    const pc = new RTCPeerConnection({ iceServers: ICE });
    const P = { pc, step: '부름 받음', lc: {}, rc: {}, cq: [], at: Date.now(), sid: Math.random().toString(36).slice(2, 10), prof: pf };
    P.track = clone(tr, P); D.peers.set(vid, P);
    P.sender = pc.addTrack(P.track, new MediaStream([P.track]));
    pc.onicecandidate = (e) => { if (e.candidate) { tally(P.lc, candType(e.candidate)); L.send('ice', { vid, sid: P.sid, from: 's', c: e.candidate.toJSON() }); say(); } };
    pc.oniceconnectionstatechange = say;
    pc.onconnectionstatechange = () => {
      const s = pc.connectionState; P.step = s === 'connected' ? '연결됨' : s === 'failed' ? '실패' : P.step; say();
      if (s === 'closed') close(vid);
    };
    await pc.setLocalDescription(await pc.createOffer());
    await encode(P);   // 원본은 최대 4032px — 미리보기는 고른 설정의 긴 변 · 비트레이트로(촬영 화질과 무관)
    P.step = '제안 보냄'; say();
    L.send('offer', { vid, sid: P.sid, prof: pf, sdp: pc.localDescription.toJSON(), meta: getMeta(), tag });
  }
  L.ch.on('broadcast', { event: 'hello' }, ({ payload }) => connect(payload.vid, payload.prof || 'old'));
  // 서버 경유 미리보기(relay)
  L.ch.on('broadcast', { event: 'relay' }, ({ payload }) => { relayAsk.set(payload.vid, Date.now()); say(); });
  const rc = document.createElement('canvas'); let hv = null, relayBusy = false;
  const srcVideo = () => {
    const v = getVideo?.(); if (v && v.readyState >= 2) return v;
    const st = getStream(); if (!st) return null;
    if (!hv) { hv = document.createElement('video'); hv.muted = true; hv.playsInline = true; hv.setAttribute('playsinline', ''); Object.assign(hv.style, { position: 'fixed', left: 0, top: 0, width: '2px', height: '2px', opacity: 0.01, pointerEvents: 'none' }); document.body.appendChild(hv); }
    if (hv.srcObject !== st) { hv.srcObject = st; hv.play().catch(() => {}); }
    return hv.readyState >= 2 ? hv : null;
  };
  setInterval(() => {
    const now = Date.now(); for (const [k, t] of relayAsk) if (now - t > 9000) relayAsk.delete(k);
    if (!relayAsk.size) return;
    const v = srcVideo(); if (!v || !v.videoWidth) return;
    const k = RELAY_LONG / Math.max(v.videoWidth, v.videoHeight); rc.width = Math.round(v.videoWidth * k); rc.height = Math.round(v.videoHeight * k);
    rc.getContext('2d').drawImage(v, 0, 0, rc.width, rc.height);
    if (relayBusy) return; relayBusy = true;
    L.send('jpg', { d: rc.toDataURL('image/jpeg', RELAY_Q), w: rc.width, h: rc.height }).catch(() => {}).finally(() => { relayBusy = false; });
  }, 1000 / RELAY_FPS);
  L.ch.on('broadcast', { event: 'answer' }, async ({ payload }) => { const P = D.peers.get(payload.vid); if (P && P.sid === payload.sid && !P.pc.currentRemoteDescription) try { await P.pc.setRemoteDescription(payload.sdp); await flushCand(P.pc, P.cq); P.step = '응답 받음 · 영상 길 찾는 중'; say(); } catch (e) { P.step = '응답 오류'; say(); } });
  L.ch.on('broadcast', { event: 'ice' }, async ({ payload }) => { if (payload.from !== 'v') return; const P = D.peers.get(payload.vid); if (P && P.sid === payload.sid) { tally(P.rc, candType(payload.c)); await addCand(P.pc, P.cq, payload.c); say(); } });
  say();
  await L.ready; L.send('up', {});   // 먼저 열려 있던 화면이 다시 붙도록
  setInterval(say, 2000);
  return {
    // 카메라를 다시 켜면 연결마다 새 트랙 복제본으로 바꿔 끼움
    restream() {
      const tr = getStream()?.getVideoTracks()[0]; if (!tr) return;
      for (const P of D.peers.values()) { const old = P.track; P.track = clone(tr, P); P.sender.replaceTrack(P.track).then(() => encode(P)).catch(() => {}); try { old.stop(); } catch {} }
    },
    meta() { L.send('meta', getMeta()); },
    count: () => D.peers.size,
    connected: () => [...D.peers.values()].filter((p) => p.pc.connectionState === 'connected').length,
    relayed: () => relayAsk.size,   // 12/2 서버 경유로 보는 태블릿 수
    tag,
  };
}

// ── 보는 쪽(태블릿). onStream(stream), onMeta(meta), onState('connecting'|'connected'|'lost'), onDebug(단계 글, 자세한 글), onStats(지연 · 화질 숫자)
export async function liveViewer(key, { onStream, onMeta, onState, onDebug = () => {}, onStats = () => {}, onFrame = null, profile = 'old' }) {
  const { name, tag } = await chanName(key);
  const vid = Math.random().toString(36).slice(2, 10);
  let pc = null, cq = [], sid = '', offerAt = 0, helloN = 0, lc = {}, rc = {}, step = '인터넷 연결 중';
  const say = () => {
    const ice = pc ? pc.iceConnectionState : '-';
    onDebug(step, pc?.connectionState === 'connected' ? '' : '오래 걸리면 태블릿을 처음 받은 연결 주소(QR)로 다시 열어 주세요');
  };
  const hello = () => { helloN++; L.send('hello', { vid, prof: profile }); say(); };
  const L = join(name, (s) => { if (s !== 'SUBSCRIBED') { step = '인터넷 연결 확인 중'; say(); } });
  L.ch.on('broadcast', { event: 'offer' }, async ({ payload }) => {
    if (payload.vid !== vid || (payload.prof || 'old') !== profile) return;   // 지금 고른 설정의 제안만
    offerAt = Date.now(); lc = {}; rc = {}; sid = payload.sid; cq = [];
    try { pc?.close(); } catch {}
    pc = new RTCPeerConnection({ iceServers: ICE });
    const mySid = sid, mine = pc, myProf = profile;   // 이 제안에 대한 연결 — 그 사이 새 제안이 오면 이 연결의 일은 모두 버린다
    mine.ontrack = (e) => { if (mine === pc) onStream(e.streams[0] || new MediaStream([e.track])); };
    mine.onicecandidate = (e) => { if (e.candidate && mine === pc) { tally(lc, candType(e.candidate)); L.send('ice', { vid, sid: mySid, from: 'v', c: e.candidate.toJSON() }); say(); } };
    mine.oniceconnectionstatechange = () => { if (mine === pc) say(); };
    mine.onconnectionstatechange = () => {
      if (mine !== pc) return;
      const s = mine.connectionState;
      if (s === 'connected') { step = '연결됨'; onState('connected'); }
      else if (s === 'failed') { step = '연결 실패 — 폰과 태블릿이 같은 와이파이인지 확인'; onState('lost'); }
      else if (s === 'disconnected' || s === 'closed') { step = '끊김 · 다시 연결 중'; onState('lost'); }
      say();
    };
    if (payload.meta) onMeta(payload.meta);
    step = '촬영기 찾음 · 연결하는 중'; say();
    try {
      await mine.setRemoteDescription(payload.sdp);
      if (mine === pc) await flushCand(mine, cq);
      const ans = await mine.createAnswer();
      ans.sdp = ans.sdp.replace(/(a=fmtp:\d+ [^\r\n]*)/g, '$1' + prof(myProf).sdp);   // 시작 · 최소 · 최대 비트레이트(설정별)
      await mine.setLocalDescription(ans);
    } catch (e) { if (mine === pc) { step = '연결 오류 — 새로고침해 보세요'; say(); } return; }
    if (mine !== pc) return;
    L.send('answer', { vid, sid: mySid, sdp: mine.localDescription.toJSON() });
  });
  L.ch.on('broadcast', { event: 'ice' }, async ({ payload }) => { if (payload.from !== 's' || payload.vid !== vid || payload.sid !== sid || !pc) return; tally(rc, candType(payload.c)); await addCand(pc, cq, payload.c); say(); });
  L.ch.on('broadcast', { event: 'meta' }, ({ payload }) => onMeta(payload));
  // 12/2 직접 연결이 안 붙으면 서버 경유 JPEG 미리보기 — 시작 8초 뒤부터 3초마다 'relay' 를 부름(직접 연결되면 멈추고 그때부터는 영상)
  let relayOn = false, lastJpg = 0;
  const T0 = Date.now();
  if (onFrame) {
    L.ch.on('broadcast', { event: 'jpg' }, ({ payload }) => {
      if (pc?.connectionState === 'connected') return;
      lastJpg = Date.now(); onFrame(payload.d, payload);
      if (!relayOn) { relayOn = true; step = '연결됨(서버 경유 · 화면이 조금 끊겨 보일 수 있음)'; onState('connected'); say(); }
    });
    setInterval(() => {
      if (pc?.connectionState === 'connected') { if (relayOn) { relayOn = false; onFrame(null); } return; }
      if (Date.now() - T0 > 6000 && !document.hidden) L.send('relay', { vid }).catch(() => {});   // 화면이 꺼져 있으면 안 부름(사용량)
      if (relayOn && Date.now() - lastJpg > 5000) { relayOn = false; onFrame(null); step = '끊김 · 다시 연결 중'; onState('lost'); say(); }
    }, 2000);
  }
  L.ch.on('broadcast', { event: 'up' }, hello);
  say();
  await L.ready; step = '촬영기를 찾는 중 — 촬영기 폰 화면이 켜져 있는지 확인'; onState('connecting'); hello();
  // 연결이 안 됐거나 끊기면 3초마다 다시 부른다
  setInterval(() => {
    const s = pc?.connectionState;
    if (s === 'connected' || ((s === 'connecting' || s === 'new') && Date.now() - offerAt < 12000)) { say(); return; }   // 12/2 'connecting' 에서 끝없이 멈춰 있던 것 — 12초 넘으면 다시 부름
    if (s !== 'failed' && !relayOn) onState('connecting');
    hello();
  }, 3000);
  // 1초마다 받는 쪽 숫자: 해상도 · fps · 받는 양 · 지연(망 왕복의 절반 + 버퍼 + 디코딩 — 폰의 촬영 · 압축 시간은 빠짐)
  let prev = null;
  setInterval(async () => {
    if (!pc || pc.connectionState !== 'connected') { prev = null; return; }
    const r = await pc.getStats(); let v = null, pair = null;
    r.forEach((s) => { if (s.type === 'inbound-rtp' && s.kind === 'video') v = s; if (s.type === 'candidate-pair' && s.nominated && s.state === 'succeeded') pair = s; });
    if (!v) return;
    const now = { t: v.timestamp, bytes: v.bytesReceived, jb: v.jitterBufferDelay || 0, jbn: v.jitterBufferEmittedCount || 0, pd: v.totalProcessingDelay || 0, fd: v.framesDecoded || 0 };
    if (prev) {
      const dt = (now.t - prev.t) / 1000, dn = now.jbn - prev.jbn, df = now.fd - prev.fd;
      const jitter = dn > 0 ? (now.jb - prev.jb) / dn * 1000 : 0, proc = df > 0 ? (now.pd - prev.pd) / df * 1000 : 0;
      const rtt = (pair?.currentRoundTripTime || 0) * 1000;
      onStats({ w: v.frameWidth, h: v.frameHeight, fps: Math.round(v.framesPerSecond || 0), mbps: (now.bytes - prev.bytes) * 8 / dt / 1e6, rtt, jitter, proc, delay: rtt / 2 + jitter + proc });
    }
    prev = now;
  }, 1000);
  return {
    tag,
    // 설정 바꾸기 — 지금 연결을 끊고 그 설정으로 처음부터 다시 맺는다
    setProfile(p) { profile = p; try { pc?.close(); } catch {} pc = null; prev = null; step = prof(p).label + ' 로 다시 연결 중'; onState('connecting'); hello(); },
  };
}
