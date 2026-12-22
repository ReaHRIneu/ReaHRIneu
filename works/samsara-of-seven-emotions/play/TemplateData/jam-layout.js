(function () {
  var button = document.getElementById('unity-fullscreen-button');
  if (!button) return;
  button.setAttribute('role', 'button');
  button.setAttribute('tabindex', '0');
  button.setAttribute('aria-label', '전체 화면');
  button.addEventListener('keydown', function (event) {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      button.click();
    }
  });
})();
(function () {
  // W-050 웹 첫 로딩 화면
  if (document.getElementById('jam-loading')) return;
  var ko = (navigator.language || '').toLowerCase().indexOf('ko') === 0;
  var cover = document.createElement('div');
  cover.id = 'jam-loading';
  cover.setAttribute('role', 'status');
  cover.setAttribute('aria-live', 'polite');
  var stars = [[0, 40], [44, 30], [52, 58], [12, 66], [94, 48], [136, 58], [174, 80]];
  var html = '<div class="jam-stars">';
  for (var i = 0; i < stars.length; i++)
    html += '<i style="left:' + stars[i][0] + 'px;bottom:' + (stars[i][1] - 26) + 'px;animation-delay:' + (i * 0.23).toFixed(2) + 's"></i>';
  // 게임 제목(사용자 결정 2026-11-09): 한국어 「칠정윤회」, 영어판 「Samsara of Seven Emotions」
  html += '</div><div class="jam-title">' + (ko ? '칠정윤회' : 'SAMSARA OF SEVEN EMOTIONS') + '</div>' +
    '<div class="jam-sub">' + (ko ? '품은 마음이 다음 생을 정한다' : 'The heart you carry decides your next life.') + '</div>' +
    '<div class="jam-bar"><div class="jam-fill"></div></div>' +
    '<div class="jam-msg">' + (ko ? '저승길을 여는 중...' : 'Opening the underworld path...') + '</div>';
  cover.innerHTML = html;
  document.body.appendChild(cover);
  var fill = cover.querySelector('.jam-fill');
  var source = document.getElementById('unity-progress-bar-full');
  var loadingBox = document.getElementById('unity-loading-container');
  var finished = false, started = false;
  function sync() {
    if (finished) return;
    if (source && source.style.width) fill.style.width = source.style.width;
    if (loadingBox && loadingBox.style.display === 'block') started = true;
    // Unity 6 기본 템플릿은 진행이 끝나면 #unity-loading-container를 숨긴다.
    if (started && loadingBox && loadingBox.style.display === 'none') finish();
  }
  function finish() {
    finished = true;
    fill.style.width = '100%';
    cover.classList.add('jam-done');
    setTimeout(function () { if (cover.parentNode) cover.parentNode.removeChild(cover); }, 600);
  }
  if (window.MutationObserver) {
    var observer = new MutationObserver(sync);
    if (source) observer.observe(source, { attributes: true, attributeFilter: ['style'] });
    if (loadingBox) observer.observe(loadingBox, { attributes: true, attributeFilter: ['style'] });
  }
  var poll = setInterval(function () { sync(); if (finished) clearInterval(poll); }, 250);
  // 오류 안내(#unity-warning)는 덮개보다 위(z-index 30)에 나온다.
})();
