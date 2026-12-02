/* 12/2 밤 — 체험을 앱 묶음 대신 사이트에서 열게 되면서(첫 다운로드 줄임) 글꼴 · 배경 그림이 아직 오는 중에 첫 연출(제목 올라옴 · 1.4초 안내)이
   먼저 시작돼 애니메이션이 안 보이거나 뚝 끊기고, 글꼴이 늦게 오며 글자가 바뀌어 화면이 밀리던 것.
   M100_WAIT() = 글꼴 + 지금 화면의 그림(img · 배경 그림)을 다 받을 때까지(최대 4초) — 각 체험 모듈 맨 위에서 await 하고 나서 연출을 시작.
   보통 스크립트(모듈 아님) · <head> 에서 먼저 */
(function () {
  var p = null;
  function urls() {
    var out = [];
    document.querySelectorAll('img').forEach(function (i) { if (i.src && !i.complete) out.push(i.src); });
    document.querySelectorAll('body, body *').forEach(function (el, n) {
      if (n > 600) return;
      var b = getComputedStyle(el).backgroundImage; if (!b || b === 'none') return;
      var re = /url\(["']?([^"')]+)["']?\)/g, m; while ((m = re.exec(b))) out.push(m[1]);
    });
    return out;
  }
  function load(u) { return new Promise(function (res) { var im = new Image(); im.onload = im.onerror = function () { res(); }; im.src = u; }); }
  window.M100_WAIT = function () {
    if (p) return p;
    var all = [document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()].concat(urls().map(load));
    p = Promise.race([Promise.all(all), new Promise(function (r) { setTimeout(r, 4000); })]).then(function () { window.M100_READY_AT = Date.now(); });
    return p;
  };
})();
