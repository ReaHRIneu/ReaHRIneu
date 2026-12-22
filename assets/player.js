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

// 화면 크게 보기
const viewer = document.querySelector('.viewer');
document.querySelectorAll('.zoom').forEach((link) => link.addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  const image = viewer.querySelector('img');
  image.src = link.href;
  image.alt = link.querySelector('img').alt;
  viewer.querySelector('p').textContent = link.nextElementSibling.textContent;
  viewer.showModal();
}));
viewer.addEventListener('click', (e) => { if (e.target === viewer || e.target.closest('button')) viewer.close(); });

// 목차에 지금 읽는 위치 표시
const links = [...document.querySelectorAll('.toc a')];
const parts = links.map((a) => document.querySelector(a.hash));
let picked = -1; // 목차에서 누른 항목은 직접 스크롤하기 전까지 우선한다
const mark = () => {
  const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const now = picked >= 0 ? picked : atEnd ? parts.length - 1 : parts.findLastIndex((p) => p.getBoundingClientRect().top < 140);
  links.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
};
links.forEach((a, i) => a.addEventListener('click', () => { picked = i; mark(); }));
['wheel', 'touchmove', 'keydown'].forEach((type) => addEventListener(type, () => { picked = -1; }, { passive: true }));
addEventListener('scroll', mark, { passive: true });
mark();
