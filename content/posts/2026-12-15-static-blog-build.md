---
title: "템플릿 없이 만든 블로그의 구조"
description: "이 블로그가 Markdown 파일에서 HTML 페이지가 되어 GitHub Pages에 배포되기까지, 직접 만든 정적 사이트 생성기의 빌드 과정과 개발 서버, 배포 구조를 정리했습니다."
date: 2026-12-15
category: Project
tags: [Node.js, 블로그, GitHub Actions]
draft: true
---

이 블로그는 Jekyll이나 Hugo 같은 정적 사이트 생성기, 또는 기존 테마를 쓰지 않고 **Node.js로 직접 만든 작은 빌드 스크립트**로 만들어집니다. 이 글에서는 Markdown으로 쓴 글이 어떤 과정을 거쳐 웹 페이지가 되는지 정리해 보겠습니다.

## 전체 구조

```text
content/        글(Markdown)과 프로필(YAML)
static/         CSS, JS, 이미지 같은 정적 파일
src/
  build.js      빌드 스크립트
  dev.js        로컬 개발 서버
  lib/          Markdown 렌더러, 글 불러오기, 유틸리티
  templates/    페이지별 HTML 템플릿
site.config.js  블로그 설정 (제목, 카테고리 등)
dist/           빌드 결과 (배포되는 폴더)
```

외부 패키지는 세 개만 씁니다.

| 패키지 | 역할 |
| --- | --- |
| `markdown-it` | Markdown을 HTML로 변환 |
| `highlight.js` | 코드 블록 문법 강조 |
| `js-yaml` | 글 머리의 front matter와 프로필 파일(YAML) 읽기 |

나머지인 페이지 템플릿, 개발 서버, 검색, 목차 등은 모두 직접 작성했습니다.

## 빌드 과정

`npm run build`를 실행하면 `src/build.js`가 다음 순서로 `dist/` 폴더를 만듭니다.

1. **설정과 글 불러오기**: `site.config.js`와 `content/profile.yml`을 읽고, `content/posts`의 Markdown 파일을 모두 읽어 front matter와 본문을 나눕니다.
2. **Markdown 변환**: 본문을 HTML로 바꾸면서 목차에 쓸 제목 목록도 함께 모읍니다.
3. **분류**: 글을 카테고리와 태그별로 묶습니다.
4. **정적 파일 복사**: `dist/`를 비우고 `static/`의 파일을 복사합니다. 폴더형 글(`글폴더/index.md`)에 함께 둔 이미지도 복사합니다.
5. **페이지 생성**: 홈, 글 목록, 글 상세, 소개, 404 페이지의 HTML을 만듭니다.
6. **기계용 파일 생성**: RSS 피드(`feed.xml`), 사이트맵(`sitemap.xml`), `robots.txt`, 검색용 인덱스(`search.json`)를 만듭니다.

> [!NOTE] 초안은 배포에서 빠집니다
> front matter에 `draft: true`가 있는 글은 배포용 빌드에서 제외되고, 개발 서버에서만 보입니다. 다 쓰지 않은 글을 저장소에 올려 두어도 공개되지 않습니다.

## 템플릿: 템플릿 리터럴로 HTML 만들기

별도의 템플릿 엔진 없이, JavaScript의 **태그드 템플릿 리터럴**로 HTML을 만듭니다.

```js title="src/lib/utils.js"
export const html = (strings, ...values) =>
  strings.reduce((out, s, i) => out + s + (i < values.length ? renderValue(values[i]) : ''), '');
```

`renderValue`는 배열이면 이어 붙이고, `null`이나 `false`면 빈 문자열로 바꿉니다. 덕분에 목록은 `map()`으로, 조건부 내용은 삼항 연산자로 자연스럽게 쓸 수 있습니다.

```js
html`<ul>${posts.map((p) => html`<li>${esc(p.title)}</li>`)}</ul>`
```

> [!WARNING] 이스케이프는 직접 해야 합니다
> `html` 태그는 값을 이스케이프하지 않습니다. 글 제목처럼 외부에서 들어오는 값에 `<`나 `"`가 들어 있으면 HTML 구조가 깨질 수 있으므로, 반드시 `esc()`를 거쳐서 넣습니다.

## Markdown 확장

`markdown-it`의 렌더링 규칙을 바꿔서 기본 Markdown에 없는 기능을 더했습니다.

- **콜아웃**: `> [!NOTE]`, `> [!TIP]`처럼 쓰면 아이콘이 붙은 안내 상자가 됩니다. GitHub와 같은 문법입니다.
- **코드 블록**: 언어 이름 표시, `title="파일명"` 속성, 복사 버튼을 붙입니다.
- **제목 앵커와 목차**: `##`, `###` 제목에 링크용 id를 붙이고 목차 목록을 모읍니다.
- **그림**: 이미지만 있는 문단은 캡션이 달린 `<figure>`로 바꿉니다.
- **외부 링크**: 다른 사이트로 가는 링크는 새 탭에서 열리게 합니다.

## 개발 서버

`npm run dev`를 실행하면 `src/dev.js`가 다음 일을 합니다.

1. 사이트를 한 번 빌드하고, `dist/` 폴더를 로컬 HTTP 서버로 보여 줍니다.
2. `content/`, `src/`, `static/` 폴더와 `site.config.js`를 감시하다가, 파일이 바뀌면 다시 빌드합니다.
3. 빌드가 끝나면 열려 있는 브라우저를 자동으로 새로고침합니다.

자동 새로고침은 **Server-Sent Events**로 구현했습니다. 개발용 페이지에는 서버의 `/__livereload` 주소에 연결해 두는 짧은 스크립트가 들어가고, 서버는 빌드가 끝날 때마다 이 연결로 신호를 보냅니다.

```js
const es = new EventSource('/__livereload');
es.onmessage = () => location.reload();
```

> [!TIP] 빌드는 매번 새 프로세스로
> Node.js는 한 번 불러온 모듈을 캐시합니다. 같은 프로세스 안에서 다시 빌드하면 수정한 템플릿 파일이 반영되지 않을 수 있어서, 빌드할 때마다 `build.js`를 새 프로세스로 실행합니다.

## 검색

서버가 없는 정적 사이트라서 검색도 브라우저에서 처리합니다.

1. 빌드할 때 모든 글의 제목, 요약, 카테고리, 태그, 본문 일부를 `search.json` 한 파일로 만듭니다.
2. 사용자가 검색창을 처음 열 때 이 파일을 내려받습니다. 검색을 쓰지 않는 방문자는 받지 않습니다.
3. 입력한 단어가 **모두** 들어 있는 글을 찾습니다. 단어가 제목에 있으면 가장 높은 점수를, 태그·카테고리·요약·본문 순으로 낮은 점수를 주어서 점수가 높은 글부터 보여 줍니다.

## 작은 디테일들

- **다크 모드 깜빡임 방지**: 테마를 정하는 짧은 스크립트를 `<head>`에 직접 넣어, 페이지가 그려지기 전에 저장된 테마를 적용합니다. 그러지 않으면 밝은 화면이 잠깐 보였다가 어두워집니다.
- **캐시 무효화**: CSS와 JS 주소 뒤에 파일 내용으로 만든 해시를 붙입니다(`main.css?v=…`). 파일이 바뀌면 주소도 바뀌므로, 브라우저가 예전 파일을 캐시에서 계속 쓰는 문제를 막습니다.
- **`.nojekyll`**: GitHub Pages는 기본적으로 저장소를 Jekyll로 처리하려고 합니다. 이미 빌드한 결과를 그대로 올리므로, 빈 `.nojekyll` 파일을 두어 이 처리를 끕니다.

## 배포

배포는 GitHub Actions가 맡습니다. `main` 브랜치에 push하면 다음 과정이 자동으로 실행됩니다.

```yaml title=".github/workflows/deploy.yml"
- run: npm ci
- run: npm run build
- uses: actions/upload-pages-artifact@v5
  with:
    path: dist
```

1. 저장소를 내려받고 Node.js를 설치합니다.
2. `npm ci`로 패키지를 설치하고 `npm run build`로 사이트를 빌드합니다.
3. 만들어진 `dist/` 폴더를 GitHub Pages에 올립니다.

글을 쓰고 push만 하면 몇 분 안에 블로그에 반영됩니다.

## 정리

- 이 블로그는 Node.js 빌드 스크립트가 **Markdown → HTML** 변환과 페이지 생성을 맡는 정적 사이트입니다.
- 템플릿은 **태그드 템플릿 리터럴**로 작성하고, 외부 값은 `esc()`로 이스케이프합니다.
- 개발 서버는 파일 변경을 감시해 다시 빌드하고, **Server-Sent Events**로 브라우저를 자동 새로고침합니다.
- 검색은 빌드할 때 만든 `search.json`으로 브라우저에서 처리합니다.
- `main`에 push하면 **GitHub Actions**가 빌드해서 GitHub Pages에 배포합니다.
