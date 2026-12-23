// 메인의 프로젝트 슬라이드: 카드가 화면보다 많을 때만 넘김 단추가 나온다
document.querySelectorAll('.rail').forEach((rail) => {
  const bar = rail.nextElementSibling;
  const [prev, next] = bar.querySelectorAll('button');
  const count = bar.querySelector('span');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const step = () => (rail.children[1] ? rail.children[1].offsetLeft - rail.children[0].offsetLeft : rail.clientWidth);
  const seen = () => Math.max(1, Math.round(rail.clientWidth / step()));
  const update = () => {
    const pages = Math.ceil(rail.children.length / seen());
    const atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 4;
    bar.hidden = rail.scrollWidth <= rail.clientWidth + 4;
    prev.disabled = rail.scrollLeft < 4;
    next.disabled = atEnd;
    count.textContent = `${atEnd ? pages : Math.floor(Math.round(rail.scrollLeft / step()) / seen()) + 1} / ${pages}`;
  };
  const move = (way) => rail.scrollBy({ left: way * seen() * step(), behavior: still ? 'instant' : 'smooth' });
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  rail.addEventListener('scroll', update, { passive: true });
  addEventListener('resize', update);
  update();
});

// 프로젝트 페이지의 쪽 번호: 보던 쪽을 주소에 남겨 뒤로 가도 같은 쪽이 열린다
document.querySelectorAll('.pager').forEach((pager) => {
  const section = pager.closest('section');
  const cards = [...section.querySelectorAll('.card')];
  const size = Number(pager.dataset.size);
  const buttons = [...pager.querySelectorAll('[data-page]')];
  const [prev, next] = pager.querySelectorAll('.turn-page');
  let now = 1;
  const show = (page) => {
    now = Math.min(Math.max(Math.trunc(page) || 1, 1), buttons.length);
    cards.forEach((c, i) => { c.hidden = Math.floor(i / size) !== now - 1; });
    buttons.forEach((b, i) => (i === now - 1 ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
    prev.disabled = now === 1;
    next.disabled = now === buttons.length;
  };
  const go = (page) => {
    show(page);
    const url = new URL(location.href);
    url.hash = '';
    if (now === 1) url.searchParams.delete(section.id); else url.searchParams.set(section.id, now);
    history.replaceState(null, '', url);
    section.scrollIntoView();
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => go(i + 1)));
  prev.addEventListener('click', () => go(now - 1));
  next.addEventListener('click', () => go(now + 1));
  show(Number(new URLSearchParams(location.search).get(section.id)));
  pager.hidden = false;
});
