// 새 글 만들기
//   npm run new -- <영문-슬러그> [제목]           → content/posts/YYYY-MM-DD-<slug>.md
//   npm run new -- <영문-슬러그> [제목] --folder  → content/posts/YYYY-MM-DD-<slug>/index.md (이미지를 함께 둘 때)

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const folder = args.includes('--folder');
const [slug, ...titleWords] = args.filter((a) => a !== '--folder');

if (!slug || !/^[a-z0-9][a-z0-9-]*$/.test(slug)) {
  console.log('사용법: npm run new -- <영문-슬러그> [제목] [--folder]');
  console.log('예시:   npm run new -- jpa-n-plus-one "JPA N+1 문제 정리"');
  process.exit(1);
}

// 한국 시간 기준 오늘 날짜
const today = new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
const title = titleWords.join(' ').trim() || '제목을 입력하세요';
const base = path.join(ROOT, 'content', 'posts', `${today}-${slug}`);
const file = folder ? path.join(base, 'index.md') : `${base}.md`;

const exists = fs.readdirSync(path.join(ROOT, 'content', 'posts')).some((name) => name.replace(/^\d{4}-\d{2}-\d{2}-/, '').replace(/\.md$/, '') === slug);
if (exists) {
  console.error(`✗ 같은 슬러그의 글이 이미 있습니다: ${slug}`);
  process.exit(1);
}

const template = `---
title: "${title.replace(/"/g, '\\"')}"
description: "목록, 검색 결과, 공유 미리보기에 보일 한두 문장 요약"
date: ${today}
category: CS # CS | Essay | Web | Project
subcategory: # 선택: CS 라면 자료구조 | 운영체제 | 알고리즘 | 데이터베이스 | 네트워크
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
