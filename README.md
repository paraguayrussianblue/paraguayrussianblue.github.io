# Kihyun.log

템플릿이나 테마 없이 직접 만든 기술 블로그입니다.
Node.js로 작성한 작은 정적 사이트 생성기가 Markdown 글을 HTML로 만들고, GitHub Actions가 GitHub Pages에 배포합니다.
디자인은 Apple 웹사이트의 느낌(반투명 내비게이션, 큰 타이포그래피, 타일·선반 레이아웃)을 참고해 직접 작성했습니다.

👉 https://paraguayrussianblue.github.io

## 빠르게 시작하기

```bash
npm install        # 처음 한 번
npm run dev        # http://localhost:4000 — 저장하면 자동으로 다시 빌드되고 새로고침됩니다
```

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 (초안 포함, 라이브 리로드). 포트 변경: PowerShell `$env:PORT=5000; npm run dev` |
| `npm run build` | 배포용 빌드 → `dist/` |
| `npm run new -- <slug> "제목"` | 오늘 날짜로 새 글 생성 (`--folder` 를 붙이면 이미지를 함께 둘 폴더형) |

## 글 쓰기

```bash
npm run new -- jpa-n-plus-one "JPA N+1 문제 정리"
# → content/posts/2026-12-14-jpa-n-plus-one.md  (draft: true 로 생성됨)
```

```yaml
---
title: "JPA N+1 문제 정리"       # 필수 — 콜론(:)이 들어가면 큰따옴표로 감싸기
description: "목록·검색·공유 미리보기에 쓰일 요약"
date: 2026-12-14                # 필수
category: CS
subcategory: 데이터베이스       # 선택: 하위 카테고리
tags: [JPA, Spring]
thumbnail: ./cover.png          # 선택 (없으면 카테고리 색으로 커버 자동 생성)
featured: true                  # 선택: 홈 대표 글로 고정
draft: true                     # 선택: 배포 제외
---
```

본문에서는 코드 블록(` ```java title="Main.java" `), 콜아웃(`> [!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]`, `[!CAUTION]`), 표, 캡션 있는 이미지 등을 쓸 수 있습니다.
전체 문법은 블로그의 **글 작성 가이드** 글(`content/posts/2026-12-12-writing-guide/index.md`)에 정리되어 있습니다.

## 개인화

| 파일 | 내용 |
| --- | --- |
| `site.config.js` | 블로그 이름, 설명, 홈 문구, 카테고리 색/아이콘, 댓글(giscus), Analytics |
| `content/profile.yml` | 소개 페이지: 역할, 기술 스택, 경력, 프로젝트, 학력, 연락처 — **(예시) 항목을 본인 정보로 바꿔주세요** |
| `static/` | 그대로 복사되는 파일 (favicon, `og-default.png`, 프로필 사진 `static/images/…`, 이력서 `static/files/…`) |
| `static/assets/css/main.css` | 디자인 시스템 (색·타이포그래피 토큰이 파일 맨 위에 있습니다) |

## 배포 (최초 1회 설정)

1. GitHub에 `paraguayrussianblue.github.io` 저장소를 만들고 push 합니다.
2. 저장소 **Settings → Pages → Build and deployment → Source** 를 **GitHub Actions** 로 바꿉니다.
3. 이후에는 `main` 에 push 할 때마다 `.github/workflows/deploy.yml` 이 빌드·배포합니다.

### 댓글 켜기 (선택)

1. 저장소 Settings에서 **Discussions** 를 켜고 [giscus 앱](https://github.com/apps/giscus)을 설치합니다.
2. https://giscus.app 에서 저장소를 입력해 `repoId`, `categoryId` 를 확인합니다.
3. `site.config.js` 의 `giscus` 항목을 채우면 글 하단에 댓글이 나타납니다 (테마 전환도 자동 연동).

## 구조

```
content/
  posts/            Markdown 글 (파일 하나 또는 폴더/index.md)
  profile.yml       소개 페이지 데이터
src/
  build.js          빌드 진입점: 글 로딩 → 페이지 렌더링 → dist/ 출력
  dev.js            개발 서버 + 파일 감시 + 라이브 리로드(SSE)
  new-post.js       새 글 생성기
  lib/              markdown(렌더러 확장), content(front matter·글 로딩), utils
  templates/        페이지 템플릿 (템플릿 엔진 없이 JS 템플릿 리터럴)
static/             CSS, JS, 아이콘 등 정적 파일
```

## 구현 포인트

- **정적 사이트 생성기 직접 구현** — front matter 파싱, slug/날짜 검증, 카테고리·태그 집계, 관련 글 추천, RSS·sitemap·robots·검색 인덱스 생성
- **markdown-it 렌더러 확장** — 제목 앵커와 목차 수집, GitHub 스타일 콜아웃, 단독 이미지 → `<figure>`, 코드 블록 제목·복사 버튼, 외부 링크 처리
- **빌드 타임 코드 하이라이트** (highlight.js) — 브라우저에서 추가 스크립트 없이 Xcode 테마 색상 적용
- **캐시 무효화** — CSS/JS URL에 파일 내용 해시(`?v=…`)를 붙여 배포 즉시 반영
- **의존성 없는 클라이언트 JS** — 메가 메뉴, 전체 텍스트 검색(`/` 또는 `Ctrl/⌘ + K`), 다크 모드(첫 페인트 전 적용으로 깜빡임 방지), 필터, 스크롤 스파이, 읽기 진행바
- **접근성** — 건너뛰기 링크, 키보드 탐색, `aria-*` 상태, `prefers-reduced-motion` 대응
- **SEO** — Open Graph, canonical, JSON-LD(BlogPosting), sitemap, RSS
