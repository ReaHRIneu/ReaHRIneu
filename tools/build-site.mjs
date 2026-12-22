// 사이트 생성: content/site.json(한국어)과 content/site.en.json(영문)으로 모든 HTML을 만든다.
// 사용법: node tools/build-site.mjs   (HTML은 직접 고치지 않는다)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const read = (name) => JSON.parse(fs.readFileSync(path.join(root, 'content', name), 'utf8'));
const e = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const each = (list, fn) => list.map(fn).join('\n');
const fill = (text, value) => text.replace('{}', value);
const facts = (rows) => `<dl class="facts">${each(rows, ([k, v]) => `<dt>${e(k)}</dt><dd>${e(v)}</dd>`)}</dl>`;
const dirSize = (dir) => fs.readdirSync(dir).reduce((n, f) => n + fs.statSync(path.join(dir, f)).size, 0);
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
  // 자료가 있는 분류만 보여 준다
  const kinds = site.kinds.filter((k) => k.id === 'games' ? games.length : k.items.length);
  const social = site.social.filter(([, u]) => u);
  const isMail = (u) => u.startsWith('mailto:');

  // up = 저장소 맨 위(그림·게임 파일), home = 이 언어의 맨 위(페이지)
  function page(file, { title, desc, image, body, player }) {
    const up = '../'.repeat((dir + file).split('/').length - 1);
    const home = up + dir;
    const here = (p) => (p === file ? ' aria-current="page"' : '');
    const url = (d) => site.siteUrl + d + file.replace(/index\.html$/, '');
    const menu = each(site.categories, (c) => {
      const sub = !c.children ? '' : `<ul>${each(kinds, (k) => `<li><a href="${home}works/index.html#${k.id}">${e(k.name)}</a>${k.id !== 'games' ? ''
        : `<ul>${each(games, (g) => `<li><a href="${home}works/${g.id}/index.html"${here(`works/${g.id}/index.html`)}>${e(g.title)}</a></li>`)}</ul>`}</li>`)}</ul>`;
      return `<li><a href="${home}${c.page}"${here(c.page)}>${e(c.name)}</a>${sub}</li>`;
    });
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
<link rel="icon" href="${up}assets/logo.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;600;700&amp;display=swap">
<link rel="stylesheet" href="${up}assets/site.css">
<script src="${up}assets/site.js" defer></script>${player ? `\n<script src="${up}assets/player.js" defer></script>` : ''}
</head>
<body>
<a class="skip" href="#main">${e(ui.skip)}</a>
<header class="side">
  <a class="brand" href="${home}index.html"><img src="${up}assets/logo.png" alt="" width="48" height="48">${e(profile.name)}</a>
  <a class="lang" href="${up}${other.dir}${file}" lang="${other.lang}" hreflang="${other.lang}">${other.name}</a>
  <button class="menu-btn" type="button" aria-label="${e(ui.menuOpen)}" data-open="${e(ui.menuOpen)}" data-close="${e(ui.menuClose)}" aria-expanded="false" aria-controls="site-nav"><svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
  <nav class="site-nav" id="site-nav" aria-label="${e(ui.categories)}"><ul>
${menu}
  </ul>
  <div class="side-contact">${each(site.contact, ([n, u]) => `<a href="${u}">${isMail(u) ? e(ui.email) : e(n)}</a>`)}${each(social, ([n, u]) => `<a href="${u}">${e(n)}</a>`)}</div></nav>
</header>
<div class="page">
<main id="main">
${body(up, home)}
</main>
<footer class="site-foot" id="contact">
  <h2>${e(ui.contact)}</h2>
  ${each(site.contact, ([n, u]) => `<a href="${u}">${e(n)}</a>`)}
  ${each(site.social, ([n, u]) => u ? `<a href="${u}" rel="me">${e(n)}</a>` : `<span class="soon">${e(ui.social)} (${e(ui.soon)})</span>`)}
</footer>
</div>
</body>
</html>
`;
    // 영문 페이지에 번역하지 않은 문구가 남으면 멈춘다(언어 전환 링크는 제외)
    const left = lang === 'en' && html.replace(other.name, '').match(/.*[가-힣].*/);
    if (left) throw new Error(`영문 번역이 빠졌습니다(${file}): ${left[0].trim()}`);
    const out = path.join(root, dir, file);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, html);
    count += 1;
  }

  const gameCard = (up, home) => (g) => `<article class="card">
  <a class="cover" href="${home}works/${g.id}/index.html" tabindex="-1" aria-hidden="true"><img src="${up}assets/${g.id}/${g.cover}" alt="" width="630" height="500"></a>
  <div class="card-body">
    <p class="tags"><span>${e(g.genre)}</span><span>${e(g.meta[0][1])}</span></p>
    <h3><a href="${home}works/${g.id}/index.html">${e(g.title)}</a></h3>
    <p class="sub">${e(g.sub)}</p>
    <p class="note">${e(g.meta[1][1])}</p>
  </div>
</article>`;

  // 메인: 브랜딩 → 소개 → 이력 → 작업물 요약
  page('index.html', {
    title: `${profile.name} · ${profile.role}`, desc: `${profile.tagline}. ${profile.about[0]}`, image: 'assets/banner.png',
    body: (up, home) => `<section class="hero">
  <div>
    <p class="role">${e(profile.role)}</p>
    <h1>${e(profile.name)}</h1>
    <p class="tagline">${e(profile.tagline)}</p>
    <div class="actions"><a class="btn" href="${home}works/index.html">${e(ui.seeWorks)}</a><a class="btn line" href="#contact">${e(ui.getInTouch)}</a></div>
  </div>
  <img class="mascot" src="${up}assets/mascot.webp" alt="${e(ui.mascot)}" width="434" height="461">
</section>
<section class="split" id="about">
  <h2>${e(ui.about)}</h2>
  <div class="stack"><p class="lead">${e(profile.about[0])}</p>${each(profile.about.slice(1), (t) => `<p>${e(t)}</p>`)}${facts(profile.facts)}</div>
</section>
<section class="split" id="history">
  <h2>${e(ui.history)}</h2>
  <ol class="history">${each(site.history, (h) => `<li><span class="when">${e(h.when)}</span><div><h3>${e(h.what)}</h3><p>${e(h.detail)}</p></div></li>`)}</ol>
</section>
<section id="works">
  <div class="head"><h2>${e(ui.works)}</h2><a class="text-link" href="${home}works/index.html">${e(ui.allWorks)}</a></div>
  <div class="cards">${each(games, gameCard(up, home))}</div>
</section>`,
  });

  page('works/index.html', {
    title: `${ui.works} · ${profile.name}`, desc: ui.worksDesc, image: 'assets/banner.png',
    body: (up, home) => `<div class="title"><h1>${e(ui.works)}</h1></div>
${each(kinds, (k) => `<section class="kind" id="${k.id}">
  <div class="kind-head"><h2>${e(k.name)}</h2><p>${e(k.desc)}</p></div>
  ${k.id === 'games' ? each(games, (g) => `<article class="feature">
    <a class="cover" href="${home}works/${g.id}/index.html" tabindex="-1" aria-hidden="true"><img src="${up}assets/${g.id}/${g.cover}" alt="" width="630" height="500"></a>
    <div>
      <p class="tags"><span>${e(g.genre)}</span><span>${e(g.meta[0][1])}</span><span>${e(g.tools)}</span></p>
      <h3>${e(g.title)}</h3>
      <p class="sub">${e(g.sub)}</p>
      <ul class="points">${each(g.rules, (r) => `<li>${e(r[0])}</li>`)}</ul>
      <p class="note">${e(g.event)}</p>
      <div class="actions"><a class="btn" href="${home}works/${g.id}/index.html#play" aria-label="${e(g.title)} ${e(ui.play)}">${e(ui.play)}</a><a class="btn line" href="${home}works/${g.id}/index.html#rules" aria-label="${e(g.title)} ${e(ui.design)}">${e(ui.design)}</a></div>
    </div>
  </article>`)
    : `<div class="cards">${each(k.items, (w) => `<article class="card"><a class="cover" href="${up}${w.href}" tabindex="-1" aria-hidden="true"><img src="${up}${w.image}" alt="${e(w.alt)}"></a><div class="card-body"><h3><a href="${up}${w.href}">${e(w.title)}</a></h3><p class="sub">${e(w.sub)}</p></div></article>`)}</div>`}
</section>`)}`,
  });

  // 휴대폰 조작 버튼: player.js가 키 입력으로 바꿔 게임에 보낸다
  const key = ([label, code]) => `<button type="button" data-key="${code}"${code === 'look' ? ' aria-pressed="false"' : ''}>${e(label)}</button>`;
  const arrow = (name, code, turn) => `<button type="button" data-key="${code}" class="${name}" aria-label="${e(ui[name])}"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24"><path fill="currentColor" transform="rotate(${turn} 12 12)" d="M12 5l8 13H4z"/></svg></button>`;
  const dpad = () => `<div class="dpad">${arrow('up', 'ArrowUp', 0)}${arrow('left', 'ArrowLeft', 270)}${arrow('right', 'ArrowRight', 90)}${arrow('down', 'ArrowDown', 180)}</div>`;

  games.forEach((g, i) => {
    const work = path.join(root, 'works', g.id);
    const load = mb(dirSize(path.join(work, 'play', 'Build')));
    const zip = mb(fs.statSync(path.join(work, g.build.zip)).size);
    const next = games[(i + 1) % games.length];
    page(`works/${g.id}/index.html`, {
      title: `${g.title} · ${profile.name}`, desc: ui.caseDesc.replace('{sub}', g.sub).replace('{event}', g.event), image: `assets/${g.id}/${g.cover}`, player: true,
      body: (up) => `<div class="title">
  <nav class="crumb" aria-label="${e(ui.crumb)}"><a href="../index.html">${e(ui.works)}</a><span aria-hidden="true">/</span><a href="../index.html#games">${e(kinds[0].name)}</a></nav>
  <h1>${e(g.title)}</h1><p>${e(g.sub)}</p>
</div>
<section class="player" id="play" aria-label="${e(g.title)}">
  <div class="screen" data-src="${up}works/${g.id}/play/index.html" data-title="${e(fill(ui.frame, g.title))}">
    <img src="${up}assets/${g.id}/${g.poster}" alt="" width="1280" height="720">
    <div class="start-box"><button class="btn start" type="button">${e(ui.start)}</button><p>${e(fill(ui.load, load))}</p></div>
  </div>
  <div class="pad pad-left"><button class="exit" type="button">${e(ui.exit)}</button>${g.pad.left.length ? `<div class="pad-row">${g.pad.left.map(key).join('')}</div>` : ''}${g.pad.dpad ? dpad() : ''}</div>
  <div class="pad pad-right">${g.pad.right.map(key).join('')}</div>
  <p class="turn">${e(ui.turn)}</p>
  <p class="touch">${e(g.touch)} ${e(ui.turn)}</p>
  <div class="bar">
    <dl class="keys">${each(g.controls, ([k, v]) => `<div><dt><kbd>${e(k)}</kbd></dt><dd>${e(v)}</dd></div>`)}</dl>
    <button class="btn line full" type="button" data-touch="${e(ui.resume)}" hidden>${e(ui.full)}</button>
  </div>
  <p class="note">${e(g.note)}</p>
</section>
<dl class="meta">${each(g.meta, ([k, v]) => `<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`)}</dl>
<div class="case-body">
  <section class="summary"><h2>${e(ui.summary)}</h2><ul class="points">${each(g.summary, (t) => `<li>${e(t)}</li>`)}</ul></section>
  <nav class="toc" aria-label="${e(ui.toc)}">${['rules', 'screens', 'making', 'download'].map((id) => `<a href="#${id}">${e(ui[id])}</a>`).join('')}</nav>
  <div class="detail">
    <section id="rules"><h2>${e(ui.rules)}</h2><div class="rules">${each(g.rules, ([t, rule, playing]) => `<article><h3>${e(t)}</h3><dl><div><dt>${e(ui.rule)}</dt><dd>${e(rule)}</dd></div><div class="result"><dt>${e(ui.result)}</dt><dd>${e(playing)}</dd></div></dl></article>`)}</div></section>
    <section id="screens"><h2>${e(ui.screens)}</h2><div class="shots">${each(g.screens, ([f, alt, cap]) => `<figure><a class="zoom" href="${up}assets/${g.id}/${f}" aria-label="${e(fill(ui.zoom, alt))}"><img src="${up}assets/${g.id}/${f}" alt="${e(alt)}" width="1280" height="720" loading="lazy"></a><figcaption>${e(cap)}</figcaption></figure>`)}</div></section>
    <section id="making"><h2>${e(ui.making)}</h2>${facts(g.making)}</section>
    <section id="download"><h2>${e(ui.download)}</h2><div class="actions"><a class="btn line" href="${up}works/${g.id}/${encodeURIComponent(g.build.zip)}" download>${e(fill(ui.zip, zip))}</a><span class="note">${e(fill(ui.build, g.build.label))}</span></div><p class="note">${e(ui.zipNote)}</p></section>
  </div>
</div>
<a class="next" href="../${next.id}/index.html"><img src="${up}assets/${next.id}/${next.cover}" alt="" width="630" height="500" loading="lazy"><span><small>${e(ui.next)}</small><strong>${e(next.title)}</strong>${e(next.sub)}</span></a>
<dialog class="viewer" aria-label="${e(ui.viewer)}"><button class="btn" type="button">${e(ui.close)}</button><div class="pan"><img alt=""></div><p></p></dialog>`,
    });
  });
}
