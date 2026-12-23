// 사이트 생성: content/site.json(한국어)과 content/site.en.json(영문)으로 모든 HTML을 만든다.
// 사용법: node tools/build-site.mjs   (HTML은 직접 고치지 않는다)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { icon } from './icons.mjs';

const root = path.resolve(import.meta.dirname, '..');
const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'content', name), 'utf8'));
const e = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const each = (list, fn) => list.map((x, i) => fn(x, i)).join('\n');
const fill = (text, value) => text.replace('{}', value);
const facts = (rows) => `<dl class="facts">${each(rows, ([k, v]) => `<dt>${e(k)}</dt><dd>${e(v)}</dd>`)}</dl>`;
// 아이콘만 보이는 곳도 이름은 남긴다: 화면 낭독기와 마우스 도움말이 읽는다
const named = (text) => `aria-label="${e(text)}" title="${e(text)}"`;
const contactIcon = (url) => url.startsWith('mailto:') ? 'mail' : url.includes('itch.io') ? 'gamepad' : url.includes('github.com') ? 'github' : 'link';
const kindIcon = { games: 'gamepad', docs: 'document', etc: 'tool' };
const keyIcon = { Escape: 'pause', look: 'eye', Enter: 'check', KeyQ: 'turnLeft', KeyE: 'turnRight', KeyF: 'flip', 'ControlLeft+KeyZ': 'undo' };
const controlIcon = { '방향키': 'arrows', 'Arrow keys': 'arrows', '마우스': 'mouse', Mouse: 'mouse' };
const dirSize = (dir) => fs.readdirSync(dir).reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
// 파일 내용이 바뀌면 주소도 바뀐다: 브라우저가 이전 스타일을 새 페이지에 섞어 쓰지 않게 한다
const asset = (name) => `assets/${name}?v=${crypto.createHash('sha256').update(/\.(css|js)$/.test(name) ? fs.readFileSync(path.join(root, 'assets', name), 'utf8').replace(/\r/g, '') : fs.readFileSync(path.join(root, 'assets', name))).digest('hex').slice(0, 8)}`;
const mb = (n) => Math.round(n / 1024 / 1024);

// 영문은 원본 위에 덮는다. id가 있는 목록은 id로 맞추고, 나머지 목록은 통째로 바꾼다
const merge = (base, over) => {
  if (over === undefined) return base;
  if (Array.isArray(base)) return base[0]?.id ? base.map((b) => merge(b, over.find((o) => o.id === b.id))) : over;
  if (base && typeof base === 'object') return Object.fromEntries(Object.keys(base).map((k) => [k, merge(base[k], over[k])]));
  return over;
};

// 외부 전송·삽입을 막는 정책. 허용한 외부 주소는 글꼴뿐이다.
const csp = ["default-src 'none'", "script-src 'self'", "style-src 'self' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com',
  "img-src 'self'", "frame-src 'self'", "base-uri 'none'", "form-action 'none'"].join('; ');

const korean = read('site.json');
let count = 0;
build('ko', korean);
build('en', merge(korean, read('site.en.json')));
console.log(`페이지 ${count}개 생성`);

function build(lang, site) {
  const { profile, games, ui } = site;
  const dir = lang === 'en' ? 'en/' : '';
  const other = lang === 'en' ? { lang: 'ko', dir: '', name: '한국어' } : { lang: 'en', dir: 'en/', name: 'English' };
  // 분류마다 작업물을 같은 형식으로 맞춘다: 게임은 상세 페이지로, 나머지는 적어 둔 주소로 연결한다
  const kinds = site.kinds.map((k) => ({ ...k, works: k.id === 'games'
    ? games.map((g) => ({ title: g.title, sub: g.sub, label: g.genre, image: `assets/${g.id}/${g.cover}`, link: (up, home) => `${home}works/${g.id}/index.html` }))
    : k.items.map((w) => ({ ...w, label: k.name, link: (up) => up + w.href })) }));
  const card = (up, home) => (w) => `<article class="card"><img src="${up}${w.image}" alt="" width="630" height="500" loading="lazy"><div><p class="label">${e(w.label)}</p><h3><a href="${w.link(up, home)}">${e(w.title)}</a></h3><p class="sub">${e(w.sub)}</p></div></article>`;

  // up = 저장소 맨 위(그림·게임 파일), home = 이 언어의 맨 위(페이지)
  function page(file, { title, desc, image, body, script }) {
    const up = '../'.repeat((dir + file).split('/').length - 1);
    const home = up + dir;
    const here = (p) => (p === file ? ' aria-current="page"' : '');
    const url = (d) => site.siteUrl + d + file.replace(/index\.html$/, '');
    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
<meta name="theme-color" content="#0b0a0f">
<link rel="canonical" href="${url(dir)}">
<link rel="alternate" hreflang="ko" href="${url('')}">
<link rel="alternate" hreflang="en" href="${url('en/')}">
<link rel="alternate" hreflang="x-default" href="${url('en/')}">
<meta property="og:type" content="website">
<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'ko_KR'}">
<meta property="og:url" content="${url(dir)}">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:image" content="${site.siteUrl}${image}">
<link rel="icon" href="${up}${asset('logo.png')}">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@800;900&amp;family=IBM+Plex+Sans+KR:wght@400;600;700&amp;display=swap">
<link rel="stylesheet" href="${up}${asset('site.css')}">
${each([script ?? []].flat(), (f) => `<script src="${up}${asset(f)}" defer></script>`)}
</head>
<body>
<a class="skip" href="#main">${e(ui.skip)}</a>
<header class="top">
  <a class="brand" href="${home}index.html"><img src="${up}${asset('logo.png')}" alt="" width="44" height="44"><span>${e(profile.name)}</span></a>
  <nav aria-label="${e(ui.categories)}">${each(site.categories, (c) => `<a href="${home}${c.page}"${file.startsWith('works/') && c.page.startsWith('works/') ? ` aria-current="${here(c.page) ? 'page' : 'true'}"` : here(c.page)}>${e(c.name)}</a>`)}
  <a class="lang" href="${up}${other.dir}${file}" lang="${other.lang}" hreflang="${other.lang}" ${named(other.name)}>${icon('globe')}<span aria-hidden="true">${other.lang === 'en' ? 'EN' : 'KO'}</span></a></nav>
</header>
<main id="main">
${body(up, home)}
</main>
<footer class="site-foot" id="contact">
  <h2 ${named(ui.contact)}>${icon('star')}${icon('star')}${icon('star')}</h2>
  <div>${each(site.contact, ([n, u]) => u.startsWith('mailto:') ? `<a href="${u}">${icon('mail')}${e(n)}</a>` : `<a href="${u}" ${named(n)}>${icon(contactIcon(u))}</a>`)}
  ${each(site.social, ([n, u]) => u ? `<a href="${u}" rel="me" ${named(n)}>${icon('link')}</a>` : `<span class="soon" role="img" ${named(`${ui.social} (${ui.soon})`)}>${icon('link')}</span>`)}</div>
</footer>
</body>
</html>
`;
    // 영문 페이지에 번역하지 않은 문구가 남으면 멈춘다(언어 전환 링크는 제외)
    if (html.includes('undefined')) throw new Error(`내용이 빠졌습니다(${file}): ${html.match(/.*undefined.*/)[0].trim()}`);
    const left = lang === 'en' && html.replaceAll(other.name, '').match(/.*[가-힣].*/);
    if (left) throw new Error(`영문 번역이 빠졌습니다(${file}): ${left[0].trim()}`);
    const out = path.join(root, dir, file);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
    count += 1;
  }

  // 첫 화면 슬라이드의 그림: 마스코트 / 규칙이 플레이가 되는 예 / 플레이할 수 있는 게임
  const [, rule, playing] = games[0].rules[0];
  const art = {
    who: (up) => `<img class="mascot" src="${up}${asset('mascot.webp')}" alt="${e(ui.mascot)}" width="876" height="930">`,
    what: (up) => `<figure class="art-rule"><img src="${up}assets/${games[0].id}/${games[0].poster}" alt="${e(games[0].title)}" width="1280" height="720"><figcaption><span><b>${e(ui.rule)}</b>${e(rule)}</span><span><b>${e(ui.result)}</b>${e(playing)}</span></figcaption></figure>`,
    site: (up) => `<div class="art-games">${each(games, (g) => `<img src="${up}assets/${g.id}/${g.cover}" alt="${e(g.title)}" width="630" height="500">`)}</div>`,
  };

  // 한 분류에 자료가 한 쪽 분량을 넘으면 쪽 번호가 생긴다
  const pageSize = 6;
  const pager = (k) => k.works.length <= pageSize ? '' : `<nav class="pager" aria-label="${e(k.name)} ${e(ui.pages)}" data-size="${pageSize}" hidden><button class="turn-page" type="button" ${named(ui.before)}>${icon('before')}</button>${
    Array.from({ length: Math.ceil(k.works.length / pageSize) }, (_, i) => `<button type="button" data-page="${i + 1}">${i + 1}</button>`).join('')}<button class="turn-page" type="button" ${named(ui.after)}>${icon('after')}</button></nav>`;

  // 메인: 브랜딩 → 짧은 소개와 이력 → 작업물 요약. 자세한 내용은 각 페이지에 둔다
  page('index.html', {
    title: `${profile.name} · ${profile.role}`, desc: `${profile.tagline}. ${profile.about[0]}`, image: 'assets/banner.png',
    script: ['slides.js', 'cards.js'],
    body: (up, home) => `<section class="intro" aria-label="${e(ui.introLabel)}">
  <div class="track">${each(site.intro, (s, i) => `<article class="slide"><div class="slide-text">${i ? `<h2>${e(s.title)}</h2>` : `<h1>${e(s.title)}</h1>`}<p>${e(s.text)}</p><a class="btn" href="${home}${s.link}">${e(s.button)}</a></div>${art[s.id](up)}</article>`)}</div>
  <div class="slide-bar" hidden>${each(site.intro, (s, i) => `<button type="button" data-slide="${i}" ${named(s.tab)}>${icon('star')}</button>`)}<button class="toggle" type="button" data-pause="${e(ui.pause)}" data-play="${e(ui.resumeSlides)}" ${named(ui.pause)}>${icon('pause')}${icon('play')}</button></div>
</section>
<section class="brief">
  <h2>${e(ui.history)}</h2>
  <ol>${each(site.history, (h) => `<li><b>${e(h.what)}</b><span>${e(h.detail)}</span><span>${e(h.when)}</span></li>`)}</ol>
  <a class="more" href="${home}history/index.html" ${named(ui.moreHistory)}>${icon('arrow')}</a>
</section>
<section>
  <div class="head"><h2>${e(ui.works)}</h2><a class="more" href="${home}works/index.html" ${named(ui.allWorks)}>${icon('arrow')}</a></div>
  <div class="cards rail">${each(kinds.flatMap((k) => k.works.slice(0, 4)), card(up, home))}</div>
  <div class="rail-bar" hidden><button type="button" ${named(ui.before)}>${icon('before')}</button><span aria-live="polite"></span><button type="button" ${named(ui.after)}>${icon('after')}</button></div>
</section>`,
  });

  page('about/index.html', {
    title: `${ui.about} · ${profile.name}`, desc: `${profile.role}. ${profile.about[0]}`, image: 'assets/banner.png',
    body: () => `<div class="title"><h1>${e(ui.about)}</h1></div>
<section class="split"><h2>${e(profile.role)}</h2><div class="prose">${each(profile.about, (t) => `<p>${e(t)}</p>`)}${facts(profile.facts)}</div></section>`,
  });

  page('history/index.html', {
    title: `${ui.history} · ${profile.name}`, desc: site.history.map((h) => `${h.what}: ${h.detail}`).join('. '), image: 'assets/banner.png',
    body: () => `<div class="title"><h1>${e(ui.history)}</h1></div>
<ol class="history">${each(site.history, (h) => `<li><span>${e(h.when)}</span><div><h2>${e(h.what)}</h2><p class="sub">${e(h.detail)}</p></div></li>`)}</ol>`,
  });

  page('works/index.html', {
    title: `${ui.works} · ${profile.name}`, desc: ui.worksDesc, image: 'assets/banner.png', script: 'cards.js',
    body: (up, home) => `<div class="title"><h1>${e(ui.works)}</h1></div>
${each(kinds, (k) => `<section class="split" id="${k.id}">
  <h2 class="kind">${icon(kindIcon[k.id])}${e(k.name)}</h2>
  ${k.works.length ? `<div><div class="cards">${each(k.works, card(up, home))}</div>${pager(k)}</div>` : `<div class="empty" role="img" ${named(ui.preparing)}></div>`}
</section>`)}`,
  });

  // 휴대폰 조작 버튼: player.js가 키 입력으로 바꿔 게임에 보낸다
  const key = ([label, code]) => `<button type="button" data-key="${code}"${code === 'look' ? ' aria-pressed="false"' : ''}${keyIcon[code] ? ` ${named(label)}>${icon(keyIcon[code])}` : `>${e(label)}`}</button>`;
  const arrow = (name, code, turn) => `<button type="button" data-key="${code}" class="${name}" aria-label="${e(ui[name])}"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><path fill="currentColor" transform="rotate(${turn} 12 12)" d="M12 5l8 13H4z"/></svg></button>`;
  const dpad = () => `<div class="dpad">${arrow('up', 'ArrowUp', 0)}${arrow('left', 'ArrowLeft', 270)}${arrow('right', 'ArrowRight', 90)}${arrow('down', 'ArrowDown', 180)}</div>`;

  games.forEach((g, i) => {
    const work = path.join(root, 'works', g.id);
    const load = mb(dirSize(path.join(work, 'play', 'Build')));
    const zip = mb(fs.statSync(path.join(work, g.build.zip)).size);
    const next = kinds[0].works[(i + 1) % games.length];
    page(`works/${g.id}/index.html`, {
      title: `${g.title} · ${profile.name}`, desc: ui.caseDesc.replace('{sub}', g.sub).replace('{event}', g.event), image: `assets/${g.id}/${g.cover}`, script: 'player.js',
      body: (up, home) => `<div class="title">
  <nav class="crumb" aria-label="${e(ui.crumb)}"><a class="more" href="../index.html#games" ${named(ui.allWorks)}>${icon('back')}</a></nav>
  <h1>${e(g.title)}</h1><p>${e(g.sub)}</p>
</div>
<section class="player" id="play" aria-label="${e(g.title)}">
  <div class="screen" data-src="${up}works/${g.id}/play/index.html" data-title="${e(fill(ui.frame, g.title))}">
    <img src="${up}assets/${g.id}/${g.poster}" alt="" width="1280" height="720">
    <div class="start-box"><button class="btn start" type="button" ${named(ui.start)}>${icon('play')}</button><p ${named(fill(ui.load, load))}>${icon('download')}${load}MB</p></div>
  </div>
  <div class="pad pad-left"><button class="exit" type="button" ${named(ui.exit)}>${icon('close')}</button>${g.pad.left.length ? `<div class="pad-row">${g.pad.left.map(key).join('')}</div>` : ''}${g.pad.dpad ? dpad() : ''}</div>
  <div class="pad pad-right">${g.pad.right.map(key).join('')}</div>
  <p class="turn" role="img" ${named(ui.turn)}>${icon('rotatePhone')}</p>
  <p class="touch">${e(g.touch)} ${e(ui.turn)}</p>
  <div class="bar">
    <dl class="keys">${each(g.controls, ([k, v]) => `<div><dt><kbd${controlIcon[k] ? ` role="img" ${named(k)}>${icon(controlIcon[k])}` : `>${e(k)}`}</kbd></dt><dd>${e(v)}</dd></div>`)}</dl>
    <button class="btn line full" type="button" data-touch="${e(ui.resume)}" ${named(ui.full)} hidden>${icon('expand')}${icon('play')}</button>
  </div>
  <p class="note">${e(g.note)}</p>
</section>
<section class="summary" aria-label="${e(ui.summary)}"><div>${each(g.summary, (t) => `<p>${e(t)}</p>`)}</div><dl class="facts">${each(g.meta, ([k, v], n) => `<dt ${named(k)}>${icon(g.metaIcons[n])}<span class="hide">${e(k)}</span></dt><dd>${e(v)}</dd>`)}</dl></section>
<div class="case-body">
  <nav class="toc" aria-label="${e(ui.toc)}">${['rules', 'screens', 'making', 'download'].map((id) => `<a href="#${id}">${e(ui[id])}</a>`).join('')}</nav>
  <div class="detail">
    <section id="rules"><h2>${e(ui.rules)}</h2><div class="rules">${each(g.rules, ([t, rule, playing]) => `<article><h3>${e(t)}</h3><dl><div><dt>${e(ui.rule)}</dt><dd>${e(rule)}</dd></div><div class="result"><dt>${e(ui.result)}</dt><dd>${e(playing)}</dd></div></dl></article>`)}</div></section>
    <section id="screens"><h2>${e(ui.screens)}</h2><div class="shots">${each(g.screens, ([f, alt, cap]) => `<figure><a class="zoom" href="${up}assets/${g.id}/${f}" aria-label="${e(fill(ui.zoom, alt))}"><img src="${up}assets/${g.id}/${f}" alt="${e(alt)}" width="1280" height="720" loading="lazy"></a><figcaption>${e(cap)}</figcaption></figure>`)}</div></section>
    <section id="making"><h2>${e(ui.making)}</h2>${facts(g.making)}</section>
    <section id="download"><h2>${e(ui.download)}</h2><div class="actions"><a class="btn line" href="${up}works/${g.id}/${encodeURIComponent(g.build.zip)}" download ${named(fill(ui.zip, zip))}>${icon('download')}zip ${zip}MB</a><span class="note">${e(fill(ui.build, g.build.label))}</span></div><p class="note">${e(ui.zipNote)}</p></section>
  </div>
</div>
<section class="next"><h2>${e(ui.next)}</h2><div class="cards">${card(up, home)(next)}</div></section>
<dialog class="viewer" aria-label="${e(ui.viewer)}"><button class="btn" type="button" ${named(ui.close)}>${icon('close')}</button><div class="pan"><img alt=""></div><p></p></dialog>`,
    });
  });
}
