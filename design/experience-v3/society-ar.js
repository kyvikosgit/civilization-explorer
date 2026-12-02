// v3 시민사회(11/03 미팅) — 거리 입장 → 칼럼으로 걸어가기(v2 그대로) → 칼럼의 전단지 찾기(카메라) → 그 전단지가 칼럼에서 떼어져 떠오르고 수집품
//   → 끝 줄 [목록으로 | 다음 미션] · 체험 더보기 = 카페 게르부아 벽면(선택 체험: 비추면 영상 + 그 시대 사람들의 말이 자막으로)
import { ZONES } from './data.js';
import { openCam, closeCam, esc } from './camui.js';
import { makeGuide } from './guide.js';
import { store, againIds } from './store.js';
import { talkFx, startTalk, unlockAudio } from './talk.js';
import { collect, endRow, showComplete, liftToCard } from './done.js';
await (window.M100_WAIT ? window.M100_WAIT() : null);   /* 12/2 글꼴 · 첫 화면 그림을 받은 뒤 연출 시작(ready.js) */

const V3 = '../../experience-v3/', HUB = V3 + 'index.html';
const zone = ZONES.find((z) => z.id === 'society');
const people = zone.tasks.find((t) => t.id === 'people'), flyer = zone.tasks.find((t) => t.id === 'flyer');
const targets = flyer.targets.map((t) => ({ ...t, img: V3 + t.img }));
const guide = makeGuide();
const c1 = () => window.__c1;
let stage = 'start', ended = false;

// ── 거리에서: 칼럼으로
// 11/18: 안내 그림은 글자 없는 빈 전단지 — 후보 전단지(오답 · 정답)를 미리 보여 주지 않는다
const COACH = { img: V3 + 'img/coach_column.webp', kind: 'column', ay: 55 }   /* 12/2 사용자: 칼럼 윗부분만 — 가로는 칼럼 · 전단지 · 폰 정중앙, 폰은 전단지 높이(그림 250px 중 180px = 가운데 + 55) */   /* 12/2 사용자: 모리스 칼럼째 — 칼럼에 붙은 카페 게르부아 전단지 위에 폰 */   /* 11/30 'flyer' 는 칼럼 3D 전단지(c1.css .flyer, 높이 375px)와 이름이 겹쳐 안내 그림 상자가 길게 늘어나 폰이 전단지 아래를 비추던 것 */;   // 11/29 사용자: 실제 바티뇰파 전단지에 갖다 대는 그림
const START = {
  coach: COACH,
  title: '카페 게르부아에 자주 모였던\n화가들의 모임, 바티뇰파의\n전단지를 찾아주세요',   /* 12/2 클라이언트 수정 안내 05 미션 수행 안내 */
  sub: '모리스 칼럼에 붙은 전단지를 카메라로 비춰 보세요.',
  buttons: [{ label: '칼럼으로 가기', on: () => toColumn() }],
};
// 인식 대상 = 벽 전체(0) + 창 하나씩(1–3). 창 대상은 같은 벽을 그 창 기준 좌표로 옮긴 것 — 창 하나만 비춰도 옆 창 자리까지 그대로 이어진다
const wall0 = { ...people.wall, index: 0, img: V3 + people.wall.img, spots: people.wall.spots.map((s) => ({ ...s, video: V3 + s.video })) };
const part = ({ img, rect: [rx, ry, rw, rh] }, index) => ({
  ...wall0, index, focus: index - 1, img: V3 + img, ratio: (wall0.ratio * rh) / rw,   // focus: 이 창 대상이 가리키는 사람(창 1 → 0번)
  windows: { w: wall0.windows.w / rw, h: wall0.windows.h / rh },
  spots: wall0.spots.map((s) => ({ ...s, x: (s.x - rx) / rw, y: (s.y - ry) / rh, clip: [(s.clip[0] - rx) / rw, (s.clip[1] - ry) / rh, s.clip[2] / rw, s.clip[3] / rh] })),
});
const walls = [wall0, ...people.parts.map((p, n) => part(p, n + 1))];
let stopTalk = null;
function openPeople() {
  guide.busy('카메라를 켜는 중');
  unlockAudio(V3 + walls[0].spots[0].audio);          // 누른 순간에 소리를 열어 둔다
  openCam({
    title: '시민사회 · 카페 게르부아', find: people.find, hint: '벽 전체나 창 하나가\n화면에 꽉 차게 비춰 보세요',
    mind: V3 + people.mind, targets: walls.map((w) => ({ title: w.place, img: w.img })), pick: 1,   // 카메라 없이 고르기는 벽 전체 하나만
    hold: true, fx: talkFx(walls),
    onEnter: () => guide.hide(),
    onFail: (msg) => { closeCam(); guide.fail(msg); },
    onClose: () => { stopTalk?.(); showEnd(); },
    onFound: (i, ui) => talk(i, ui),
  });
}
function talk(i, ui) {
  const w = walls[i], n = w.spots.length;
  const panel = (got) => ui.show({
    html: `<div class="dc">${esc(w.place)}</div><div class="dt">${got >= n ? '모두의 이야기를 들었습니다' : '그 시대 사람들의 이야기'}</div><div class="ds">${got >= n ? `${n}명 모두 · 다시 들으려면 그 사람을 누르세요` : `${got} / ${n}명`}</div>`,
    buttons: [{ label: '닫기', cls: got >= n ? '' : 'line', on: async () => { stopTalk?.(); await closeCam(true); showEnd(); } }],
  });
  panel(0);
  stopTalk = startTalk(ui, w, { base: V3, onHeard: (got) => panel(got) });
}
function toColumn() { stage = 'walk'; document.body.classList.add('walked'); guide.hide(); c1().scan(); }

// ── 칼럼의 전단지
const FLYER = {
  coach: COACH,
  title: '카페 게르부아에 자주 모였던\n화가들의 모임, 바티뇰파의\n전단지를 찾아주세요',   /* 12/2 클라이언트 수정 안내 05 */
  sub: '모리스 칼럼에 붙은 전단지를 카메라로 비춰 보세요.',
  buttons: [{ label: '전단지 찾기', cam: true, on: openFlyer }],
};
// 11/28 사용자: 전단지 카메라도 살롱 기준으로 — 8th Wall 스캔 화면(xr8/flyer-scan.html)에서 오라 · 설명 카드 · [선택] → 떠올라 수집품. 앱 안(file://)에는 8th Wall 페이지가 없으므로 사이트에서 연다
function openFlyer() {
  guide.hide();
  const base = location.protocol === 'file:' ? 'https://it-ta.com/design/experience-v3/xr8/flyer-scan.html' : new URL(V3 + 'xr8/flyer-scan.html', document.baseURI).href.split('?')[0];
  const q = new URLSearchParams(location.search); q.delete('again');
  if (againIds().includes('flyer')) q.set('again', 'flyer');
  location.href = base + '?' + q.toString();
}
void openFlyerCam;
function openFlyerCam() {
  guide.busy('카메라를 켜는 중');
  openCam({
    title: '시민사회 · 바티뇰파 전단지 찾기', find: flyer.find, hint: '전단지가 화면에 가득 차도록\n조금 더 가까이 다가가 보세요',
    mind: V3 + flyer.mind, targets, demo: store.demo(), hold: true, center: true, dots: false,
    highlight: false, fx: rectFx,   // 11/28 사용자: 흰 사각형 테두리 없이 — 잡히면 그 전단지가 그 자리에서 떠올라 수집품으로(다른 미션과 같은 연출)
    onEnter: () => guide.hide(),
    onFail: (msg) => { closeCam(); guide.fail(msg); },
    onClose: () => guide.reset(),
    onFound: (i, ui) => { if (targets[i]?.correct) win(ui.fx?.rect(i)); },
  });
}
// 인식한 전단지의 화면 자리(네 모서리를 화면에 투영) — 떠오르는 연출의 출발점
function rectFx({ THREE, mindar, anchors }) {
  const p = new THREE.Vector3();
  return {
    rect(i) {
      const a = anchors[i], dim = mindar.controller?.markerDimensions?.[i], c = mindar.container;
      if (!a?.group.visible || !dim) return null;
      const r = dim[1] / dim[0], cw = c.clientWidth, ch = c.clientHeight, b = c.getBoundingClientRect();
      const pts = [[-0.5, r / 2], [0.5, r / 2], [0.5, -r / 2], [-0.5, -r / 2]].map(([x, y]) => { p.set(x, y, 0).applyMatrix4(a.group.matrixWorld).project(mindar.camera); return [b.left + (p.x * 0.5 + 0.5) * cw, b.top + (1 - (p.y * 0.5 + 0.5)) * ch]; });
      const X = pts.map((q) => q[0]), Y = pts.map((q) => q[1]);
      const o = { l: Math.min(...X), t: Math.min(...Y), r: Math.max(...X), b: Math.max(...Y) };
      return o.r - o.l > 30 && o.b - o.t > 30 ? o : null;
    },
  };
}
// 정답 — 11/28: 카메라에 비친 그 전단지가 그 자리에서 떠올라(붕) 가운데로 → 완료 화면 카드 속으로(done.js liftToCard)
async function win(rect) {
  if (ended) return;   // 떠오르는 동안 다시 잡혀도 한 번만
  store.solve(flyer.id); collect(flyer.id); ended = true; document.body.classList.add('ended');
  if (rect !== undefined) { await liftToCard('flyer', { from: targets[0].img, rect, curl: 0.6, cleanup: () => closeCam(), complete: () => showEnd() }); /* 11/28 현장 전단지는 살짝 말려 있음 → 그 자리에서 펴진 뒤 떠오름 */ return; }
  await closeCam(true);
  if (c1().viewer) {   // 3D 칼럼일 때만 전단지를 떼어 보여 준다(11/23 기본은 칼럼 그림 — 바로 완료 화면)
    const i = c1().ITEMS.findIndex((it) => it.id === 'f1');
    c1().viewer.focusItem(i, 0.9);
    await new Promise((r) => setTimeout(r, 1100));
    c1().openPrint(i);
    await new Promise((r) => setTimeout(r, 900));
  }
  showEnd();
}
// 끝 — 정답 해설 + 공통 끝 줄. 체험 더보기 = 카페 게르부아 벽면
function showEnd() {
  // 11/06: 미션 완료는 구역 공통 화면(done.js) — 벽면 대화(체험 더보기)에서 돌아와도 같은 화면
  const [name, , ...rest] = flyer.successBody.split('\n');
  // 11/28 사용자: 완료 화면 단추도 다른 구역과 같게([확인]) — '사람들의 대화'는 구역 화면 카드 · 현장 QR 로
  return showComplete('society', { item: flyer.item, title: name, body: rest.join('\n'), note: flyer.note, more: (d) => { d.hide(); openPeople(); } });
}

// 끝난 뒤 뒤로 = 목록으로(옛 단계 — 칼럼 · 거리 — 로 되돌아가면 할 일이 없다)
document.getElementById('backBtn')?.addEventListener('click', (e) => {
  if (!ended) return;
  e.stopImmediatePropagation(); location.href = HUB;
}, true);
let readyOnce = false;
// 가스등이 다 켜지고 첫 문장이 뜬 뒤(role-in)에 안내를 올린다 — 거리를 먼저 보게
window.addEventListener('c1:ready', () => {
  if (readyOnce) return; readyOnce = true;
  const t0 = Date.now();
  if (ended) return;
  // 11/24: 칼럼으로 걸어가기 · 거리 확대 · 읽는 틈 없이 바로 전단지 안내(칼럼 3D 걷어냄)
  stage = 'walk'; document.body.classList.add('walked');
  const now = () => (c1()?.arriveNow ? c1().arriveNow() : setTimeout(now, 30));
  setTimeout(now, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.max(0, 1400 - (Date.now() - (window.__m100t0 || Date.now()))));   // 12/2 사용자: 산업혁명과 같게 — 들어온 지 1.4초(역할 글이 다 뜬 뒤) 안내
});
if (window.__c1ready) window.dispatchEvent(new CustomEvent('c1:ready'));   // 11/24: 이 모듈보다 먼저 준비가 끝났으면 다시 알림
window.addEventListener('c1:step', (e) => {
  if (ended) return;
  if (e.detail === 2) { stage = 'flyer'; setTimeout(() => { if (!guide.shown) guide.show(FLYER); }, 0); }   /* 12/2 이미 1.4초에 떠 있으면 다시 띄우지 않음 */   // 칼럼 앞에 도착
  else if (e.detail === 3) guide.hide();                                              // 포스터를 떼어 읽는 동안
  else if (e.detail === 1 && stage !== 'start') { stage = 'start'; document.body.classList.remove('walked'); setTimeout(() => { if (stage === 'start') toColumn(); }, 600); }   // 거리로 돌아와도 단추 없이 다시 칼럼으로
});
// 11/17: 이미 맞혔으면 들어오자마자 결과 화면(다시 체험 화면이 아니라)
if (store.saved(flyer.id)) { ended = true; document.body.classList.add('ended'); setTimeout(showEnd, 0); }
// 12/2 사용자: 안내 목업 타이밍도 산업혁명처럼 — 들어온 지 1.4초에 바로(거리 장면 준비 c1:ready 를 기다리면 2초 넘게 늦던 것). 장면이 준비되면 위 c1:step 2 가 단계만 맞춤
else setTimeout(() => { if (!ended && !guide.shown) { stage = 'flyer'; document.body.classList.add('walked'); guide.show(FLYER); } }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.max(0, 1400 - (Date.now() - (window.__m100t0 || Date.now()))));
