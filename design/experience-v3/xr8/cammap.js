/* 11/30 카메라 화소(CameraPixelArray) ↔ 화면 자리 맞추기 — 시민사회 벽(index.html) · 번역 카메라(translate.html) 공통
   폰마다 화소 배열이 화면과 같은 방향이 아닐 수 있음(가로로 누워 있거나 위아래 · 좌우 뒤집힘). 예전엔 위아래 뒤집힘 하나만 봐서
   방향이 다르면 엉뚱한 자리 색을 읽거나(번역 덮개 색이 벽과 다름) 맞춤을 건너뜀(박람회 영상 색이 그대로).
   → 8가지 방향(돌림 0/90 × 좌우 × 위아래)을 모두 판 사진과 밝기 상관으로 맞춰 보고 가장 잘 맞는 방향을 씀(천천히 따라감) */
(function () {
  function read(cpa, sx, sy, T) {   // sx, sy = 화면 0..1 → 화소 [r, g, b] 0..1
    var W = window.innerWidth, H = window.innerHeight, swap = T >= 4, fu = T & 1, fv = T & 2;
    var dw = swap ? cpa.rows : cpa.cols, dh = swap ? cpa.cols : cpa.rows, ai = dw / dh, as = W / H, u, v;
    if (ai > as) { u = (sx - 0.5) * (as / ai) + 0.5; v = sy; } else { u = sx; v = (sy - 0.5) * (ai / as) + 0.5; }
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    var a = fu ? 1 - u : u, b = fv ? 1 - v : v, cn = swap ? b : a, rn = swap ? a : b;
    var col = Math.round(cn * (cpa.cols - 1)), row = Math.round(rn * (cpa.rows - 1)), i = row * cpa.rowBytes + col * 4;
    return [cpa.pixels[i] / 255, cpa.pixels[i + 1] / 255, cpa.pixels[i + 2] / 255];
  }
  var lum = function (c) { return 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]; };
  function corr(X, Y) { var n = X.length, mx = 0, my = 0, sxy = 0, sxx = 0, syy = 0, t; for (t = 0; t < n; t++) { mx += X[t]; my += Y[t]; } mx /= n; my /= n; for (t = 0; t < n; t++) { sxy += (X[t] - mx) * (Y[t] - my); sxx += (X[t] - mx) * (X[t] - mx); syy += (Y[t] - my) * (Y[t] - my); } return sxy / Math.sqrt(sxx * syy + 1e-9); }
  // st = { sc: [8], best } · pts = [{ sx, sy, ref(0..1 밝기) }] → 가장 잘 맞는 방향 번호와 그 상관
  function pick(st, cpa, pts) {
    st.sc = st.sc || [0, 0, 0, 0, 0, 0, 0, 0]; if (st.best == null) st.best = 0;
    if (pts.length < 10) return { T: st.best, k: 0 };
    var R = pts.map(function (p) { return p.ref; }), ks = [];
    for (var T = 0; T < 8; T++) {
      var C = [], RR = [];
      pts.forEach(function (p, i) { var c = read(cpa, p.sx, p.sy, T); if (c) { C.push(lum(c)); RR.push(R[i]); } });
      var k = C.length >= 10 ? corr(RR, C) : -1; ks.push(k); st.sc[T] = st.sc[T] * 0.8 + k * 0.2;
    }
    var b = 0; for (T = 1; T < 8; T++) if (st.sc[T] > st.sc[b]) b = T;
    if (st.sc[b] > st.sc[st.best] + 0.05) st.best = b;   // 흔들리지 않게 조금 더 나을 때만 바꿈
    return { T: st.best, k: ks[st.best], all: ks };
  }
  window.M100CamMap = { read: read, pick: pick, lum: lum };
})();
