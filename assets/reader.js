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
  const now = picked >= 0 ? picked : atEnd ? parts.length - 1 : parts.findLastIndex((p) => p.getBoundingClientRect().top < 160);
  links.forEach((a, i) => (i === now ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
  // 휴대폰의 가로 목차: 지금 항목이 보이도록 옆으로만 움직인다
  const bar = links[0].parentElement;
  if (now >= 0 && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = links[now].offsetLeft - bar.offsetLeft - 60;
};
links.forEach((a, i) => a.addEventListener('click', () => { picked = i; mark(); }));
['wheel', 'touchmove', 'keydown'].forEach((type) => addEventListener(type, () => { picked = -1; }, { passive: true }));
addEventListener('scroll', mark, { passive: true });
mark();
