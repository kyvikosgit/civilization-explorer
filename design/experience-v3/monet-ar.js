// v3 모네 전시관 — 어둠 · 조명 입장(v2) → 질문 → 현장 카메라(세로 그대로) → 〈인상, 해돋이〉를 비추면
//   비추는 그 그림 자리, 그 크기 그대로 그림이 당시 장면으로 살아난다(카메라 화면 속 그림 위에 붙어 따라간다 · 색은 카메라에 비친 그림에 맞춤)
//   → 끝나면(또는 건너뛰기) 그 자리에서 다시 그림이 된다 → 그 그림이 페이지의 액자 자리로 옮겨 가 끝 줄(v2)
//   화면 가득 커지는 단계는 없다
import { ZONES } from './data.js';
import { openCam, closeCam, esc } from './camui.js';
import { makeGuide } from './guide.js';
import { store, againIds } from './store.js';
import { collect, mountEnd, showComplete } from './done.js';
await (window.M100_WAIT ? window.M100_WAIT() : null);   /* 12/2 글꼴 · 첫 화면 그림을 받은 뒤 연출 시작(ready.js) */

const task = ZONES.find((z) => z.id === 'monet').tasks[0];
// 11/18: 해돋이는 찾은 뒤 아래에 건너뛰기 단추 하나뿐 — 그림 칸을 위로 올리거나 줄이지 않는다(영상 · 그림 전환 때 틀이 움직이지 않게)
{ const st = document.createElement('style'); st.textContent = '.v3-cam.sim-on.locked .sim{padding-bottom:150px}.v3-cam.locked .sim-art{max-height:calc(100dvh - 210px)}'; document.head.appendChild(st); }
const V3 = '../../experience-v3/';
// 11/18: 해돋이 원본 하나로 통일 — 마르모탕 원본(img/sunrise_original.jpg, design/sunrise-brief 5773px 축소) · 영상은 그 색에 맞춘 판(video/sunrise-scene-graded.mp4). sunrise_target.jpg 는 인식용으로 대비를 올린 판이라 화면에 쓰지 않는다
const VIDEO = new URL(V3 + 'video/sunrise-scene-graded.mp4', document.baseURI).href;   // 11/26 앱은 뒤에서 서버 최신본을 받아 둠(mediaSync) · 없으면 서버에서
const PAINT = new URL(V3 + 'img/sunrise_original.jpg', document.baseURI).href;
const PLAY_MS = 4500;   // 11/27 사용자: 영상을 끝까지(10초) 틀지 않고 몇 초만 살아났다가 그림으로 → 수집품 카드로
const VAR = 752 / 560;                                   // 영상 가로/세로
// 타깃 세로/가로 — mind/sunrise.mind 컴파일 순서(해돋이 원본 img/sunrise_target.jpg · 생라자르 · 에트르타 · 수련)
const RATIO = [1241 / 1600, 0.744, 0.801, 1.255];
const targets = task.targets.map((t) => ({ ...t, img: V3 + t.img }));
const WIN = targets.findIndex((t) => t.correct);
const guide = makeGuide();
// 11/18: 르루아의 글은 가상의 관람객이 나누는 대화 — 원문에 충실한 번역만 쓰고, 비평가가 제목을 두고 한 말처럼 쓰지 않는다
const INFO = {
  coach: { img: V3 + 'img/sunrise_print.jpg', kind: 'gilt', land: true },   // 11/28 현장 인쇄본 색
  title: '인상주의라는 이름을 남기고\n미술의 새로운 시대를 연 그림,\n〈인상, 해돋이〉를\n카메라에 담아 주세요',   /* 12/2 클라이언트 수정 안내 05 */
  buttons: [{ label: '그림 수집하기', cam: true, on: toScan }],   // 11/28 8th Wall 스캔 화면으로(이전 MindAR 카메라 = start, 남겨 둠)
  note: '카메라 권한을 물으면 ‘허용’을 눌러 주세요',
};
const SOLVED = store.saved(task.id);
function showGuide() { if (!SOLVED && !guide.shown && window.__c5sun?.state === 'scan') guide.show(INFO); }
const guideT = SOLVED ? 0 : setTimeout(showGuide, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1400);   // 12/2 사용자: 산업혁명과 같게 — 역할 글이 다 뜬 뒤(1.4초) 안내(예전 3.2초 = 조명이 다 켜진 뒤)
window.addEventListener('c5:scan', showGuide);
// 역할 줄 — 조명이 켜질 때(monet.js 의 lit, 1.9초) 함께
if (!SOLVED) document.getElementById('role')?.classList.add('in');   // 12/2 사용자: 산업혁명과 같게 — 들어오자마자 아래에서 위로(예전 1.9초 뒤 조명과 함께)
// 다시 보기: 페이지 액자 속 그림이 그 자리에서 다시 장면이 된다
window.addEventListener('c5:replay', () => {
  document.getElementById('sunEnd').classList.remove('on');
  inPlace(frameRect(), () => document.getElementById('sunEnd').classList.add('on'));
});

// 11/28 사용자: MindAR 는 그림 위 영상이 붕붕 떠다님 → 8th Wall 스캔 화면(xr8/sunrise-scan.html, 살롱과 같은 엔진)
//   그림을 비추면 그 자리에서 영상 4.5초 → 다시 그림 → 떠올라 수집품 카드로. 앱 안(file://)에는 8th Wall 페이지가 없으므로 사이트에서 연다
function toScan() {
  guide.hide();
  const base = location.protocol === 'file:' ? 'https://it-ta.com/design/experience-v3/xr8/sunrise-scan.html' : new URL(V3 + 'xr8/sunrise-scan.html', document.baseURI).href.split('?')[0];
  const q = new URLSearchParams(location.search); q.delete('again');
  if (againIds().includes('sunrise')) q.set('again', 'sunrise');
  location.href = base + '?' + q.toString();
}
void start;
function start() {
  guide.hide();
  openCam({
    title: '인상파 전시회 · 인상, 해돋이 수집', find: '〈인상, 해돋이〉에\n카메라를 비춰 보세요',
    hint: '그림이 화면에 가득 차도록\n조금 더 가까이 다가가 보세요',
    mind: V3 + task.mind, targets, pick: 1, demo: store.demo(), hold: true, fx: sunFx, center: true, dots: false,   // 고르기 칸엔 해돋이 하나만
    onFail: (msg) => { closeCam(); guide.reset(); guide.fail(msg); },
    onClose: () => guide.reset(),
    onFound: async (i, ui) => {
      const t = targets[i];
      // 11/06: 여러 그림 중 고르기가 아니다 — 다른 그림(인식 파일에 함께 들어 있는 연작)은 비춰도 반응하지 않는다
      if (!t.correct) return ui.release();
      store.solve(task.id); collect(task.id);   // 정답과 함께 저절로 — 영상 중간에 나가도 수집품은 남는다
      const live = ui.fx?.play && !ui.el.classList.contains('sim-on');
      let skip = null;
      // 11/06: 재생 중엔 글을 띄우지 않는다(날짜 · AI 안내 · 머리 제목 모두) — 건너뛰기 단추만
      ui.el.querySelectorAll('.cap, .t').forEach((e) => { e.style.visibility = 'hidden'; });
      ui.show({ html: '', buttons: [{ label: '건너뛰기', cls: 'line', on: () => skip?.() }] });
      navigator.vibrate?.([20, 60, 30]);
      if (live) {
        // 카메라 화면 속 그림 위에서 재생 → 끝나면 그림으로(겹친 영상이 걷히면 카메라에 비친 진짜 그림)
        await ui.fx.play((f) => { skip = f; }, PLAY_MS);
        handoff(ui.fx.rect(WIN) || ui.simRect?.(), ui.fx);   // 영상이 흐르는 그 자리에 그림이 겹쳐 떠오르고(영상은 아래에서 걷힘) → 수집품 카드 자리로
      } else {
        // 카메라 없이 고르기: 화면에 보이는 그 그림 자리에서 — 해설 판이 뜨면 그림이 위로 올라가며 작아진다(cam.css .locked, .45초). 다 옮겨 간 뒤에 잰다
        await wait(500);
        const r = ui.simRect?.();
        await new Promise((done) => inPlace(r, done, (f) => { skip = f; }, () => ui.simRect?.(), PLAY_MS));   // 11/18: 그림 칸이 움직여도 영상이 금색 모서리 안에 맞게 따라간다
        handoff(ui.simRect?.() || r);
      }
    },
  });
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const frameRect = () => { const f = document.getElementById('sunImg')?.getBoundingClientRect(); return f && f.width > 20 ? { l: f.left, t: f.top, r: f.right, b: f.bottom } : null; };
const centerRect = () => { const W = innerWidth, H = innerHeight, w = Math.min(W * 0.8, H * 0.5 * VAR), h = w * RATIO[WIN]; return { l: (W - w) / 2, t: (H - h) / 2, r: (W + w) / 2, b: (H + h) / 2 }; };
const box = (el, r) => Object.assign(el.style, { left: `${r.l}px`, top: `${r.t}px`, width: `${r.r - r.l}px`, height: `${r.b - r.t}px` });
const kf = (r) => ({ left: `${r.l}px`, top: `${r.t}px`, width: `${r.r - r.l}px`, height: `${r.b - r.t}px` });
const EASE = 'cubic-bezier(.65,0,.25,1)';

// ── 현장: 인식한 그림 위에 영상 판을 붙인다(그림 비율 · 영상은 가운데를 그림 비율로). 색은 카메라에 비친 그 그림의 평균 · 흩어짐에 맞춘다
const FRAG = `
uniform sampler2D map; uniform vec2 k; uniform vec3 mA, sA, mB, sB; uniform float on;
varying vec2 q;
void main(){
  float f = .02;
  float a = smoothstep(0., f, q.x) * smoothstep(0., f, 1. - q.x) * smoothstep(0., f, q.y) * smoothstep(0., f, 1. - q.y);
  vec3 v = texture2D(map, .5 + (q - .5) * k).rgb;
  gl_FragColor = vec4(clamp((v - mA) * (sB / max(sA, vec3(.01))) + mB, 0., 1.), a * on);
}`;
function sunFx({ THREE, mindar, anchors }) {
  const v = document.createElement('video');
  Object.assign(v, { src: VIDEO, muted: true, playsInline: true, preload: 'auto', crossOrigin: 'anonymous' }); v.setAttribute('playsinline', '');
  const par = 1 / RATIO[WIN], k = [Math.min(1, par / VAR), Math.min(1, VAR / par)];
  const U = { map: { value: new THREE.VideoTexture(v) }, k: { value: new THREE.Vector2(...k) }, on: { value: 0 },
    mA: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, sA: { value: new THREE.Vector3(1, 1, 1) }, mB: { value: new THREE.Vector3(0.5, 0.5, 0.5) }, sB: { value: new THREE.Vector3(1, 1, 1) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, RATIO[WIN]), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: U, fragmentShader: FRAG,
    vertexShader: 'varying vec2 q; void main(){ q = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  }));
  m.position.z = 0.001; anchors[WIN].group.add(m);
  // 색 재기: 32×32 로 줄여 채널별 평균 · 흩어짐
  const bc = document.createElement('canvas'); bc.width = bc.height = 32;
  const bx = bc.getContext('2d', { willReadFrequently: true });
  const stats = (img, sx, sy, sw, sh) => {
    bx.drawImage(img, sx, sy, sw, sh, 0, 0, 32, 32);
    const d = bx.getImageData(0, 0, 32, 32).data, n = d.length / 4, a = [0, 0, 0], b = [0, 0, 0];
    for (let p = 0; p < d.length; p += 4) for (let j = 0; j < 3; j++) { const x = d[p + j] / 255; a[j] += x; b[j] += x * x; }
    return { m: a.map((x) => x / n), s: b.map((x, j) => Math.sqrt(Math.max(0, x / n - (a[j] / n) ** 2))) };
  };
  let ref = null, cam = null, last = 0, want = 0;
  v.addEventListener('loadeddata', () => {
    try { const W = v.videoWidth, H = v.videoHeight, cw = W * k[0], ch = H * k[1]; ref = stats(v, (W - cw) / 2 + cw * 0.1, (H - ch) / 2 + ch * 0.1, cw * 0.8, ch * 0.8); } catch {}
    if (ref) { U.mA.value.fromArray(ref.m); U.sA.value.fromArray(ref.s); if (!cam) { U.mB.value.fromArray(ref.m); U.sB.value.fromArray(ref.s); } }
  }, { once: true });
  const p3 = new THREE.Vector3();
  const rect = (i) => {
    const c = mindar.container, r = RATIO[i], cw = c.clientWidth, ch = c.clientHeight;
    if (!anchors[i].group.visible) return null;
    const pts = [[-0.5, r / 2], [0.5, r / 2], [0.5, -r / 2], [-0.5, -r / 2]].map(([x, y]) => {
      p3.set(x, y, 0).applyMatrix4(anchors[i].group.matrixWorld).project(mindar.camera);
      return [(p3.x * 0.5 + 0.5) * cw, (1 - (p3.y * 0.5 + 0.5)) * ch];
    });
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const b = { l: Math.min(...xs), t: Math.min(...ys), r: Math.max(...xs), b: Math.max(...ys) };
    return b.r - b.l > 40 && b.b - b.t > 30 ? b : null;
  };
  const camStats = () => {
    const cv = mindar.video, ct = mindar.container, r = rect(WIN);
    if (!cv || !cv.videoWidth || !r) return null;
    const a = cv.getBoundingClientRect(), b = ct.getBoundingClientRect(), kx = cv.videoWidth / a.width, ky = cv.videoHeight / a.height;
    const ix = (r.r - r.l) * 0.1, iy = (r.b - r.t) * 0.1;
    let sx = (r.l + ix + b.left - a.left) * kx, sy = (r.t + iy + b.top - a.top) * ky, sw = (r.r - r.l - ix * 2) * kx, sh = (r.b - r.t - iy * 2) * ky;
    sx = Math.max(0, sx); sy = Math.max(0, sy); sw = Math.min(cv.videoWidth - sx, sw); sh = Math.min(cv.videoHeight - sy, sh);
    if (sw < 12 || sh < 12) return null;
    try { return stats(cv, sx, sy, sw, sh); } catch { return null; }
  };
  return {
    rect,
    // 처음부터 한 번 재생 — 끝나거나 건너뛰면 끝
    play(onSkip, ms) {
      return new Promise((done) => {
        let over = false; const end = () => { if (over) return; over = true; done(); };
        if (ms) setTimeout(end, ms);
        onSkip?.(end);
        want = 1; try { v.currentTime = 0; } catch {} v.play().catch(() => setTimeout(end, 400));
        v.addEventListener('ended', end, { once: true });
      });
    },
    // 겹친 영상을 걷는다 — 아래의 카메라 화면 속 진짜 그림이 드러난다
    fadeOut() { want = 0; return wait(600).then(() => { try { v.pause(); } catch {} }); },
    tick() {
      const vis = anchors[WIN].group.visible;
      U.on.value += ((want && vis ? 1 : 0) - U.on.value) * (want ? 0.18 : 0.14);
      const now = performance.now();
      if (false && want && vis && ref && now - last > 250) {   // 11/18: 카메라 색 실시간 맞춤 끔 — 색이 누렇다 푸르다 오가던 원인. 영상은 원본 색으로 미리 맞춤
        last = now;
        const c = camStats();
        if (c) {
          const f = cam ? 0.35 : 1; cam = cam || { m: [...c.m], s: [...c.s] };
          for (let j = 0; j < 3; j++) { cam.m[j] += (c.m[j] - cam.m[j]) * f; cam.s[j] += (c.s[j] - cam.s[j]) * f; }
          U.mB.value.fromArray(cam.m);
          U.sB.value.fromArray(cam.s.map((x, j) => Math.min(1.6 * ref.s[j], Math.max(0.5 * ref.s[j], x))));
        }
      }
    },
  };
}

// ── 화면 위 고정 자리에서(카메라 없이 고르기 · 다시 보기): 그 그림 자리 그대로 영상이 살아났다가 다시 그림이 된다
function inPlace(rect, then, onSkip, follow, ms) {
  const r = rect || centerRect();
  const el = document.createElement('div');
  el.className = 'v3-bloom';
  el.innerHTML = `<video playsinline muted autoplay preload="auto" src="${VIDEO}"></video>${onSkip ? '' : '<button class="bl-skip" type="button">건너뛰기</button>'}`;
  document.body.appendChild(el);
  const vid = el.querySelector('video');
  box(vid, r);
  if (follow) { const tick = () => { if (!el.isConnected) return; const n = follow(); if (n) box(vid, n); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
  vid.play().catch(() => setTimeout(() => { if (vid.paused) end(); }, 1500));   // 재생이 막혀도(자동 재생 차단 등) 멈춰 있지 않게
  vid.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out', fill: 'forwards' });
  setTimeout(() => el.classList.add('open'), 900);
  let over = false;
  const end = async () => {
    if (over) return; over = true; el.classList.remove('open');
    await vid.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 700, easing: 'ease-in-out', fill: 'forwards' }).finished;
    el.remove(); then?.();
  };
  onSkip?.(end);
  if (ms) setTimeout(end, ms);
  vid.addEventListener('ended', end);
  vid.addEventListener('error', end);   // 11/18: 영상을 못 불러오면 멈춰 있지 않고 바로 그림으로
  el.querySelector('.bl-skip')?.addEventListener('click', end);
}

// ── 그림이 된 그 자리에서 수집품 카드로 — 11/27: 영상 위로 원본 그림이 떠오르고, 흰 완료 화면이 깔리는 동안 그 그림이 카드 속 액자 자리로 옮겨 가 카드가 된다
//   (전에는 검은 바탕 → 카메라 닫힘 → 완료 화면이 따로 떠서 끊겨 보였음)
const CARD_IN = { l: 60 / 720, t: 229 / 960, r: 658 / 720, b: 693 / 960 };   // img/cc_sunrise.jpg 안의 그림 자리(금색 틀 안쪽)
async function handoff(rect, fx) {
  const r = rect || centerRect();
  const el = document.createElement('div');
  el.className = 'v3-bloom'; el.style.zIndex = '9500';   // 완료 화면(9000) 위에서 날아간다
  el.innerHTML = `<img class="bl-paint" src="${PAINT}" alt="">`;
  document.body.appendChild(el);
  const paint = el.querySelector('.bl-paint');
  box(paint, r);
  try { await paint.decode(); } catch {}
  await paint.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: 'ease-out', fill: 'forwards' }).finished;
  fx?.fadeOut();
  if (reduceMotionOn()) { finishMission(); setTimeout(() => { closeCam(); window.__c5sun.endNow(); el.remove(); }, 400); return; }
  const d = finishMission();
  const card = d?.el.querySelector('.d-card'), cimg = card?.querySelector('img');
  if (!cimg) { setTimeout(() => { closeCam(); window.__c5sun.endNow(); el.remove(); }, 400); return; }
  // 카드는 바로 제자리 크기로(제 연출 대신 이 그림이 날아 들어감) · 카드 사진은 그림이 도착하면 드러냄
  card.style.transition = 'none'; card.style.transform = 'none'; card.style.opacity = '1'; cimg.style.opacity = '0';
  try { await cimg.decode(); } catch {}
  setTimeout(() => { closeCam(); window.__c5sun.endNow(); }, 400);   // 흰 완료 화면이 다 깔린 뒤에 카메라를 닫는다(뒤 장면이 비치지 않게)
  const c = cimg.getBoundingClientRect();
  const to = { l: c.left + c.width * CARD_IN.l, t: c.top + c.height * CARD_IN.t, r: c.left + c.width * CARD_IN.r, b: c.top + c.height * CARD_IN.b };
  setTimeout(() => { cimg.style.transition = 'opacity .45s ease-out'; cimg.style.opacity = '1'; }, 420);   // 그림이 내려앉는 동안 카드(바탕 · 금색 틀)가 둘레에 함께 드러남
  await paint.animate([{ ...kf(r), boxShadow: '0 0 0 rgba(0,0,0,0)' }, { ...kf(to), boxShadow: '0 0 0 rgba(0,0,0,0)' }],
    { duration: 820, easing: EASE, fill: 'forwards' }).finished;
  await paint.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished;
  el.remove();
}
const reduceMotionOn = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// 11/03: 영상 ↔ 그림 전환이 한 바퀴 돌면 수집품 — 끝 줄 [목록으로 | 다음 미션(출구)] · 체험 더보기(연작 보기)
// 11/17: 이미 맞혔으면 들어오자마자 결과 화면(다시 체험 화면이 아니라)
//   11/18: 뒤 장면도 끝 상태로(안 그러면 '체험 더보기'로 연작 벽에 갔을 때 비추기 상태라 안내가 다시 뜬다)
if (SOLVED) setTimeout(() => { clearTimeout(guideT); try { window.__c5sun?.endNow(); } catch {} finishMission(); }, 0);
function finishMission() {
  // 11/06: 미션 완료는 구역 공통 화면(done.js) — 체험 더보기 = 연작 보기
  //   11/18: 제목은 해설의 첫 줄(이름 줄과 겹치지 않게), 맺음줄 note
  const [head, ...body] = task.successBody.split('\n\n');
  return showComplete('monet', { item: task.item, title: head, body: body.join('\n\n'), note: task.after, more: (d) => { d.hide(); document.body.classList.add('more'); const b = document.getElementById('toSeries'); if (b.getAttribute('aria-expanded') !== 'true') b.click(); setTimeout(() => b.scrollIntoView({ behavior: 'smooth', block: 'start' }), 200); } });
}
