// 사이트 생성: content/site.json 하나로 모든 HTML을 만든다.
// 사용법: node tools/build-site.mjs   (HTML은 직접 고치지 않는다)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const site = JSON.parse(fs.readFileSync(path.join(root, 'content', 'site.json'), 'utf8'));
const { profile, games } = site;
// 자료가 있는 분류만 보여 준다
const kinds = site.kinds.filter((k) => k.id === 'games' ? games.length : k.items.length);
const e = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const each = (list, fn) => list.map(fn).join('\n');
const facts = (rows) => `<dl class="facts">${each(rows, ([k, v]) => `<dt>${e(k)}</dt><dd>${e(v)}</dd>`)}</dl>`;

// 외부 전송·삽입을 막는 정책. 허용한 외부 주소는 글꼴뿐이다.
const csp = ["default-src 'none'", "script-src 'self'", "style-src 'self' https://fonts.googleapis.com", 'font-src https://fonts.gstatic.com',
  "img-src 'self'", "frame-src 'self'", "base-uri 'none'", "form-action 'none'"].join('; ');

function page(file, { title, desc, image, body, player }) {
  const up = '../'.repeat(file.split('/').length - 1);
  const here = (p) => (p === file ? ' aria-current="page"' : '');
  const menu = each(site.categories, (c) => {
    const sub = !c.children ? '' : `<ul>${each(kinds, (k) => `<li><a href="${up}works/index.html#${k.id}">${e(k.name)}</a>${k.id !== 'games' ? ''
      : `<ul>${each(games, (g) => `<li><a href="${up}works/${g.id}/index.html"${here(`works/${g.id}/index.html`)}>${e(g.title)}</a></li>`)}</ul>`}</li>`)}</ul>`;
    return `<li><a href="${up}${c.page}"${here(c.page)}>${e(c.name)}</a>${sub}</li>`;
  });
  const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${csp}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
<meta name="theme-color" content="#0b0a0f">
<meta property="og:type" content="website">
<meta property="og:title" content="${e(title)}">
<meta property="og:description" content="${e(desc)}">
<meta property="og:image" content="${site.siteUrl}${image}">
<link rel="icon" href="${up}assets/logo.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;600;700&amp;display=swap">
<link rel="stylesheet" href="${up}assets/site.css">
<script src="${up}assets/site.js" defer></script>${player ? `\n<script src="${up}assets/player.js" defer></script>` : ''}
</head>
<body>
<a class="skip" href="#main">본문으로 건너뛰기</a>
<header class="side">
  <a class="brand" href="${up}index.html"><img src="${up}assets/logo.png" alt="" width="48" height="48">${e(profile.name)}</a>
  <button class="menu-btn" type="button" aria-label="메뉴 열기" aria-expanded="false" aria-controls="site-nav"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  <nav class="site-nav" id="site-nav" aria-label="카테고리"><ul>
${menu}
  </ul>
  <div class="side-contact">${each(site.contact, ([n, u]) => `<a href="${u}">${u.startsWith('mailto:') ? '이메일' : e(n)}</a>`)}</div></nav>
</header>
<div class="page">
<main id="main">
${body(up)}
</main>
<footer class="site-foot" id="contact">
  <h2>연락처</h2>
  ${each(site.contact, ([n, u]) => `<a href="${u}">${e(n)}</a>`)}
</footer>
</div>
</body>
</html>
`;
  const out = path.join(root, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, html);
}

const gameCard = (up) => (g) => `<article class="card">
  <a class="cover" href="${up}works/${g.id}/index.html" tabindex="-1" aria-hidden="true"><img src="${up}assets/${g.id}/${g.cover}" alt="" width="630" height="500"></a>
  <div class="card-body">
    <p class="tags"><span>${e(g.genre)}</span><span>${e(g.meta[0][1])}</span></p>
    <h3><a href="${up}works/${g.id}/index.html">${e(g.title)}</a></h3>
    <p class="sub">${e(g.sub)}</p>
    <p class="note">${e(g.meta[1][1])}</p>
  </div>
</article>`;

// 메인: 브랜딩 → 소개 → 이력 → 작업물 요약
page('index.html', {
  title: `${profile.name} · ${profile.role}`, desc: `${profile.tagline}. ${profile.about[0]}`, image: 'assets/banner.png',
  body: () => `<section class="hero">
  <div>
    <p class="role">${e(profile.role)}</p>
    <h1>${e(profile.name)}</h1>
    <p class="tagline">${e(profile.tagline)}</p>
    <div class="actions"><a class="btn" href="works/index.html">작업물 보기</a><a class="btn line" href="#contact">연락하기</a></div>
  </div>
  <img class="mascot" src="assets/mascot.webp" alt="등불을 든 보라색 두건 마스코트" width="434" height="461">
</section>
<section class="split" id="about">
  <h2>소개</h2>
  <div class="stack"><p class="lead">${e(profile.about[0])}</p>${each(profile.about.slice(1), (t) => `<p>${e(t)}</p>`)}${facts(profile.facts)}</div>
</section>
<section class="split" id="history">
  <h2>이력</h2>
  <ol class="history">${each(site.history, (h) => `<li><span class="when">${e(h.when)}</span><div><h3>${e(h.what)}</h3><p>${e(h.detail)}</p></div></li>`)}</ol>
</section>
<section id="works">
  <div class="head"><h2>작업물</h2><a class="text-link" href="works/index.html">작업물 전체 보기</a></div>
  <div class="cards">${each(games, gameCard(''))}</div>
</section>`,
});

page('works/index.html', {
  title: `작업물 · ${profile.name}`, desc: '브라우저에서 바로 플레이할 수 있는 게임과 설계 내용.', image: 'assets/banner.png',
  body: (up) => `<div class="title"><h1>작업물</h1></div>
${each(kinds, (k) => `<section class="kind" id="${k.id}">
  <div class="kind-head"><h2>${e(k.name)}</h2><p>${e(k.desc)}</p></div>
  ${k.id === 'games' ? each(games, (g) => `<article class="feature">
    <a class="cover" href="${up}works/${g.id}/index.html" tabindex="-1" aria-hidden="true"><img src="${up}assets/${g.id}/${g.cover}" alt="" width="630" height="500"></a>
    <div>
      <p class="tags"><span>${e(g.genre)}</span><span>${e(g.meta[0][1])}</span><span>${e(g.tools)}</span></p>
      <h3>${e(g.title)}</h3>
      <p class="sub">${e(g.sub)}</p>
      <ul class="points">${each(g.rules, (r) => `<li>${e(r[0])}</li>`)}</ul>
      <p class="note">${e(g.event)}</p>
      <div class="actions"><a class="btn" href="${up}works/${g.id}/index.html#play" aria-label="${e(g.title)} 플레이하기">플레이하기</a><a class="btn line" href="${up}works/${g.id}/index.html#rules" aria-label="${e(g.title)} 설계 내용 보기">설계 내용 보기</a></div>
    </div>
  </article>`)
    : `<div class="cards">${each(k.items, (w) => `<article class="card"><a class="cover" href="${up}${w.href}" tabindex="-1" aria-hidden="true"><img src="${up}${w.image}" alt="${e(w.alt)}"></a><div class="card-body"><h3><a href="${up}${w.href}">${e(w.title)}</a></h3><p class="sub">${e(w.sub)}</p></div></article>`)}</div>`}
</section>`)}`,
});

const size = (dir) => fs.readdirSync(dir).reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
const mb = (n) => Math.round(n / 1024 / 1024);
games.forEach((g, i) => {
  const zip = path.join(root, 'works', g.id, g.build.zip);
  const load = mb(size(path.join(root, 'works', g.id, 'play', 'Build')));
  const next = games[(i + 1) % games.length];
  page(`works/${g.id}/index.html`, {
    title: `${g.title} · ${profile.name}`, desc: `${g.sub}. ${g.event} 출품작의 핵심 규칙과 제작 방식.`, image: `assets/${g.id}/${g.cover}`, player: true,
    body: (up) => `<div class="title">
  <nav class="crumb" aria-label="현재 위치"><a href="../index.html">작업물</a><span aria-hidden="true">/</span><a href="../index.html#games">제작한 게임</a></nav>
  <h1>${e(g.title)}</h1><p>${e(g.sub)}</p>
</div>
<section class="player" id="play" aria-label="${e(g.title)} 플레이">
  <div class="screen" data-src="play/index.html" data-title="${e(g.title)}">
    <img src="${up}assets/${g.id}/${g.poster}" alt="" width="1280" height="720">
    <div class="start-box"><button class="btn start" type="button">게임 시작</button><p>${load}MB를 내려받습니다</p></div>
  </div>
  <p class="touch">${e(g.touch)}</p>
  <div class="bar">
    <dl class="keys">${each(g.controls, ([k, v]) => `<div><dt><kbd>${e(k)}</kbd></dt><dd>${e(v)}</dd></div>`)}</dl>
    <button class="btn line full" type="button" hidden>전체 화면</button>
  </div>
  <p class="note">${e(g.note)}</p>
</section>
<dl class="meta">${each(g.meta, ([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`)}</dl>
<div class="case-body">
  <section class="summary"><h2>요약</h2><ul class="points">${each(g.summary, (t) => `<li>${e(t)}</li>`)}</ul></section>
  <nav class="toc" aria-label="이 페이지 목차"><a href="#rules">핵심 규칙</a><a href="#screens">화면</a><a href="#making">제작 방식</a><a href="#download">파일 받기</a></nav>
  <div class="detail">
    <section id="rules"><h2>핵심 규칙</h2><div class="rules">${each(g.rules, ([t, rule, playing]) => `<article><h3>${e(t)}</h3><dl><div><dt>규칙</dt><dd>${e(rule)}</dd></div><div class="result"><dt>플레이</dt><dd>${e(playing)}</dd></div></dl></article>`)}</div></section>
    <section id="screens"><h2>화면</h2><div class="shots">${each(g.screens, ([f, alt, cap]) => `<figure><a class="zoom" href="${up}assets/${g.id}/${f}" aria-label="${e(alt)} 크게 보기"><img src="${up}assets/${g.id}/${f}" alt="${e(alt)}" width="1280" height="720" loading="lazy"></a><figcaption>${e(cap)}</figcaption></figure>`)}</div></section>
    <section id="making"><h2>제작 방식</h2>${facts(g.making)}</section>
    <section id="download"><h2>파일 받기</h2><div class="actions"><a class="btn line" href="${encodeURIComponent(g.build.zip)}" download>웹 빌드 파일 받기 (zip, ${mb(fs.statSync(zip).size)}MB)</a><span class="note">${e(g.build.label)}</span></div><p class="note">압축을 푼 뒤 웹 서버에서 열어야 실행됩니다. 바로 해 보려면 위의 게임 시작을 누르세요.</p></section>
  </div>
</div>
<a class="next" href="../${next.id}/index.html"><img src="${up}assets/${next.id}/${next.cover}" alt="" width="630" height="500" loading="lazy"><span><small>다음 게임</small><strong>${e(next.title)}</strong>${e(next.sub)}</span></a>
<dialog class="viewer" aria-label="화면 크게 보기"><button class="btn" type="button">닫기</button><img alt=""><p></p></dialog>`,
  });
});
console.log(`페이지 ${2 + games.length}개 생성`);
