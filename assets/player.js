// 게임 실행 창: 누르기 전에는 게임 파일을 내려받지 않는다
const screen = document.querySelector('.screen');
const full = document.querySelector('.full');
screen.querySelector('.start').addEventListener('click', () => {
  const frame = document.createElement('iframe');
  frame.src = screen.dataset.src;
  frame.title = `${screen.dataset.title} 게임 화면`;
  frame.allow = 'autoplay; fullscreen; gamepad';
  frame.addEventListener('load', () => frame.contentWindow.focus());
  screen.replaceChildren(frame);
  full.hidden = false;
});
full.addEventListener('click', () => {
  const frame = screen.querySelector('iframe');
  frame.requestFullscreen().then(() => frame.contentWindow.focus(), () => {});
});
