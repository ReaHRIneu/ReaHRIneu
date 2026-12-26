// 사이트 생성: content/site.json(한국어)과 content/site.en.json(영문)으로 모든 HTML을 만든다.
// 사용법: node tools/build-site.mjs   (HTML은 직접 고치지 않는다)
//         node tools/build-site.mjs --wireframe   빈 자리를 점선 칸으로 채운 견본을 _wireframe/에 만든다(공개되지 않음)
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
const socialIcon = (url) => ({ 'www.youtube.com': 'youtube', 'x.com': 'x', 'www.instagram.com': 'instagram' })[new URL(url).hostname] ?? 'link';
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
  "img-src 'self'", "media-src 'self'", "frame-src 'self'", "base-uri 'none'", "form-action 'none'"].join('; ');

const korean = read('site.json');
let count = 0;
const paths = [];
const wire = process.argv.includes('--wireframe') && read('wireframe.json');
if (wire) {
  korean.kinds.forEach((k) => { if (k.items && !k.items.length) k.items = wire[k.id]; });
  korean.games.forEach((g) => { Object.assign(g, { reflect: g.reflect.length ? g.reflect : wire.game.reflect, video: g.video || wire.game.video }); });
  korean.profile.cv ||= wire.cv;
}
build('ko', korean);
if (!wire) {
  build('en', merge(korean, read('site.en.json')));
  fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${each(paths, (p) => `<url><loc>${korean.siteUrl}${p}</loc></url>`)}\n</urlset>\n`);
}
console.log(`페이지 ${count}개 생성`);

// 'wire:'로 시작하는 값은 아직 없는 자료의 자리다
function isWire(v) { return String(v).startsWith('wire:'); }
function wireBox(v, kind = '') { return `<div class="wire ${kind}">${e(v.slice(5))}</div>`; }
function picture(up, src, attrs) { return isWire(src) ? wireBox(src) : `<img src="${up}${src}" ${attrs}>`; }

function build(lang, site) {
  const { profile, games, ui } = site;
  const dir = lang === 'en' ? 'en/' : '';
  const other = lang === 'en' ? { lang: 'ko', dir: '', name: '한국어' } : { lang: 'en', dir: 'en/', name: 'English' };
  // 분류마다 작업물을 같은 형식으로 맞춘다: 게임은 상세 페이지로, 나머지는 적어 둔 주소로 연결한다
  const kinds = site.kinds.map((k) => ({ ...k, works: k.id === 'games'
    ? games.map((g) => ({ title: g.title, sub: g.sub, label: `${g.genre} · ${g.stage}`, image: `assets/${g.id}/${g.cover}`, link: (up, home) => `${home}works/${g.id}/index.html` }))
    : k.items.map((w) => ({ ...w, label: k.name, link: (up, home) => w.id ? `${home}works/${w.id}/index.html` : up + w.href })) }));
  const card = (up, home) => (w) => `<article class="card">${picture(up, w.image, 'alt="" width="630" height="500" loading="lazy"')}<div><p class="label">${e(w.label)}</p><h3><a href="${w.link(up, home)}">${e(w.title)}</a></h3><p class="sub">${e(w.sub)}</p></div></article>`;

  // up = 저장소 맨 위(그림·게임 파일), home = 이 언어의 맨 위(페이지)
  function page(file, { title, desc, image, body, script, lost }) {
    // 404는 어느 깊이에서든 나올 수 있어 사이트 전체 경로를 쓴다
    const top = lost && !wire ? new URL(site.siteUrl).pathname : '../'.repeat((dir + file).split('/').length - 1);
    const up = top + (wire ? '../' : '');
    const home = top + dir;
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
${lost ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${url(dir)}">
<link rel="alternate" hreflang="ko" href="${url('')}">
<link rel="alternate" hreflang="en" href="${url('en/')}">
<link rel="alternate" hreflang="x-default" href="${url('en/')}">`}
<meta property="og:type" content="website">
<meta property="og:locale" content="${lang === 'en' ? 'en_US' : 'ko_KR'}">
<meta property="og:url" content="${url(dir)}">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:image" content="${site.siteUrl}${image}">${image.startsWith('assets/share/') ? `
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">` : ''}
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${up}${asset('logo.png')}">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@800;900&amp;family=IBM+Plex+Sans+KR:wght@400;600;700&amp;display=swap">
<link rel="stylesheet" href="${up}${asset('site.css')}">${wire ? `<link rel="stylesheet" href="${up}${asset('wireframe.css')}">` : ''}
${each([script ?? []].flat(), (f) => `<script src="${up}${asset(f)}" defer></script>`)}
</head>
<body>
<a class="skip" href="#main">${e(ui.skip)}</a>
<header class="top">
  <a class="brand" href="${home}index.html"><img src="${up}${asset('logo.png')}" alt="" width="44" height="44"><span>${e(profile.name)}</span></a>
  <nav aria-label="${e(ui.categories)}">${each(site.categories, (c) => `<a href="${home}${c.page}"${file.startsWith('works/') && c.page.startsWith('works/') ? ` aria-current="${here(c.page) ? 'page' : 'true'}"` : here(c.page)}>${e(c.name)}</a>`)}
  <a class="lang" href="${top}${wire ? file : other.dir + (lost ? 'index.html' : file)}" lang="${other.lang}" hreflang="${other.lang}" ${named(other.name)}>${icon('globe')}<span aria-hidden="true">${other.lang === 'en' ? 'EN' : 'KO'}</span></a></nav>
</header>
<main id="main">
${body(up, home)}
</main>
<footer class="site-foot" id="contact">
  <h2 ${named(ui.contact)}>${icon('star')}${icon('star')}${icon('star')}</h2>
  <div>${each(site.contact, ([n, u]) => u.startsWith('mailto:') ? `<a href="${u}">${icon('mail')}${e(n)}</a>` : `<a href="${u}" ${named(n)}>${icon(contactIcon(u))}</a>`)}
  ${each(site.social, ([n, u]) => u ? `<a href="${u}" rel="me" ${named(n)}>${icon(socialIcon(u))}</a>` : `<span class="soon" role="img" ${named(`${ui.social} (${ui.soon})`)}>${icon('link')}</span>`)}</div>
</footer>
</body>
</html>
`;
    // 영문 페이지에 번역하지 않은 문구가 남으면 멈춘다(언어 전환 링크는 제외)
    if (html.includes('undefined')) throw new Error(`내용이 빠졌습니다(${file}): ${html.match(/.*undefined.*/)[0].trim()}`);
    const left = lang === 'en' && html.replaceAll(other.name, '').match(/.*[가-힣].*/);
    if (left) throw new Error(`영문 번역이 빠졌습니다(${file}): ${left[0].trim()}`);
    if (!lost) paths.push(dir + file.replace(/index\.html$/, ''));
    const out = path.join(root, wire ? '_wireframe' : '', dir, file);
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

  // 문서 파일: 새 창에서 보기와 받기. 자료가 없으면 아무것도 나오지 않는다
  const fileActions = (up, file, name) => !file ? '' : isWire(file) ? `<div class="actions">${wireBox(`wire:${file.slice(5)} 보기`, 'wire-btn')}${wireBox(`wire:${file.slice(5)} 받기`, 'wire-btn')}</div>`
    : `<div class="actions"><a class="btn" href="${up}${encodeURI(file)}" target="_blank" rel="noopener">${icon('document')}${e(name)}</a><a class="btn line" href="${up}${encodeURI(file)}" download ${named(ui.download)}>${icon('download')}PDF ${Math.max(1, mb(fs.statSync(path.join(root, file)).size))}MB</a></div>`;
  const figure = (up) => ([src, alt, cap]) => `<figure>${isWire(src) ? wireBox(src) : `<a class="zoom" href="${up}${src}" aria-label="${e(fill(ui.zoom, alt))}"><img src="${up}${src}" alt="${e(alt)}" width="1280" height="720" loading="lazy"></a>`}<figcaption>${e(cap)}</figcaption></figure>`;
  const toc = (rows) => `<nav class="toc" aria-label="${e(ui.toc)}">${rows.map(([id, name]) => `<a href="#${id}">${e(name)}</a>`).join('')}</nav>`;
  const metaList = (rows) => `<dl class="facts">${each(rows, ([ic, k, v]) => `<dt ${named(k)}>${icon(ic)}<span class="hide">${e(k)}</span></dt><dd>${e(v)}</dd>`)}</dl>`;
  const summary = (texts, rows) => `<section class="summary" aria-label="${e(ui.summary)}"><div>${each(texts, (t) => `<p>${e(t)}</p>`)}</div>${metaList(rows)}</section>`;
  const caseTitle = (kind, w) => `<div class="title">
  <nav class="crumb" aria-label="${e(ui.crumb)}"><a class="more" href="../index.html#${kind}" ${named(ui.allWorks)}>${icon('back')}</a></nav>
  <h1>${e(w.title)}</h1><p>${e(w.sub)}</p>
</div>`;
  const caseEnd = (up, home, next) => `${next ? `<section class="next"><h2>${e(ui.next)}</h2><div class="cards">${card(up, home)(next)}</div></section>` : ''}
<dialog class="viewer" aria-label="${e(ui.viewer)}"><button class="btn" type="button" ${named(ui.close)}>${icon('close')}</button><div class="pan"><img alt=""></div><p></p></dialog>`;

  // 한 분류에 자료가 한 쪽 분량을 넘으면 쪽 번호가 생긴다
  const pageSize = 6;
  const pager = (k) => k.works.length <= pageSize ? '' : `<nav class="pager" aria-label="${e(k.name)} ${e(ui.pages)}" data-size="${pageSize}" hidden><button class="turn-page" type="button" ${named(ui.before)}>${icon('before')}</button>${
    Array.from({ length: Math.ceil(k.works.length / pageSize) }, (_, i) => `<button type="button" data-page="${i + 1}">${i + 1}</button>`).join('')}<button class="turn-page" type="button" ${named(ui.after)}>${icon('after')}</button></nav>`;

  // 메인: 브랜딩 → 짧은 소개와 이력 → 작업물 요약. 자세한 내용은 각 페이지에 둔다
  page('index.html', {
    title: `${profile.name} · ${profile.role}`, desc: `${profile.tagline}. ${profile.about[0]}`, image: `assets/share/home-${lang}.jpg`,
    script: ['slides.js', 'cards.js'],
    body: (up, home) => `<section class="intro" aria-label="${e(ui.introLabel)}">
  <div class="track">${each(site.intro, (s, i) => `<article class="slide"><div class="slide-text">${i ? `<h2>${e(s.title)}</h2>` : `<h1>${e(s.title)}</h1>`}<p>${e(s.text)}</p><a class="btn" href="${home}${s.link}">${e(s.button)}</a></div>${art[s.id](up)}</article>`)}</div>
  <div class="slide-bar" hidden>${each(site.intro, (s, i) => `<button type="button" data-slide="${i}" ${named(s.tab)}>${icon('star')}</button>`)}<button class="toggle" type="button" data-pause="${e(ui.pause)}" data-play="${e(ui.resumeSlides)}" ${named(ui.pause)}>${icon('pause')}${icon('play')}</button></div>
</section>
<section class="brief">
  <h2>${e(ui.history)}</h2>
  <ol>${each(site.history, (h) => `<li><b>${e(h.what)}</b><span>${e(h.detail)}</span><span>${e(h.when)}</span></li>`)}</ol>
  <a class="more" href="${home}about/index.html#history" ${named(ui.moreHistory)}>${icon('arrow')}</a>
</section>
<section>
  <div class="head"><h2>${e(ui.works)}</h2><a class="more" href="${home}works/index.html" ${named(ui.allWorks)}>${icon('arrow')}</a></div>
  <div class="cards rail">${each(kinds.flatMap((k) => k.works.slice(0, 4)), card(up, home))}</div>
  <div class="rail-bar" hidden><button type="button" ${named(ui.before)}>${icon('before')}</button><span aria-live="polite"></span><button type="button" ${named(ui.after)}>${icon('after')}</button></div>
</section>`,
  });

  // 소개와 이력은 한 페이지: 마스코트와 소개글 → 플레이 화면이 붙은 이력
  page('about/index.html', {
    title: `${ui.about} · ${profile.name}`, desc: `${profile.role}. ${profile.about[0]}`, image: `assets/share/home-${lang}.jpg`,
    body: (up, home) => `<section class="hello">
  <div class="prose"><p class="label">${e(profile.name)}</p><h1>${e(profile.role)}</h1>${each(profile.about, (t) => `<p>${e(t)}</p>`)}${facts(profile.facts)}${fileActions(up, profile.cv, ui.cv)}</div>
  <img class="mascot" src="${up}${asset('mascot.webp')}" alt="${e(ui.mascot)}" width="876" height="930">
</section>
<section id="history"><h2>${e(ui.history)}</h2>
<ol class="timeline">${each(site.history, (h) => {
      const g = games.find((x) => x.id === h.id);
      return `<li>${icon('star')}${g ? `<img src="${up}assets/${g.id}/play.jpg" alt="" width="1280" height="720" loading="lazy">` : ''}<div><p class="label">${e(h.when)}</p><h3>${g ? `<a href="${home}works/${g.id}/index.html">${e(h.what)}</a>` : e(h.what)}</h3><p class="sub">${e(h.detail)}</p></div></li>`;
    })}</ol></section>`,
  });

  page('works/index.html', {
    title: `${ui.works} · ${profile.name}`, desc: ui.worksDesc, image: `assets/share/home-${lang}.jpg`, script: 'cards.js',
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
      title: `${g.title} · ${profile.name}`, desc: ui.caseDesc.replace('{sub}', g.sub).replace('{event}', g.event), image: `assets/share/${g.id}-${lang}.jpg`, script: ['player.js', 'reader.js'],
      body: (up, home) => `${caseTitle('games', g)}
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
${summary(g.summary, [...g.meta.map((m, n) => [g.metaIcons[n], ...m]), ['tool', ui.stage, g.stage]])}
<div class="case-body">
  ${toc(['rules', g.reflect.length && 'reflect', 'screens', 'making', 'download'].filter(Boolean).map((id) => [id, ui[id]]))}
  <div class="detail">
    <section id="rules"><h2>${e(ui.rules)}</h2><div class="rules">${each(g.rules, ([t, rule, playing]) => `<article><h3>${e(t)}</h3><dl><div><dt>${e(ui.rule)}</dt><dd>${e(rule)}</dd></div><div class="result"><dt>${e(ui.result)}</dt><dd>${e(playing)}</dd></div></dl></article>`)}</div></section>
    ${g.reflect.length ? `<section id="reflect"><h2>${e(ui.reflect)}</h2><div class="reflect">${each(g.reflect, ([t, text]) => `<article><h3>${e(t)}</h3><p>${e(text)}</p></article>`)}</div></section>` : ''}
    <section id="screens"><h2>${e(ui.screens)}</h2><div class="shots${g.video ? ' with-video' : ''}">${!g.video ? '' : isWire(g.video) ? wireBox(g.video) : `<video src="${up}${g.video}" poster="${up}${g.video.replace(/mp4$/, 'jpg')}" controls muted playsinline preload="none" width="1280" height="720" aria-label="${e(g.title)} ${e(ui.video)}"></video>`}${each(g.screens.map(([f, ...rest]) => [`assets/${g.id}/${f}`, ...rest]), figure(up))}</div></section>
    <section id="making"><h2>${e(ui.making)}</h2>${facts(g.making)}</section>
    <section id="download"><h2>${e(ui.download)}</h2><div class="actions"><a class="btn line" href="${up}works/${g.id}/${encodeURIComponent(g.build.zip)}" download ${named(fill(ui.zip, zip))}>${icon('download')}zip ${zip}MB</a><span class="note">${e(fill(ui.build, g.build.label))}</span></div><p class="note">${e(ui.zipNote)}</p></section>
  </div>
</div>
${caseEnd(up, home, next)}`,
    });
  });

  // 게임이 아닌 프로젝트의 상세 페이지: items에 id가 있으면 만든다
  const all = kinds.flatMap((k) => k.works);
  kinds.filter((k) => k.id !== 'games').forEach((k) => k.works.filter((w) => w.id).forEach((w) => page(`works/${w.id}/index.html`, {
    title: `${w.title} · ${profile.name}`, desc: w.sub, image: w.share || (isWire(w.image) ? `assets/share/home-${lang}.jpg` : w.image), script: 'reader.js',
    body: (up, home) => `${caseTitle(k.id, w)}
${summary(w.summary, w.meta)}
${fileActions(up, w.file, ui.viewFile)}
<div class="case-body">
  ${toc(w.sections.map((s) => [s.id, s.title]))}
  <div class="detail">${each(w.sections, (s) => `<section id="${s.id}"><h2>${e(s.title)}</h2><div class="prose">${each(s.text, (t) => `<p>${e(t)}</p>`)}</div>${s.images?.length ? `<div class="shots">${each(s.images, figure(up))}</div>` : ''}</section>`)}</div>
</div>
${caseEnd(up, home, all[(all.indexOf(w) + 1) % all.length])}`,
  })));

  // 잘못된 주소: 언어를 알 수 없어 한 장에 두 언어를 함께 적는다
  if (lang === 'ko') {
    page('404.html', { title: `404 · ${profile.name}`, desc: ui.lost, image: `assets/share/home-${lang}.jpg`, lost: true,
      body: (up, home) => `<section class="lost"><img src="${up}${asset('mascot.webp')}" alt="" width="876" height="930"><div><h1>${e(ui.lost)}</h1><p lang="en">This page does not exist.</p><div class="actions"><a class="btn" href="${home}index.html">${e(ui.toHome)}</a><a class="btn line" href="${wire ? '#' : `${home}en/index.html`}" lang="en">Home in English</a></div></div></section>`,
    });
  }

  if (wire) {
    page('plan.html', { title: '와이어프레임', desc: '와이어프레임', image: `assets/share/home-${lang}.jpg`,
      body: () => `<div class="title"><h1>와이어프레임</h1><p>점선 칸은 자료가 들어갈 자리입니다. 공개 사이트에는 자료를 넣은 항목만 나옵니다.</p></div>
<ol class="plan">${each(wire.plan, ([name, link, what, need]) => `<li><h2><a href="${link}">${e(name)}</a></h2><p>${e(what)}</p><p class="sub">필요한 자료: ${e(need)}</p></li>`)}</ol>
<section id="share"><h2>링크 공유용 그림 구성 (1200×630)</h2><div class="shares">${each([['메인', `${profile.name} / ${profile.role}`, '마스코트'], ...games.map((g) => [g.title, `${g.title} / ${g.sub}`, '게임 표지']), ['기획 문서', '[문서 제목] / [한 줄 설명]', '문서 대표 그림']], ([where, text, art]) => `<figure><div class="share"><div>${e(text)}</div><div>${e(art)}</div></div><figcaption>${e(where)}</figcaption></figure>`)}</div></section>`,
    });
  }
}
