// 새 글 만들기
//   npm run new -- <영문-슬러그> [제목]                     → content/posts/YYYY-MM-DD-<slug>.md
//   npm run new -- <영문-슬러그> [제목] --folder            → content/posts/YYYY-MM-DD-<slug>/index.md (이미지를 함께 둘 때)
//   npm run new -- <영문-슬러그> [제목] --in CS/NT          → content/posts/CS/NT/YYYY-MM-DD-<slug>.md
//                                                             (category, subcategory 도 자동으로 채움. NT → 네트워크 는 site.config.js 의 folders)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const folder = args.includes('--folder');
const inIdx = args.indexOf('--in');
const into = inIdx >= 0 ? String(args[inIdx + 1] || '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '') : '';
const [slug, ...titleWords] = args.filter((a, i) => a !== '--folder' && (inIdx < 0 || (i !== inIdx && i !== inIdx + 1)));

if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug) || (inIdx >= 0 && !into)) {
  console.log('사용법: npm run new -- <영문-슬러그> [제목] [--folder] [--in <카테고리>[/<하위 카테고리>]]');
  console.log('예시:   npm run new -- jpa-n-plus-one "JPA N+1 문제 정리" --in Web');
  console.log('        npm run new -- tcp-congestion "TCP 혼잡 제어" --in CS/NT --folder');
  process.exit(1);
}
const site = (await import(pathToFileURL(path.join(ROOT, 'site.config.js')).href)).default;
const [category = 'CS', subFolder = ''] = into ? into.split('/') : [];
const subcategory = subFolder ? (site.categories?.[category]?.folders?.[subFolder] ?? subFolder) : '';

// 한국 시간 기준 오늘 날짜
const today = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
const title = titleWords.join(' ').trim() || '제목을 입력하세요';
const postsDir = path.join(ROOT, 'content', 'posts');
const base = path.join(postsDir, ...(into ? into.split('/') : []), `${today}-${slug}`);
const file = folder ? path.join(base, 'index.md') : `${base}.md`;

// 하위 폴더까지 뒤져서 같은 슬러그가 있는지 확인
const slugOf = (name) => name.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '');
const findSlug = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).some((e) => {
    if (e.name.startsWith('.') || e.name.startsWith('_')) return false;
    if (e.isFile()) return e.name.endsWith('.md') && slugOf(e.name) === slug;
    if (!e.isDirectory()) return false;
    const full = path.join(dir, e.name);
    return fs.existsSync(path.join(full, 'index.md')) ? slugOf(e.name) === slug : findSlug(full);
  });
if (findSlug(postsDir)) {
  console.error(`✗ 같은 슬러그의 글이 이미 있습니다: ${slug}`);
  process.exit(1);
}

const template = `---
title: "${title.replace(/"/g, '\\"')}"
description: "목록, 검색 결과, 공유 미리보기에 보일 한두 문장 요약"
date: ${today}
category: ${category} # CS | Essay | Web | Project
subcategory: ${subcategory ? subcategory + ' ' : ''}# 선택: CS 라면 자료구조(DS) | 운영체제(OS) | 알고리즘(AG) | 데이터베이스(DB) | 네트워크(NT)
tags: []
draft: true # 공개하려면 이 줄을 지우거나 false 로 바꾸세요
---

## 들어가며

이 글에서 다룰 문제와 배경을 적습니다.

## 본문

\`\`\`java
// 코드 블록 예시
\`\`\`

## 정리

- 핵심 1
- 핵심 2
`;

fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, template);
console.log(`✓ 새 글을 만들었습니다 → ${path.relative(ROOT, file)}`);
console.log('  draft: true 상태라 배포되지 않습니다. 완성되면 draft 줄을 지우세요. (npm run dev 에서는 보입니다)');
