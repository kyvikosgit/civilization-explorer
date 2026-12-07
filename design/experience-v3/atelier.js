// v3 아틀리에(11/03 미팅: 단순하게) — [소품 찾기] → 카메라 → 튜브물감을 비추면 그대로 정답 · 수집품 → 끝 줄 [목록으로 | 다음 미션]
//   다른 소품을 비추면 그 소품 카드에 '이 소품이 아니에요'. 소품 칸(둘러보기) · 밖으로 나가 칠하기는 체험 더보기(body.more)
// (아래는 그 전 v3 주석) v2 c3-tube.js 사본. 구성(소품 아홉 칸 · 소품 카드 · 일기장 힌트 · 튜브물감 해설)은 그대로
//   바꾼 곳: 소품은 카메라로 비춰야 드러난다(NFC 스캔 → 카메라). 고르기는 정답형 — 튜브물감이면 정답, 아니면 그 물건의 한 줄(기획서). 관람객 비율 없음
//   11/02 공간연출기획안: 실내 아틀리에 없음 — 에트르타 야외 작업 공간, 소품 넷(이젤 · 작업 중인 캔버스 · 접이식 의자 · 화구 상자와 튜브물감), 일기장 힌트 없음
//   카메라 인식 타깃은 소품 실물 사진을 받은 뒤 만든다 — 그 전엔 시연 모드에서 눌러서 확인
// (아래는 v2 원문 주석)
// C3 화가의 아틀리에 · 튜브물감 — 방 안의 물건을 둘러보고, 화가를 밖으로 이끈 것을 하나 고른다
// 기획서(4층 C-3 튜브물감)의 오브제 9종 · 일기장 힌트 · 물건별 설명을 그대로 쓰고, 고른 뒤엔 오늘 관람객의 선택(예시 수치) → 금속 튜브물감 → 밖으로 나가 칠하기(c3.html).
// 실물 오브제의 NFC 태그 = 이 페이지 주소 + ?o=물건 → 그 물건 카드가 바로 열린다. Android 크롬은 Web NFC 로 페이지 안에서 읽는다(새로 열리지 않음).
//
// 사실 근거
//  · 주석 튜브: 존 고프 랜드(John Goffe Rand, 미국 초상화가, 런던 거주) — 미국 특허 제2,252호(1841년 9월 11일). Smithsonian Magazine "Without This Invention, Impressionism Wouldn't Exist"(2013),
//    Wikipedia "John Goffe Rand"
//  · 돼지 방광: 안료를 기름에 개어 방광에 담아 묶고, 쓸 때 압정·바늘로 구멍을 내 짜고 다시 막았다. 잘 터지고 굳었다 — 같은 출처
//  · 르누아르의 말: Jean Renoir, "Renoir, My Father"(1962) — "Without colours in tubes, there would be no Cézanne, no Monet, no Pissarro, and no Impressionism."
import { toast } from '../experience-v2/proto/js/proto-common.js';
import { openCam, closeCam } from './camui.js';
import { openSegScan, preloadSeg } from './segscan.js';
import { ZONES } from './data.js';
import { store } from './store.js';
import { collect, endRow, mountEnd, showComplete, liftToCard, liftImg, liftVeil } from './done.js';
// 11/30 화구 상자 바로 세우기(ticket-scan.html upright 와 같은 방식) — 수집품 그림(lift_paint.webp 888×909)의 실루엣 기준: 넓이 53.2% · 주축 124.1도(아래로 y) · 무게중심(0.567, 0.516)
const LP = { w: 888, h: 909, area: 0.5325, ang: 124.06, cx: 0.567, cy: 0.516 };
window.__paintLift = async (pose) => { const ur = await uprightPaint(pose); setTimeout(() => window.__upEl?.remove(), 240); window.__veilOff?.(); return liftToCard('paint', { from: liftImg('paint'), rect: ur, cleanup() {}, complete: () => showResult() }); };   /* 점검용 */
async function uprightPaint(p) {
  if (!p || !(p.area > 200)) return null;
  const s0 = Math.sqrt(p.area / (LP.area * LP.w * LP.h));   // 화면 속 크기(그림 1px = 화면 s0 px)
  let turn = ((p.ang - LP.ang) % 180 + 180) % 180; if (turn > 90) turn -= 180;   // 주축은 방향이 없으니 ±90도 안에서 가까운 쪽
  const w = Math.min(innerWidth * 0.8, 320), h = w * LP.h / LP.w, k0 = Math.max(0.3, Math.min(1.6, (s0 * LP.w) / w));
  const el = document.createElement('img'); el.src = liftImg('paint'); el.alt = '';
  try { await el.decode(); } catch {}
  const L = p.cx - LP.cx * w, T = p.cy - LP.cy * h;   // 무게중심을 화면 속 상자 중심에
  Object.assign(el.style, { position: 'fixed', zIndex: 9000, left: L + 'px', top: T + 'px', width: w + 'px', height: h + 'px', pointerEvents: 'none', transformOrigin: `${LP.cx * 100}% ${LP.cy * 100}%`, filter: 'drop-shadow(0 12px 18px rgba(0,0,0,.35))', opacity: '0' });
  window.__veilOff = liftVeil();   /* 11/30 실물과 사본이 두 장으로 보이지 않게 */
  document.body.appendChild(el);
  await el.animate([{ opacity: 0, transform: `rotate(${turn}deg) scale(${k0})` }, { opacity: 1, transform: `rotate(${turn}deg) scale(${k0})` }], { duration: 180, fill: 'forwards' }).finished.catch(() => {});
  const cx = innerWidth / 2, cy = innerHeight * 0.46, dx = cx - p.cx, dy = cy - p.cy;
  await el.animate([{ opacity: 1, transform: `rotate(${turn}deg) scale(${k0})` }, { opacity: 1, transform: `translate(${dx}px, ${dy}px) rotate(0deg) scale(1)` }], { duration: 560, easing: 'cubic-bezier(.3,0,.2,1)', fill: 'forwards' }).finished.catch(() => {});
  window.__upEl = el;
  const r = el.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom };
}
import { makeGuide } from './guide.js';
await (window.M100_WAIT ? window.M100_WAIT() : null);   /* 12/2 글꼴 · 첫 화면 그림을 받은 뒤 연출 시작(ready.js) */

const $ = (s) => document.querySelector(s);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const IMG = 'img/c3obj/';
// 물건 → 사진 파일(튜브물감 상자 = 브레이트너의 물감 상자). 돼지 방광 = 기획서(260928) 소품 이미지
const PHOTO = { tube: 'tubebox', easel: 'pochade' };
const src = (id) => (id === 'canvas' ? '../../experience-v3/img/et_canvas.jpg' : `${IMG}${PHOTO[id] || id}.jpg`);

// where: 기획서의 배치(아틀리에 안 6 · 야외 자리 3). why: 고른 뒤 한 줄(기획서의 물건별 문장)
const OBJ = [
  { id: 'easel', name: '이젤', where: '에트르타',
    desc: '접어서 들고 다니는 상자 이젤. 뚜껑을 열면 작은 캔버스를 받칩니다.',
    why: '이젤은 들고 나갈 수 있었지만, 결정적인 이유는 따로 있었습니다.' },
  { id: 'canvas', name: '작업 중인 캔버스', where: '에트르타',
    desc: '화가가 잠시 자리를 비운 듯 놓여 있는, 그리다 만 풍경입니다.',
    why: '캔버스는 밖으로 나온 결과이지, 나오게 한 이유는 아니었습니다.' },
  { id: 'stool', name: '접이식 의자', where: '에트르타',
    desc: '접으면 한 손에 들리는 야외용 의자입니다.',
    why: '앉을 자리는 마련됐지만, 화가를 밖으로 이끈 이유는 아니었습니다.' },
  { id: 'tube', name: '화구 상자와 튜브물감', where: '에트르타',
    desc: '작은 나무 상자에 금속 튜브 물감과 팔레트가 들어 있습니다.',
    why: '새지 않고 가벼운 금속 튜브가, 물감을 처음으로 밖에 들고 나가게 했습니다.' },
];
const BY = Object.fromEntries(OBJ.map((o) => [o.id, o]));
// 사진 출처(img/c3obj/SOURCES.md 의 한 줄 요약). 없는 사진은 이름만
let CREDIT = {};

const SEEN_KEY = 'm100v3_atelier_seen';
if (new URLSearchParams(location.search).has('reset')) { try { localStorage.removeItem(SEEN_KEY); } catch (e) { /* noop */ } }
const seen = new Set((() => { try { return JSON.parse(localStorage.getItem(SEEN_KEY) || '[]'); } catch (e) { return []; } })());
function markSeen(id) { seen.add(id); try { localStorage.setItem(SEEN_KEY, JSON.stringify([...seen])); } catch (e) { /* noop */ } paintSeen(); }

const TASK = ZONES.find((z) => z.id === 'atelier').tasks[0];
const V3 = '../../experience-v3/';
const CAN_SCAN = !store.demo();                        // 시연 모드면 '?' 를 눌러도 드러난다

// ── 소품 아홉 칸 — 처음엔 전부 '?'. 소품에 폰을 대면(스캔) 그 칸이 드러나고 카드가 열린다. 한 번 드러난 칸은 다시 눌러 볼 수 있다.
//    NFC 가 없는 기기(아이폰 사파리 · 컴퓨터)는 '?' 를 눌러도 드러난다 — 시연용
const APP_NFC = !!(window.__m100app?.nfc && window.ReactNativeWebView);   // 앱(NFC 가능): 소품 태그에 대면 바로
// 아이폰 앱(빌드 9, 유니버설 링크): 시스템 창을 띄우지 않는다 — 카메라를 끈 이 화면에서 소품 태그를 대면 아이폰 알림 → 누르면 앱이 넘겨준다(window.__m100tag)
const IOS_UL = !!(window.__m100app?.ul && window.ReactNativeWebView);
const TAG_MSG = IOS_UL ? '소품에 휴대폰 윗부분을 대 보세요 · 화면 위에 알림이 뜨면 눌러 주세요' : '에트르타 공간의 소품에 휴대폰을 대 보세요';
const grid = $('#objs');
grid.innerHTML = OBJ.map((o, i) => `
  <button class="ob${o.hint ? ' hint' : ''}" type="button" data-id="${o.id}" style="--i:${i}">
    <span class="ph${src(o.id) ? '' : ' none'}">${src(o.id) ? `<img src="${src(o.id)}" alt="" loading="eager">` : '<em>사진 준비 중</em>'}<b class="q" aria-hidden="true">?</b></span>
    <span class="nm"><span class="nm-on">${o.name}</span><span class="nm-off">찾지 못한 소품</span></span>
  </button>`).join('');
grid.addEventListener('click', (e) => {
  const b = e.target.closest('.ob'); if (!b) return;
  const id = b.dataset.id;
  if (seen.has(id) || !CAN_SCAN) { reveal(id); return; }
  toast(APP_NFC ? TAG_MSG : '에트르타 공간에서 소품을 찾아 카메라로 비춰 보세요');   // 둘러보기(더보기)에서만 보인다
});
function paintSeen() {
  grid.querySelectorAll('.ob').forEach((b) => { b.classList.toggle('seen', seen.has(b.dataset.id)); });
  $('#found').textContent = `${seen.size} / ${OBJ.length}`;
}
paintSeen();
// 드러내기: '?' 가 사라지며 사진이 떠오르고(0.7초), 이어서 카드
function reveal(id) {
  if (!BY[id]) return;
  // 11/06: 체험은 튜브물감 하나만 — 이미 모았어도 튜브물감을 비추면 완료 화면을 다시 본다. 다른 소품은 대상이 아니다
  if (id !== 'tube') return;
  markSeen(id); choose('tube'); return;
  const b = grid.querySelector(`.ob[data-id="${id}"]`);
  const fresh = !seen.has(id);
  markSeen(id);
  if (fresh && b && !REDUCED) { b.classList.add('pop'); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); setTimeout(() => { b.classList.remove('pop'); open(id); }, 750); }
  else open(id);
}

// ── 카드 열기 · 닫기 (가운데로 크게. 빈 곳을 누르거나 × 로 닫는다)
const detail = $('#detail'), diary = $('#diary');
let cur = null;
function open(id, from) {
  const o = BY[id]; if (!o) return;
  closeAll(true);
  if (o.hint) { show(diary); return; }
  cur = id;
  const img = $('#dImg'), u = src(id); img.parentNode.classList.toggle('none', !u); if (u) img.src = u; else img.removeAttribute('src');
  $('#dWhere').textContent = o.where;
  $('#dName').textContent = o.name;
  $('#dDesc').textContent = o.desc;
  $('#dCredit').textContent = CREDIT[id] || '';
  // 고르기 단추는 쓰지 않는다 — 메인 미션 중엔 아닌 소품에 한 줄, 더보기에선 설명만
  const w = $('#dWhy'), mission = !store.saved(TASK.id) && id !== 'tube';
  w.hidden = !mission; if (mission) w.textContent = '정답이 아닙니다. 다른 물건을 찾아보세요.';
  $('#dPick').hidden = true;
  show(detail);
}
function show(el) { el.hidden = false; requestAnimationFrame(() => el.classList.add('in')); document.body.classList.add('modal'); }
function hide(el, now) {
  if (el.hidden) return;
  el.classList.remove('in');
  const end = () => { el.hidden = true; };
  if (now || REDUCED) end(); else setTimeout(end, 260);
}
function closeAll(now) { hide(detail, now); hide(diary, now); document.body.classList.remove('modal'); cur = null; }
$('#dClose').addEventListener('click', () => closeAll());
$('#yClose').addEventListener('click', () => closeAll());
[detail, diary].forEach((el) => el.addEventListener('click', (e) => { if (e.target === el) closeAll(); }));
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });

// ── 고르기 → 오늘 관람객의 선택 → 튜브물감
let pick = null;
$('#dPick').addEventListener('click', () => { if (cur) choose(cur); });
function choose(id) {
  pick = id; const o = BY[id];
  if (id !== 'tube') {                                  // 정답이 아니면 카드 안에서 그 물건의 한 줄
    const w = $('#dWhy'); w.textContent = '정답이 아닙니다. 다른 물건을 찾아보세요.'; w.hidden = false;   /* 12/2 클라이언트 오답 안내 */
    $('#dPick').hidden = true;
    return;
  }
  closeAll(true);
  if (!store.saved(TASK.id)) { store.solve(TASK.id); collect(TASK.id); }
  // 11/06: 미션 완료는 구역 공통 화면(done.js)
  showResult();
}
// 11/18: 체험 더보기(v2 paint.html — 옛 판, 그림 분류도 틀림)는 결과 화면에서 뺐다. paint.html 파일은 그대로 둔다
function showResult() {
  const [head, ...body] = TASK.successBody.split('\n\n');
  return showComplete('atelier', { item: TASK.item, title: head, body: body.join('\n\n'), note: TASK.after });
}
// 체험 더보기 — 결과를 닫고 소품 칸(둘러보기)으로. 밖으로 나가 칠하기도 여기
function moreEnd() {
  if ($('.more-end')) return;
  const el = endRow('atelier'); el.classList.add('more-end');
  $('.more-go').insertAdjacentElement('afterend', el);
}
function browse() {
  moreEnd();
  const res = $('#res'); res.classList.remove('in'); document.body.classList.remove('result');
  setTimeout(() => { res.hidden = true; }, REDUCED ? 0 : 260);
  document.body.classList.add('more'); scanBtn.lastChild.textContent = '소품 비추기';
  window.scrollTo(0, 0);
}
// 11/06: 모은 뒤에도 같은 화면(튜브물감 찾기) — 소품 넷 둘러보기는 없앴다. 아래에 밖으로 나가 칠하기 · 끝 줄
const SOLVED = store.saved(TASK.id);
if (SOLVED) {
  document.body.classList.add('got');
  // 11/17: 이미 맞혔으면 들어오자마자 결과 화면(다시 체험 화면이 아니라) — 11/18: 뒤에서 3D 도입 · 안내를 돌리지 않는다(배터리)
  setTimeout(showResult, 0);
}
// 11/24: 도입(3D) 없음 — 모네 〈에트르타의 마네포르트〉(1883)를 배경으로 깔고 역할 줄(제목) · 아래 안내만(살롱 밖 체험 구역 모두 같은 짜임)
{
  const rb = document.querySelector('.room-bg');
  if (rb) { const p = document.createElement('div'); p.className = 'et-paint'; rb.insertBefore(p, rb.querySelector('.shade')); rb.classList.add('has3d', 'et3d-done'); }
}
if (!SOLVED) {
  document.body.classList.add('et-ready'); $('#role')?.classList.add('in');
  (window.M100_INTRO || { mode: 'normal', ended() {} }).ended(0);
  setTimeout(showGuide, REDUCED ? 0 : 1400);   // 11/24: 위 역할 글이 다 뜬 뒤(설명 줄 .6초 늦게 + .7초)
}
function hasBatchim(s) { const c = s.charCodeAt(s.length - 1) - 0xAC00; return c >= 0 && c < 11172 && c % 28 !== 0; }

// ── NFC: 태그로 열린 경우(?o=물건 — 아이폰 알림 · 다른 기기) 그 칸을 드러낸다
const q = new URLSearchParams(location.search).get('o') || new URLSearchParams(location.search).get('tag');
if (q === 'tube' && !SOLVED) { document.body.classList.add('no-intro'); setTimeout(() => reveal(q), REDUCED ? 0 : 450); }

// ── 스캔: [소품 비추기] → 카메라 → 소품을 알아보면 카메라가 닫히고 그 칸이 드러나 카드가 열린다
const scanBtn = $('#scanBtn');
if (IOS_UL && !SOLVED) setTimeout(() => toast('튜브물감 상자에 휴대폰 윗부분을 대 보세요 · 화면 위에 알림이 뜨면 눌러 주세요'), 2600);
document.body.classList.add('can-scan');
// 11/27 현장 화구 상자(나무 트레이 + 뚜껑 + 물감 · 화구) 실루엣 인식 — 현장 영상 22초로 학습(tools/seg/paintbox). 조준점을 대고 2.2초 → 화면을 멈추고 상자를 오려 수집 완료로
const SEG_MODEL = V3 + 'model/paintbox-seg-320.onnx';
// 11/06: 미션은 튜브물감 하나 찾기 — 다른 소품은 인식 · 고르기 대상이 아니다(둘러보기는 체험 더보기)
const pickFallback = (why) => {
  const list = [BY.tube];
  openCam({
    title: '튜브물감 · 튜브물감 찾기', find: '', mind: null, reason: why || '카메라 없이 직접 골라 봅니다', dots: false, labels: true,
    targets: list.map((o) => ({ title: o.name, img: src(o.id) })),
    onFound: (i) => { closeCam(); reveal(list[i].id); },
    onClose: () => showGuide(),
  });
};
const NFC_KEYS = { easel: 0, pochade: 0, canvas: 1, stool: 2, tube: 3 };
// 11/06: 살롱 · 시민사회 · 해돋이와 같은 장면 위 안내(폰이 다가가 비추는 동작 · 한 줄 · 금색 단추)
const guide = makeGuide();
function showGuide() {
  if (guide.shown || document.body.classList.contains('modal')) return;
  if (!store.saved(TASK.id)) preloadSeg(SEG_MODEL);
  // 11/18: 제목은 할 일 한 줄(역할 줄의 질문을 되풀이하지 않는다)
  const h = guide.show({
    coach: { img: V3 + 'img/lift_paint.webp', kind: 'obj' },   // 11/29 최신 화구 상자(수집품과 같은 그림)
    title: IOS_UL ? '화구 박스에 담긴 튜브물감을 찾아\n휴대폰 윗부분을 대 보세요' : '화구 박스에 담긴 튜브물감을 찾아\n카메라로 비춰 보세요',   /* 12/2 클라이언트 수정 안내 05(12/1 '화구 상자' 문구를 이 원문으로) */
    buttons: [{ label: '튜브물감 찾기', cam: true, on: startScan }],
    note: IOS_UL ? '' : '카메라 권한을 물으면 ‘허용’을 눌러 주세요',
    // 11/09: 밖으로 나가 칠하기 등 체험 더보기는 미션 완료 화면에서만(시작 화면에 내놓지 않음)
  });
  // 11/18: 시트가 이젤 위 그림을 가리지 않게 장면을 올린다 — 그림 아래 끝이 시트의 어두운 부분(위 64px 지나서)보다 위에 오게, 역할 줄 아래로는 내려가지 않게
  const c = window.__etCanvas, role = $('#role .lead');
  if (c) {
    const sheetTop = innerHeight - h + 34, roleB = role ? role.getBoundingClientRect().bottom + 12 : 0;
    const lift = Math.max(0, Math.min(c.bottom - sheetTop, c.top - roleB));
    document.body.style.setProperty('--lift', `${Math.round(lift)}px`); document.body.classList.toggle('lifted', lift > 0);
  }
}
scanBtn.addEventListener('click', () => startScan());
function startScan() {
  guide.hide();
  closeAll(true);
  // 앱(NFC 가능): 소품 태그에 대기만 하면 그 소품 — 카메라 인식 대신
  if (APP_NFC && !IOS_UL) {   // 안드로이드: 창 없이 태그를 기다린다
    openCam({ title: '튜브물감 · 튜브물감 찾기', find: '', mind: null, pending: '', targets: [{ title: BY.tube.name, img: src('tube') }], nfc: { tube: 0 }, nfcAny: () => 0, nfcMsg: '튜브물감 상자에 휴대폰 윗부분을 가까이 대세요', nfcBtn: '튜브물감 상자에 폰 대기', nfcAuto: true, onFound: () => { closeCam(); reveal('tube'); } });
    return;
  }
  openSegScan({
    model: SEG_MODEL, name: '튜브물감', foundName: '튜브물감',   /* 12/2 확정 명칭 */   /* 11/30 찾으면 이름을 크게 */
    title: '튜브물감 · 튜브물감 찾기',
    find: '화구 박스에 담긴 튜브물감을\n카메라로 비춰 보세요',   // 11/28 조준점 없음(다른 스캔과 같게)
    // 11/28 사용자: 오린 사진이 지저분하고 잘린 채로 떠올라 그대로 남던 것 — 오린 자리에서 떠오르며 깨끗한 수집품 그림(카드 속 물건과 같은 것)으로 바뀌어 카드로
    lift: true,
    giveUp: 7000, giveUpLabel: '튜브물감 담기',   /* 12/7 사용자: 7초 지나도 못 찾으면 아래에 예비 단추 — 누르면 찾은 것과 똑같이 수집 */
    // 11/28 사용자: 다 찾아도 저절로 넘기지 않고 — 금빛 오라 + 아래 설명 카드 + [선택](살롱 · 전단지와 같음). 글은 원고(data.js successBody · after)
    pick: { img: V3 + 'img/cc_paint.jpg', kicker: '1841년 · 주석 튜브물감', title: TASK.item.name, sub: '화구 박스', desc: TASK.successBody.split('\n\n')[1].split('\n').slice(0, 2).join(' ') },
    onFound: async (cut, rect, teardown, pose) => {
      if (store.saved(TASK.id)) { teardown(); return reveal('tube'); }
      store.solve(TASK.id); collect(TASK.id); closeAll(true);
      // 11/30 사용자: 기차표와 똑같이 — 오린 카메라 사진으로 바꿔치기하지 않고, 깨끗한 화구 상자 그림(수집품 카드 속 그림)이 화면 속 상자 자리 · 기울기로 겹쳐 뜬 뒤
      //   카드와 같은 방향으로 돌며 바로 서고 그대로 떠올라 수집품으로(겹쳐 보이는 그림 없게 — 바로 선 그림 위로 같은 그림이 덮인 뒤 걷음)
      const ur = await uprightPaint(pose) || rect;
      setTimeout(() => window.__upEl?.remove(), 240); window.__veilOff?.();
      liftToCard('paint', { from: liftImg('paint'), rect: ur, cleanup: teardown, complete: () => showResult() });
    },
    onClose: () => showGuide(),
  });
  void pickFallback;   // 12/2 10월 시험판 소품 인식(detect.js · props.tflite · MediaPipe)은 앱 용량 정리로 뺌
}

// 태그 주소 → 물건: …/n/?t=bladder 또는 …/c3-tube.html?o=bladder
function tagToObject(url) {
  try { const u = new URL(url, location.href); const k = u.searchParams.get('o') || u.searchParams.get('t'); return k && BY[k] ? k : null; } catch (e) { return null; }
}

// 사진 출처 한 줄
fetch(`${IMG}credits.json`).then((r) => (r.ok ? r.json() : {})).then((j) => { CREDIT = j || {}; }).catch(() => {});

// 앱(빌드 9): 이 화면이 열려 있을 때 태그를 대면 아이폰 알림 → 앱이 넘겨준다
// 시연용(11/03): 이 화면 소품 태그가 아니어도 읽히기만 하면 아직 안 본 다음 소품으로
const nextObj = () => (OBJ.find((o) => !seen.has(o.id)) || OBJ[OBJ.length - 1]).id;
window.__m100tag = (url) => { if (!url) return; closeCam(); reveal('tube'); };   // 11/06: 어느 태그든 튜브물감

window.__c3tube = { open, choose, closeAll, get seen() { return [...seen]; } };
