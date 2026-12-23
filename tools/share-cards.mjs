// 링크 공유용 그림(1200x630) 만들기: node tools/share-cards.mjs
// content/의 이름과 한 줄 설명을 읽어 assets/share/<id>-<언어>.jpg로 저장한다. 문구를 고치면 다시 실행한다.
// 설치된 Chrome과 ffmpeg를 사용한다. Chrome 위치가 다르면 환경 변수 CHROME에 적는다.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const read = (f) => JSON.parse(readFileSync(join(root, 'content', f), 'utf8'));
const src = (f) => pathToFileURL(join(root, f)).href;
const e = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
const ko = read('site.json');
const en = read('site.en.json');

const html = ({ lang, title, sub, art, cover }) => `<!DOCTYPE html><html lang="${lang}"><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gothic+A1:wght@800&family=IBM+Plex+Sans+KR:wght@400;600&display=block">
<style>
* { box-sizing: border-box; margin: 0; word-break: keep-all; }
body { width: 1200px; height: 630px; overflow: hidden; display: grid; grid-template-columns: ${cover ? '500px 700px' : '650px 550px'}; background: #0b0a0f; color: #f5f4f7; }
.text { padding: 64px 28px 56px 64px; display: flex; flex-direction: column; justify-content: center; position: relative; }
h1 { font: 800 ${cover ? 48 : 84}px/1.15 'Gothic A1', sans-serif; letter-spacing: -.04em; overflow-wrap: anywhere; }
p { font: 400 ${cover ? 28 : 34}px/1.45 'IBM Plex Sans KR', sans-serif; color: #bdb4d6; margin-top: 20px; }
.brand { position: absolute; left: 64px; bottom: 48px; display: flex; align-items: center; gap: 12px; font: 600 24px 'IBM Plex Sans KR', sans-serif; }
.brand img { width: 44px; }
.art { background: #2c2342 url("${src('assets/pattern.svg')}"); display: grid; place-items: end center; overflow: hidden; }
.art img { ${cover ? 'width: 100%; height: 100%; object-fit: cover;' : 'height: 560px;'} }
</style>
<div class="text"><h1>${e(title)}</h1><p>${e(sub)}</p>${cover ? `<div class="brand"><img src="${src('assets/logo.png')}">${e(ko.profile.name)}</div>` : ''}</div>
<div class="art"><img src="${src(art)}"></div></html>`;

const cards = [['ko', ko], ['en', en]].flatMap(([lang, t]) => [
  { id: 'home', lang, title: ko.profile.name, sub: t.profile.role, art: 'assets/mascot.webp' },
  ...en.games.map(({ id }, i) => ({ id, lang, title: t.games[i].title ?? ko.games[i].title, sub: t.games[i].sub, art: `assets/${id}/${ko.games[i].cover}`, cover: true })),
]);
mkdirSync(join(root, 'assets/share'), { recursive: true });
const temp = mkdtempSync(join(tmpdir(), 'share-'));
for (const card of cards) {
  const name = `${card.id}-${card.lang}`;
  writeFileSync(join(temp, `${name}.html`), html(card));
  execFileSync(chrome, ['--headless=new', '--hide-scrollbars', '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=8000', `--user-data-dir=${join(temp, 'profile')}`,
    `--screenshot=${join(temp, `${name}.png`)}`, pathToFileURL(join(temp, `${name}.html`)).href], { stdio: 'ignore' });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', join(temp, `${name}.png`), '-q:v', '2', join(root, 'assets/share', `${name}.jpg`)]);
  console.log(`assets/share/${name}.jpg`);
}
rmSync(temp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
