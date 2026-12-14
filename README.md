# Kihyun.log

템플릿이나 테마 없이 직접 만든 기술 블로그입니다.
Node.js로 작성한 작은 정적 사이트 생성기가 Markdown 글을 HTML로 만들고, GitHub Actions가 GitHub Pages에 배포합니다.

👉 https://paraguayrussianblue.github.io

**사용 기술** — Node.js · markdown-it · highlight.js · Vanilla JS/CSS · GitHub Actions · GitHub Pages

## 구현 포인트

- **정적 사이트 생성기 직접 구현** — front matter 파싱, slug/날짜 검증, 카테고리(하위 카테고리 포함)·태그 집계, 관련 글 추천, RSS·sitemap·robots·검색 인덱스 생성
- **markdown-it 렌더러 확장** — 제목 앵커와 목차 수집, GitHub 스타일 콜아웃, 단독 이미지 → `<figure>`, 코드 블록 제목·복사 버튼, 외부 링크 처리
- **빌드 타임 코드 하이라이트** (highlight.js) — 브라우저에서 추가 스크립트 없이 Xcode 테마 색상 적용
- **캐시 무효화** — CSS/JS URL에 파일 내용 해시(`?v=…`)를 붙여 배포 즉시 반영
- **의존성 없는 클라이언트 JS** — 메가 메뉴, 전체 텍스트 검색(`/` 또는 `Ctrl/⌘ + K`), 다크 모드(첫 페인트 전 적용으로 깜빡임 방지), 필터, 스크롤 스파이, 읽기 진행바
- **접근성** — 건너뛰기 링크, 키보드 탐색, `aria-*` 상태, `prefers-reduced-motion` 대응
- **SEO** — Open Graph, canonical, JSON-LD(BlogPosting), sitemap, RSS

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

## 로컬 실행

```bash
npm install
npm run dev        # http://localhost:4000
```
