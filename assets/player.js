// 게임 실행 창: 누르기 전에는 게임 파일을 내려받지 않는다
const player = document.querySelector('.player');
const screen = player.querySelector('.screen');
const full = player.querySelector('.full');
const touch = matchMedia('(pointer: coarse)').matches;
if (touch) { full.title = full.dataset.touch; full.setAttribute('aria-label', full.dataset.touch); }
screen.querySelector('.start').addEventListener('click', () => {
  const frame = document.createElement('iframe');
  frame.src = screen.dataset.src;
  frame.title = screen.dataset.title;
  frame.allow = 'autoplay; fullscreen; gamepad';
  frame.addEventListener('load', () => frame.contentWindow.focus());
  screen.replaceChildren(frame);
  full.hidden = false;
  if (touch) openTouch();
});
full.addEventListener('click', () => {
  if (touch) { openTouch(); return; }
  const frame = screen.querySelector('iframe');
  frame.requestFullscreen().then(() => frame.contentWindow.focus(), () => {});
});

// 휴대폰 플레이 화면: 화면 전체를 쓰고 조작 버튼을 함께 보여 준다.
// iPhone은 전체 화면 API가 없어 화면을 덮는 방식만 쓴다. 뒤로 가기는 페이지 대신 플레이 화면을 닫는다.
if (history.state?.play) history.replaceState(null, '');
function openTouch() {
  player.classList.add('playing');
  document.documentElement.classList.add('locked');
  history.pushState({ play: true }, '');
  player.requestFullscreen?.({ navigationUI: 'hide' }).then(() => window.screen.orientation.lock('landscape')).catch(() => {});
  screen.querySelector('iframe').contentWindow.focus();
}
function closeTouch() {
  if (!player.classList.contains('playing')) return;
  releaseAll();
  player.classList.remove('playing');
  document.documentElement.classList.remove('locked');
  if (document.fullscreenElement) document.exitFullscreen();
  if (history.state?.play) history.back();
  full.focus({ preventScroll: true });
}
player.querySelector('.exit').addEventListener('click', closeTouch);
addEventListener('popstate', closeTouch);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) closeTouch(); });

// 조작 버튼 → 키 입력. 누르고 있는 동안 키도 눌린 상태를 유지한다
const keyInfo = { ArrowUp: ['ArrowUp', 38], ArrowDown: ['ArrowDown', 40], ArrowLeft: ['ArrowLeft', 37], ArrowRight: ['ArrowRight', 39],
  Enter: ['Enter', 13], Escape: ['Escape', 27], ShiftLeft: ['Shift', 16], ControlLeft: ['Control', 17] };
const lookKeys = { ArrowUp: 'KeyW', ArrowDown: 'KeyS', ArrowLeft: 'KeyA', ArrowRight: 'KeyD' };
const held = new Map(); // 손가락 → { 버튼, 눌린 키 }
const look = player.querySelector('[data-key="look"]');
function send(type, code) {
  const canvas = screen.querySelector('iframe')?.contentDocument?.querySelector('canvas');
  if (!canvas) return;
  const down = [...held.values()].flatMap((h) => h.codes);
  const [key, keyCode] = keyInfo[code] ?? [code.slice(-1).toLowerCase(), code.charCodeAt(code.length - 1)];
  canvas.dispatchEvent(new canvas.ownerDocument.defaultView.KeyboardEvent(type, { key, code, keyCode, which: keyCode, bubbles: true, cancelable: true,
    shiftKey: down.includes('ShiftLeft'), ctrlKey: down.includes('ControlLeft') }));
}
function release(id) {
  const press = held.get(id);
  if (!press) return;
  held.delete(id);
  press.button.classList.remove('pressed');
  [...press.codes].reverse().forEach((code) => send('keyup', code));
}
function releaseAll() { [...held.keys()].forEach(release); }
player.querySelectorAll('[data-key]').forEach((button) => {
  // 게임이 초점을 잃으면 눌린 키가 풀리므로 버튼이 초점을 가져가지 않게 한다
  button.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  button.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (button === look) { look.setAttribute('aria-pressed', String(look.getAttribute('aria-pressed') !== 'true')); return; }
    const looking = look?.getAttribute('aria-pressed') === 'true';
    const codes = button.dataset.key.split('+').map((c) => (looking && lookKeys[c]) || c);
    held.set(e.pointerId, { button, codes });
    button.setPointerCapture(e.pointerId);
    button.classList.add('pressed');
    codes.forEach((code) => send('keydown', code));
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((type) => button.addEventListener(type, (e) => release(e.pointerId)));
});
document.addEventListener('visibilitychange', () => { if (document.hidden) releaseAll(); });
