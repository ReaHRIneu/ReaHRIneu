// 첫 화면 소개 슬라이드: 자동으로 넘어가고, 직접 고르거나 넘기면 멈춘다
const intro = document.querySelector('.intro');
const track = intro.querySelector('.track');
const slides = [...track.children];
const tabs = [...intro.querySelectorAll('[data-slide]')];
const toggle = intro.querySelector('.toggle');
// 움직임 줄이기 설정에서는 옆으로 미끄러지지 않고 제자리에서 서서히 바뀐다
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let now = 0;
let playing = true;
let resting = false; // 읽거나 누르려고 올려 둔 동안은 넘기지 않는다
let last = Date.now();

const show = (i) => {
  now = i;
  last = Date.now();
  tabs.forEach((t, n) => (n === i ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
  slides.forEach((s, n) => { s.inert = n !== i; });
};
const go = (i) => track.scrollTo({ left: slides[i].offsetLeft - slides[0].offsetLeft, behavior: still ? 'instant' : 'smooth' });
const play = (on) => { playing = on; last = Date.now(); toggle.title = on ? toggle.dataset.pause : toggle.dataset.play; toggle.setAttribute('aria-label', toggle.title); toggle.classList.toggle('paused', !on); };

tabs.forEach((t, i) => t.addEventListener('click', () => { play(false); go(i); }));
toggle.addEventListener('click', () => play(!playing));
track.addEventListener('scroll', () => {
  const i = Math.round(track.scrollLeft / track.clientWidth);
  if (i !== now) show(i);
}, { passive: true });
['touchstart', 'wheel'].forEach((type) => track.addEventListener(type, (e) => { if (type === 'touchstart' || Math.abs(e.deltaX) > Math.abs(e.deltaY)) play(false); }, { passive: true }));
track.addEventListener('pointerenter', (e) => { resting = e.pointerType === 'mouse'; });
track.addEventListener('pointerleave', () => { resting = false; last = Date.now(); });
addEventListener('resize', () => track.scrollTo({ left: now * track.clientWidth, behavior: 'instant' }));
setInterval(() => {
  if (!playing || resting || document.hidden || track.contains(document.activeElement)) { last = Date.now(); return; }
  if (Date.now() - last >= 7000) { last = Date.now(); go((now + 1) % slides.length); }
}, 250);

intro.querySelector('.slide-bar').hidden = false;
play(playing);
show(0);
