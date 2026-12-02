/* 12/2 아이폰 18 Pro(iOS 27)에서 8th Wall 카메라가 검게 나옴 — 진단: 엔진이 카메라 스트림은 받는데(hasStream) 영상이 재생을 시작하지 않아 프레임 0.
 * 엔진이 만든 <video> 를 붙잡아 두었다가, 스트림을 받고 1.2초가 지나도 재생이 안 되면 그 영상을 화면(DOM)에 숨겨 붙이고 muted · playsinline 으로 직접 재생시킨다.
 * 정상인 폰은 이미 재생 중이라 아무것도 하지 않는다. 8th Wall 엔진 스크립트보다 먼저 불러야 함. 상태는 window.__m100cam (진단 표시용) */
(function () {
  var vids = [], st = window.__m100cam = { vids: vids, kicks: 0, streamAt: 0, log: [] };
  var oc = document.createElement;
  document.createElement = function (t) {
    var e = oc.apply(document, arguments);
    try { if (String(t).toLowerCase() === 'video') vids.push(e); } catch (x) {}
    return e;
  };
  var md = navigator.mediaDevices;
  if (md && md.getUserMedia) {
    var og = md.getUserMedia.bind(md);
    md.getUserMedia = function () {
      st.askAt = st.askAt || Date.now(); var pend = true;
      setTimeout(function () { if (pend && !st.streamAt) camFail('timeout'); }, 20000);   /* 20초 넘게 답이 없으면(멈춤) */
      return og.apply(null, arguments).then(function (s) { pend = false; st.streamAt = Date.now(); setTimeout(kick, 1200); return s; },
        function (e) { pend = false; st.log.push('gum ' + (e && e.name)); camFail(e && e.name); throw e; });
    };
  }
  function live(v) { return v.srcObject && typeof v.srcObject.getVideoTracks === 'function'; }
  function kick() {
    var left = false;
    vids.forEach(function (v) {
      if (!live(v)) return;
      if (!v.paused && v.readyState >= 2 && v.videoWidth) return;   // 이미 잘 돌고 있음
      left = true; st.kicks++;
      try {
        v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.autoplay = true;
        if (!v.isConnected) {   // 화면에 붙어 있지 않은 영상은 iOS 27 에서 프레임이 안 나옴 — 거의 안 보이게 붙임
          Object.assign(v.style, { position: 'fixed', left: '0', top: '0', width: '2px', height: '2px', opacity: '0.01', pointerEvents: 'none', zIndex: '-1' });
          document.body.appendChild(v);
        }
        var p = v.play(); if (p && p.catch) p.catch(function (e) { st.log.push('play ' + (e && e.name)); });
      } catch (e) { st.log.push('kick ' + (e && e.name)); }
    });
    if (left && Date.now() - st.streamAt < 8000) setTimeout(kick, 400);
  }
  window.__m100CamKick = kick;
  /* 12/2 사용자: 처음 카메라 권한을 '허용 안 함' 하면 '카메라를 켜는 중입니다'가 끝없이 돔 — 엔진이 실패를 알려 주지 않는 경우가 있어
     카메라 요청이 거절되거나(NotAllowed 등) 20초 넘게 멈추면 여기서 바로 실패 화면(같은 #start · #err · [다시 시도]). 앱에서 [다시 시도] =
     안드로이드는 권한을 다시 묻고, 아이폰은 설정 화면으로(iOS 는 한 번 거절하면 앱이 다시 물을 수 없음) — exp/[id].tsx 'camera-perm' */
  function camFail(why) {
    if (st.failed) return; st.failed = why || 'fail';
    var go = function () {
      var $ = function (id) { return document.getElementById(id); }, start = $('start');
      if (!start) return;
      start.style.display = ''; start.classList.add('fail');
      if ($('go')) $('go').hidden = false; if ($('lead')) $('lead').hidden = true;
      var m = '카메라를 켜지 못했습니다. 카메라 사용을 허용해 주세요.';
      if ($('err')) $('err').textContent = window.M100_T ? window.M100_T(m) : m;
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
})();
