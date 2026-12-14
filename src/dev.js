// 로컬 개발 서버: 빌드 → dist/ 서빙 → 파일이 바뀌면 다시 빌드하고 브라우저 자동 새로고침
//   npm run dev            (기본 포트 4000, PORT=5000 npm run dev 로 변경 가능)

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
const PORT = Number(process.env.PORT) || 4000;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.ico': 'image/x-icon',
  '.pdf': 'application/pdf',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
};

// ── 빌드 (매번 새 프로세스로 실행해 템플릿 수정도 즉시 반영)
const clients = new Set();
let building = false;
let queued = false;

function build() {
  if (building) {
    queued = true;
    return;
  }
  building = true;
  const child = spawn(process.execPath, [path.join(ROOT, 'src', 'build.js'), '--dev'], { cwd: ROOT, stdio: 'inherit' });
  child.on('exit', (code) => {
    building = false;
    if (code === 0) for (const res of clients) res.write('data: reload\n\n');
    if (queued) {
      queued = false;
      build();
    }
  });
}

let timer;
const schedule = () => {
  clearTimeout(timer);
  timer = setTimeout(build, 120);
};

for (const dir of ['content', 'src', 'static']) {
  fs.watch(path.join(ROOT, dir), { recursive: true }, schedule);
}
fs.watch(ROOT, (_, filename) => {
  if (filename === 'site.config.js') schedule();
});

// ── 정적 파일 서버
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/__livereload') {
    res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store', Connection: 'keep-alive' });
    res.write(': connected\n\n');
    clients.add(res);
    req.on('close', () => clients.delete(res));
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(url.pathname);
  } catch {
    pathname = url.pathname;
  }
  let file = path.join(DIST, pathname);
  if (path.relative(DIST, file).startsWith('..')) {
    res.writeHead(403).end();
    return;
  }

  let status = 200;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
    if (!pathname.endsWith('/')) {
      res.writeHead(301, { Location: `${url.pathname}/${url.search}` }).end();
      return;
    }
    file = path.join(file, 'index.html');
  }
  if (!fs.existsSync(file)) {
    status = 404;
    file = path.join(DIST, '404.html');
    if (!fs.existsSync(file)) {
      res.writeHead(404).end('Not found');
      return;
    }
  }

  res.writeHead(status, {
    'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
    'Cache-Control': 'no-store',
  });
  fs.createReadStream(file).pipe(res);
});

setInterval(() => {
  for (const res of clients) res.write(': ping\n\n');
}, 30_000).unref();

build();
server.listen(PORT, () => {
  console.log(`\n  개발 서버 → http://localhost:${PORT}\n  (content/, src/, static/, site.config.js 를 저장하면 자동으로 다시 빌드합니다)\n`);
});
