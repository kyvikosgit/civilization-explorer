// 11/24 관람 지도 — 리플렛 관람 지도를 옮긴 3D 지도(three.js 0.147). 끌어서 돌리고 · 두 손가락 확대 · 위에서 보기 · 구역 누르면 그 자리로
//   좌표 = map-data.js(리플렛 그림에서 뽑은 벽 · 동선 · 구역 · 시설, m). 평면 (x, y) → 3D (X = x − W/2, Z = y − D/2), Y 위
import * as T from 'three';
import { MAP } from './map-data.js';

const qs = new URLSearchParams(location.search);
const LANG = ['ko', 'en', 'ja', 'zh'].includes(qs.get('lang')) ? qs.get('lang') : 'ko';
const TXT = {
  ko: { title: '관람 지도', hall1n: '4F', hall1s: '이해의 층', hall2n: '3F', hall2s: '체험의 층', top: '위에서 보기', d3: '입체로 보기', hint: '끌어서 돌리고, 두 손가락으로 확대해 보세요', reset: '처음 모양으로',
    booth: { c1: '시민사회', c2: '산업혁명', c3: '튜브물감', c4: '사진기' },   /* 12/2 확정 명칭 */
    z: { hall1: ['살롱', '변화의 복도', '인상파 전시회', '메인 미디어관'], hall2: ['모네 전시관', '지베르니', '건초더미 체험 공간', '감각의 계보'] },
    p: { entrance: '입구', exit: '출구', ticket: '티켓·안내', wc_f: '여자 화장실', wc_m: '남자 화장실', escalator: '에스컬레이터', elevator: '엘리베이터', stairs: '비상구', shop: '아트숍' } },
  en: { title: 'Floor map', hall1n: '4F', hall1s: 'Floor of Understanding', hall2n: '3F', hall2s: 'Floor of Experience', top: 'Top view', d3: '3D view', hint: 'Drag to rotate, pinch to zoom', reset: 'Reset view',
    booth: { c1: 'Civil Society', c2: 'Industrial Revolution', c3: 'Tube Paint', c4: 'The Camera' },
    z: { hall1: ['The Salon', 'Corridor of Change', 'The Impressionist Exhibition', 'Main Media Hall'], hall2: ['Monet Gallery', 'Giverny', 'Haystacks Experience Space', 'Lineage of the Senses'] },
    p: { entrance: 'Entrance', exit: 'Exit', ticket: 'Tickets & Info', wc_f: 'Women', wc_m: 'Men', escalator: 'Escalator', elevator: 'Elevator', stairs: 'Emergency exit', shop: 'Art shop' } },
  ja: { title: '館内マップ', hall1n: '4階', hall1s: '理解のフロア', hall2n: '3階', hall2s: '体験のフロア', top: '真上から', d3: '立体で見る', hint: 'ドラッグで回転、ピンチで拡大できます', reset: '元に戻す',
    booth: { c1: '市民社会', c2: '産業革命', c3: 'チューブ絵の具', c4: '写真機' },
    z: { hall1: ['サロン', '変化の回廊', '印象派展', 'メインメディア館'], hall2: ['モネ展示室', 'ジヴェルニー', '積みわら体験空間', '感覚の系譜'] },
    p: { entrance: '入口', exit: '出口', ticket: 'チケット・案内', wc_f: '女性トイレ', wc_m: '男性トイレ', escalator: 'エスカレーター', elevator: 'エレベーター', stairs: '非常口', shop: 'アートショップ' } },
  zh: { title: '馆内地图', hall1n: '4楼', hall1s: '理解之层', hall2n: '3楼', hall2s: '体验之层', top: '俯视', d3: '立体视图', hint: '拖动旋转，双指缩放', reset: '恢复视角',
    booth: { c1: '市民社会', c2: '工业革命', c3: '管装颜料', c4: '照相机' },
    z: { hall1: ['沙龙', '变革长廊', '印象派画展', '主媒体馆'], hall2: ['莫奈展厅', '吉维尼', '干草堆体验空间', '感知的谱系'] },
    p: { entrance: '入口', exit: '出口', ticket: '售票·咨询', wc_f: '女卫生间', wc_m: '男卫生间', escalator: '自动扶梯', elevator: '电梯', stairs: '安全出口', shop: '艺术商店' } },
}[LANG];
document.documentElement.lang = LANG;
document.querySelectorAll('[data-t]').forEach((el) => { if (TXT[el.dataset.t]) el.textContent = TXT[el.dataset.t]; });
document.getElementById('resetBtn').setAttribute('aria-label', TXT.reset);
const EMBED = true;   // 12/7 초대장 사본
const SHOT = qs.has('shot'); if (SHOT) document.body.classList.add('shot');
document.getElementById('backBtn').addEventListener('click', () => {   // 앱 안이면 앱 화면을 닫고, 웹이면 이전 페이지로
  if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'close' }));
  else if (window.parent !== window) window.parent.postMessage(JSON.stringify({ type: 'close' }), '*');
  else history.back();
});

// 시설 그림(리플렛의 회색 네모 아이콘을 단순화)
const ICON = {
  entrance: '<path d="M10 6l6 6-6 6M16 12H4M14 4h5a1 1 0 011 1v14a1 1 0 01-1 1h-5"/>',
  exit: '<path d="M14 6l-6 6 6 6M8 12h12M10 4H5a1 1 0 00-1 1v14a1 1 0 001 1h5"/>',
  ticket: '<path d="M4 7h16v3a2 2 0 000 4v3H4v-3a2 2 0 000-4z"/>',
  wc_f: '<circle cx="12" cy="5" r="2"/><path d="M12 8l-4 8h8zM10 16v4M14 16v4"/>',
  wc_m: '<circle cx="12" cy="5" r="2"/><path d="M9 9h6v6h-1v5h-4v-5H9z"/>',
  escalator: '<path d="M4 18h4l8-10h4M6 14l2-2"/>',
  elevator: '<path d="M5 3h14v18H5zM9 9l2-2 2 2M15 15l-2 2-2-2"/>',
  stairs: '<path d="M4 19h5v-4h4v-4h4V7h3"/>',
  shop: '<path d="M6 8h12l-1 12H7zM9 8a3 3 0 016 0"/>',
};

// ── 렌더러 · 장면
const cv = document.getElementById('cv'), labels = document.getElementById('labels');
T.ColorManagement.legacyMode = false;
const renderer = new T.WebGLRenderer({ canvas: cv, antialias: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
renderer.outputEncoding = T.sRGBEncoding;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
const scene = new T.Scene(); scene.background = new T.Color('#F2EFE7');
const cam = new T.PerspectiveCamera(32, 1, 1, 600);
scene.add(new T.HemisphereLight(0xffffff, 0xd9d3c4, 0.95));
const sun = new T.DirectionalLight(0xffffff, 0.7); sun.position.set(-24, 46, 30); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 30, bottom: -30, near: 1, far: 140 }); scene.add(sun);

const M = {
  slab: new T.MeshStandardMaterial({ color: '#FBFAF6', roughness: 0.95 }),
  slabSide: new T.MeshStandardMaterial({ color: '#DCD6C8', roughness: 0.95 }),
  wall: new T.MeshStandardMaterial({ color: '#EEEAE0', roughness: 0.9 }),
  outer: new T.MeshStandardMaterial({ color: '#E7E2D6', roughness: 0.9 }),
  cap: new T.MeshStandardMaterial({ color: '#9FAE9A', roughness: 0.8 }),
  desk: new T.MeshStandardMaterial({ color: '#E2DBCB', roughness: 0.8 }),
  elev: new T.MeshStandardMaterial({ color: '#E3E6DE', roughness: 0.8 }),
  stairs: new T.MeshStandardMaterial({ color: '#D9D3C4', roughness: 0.85 }),
};
function stripeTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 16; const g = c.getContext('2d');
  g.fillStyle = '#C9C3B4'; g.fillRect(0, 0, 64, 16); g.fillStyle = '#AFA897'; for (let x = 0; x < 64; x += 8) g.fillRect(x, 0, 3, 16);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; return t;
}
function chevronTex() {   // 동선 위를 흐르는 화살 무늬
  const c = document.createElement('canvas'); c.width = 128; c.height = 32; const g = c.getContext('2d');
  g.fillStyle = '#4F7A50'; g.fillRect(0, 0, 128, 32);
  g.fillStyle = '#FFFFFF'; g.beginPath(); g.moveTo(44, 4); g.lineTo(70, 16); g.lineTo(44, 28); g.lineTo(52, 16); g.closePath(); g.fill();
  const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
}
const CHEV = chevronTex();
const routeMat = new T.MeshBasicMaterial({ map: CHEV, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
const arrowMat = new T.MeshBasicMaterial({ color: '#4F7A50', side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });

const halls = {};
function buildHall(key) {
  const d = MAP[key], g = new T.Group(), W = d.W, D = d.D;
  const X = (x) => x - W / 2, Z = (y) => y - D / 2;
  // 바닥판(두께) + 그림자 받는 바닥
  const slab = new T.Mesh(new T.BoxGeometry(W + 1.2, 0.5, D + 1.2), [M.slabSide, M.slabSide, M.slab, M.slabSide, M.slabSide, M.slabSide]);
  slab.position.y = -0.25; slab.receiveShadow = true; g.add(slab);
  const shadow = new T.Mesh(new T.PlaneGeometry(W * 3, D * 3), new T.ShadowMaterial({ opacity: 0.1 })); shadow.rotation.x = -Math.PI / 2; shadow.position.y = -0.52; shadow.receiveShadow = true; g.add(shadow);
  const wall = (x1, y1, x2, y2, h, t, mat) => {
    const L = Math.hypot(x2 - x1, y2 - y1); if (L < 0.05) return;
    const m = new T.Mesh(new T.BoxGeometry(L + t, h, t), mat); m.position.set(X((x1 + x2) / 2), h / 2, Z((y1 + y2) / 2));
    m.rotation.y = -Math.atan2(y2 - y1, x2 - x1); m.castShadow = true; m.receiveShadow = true; g.add(m);
    const c = new T.Mesh(new T.BoxGeometry(L + t, 0.05, t + 0.02), M.cap); c.position.set(m.position.x, h + 0.025, m.position.z); c.rotation.y = m.rotation.y; g.add(c);
  };
  // 바깥 벽(리플렛 테두리) · 안쪽 벽
  [[0, 0, W, 0], [W, 0, W, D], [W, D, 0, D], [0, D, 0, 0]].forEach(([a, b, c, e]) => wall(a, b, c, e, 1.4, 0.32, M.outer));
  d.walls.forEach(([a, b, c, e]) => wall(a, b, c, e, 0.9, 0.16, M.wall));
  // 변화의 복도 부스 넷(기획서) — 바닥 색으로 공간을 나누고, 칸막이는 조금 높게
  (d.booths || []).forEach((b) => {
    const m = new T.Mesh(new T.PlaneGeometry(b.x1 - b.x0, b.y1 - b.y0), new T.MeshStandardMaterial({ color: b.tint, roughness: 0.95 }));
    m.rotation.x = -Math.PI / 2; m.position.set(X((b.x0 + b.x1) / 2), 0.012, Z((b.y0 + b.y1) / 2)); m.receiveShadow = true; g.add(m);
  });
  (d.boothWalls || []).forEach(([a, b, c, e]) => wall(a, b, c, e, 1.3, 0.14, M.wall));
  // 안내 데스크 — 평면 기준 반듯한 상자
  d.boxes.forEach((b) => {
    const mat = b.t === 'elev' ? M.elev : b.t === 'stairs' ? M.stairs : M.desk;
    const m = new T.Mesh(new T.BoxGeometry(b.x1 - b.x0, b.h, b.y1 - b.y0), mat);
    m.position.set(X((b.x0 + b.x1) / 2), b.h / 2, Z((b.y0 + b.y1) / 2)); m.castShadow = m.receiveShadow = true; g.add(m);
    if (b.t === 'stairs') {   // 계단: 윗면 줄무늬
      const tx = stripeTex(); tx.repeat.set((b.x1 - b.x0) / 1.2, 1);
      const st = new T.Mesh(new T.PlaneGeometry(b.x1 - b.x0, b.y1 - b.y0), new T.MeshStandardMaterial({ map: tx, roughness: 0.9 }));
      st.rotation.x = -Math.PI / 2; st.position.set(m.position.x, b.h + 0.005, m.position.z); g.add(st);
    } else {   // 윗면 테두리만 살짝(초록 판처럼 보이지 않게)
      const e = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(b.x1 - b.x0, b.h, b.y1 - b.y0)), new T.LineBasicMaterial({ color: '#B7AE9A' }));
      e.position.copy(m.position); g.add(e);
    }
  });
  // 에스컬레이터 — 오르내리는 두 줄(디딤판 줄무늬) + 가운데 · 양옆 난간. 긴 쪽(x)을 따라
  (d.escalators || []).forEach((e) => {
    const L = e.x1 - e.x0, Wd = e.y1 - e.y0, lane = (Wd - 0.5) / 2, cx = X((e.x0 + e.x1) / 2);
    const pit = new T.Mesh(new T.BoxGeometry(L, 0.06, Wd), new T.MeshStandardMaterial({ color: '#D8D2C3', roughness: 0.9 }));
    pit.position.set(cx, 0.03, Z((e.y0 + e.y1) / 2)); pit.receiveShadow = true; g.add(pit);
    [0, 1].forEach((k) => {
      const tx = stripeTex(); tx.repeat.set(L / 1.2, 1); tx.rotation = 0;
      const steps = new T.Mesh(new T.BoxGeometry(L, 0.14, lane), new T.MeshStandardMaterial({ map: tx, roughness: 0.85 }));
      steps.position.set(cx, 0.1, Z(e.y0 + 0.15 + lane / 2 + k * (lane + 0.2))); steps.receiveShadow = true; g.add(steps);
    });
    [e.y0 + 0.07, (e.y0 + e.y1) / 2, e.y1 - 0.07].forEach((y) => {   // 난간
      const rail = new T.Mesh(new T.BoxGeometry(L, 0.75, 0.12), new T.MeshStandardMaterial({ color: '#B9C4B6', roughness: 0.6, transparent: true, opacity: 0.85 }));
      rail.position.set(cx, 0.45, Z(y)); rail.castShadow = true; g.add(rail);
      const cap = new T.Mesh(new T.BoxGeometry(L, 0.06, 0.16), M.cap); cap.position.set(cx, 0.85, Z(y)); g.add(cap);
    });
  });
  // 구역 바닥 빛(옅은 초록 원)
  const glows = d.zones.map((z) => {
    const m = new T.Mesh(new T.CircleGeometry(3.4, 48), new T.MeshBasicMaterial({ color: '#7E9B7C', transparent: true, opacity: 0.16, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(X(z.p[0]), 0.015, Z(z.p[1])); g.add(m); return m;
  });
  // 동선: 꺾이는 곳을 둥글게 이은 한 줄 띠(흐르는 화살 무늬) + 끝 화살촉 — 띠는 화살촉 밑에서 끝나 겹치지 않게
  d.routes.forEach((r) => {
    let P = r.map(([x, y]) => new T.Vector2(X(x), Z(y)));
    const end = P[P.length - 1], before = P[P.length - 2], eDir = end.clone().sub(before).normalize();
    const HEAD = 1.3; P[P.length - 1] = end.clone().addScaledVector(eDir, -HEAD);   // 띠는 화살촉 뿌리까지
    const S = [P[0].clone()];
    for (let i = 1; i < P.length - 1; i++) {   // 모서리 둥글게(2차 곡선)
      const A = P[i - 1], B = P[i], C = P[i + 1], d1 = B.clone().sub(A), d2 = C.clone().sub(B), l1 = d1.length(), l2 = d2.length();
      d1.normalize(); d2.normalize();
      const turn = Math.acos(T.MathUtils.clamp(d1.dot(d2), -1, 1));
      if (turn < 0.05) { S.push(B.clone()); continue; }
      const t = Math.min(1.5, l1 * 0.45, l2 * 0.45), P1 = B.clone().addScaledVector(d1, -t), P2 = B.clone().addScaledVector(d2, t);
      for (let k = 0; k <= 12; k++) { const u = k / 12, a2 = (1 - u) * (1 - u), b2 = 2 * u * (1 - u), c2 = u * u; S.push(new T.Vector2(a2 * P1.x + b2 * B.x + c2 * P2.x, a2 * P1.y + b2 * B.y + c2 * P2.y)); }
    }
    S.push(P[P.length - 1].clone());
    const w = 0.85, Y = 0.09, pos = [], uv = [], idx = []; let acc = 0;
    for (let i = 0; i < S.length; i++) {
      const prev = S[Math.max(0, i - 1)], next = S[Math.min(S.length - 1, i + 1)], tg = next.clone().sub(prev).normalize();
      const n = new T.Vector2(-tg.y, tg.x).multiplyScalar(w / 2);
      if (i > 0) acc += S[i].distanceTo(S[i - 1]);
      pos.push(S[i].x + n.x, Y, S[i].y + n.y, S[i].x - n.x, Y, S[i].y - n.y);
      uv.push(acc / 1.9, 1, acc / 1.9, 0);
      if (i > 0) { const q = (i - 1) * 2; idx.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); }
    }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    g.add(new T.Mesh(geo, routeMat));
    const base = P[P.length - 1], n = new T.Vector2(-eDir.y, eDir.x), tip = end.clone().addScaledVector(eDir, 0.15);
    const l = base.clone().addScaledVector(n, 0.95), rr = base.clone().addScaledVector(n, -0.95);
    const ag = new T.BufferGeometry(); ag.setAttribute('position', new T.Float32BufferAttribute([tip.x, Y + 0.01, tip.y, l.x, Y + 0.01, l.y, rr.x, Y + 0.01, rr.y], 3));
    g.add(new T.Mesh(ag, arrowMat));
  });
  scene.add(g); g.visible = false;
  // 글자(구역 번호 · 시설) — HTML 을 3D 점에 붙인다
  const pins = d.zones.map((z, i) => {
    const el = document.createElement('div'); el.className = 'pin' + (key === 'hall1' && z.n === 2 ? ' left' : ''); el.innerHTML = `<i>${z.n}</i><b>${TXT.z[key][i]}</b>`;   /* 11/30 점검: 4층 2번(변화의 복도) 이름표가 4번 핀 · 이름표와 겹치던 것 — 핀 왼쪽으로 */
    labels.appendChild(el); return { el, v: new T.Vector3(X(z.p[0]), 2.4, Z(z.p[1])), n: z.n };
  });
  const pois = d.poi.map((p) => {
    const el = document.createElement('div'); el.className = 'poi';
    el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICON[p.t] || ''}</svg>${TXT.p[p.t] || ''}`;
    labels.appendChild(el); return { el, v: new T.Vector3(X(p.p[0]), 1.2, Z(p.p[1])) };
  });
  (d.booths || []).forEach((b) => {
    const el = document.createElement('div'); el.className = 'poi booth'; el.textContent = TXT.booth[b.k];
    labels.appendChild(el); pois.push({ el, v: new T.Vector3(X((b.x0 + b.x1) / 2), 0.6, Z((b.y0 + b.y1) / 2 + 0.6)), booth: true });
  });
  return { g, d, pins, pois, glows, W, D, zones: d.zones.map((z) => new T.Vector3(X(z.p[0]), 0, Z(z.p[1]))) };
}
halls.hall1 = buildHall('hall1'); halls.hall2 = buildHall('hall2');

// ── 카메라(구면 좌표) · 손가락 조작
const AZ0 = 1.12, PH0 = 0.72;   // 처음 각도 — 세로 화면에 꽉 차게 긴 쪽을 세움(입구 · 살롱이 위쪽)
const view = { tx: 0, tz: 0, r: 60, az: AZ0, ph: PH0 }, goal = { ...view };
let cur = null, active = -1, top = false;
// 관 전체가 머리(관 고르기)와 아래 구역 목록 사이에 꽉 차게 — 모서리 8점을 비춰 보며 거리 · 중심을 맞춘다
const tmp = new T.PerspectiveCamera(32, 1, 1, 600), pv = new T.Vector3();
function frameAt(h, az, ph, tx, tz, r) {
  tmp.aspect = innerWidth / innerHeight; tmp.updateProjectionMatrix();
  const sp = Math.sin(ph); tmp.position.set(tx + r * sp * Math.sin(az), r * Math.cos(ph), tz + r * sp * Math.cos(az));
  tmp.up.set(-Math.sin(az), 0, -Math.cos(az)).lerp(new T.Vector3(0, 1, 0), Math.min(1, ph * 4)).normalize(); tmp.lookAt(tx, 0, tz); tmp.updateMatrixWorld();
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (const x of [-h.W / 2 - 0.6, h.W / 2 + 0.6]) for (const z of [-h.D / 2 - 0.6, h.D / 2 + 0.6]) for (const y of [-0.5, 1.7]) {
    pv.set(x, y, z).project(tmp); x0 = Math.min(x0, pv.x); x1 = Math.max(x1, pv.x); y0 = Math.min(y0, pv.y); y1 = Math.max(y1, pv.y);
  }
  return { x0, x1, y0, y1 };
}
function fitView(h, az, ph) {
  const H = innerHeight, topPx = SHOT ? 16 : EMBED ? 78 : (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--safe-t')) || 0) + 136, botPx = SHOT ? 16 : 150;
  const yHi = 1 - 2 * topPx / H, yLo = -1 + 2 * botPx / H, xm = 1 - 2 * 12 / innerWidth, yC = (yHi + yLo) / 2;
  const R = [Math.cos(az), -Math.sin(az)], F = [-Math.sin(az), -Math.cos(az)];   // 땅 위 화면 오른쪽 · 화면 안쪽 방향
  let u = 0, w = 0, r = 80;
  const at = (uu, ww, rr) => frameAt(h, az, ph, uu * R[0] + ww * F[0], uu * R[1] + ww * F[1], rr);
  for (let it = 0; it < 3; it++) {
    let lo = 8, hi = 400;
    for (let k = 0; k < 22; k++) { const m = (lo + hi) / 2, bb = at(u, w, m); if (bb.x1 - bb.x0 <= 2 * xm && bb.y1 - bb.y0 <= yHi - yLo) hi = m; else lo = m; }
    r = hi;
    // 가운데 맞춤: 화면 위 중심이 맞을 때까지 땅 위로 옮긴다(할선법)
    const solve = (get, set, goalV) => { let a0 = 0, a1 = h.W * 0.1, f0 = get(a0) - goalV, f1 = get(a1) - goalV;
      for (let k = 0; k < 8 && Math.abs(f1) > 1e-4 && f1 !== f0; k++) { const a2 = a1 - f1 * (a1 - a0) / (f1 - f0); a0 = a1; f0 = f1; a1 = a2; f1 = get(a1) - goalV; } set(a1); };
    const cx = (uu) => { const bb = at(u + uu, w, r); return (bb.x0 + bb.x1) / 2; }, cy = (ww) => { const bb = at(u, w + ww, r); return (bb.y0 + bb.y1) / 2; };
    solve(cx, (d) => (u += d), 0); solve(cy, (d) => (w += d), yC);
  }
  return { tx: u * R[0] + w * F[0], tz: u * R[1] + w * F[1], r };
}
// 12/7 초대장: 좌우로 도는 폭(AMP) 양 끝에서도 관 전체가 들어오는 거리 중 가장 먼 것으로
const AMP = 0.32;
function fitViewE(h, az, ph) { const a = fitView(h, az, ph); if (!EMBED || ph < 0.01) return a; let r = a.r; for (const d of [-AMP, AMP]) r = Math.max(r, fitView(h, az + d, ph).r); return { tx: a.tx, tz: a.tz, r: r * 1.06 }; }
let fitCache = {};
function fitR(h) { return (fitCache[(top ? 't' : 'd') + h.W] ||= fitViewE(h, AZ0, top ? 0.001 : PH0)).r; }
function home(animate = true) {
  const f = fitCache[(top ? 't' : 'd') + cur.W] ||= fitViewE(cur, AZ0, top ? 0.001 : PH0);
  Object.assign(goal, { tx: f.tx, tz: f.tz, r: f.r, az: AZ0, ph: top ? 0.001 : PH0 });
  if (!animate) Object.assign(view, goal);
}
function setHall(key, animate = true) {
  Object.values(halls).forEach((h) => { h.g.visible = false; h.pins.concat(h.pois).forEach((p) => (p.el.style.display = 'none')); });
  cur = halls[key]; cur.g.visible = true; cur.pins.concat(cur.pois).forEach((p) => (p.el.style.display = ''));
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('on', b.dataset.hall === key));
  active = -1; buildLegend(key); home(animate);
}
function focusZone(i) {
  active = active === i ? -1 : i;
  cur.pins.forEach((p, k) => { p.el.classList.toggle('on', k === active); p.el.classList.toggle('dim', active >= 0 && k !== active); });
  cur.glows.forEach((m, k) => (m.material.opacity = active < 0 ? 0.16 : k === active ? 0.36 : 0.08));
  document.querySelectorAll('.lg').forEach((b, k) => b.classList.toggle('on', k === active));
  if (active < 0) { home(); return; }
  const z = cur.zones[active]; Object.assign(goal, { tx: z.x, tz: z.z + 1, r: fitR(cur) * 0.55 });
}
function buildLegend(key) {
  const nav = document.getElementById('legend'); nav.innerHTML = '';
  TXT.z[key].forEach((name, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lg'; b.innerHTML = `<i>${i + 1}</i><b>${name}</b>`;
    b.addEventListener('click', () => { AUTO = false; focusZone(i); }); nav.appendChild(b);
  });
}
document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => setHall(b.dataset.hall)));
document.getElementById('resetBtn').addEventListener('click', () => { active = 0; focusZone(0); home(); AUTO = EMBED; autoT = 0; });

// 손가락: 한 손가락 = 돌리기(좌우) · 기울이기(위아래), 두 손가락 = 확대 · 옮기기, 두 번 톡 = 처음 모양
const pts = new Map(); let last = null, pinch = null, tapT = 0, moved = false;
const hint = document.getElementById('hint'); const hideHint = () => hint.classList.add('off'); setTimeout(hideHint, 6000);
cv.addEventListener('pointerdown', (e) => { AUTO = false; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); last = { x: e.clientX, y: e.clientY }; moved = false; pinch = null; });
cv.addEventListener('pointermove', (e) => {
  if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 1) {
    const dx = e.clientX - last.x, dy = e.clientY - last.y; last = { x: e.clientX, y: e.clientY };
    if (Math.abs(dx) + Math.abs(dy) > 2) { moved = true; hideHint(); }
    goal.az -= dx * 0.008; if (!top) goal.ph = T.MathUtils.clamp(goal.ph - dy * 0.006, 0.12, 1.25);
  } else if (pts.size === 2) {
    const [a, b] = [...pts.values()], dist = Math.hypot(a.x - b.x, a.y - b.y), mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (pinch) {
      goal.r = T.MathUtils.clamp(goal.r * pinch.d / dist, 12, fitR(cur) * 1.6);
      const k = goal.r / innerHeight * 0.9, dx = (mid.x - pinch.m.x) * k, dy = (mid.y - pinch.m.y) * k;
      const s = Math.sin(goal.az), c = Math.cos(goal.az);
      goal.tx = T.MathUtils.clamp(goal.tx - dx * c - dy * s * (top ? 1 : 1.3), -cur.W / 2, cur.W / 2);
      goal.tz = T.MathUtils.clamp(goal.tz + dx * s - dy * c * (top ? 1 : 1.3), -cur.D / 2, cur.D / 2);
    }
    pinch = { d: dist, m: mid }; moved = true; hideHint();
  }
});
const up = (e) => {
  pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
  if (!moved && pts.size === 0) { const now = performance.now(); if (now - tapT < 320) { active = 0; focusZone(0); home(); AUTO = EMBED; autoT = 0; } tapT = now; }
  if (pts.size === 1) last = [...pts.values()][0];
};
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
cv.addEventListener('wheel', (e) => { if (EMBED && !e.ctrlKey) return; AUTO = false; e.preventDefault(); goal.r = T.MathUtils.clamp(goal.r * Math.exp(e.deltaY * 0.0012), 12, fitR(cur) * 1.6); hideHint(); }, { passive: false });

// ── 그리기
function size() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
addEventListener('resize', () => { size(); fitCache = {}; if (cur && active < 0) home(); });
const v3 = new T.Vector3();
let prev = performance.now(), AUTO = EMBED, autoT = 0;
if (/[?&]t=/.test(location.search)) autoT = parseFloat(qs.get('t'));   // 점검용: 도는 위상 고정해서 보기
function frame(now) {
  const dt = Math.min(0.05, (now - prev) / 1000); prev = now;
  const k = 1 - Math.pow(0.0015, dt);
  if (AUTO && active < 0) { autoT += dt; goal.az = AZ0 + AMP * Math.sin(autoT * 0.5); }   // 12/7 초대장: 가만히 두면 천천히 좌우로(입체인 걸 알게)
  for (const key of ['tx', 'tz', 'r', 'az', 'ph']) view[key] += (goal[key] - view[key]) * k;
  const sp = Math.sin(view.ph);
  cam.position.set(view.tx + view.r * sp * Math.sin(view.az), view.r * Math.cos(view.ph), view.tz + view.r * sp * Math.cos(view.az));
  cam.up.set(-Math.sin(view.az), 0, -Math.cos(view.az)).lerp(new T.Vector3(0, 1, 0), Math.min(1, view.ph * 4)).normalize();   // 위에서 볼 때도 방향 유지
  cam.lookAt(view.tx, 0, view.tz);
  CHEV.offset.x -= dt * 0.55;
  renderer.render(scene, cam);
  // 글자 위치
  const W = innerWidth, H = innerHeight;
  const place = (p, isPoi) => {
    v3.copy(p.v).project(cam);
    const off = v3.z > 1 || Math.abs(v3.x) > 1.2 || Math.abs(v3.y) > 1.2;
    p.el.style.transform = `translate(${((v3.x + 1) / 2 * W).toFixed(1)}px, ${((1 - v3.y) / 2 * H).toFixed(1)}px) translate(${isPoi ? '-50%' : p.el.classList.contains('left') ? 'calc(-100% + 15px)' : '-15px'}, -50%)`;
    p.el.style.visibility = off ? 'hidden' : 'visible';
    if (isPoi) p.el.classList.toggle('far', view.r > fitR(cur) * (p.booth ? 0.62 : 0.78));   // 멀리서는 아이콘만(부스 이름은 다가가면)
  };
  cur.pins.forEach((p) => place(p, false)); cur.pois.forEach((p) => place(p, true));
  requestAnimationFrame(frame);
}
size();
const hall0 = qs.get('hall') === '2' ? 'hall2' : 'hall1';
setHall(hall0, false);
const z0 = parseInt(qs.get('zone'), 10); if (z0 >= 1 && z0 <= 4) { focusZone(z0 - 1); Object.assign(view, goal); }
requestAnimationFrame(frame);
window.__mapReady = true; window.__map = { goal, view };   // 점검용
