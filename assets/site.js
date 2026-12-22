// 모바일 메뉴 열기·닫기
const button = document.querySelector('.menu-btn');
const nav = document.querySelector('.site-nav');
const setOpen = (open) => {
  nav.classList.toggle('open', open);
  button.setAttribute('aria-expanded', String(open));
  button.setAttribute('aria-label', open ? button.dataset.close : button.dataset.open);
};
button.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { setOpen(false); button.focus(); }
});
document.documentElement.classList.add('js');
