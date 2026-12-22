// 게임 웹 빌드 갱신: 실행 파일(play/), 내려받기 zip, 상세 페이지의 버전 표시를 함께 바꾼다.
// 사용법: node tools/update-game.mjs <works 폴더 이름> <웹 빌드 zip 경로> <버전 표시>
// 예:     node tools/update-game.mjs shift-remote D:/builds/SHIFT-REMOTE-web.zip "2026-11-29 빌드"
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const [id, zipArg, label] = process.argv.slice(2);
if (!id || !zipArg || !label) throw new Error('인자 3개가 필요합니다: 폴더 이름, zip 경로, 버전 표시');
const root = path.resolve(import.meta.dirname, '..');
const work = path.join(root, 'works', id);
const page = path.join(root, 'assets', id);
const zip = path.resolve(zipArg);
if (!fs.existsSync(page)) throw new Error(`등록되지 않은 게임입니다(assets 폴더 없음): ${page}`);

// 1. 임시 폴더에 풀고 검사한 뒤 play/ 를 바꾼다
const play = path.join(work, 'play');
const temp = path.join(work, 'play.tmp');
fs.rmSync(temp, { recursive: true, force: true });
fs.mkdirSync(temp);
const tar = process.platform === 'win32' ? path.join(process.env.SystemRoot, 'System32', 'tar.exe') : 'unzip';
execFileSync(tar, process.platform === 'win32' ? ['-xf', zip, '-C', temp] : ['-q', zip, '-d', temp]);
const index = path.join(temp, 'index.html');
if (!fs.existsSync(index)) throw new Error('zip 맨 위에 index.html이 없습니다');

// 2. Brotli 빌드는 GitHub Pages에서 실행되지 않으므로 바꾼다
//    data·wasm → gzip(브라우저에서 해제), framework.js → 압축 해제
const build = path.join(temp, 'Build');
let html = fs.readFileSync(index, 'utf8');
const sizes = {};
for (const name of fs.readdirSync(build).filter((n) => n.endsWith('.br'))) {
  const raw = zlib.brotliDecompressSync(fs.readFileSync(path.join(build, name)));
  const plain = name.slice(0, -3);
  const out = plain.endsWith('.js') ? plain : `${plain}.gz`;
  fs.writeFileSync(path.join(build, out), out === plain ? raw : zlib.gzipSync(raw, { level: 9 }));
  if (out !== plain) sizes[out] = raw.length;
  fs.rmSync(path.join(build, name));
  html = html.replaceAll(name, out);
}
if (Object.keys(sizes).length) {
  const shim = `<script>
      // 갱신 도구가 넣은 코드: gzip 파일을 브라우저에서 푼다
      (function () {
        var sizes = ${JSON.stringify(sizes)}, original = window.fetch;
        window.fetch = function (input, init) {
          var name = String(input && input.url || input).split(/[?#]/)[0].split("/").pop();
          return original.call(window, input, init).then(function (res) {
            if (!sizes[name] || !res.ok || res.headers.get("Content-Encoding") === "gzip") return res;
            return new Response(res.body.pipeThrough(new DecompressionStream("gzip")), { headers: {
              "Content-Type": /\\.wasm\\.gz$/.test(name) ? "application/wasm" : "application/octet-stream",
              "Content-Length": String(sizes[name]) } });
          });
        };
      })();
    </script>
    `;
  const at = html.indexOf('<script');
  html = html.slice(0, at) + shim + html.slice(at);
}
fs.writeFileSync(index, html);

const big = fs.readdirSync(build).filter((n) => fs.statSync(path.join(build, n)).size > 100 * 1024 * 1024);
if (big.length) throw new Error(`GitHub 파일 한도 100MB 초과: ${big.join(', ')}`);
fs.rmSync(play, { recursive: true, force: true });
fs.renameSync(temp, play);

// 3. 내려받기 zip은 최신 1개만 둔다
const target = path.join(work, path.basename(zip));
if (target !== zip) fs.copyFileSync(zip, target);
for (const n of fs.readdirSync(work)) if (n.endsWith('.zip') && n !== path.basename(zip)) fs.rmSync(path.join(work, n));

// 4. 버전·다운로드 표시는 content/site.json에 적고 페이지를 다시 만든다
const data = path.join(root, 'content', 'site.json');
const site = JSON.parse(fs.readFileSync(data, 'utf8'));
site.games.find((g) => g.id === id).build = { zip: path.basename(zip), label };
fs.writeFileSync(data, JSON.stringify(site, null, 2));
await import('./build-site.mjs');
console.log(`완료: ${id} · ${label} (README의 zip 링크는 파일명이 바뀌었을 때 직접 고칩니다)`);
