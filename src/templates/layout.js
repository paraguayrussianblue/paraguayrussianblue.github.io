// 모든 페이지의 공통 뼈대: <head>, 글로벌 내비게이션, 푸터

import { esc, html } from '../lib/utils.js';
import { icons } from './icons.js';
import { categoryUrl } from './components.js';

const PRETENDARD = 'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

// 첫 페인트 전에 JS 사용 가능 여부를 표시하는 인라인 스크립트 (.js 클래스)
const JS_BOOT = `document.documentElement.classList.add('js');`;

const LIVE_RELOAD = `<script>(function(){var es=new EventSource('/__livereload');es.onmessage=function(){location.reload()};})();</script>`;

function head(ctx, page) {
  const { site, assets } = ctx;
  const fullTitle = page.title ? `${page.title} | ${site.title}` : site.title;
  const description = page.description || site.description;
  const canonical = site.url + page.path;
  const image = page.image ? (page.image.startsWith('http') ? page.image : site.url + page.image) : `${site.url}/og-default.png`;
  const isArticle = page.type === 'article';

  return html`<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="${esc(site.author.name)}">
<link rel="canonical" href="${esc(canonical)}">
${page.noindex ? '<meta name="robots" content="noindex">' : ''}
<meta name="theme-color" content="#fafafc">
<meta property="og:site_name" content="${esc(site.title)}">
<meta property="og:locale" content="ko_KR">
<meta property="og:type" content="${isArticle ? 'article' : 'website'}">
<meta property="og:title" content="${esc(page.title || site.title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(image)}">
<meta name="twitter:card" content="summary_large_image">
${isArticle ? html`<meta property="article:published_time" content="${page.published}">` : ''}
${isArticle && page.modified ? html`<meta property="article:modified_time" content="${page.modified}">` : ''}
${isArticle ? (page.tags || []).map((t) => html`<meta property="article:tag" content="${esc(t)}">`) : ''}
${site.googleSiteVerification ? html`<meta name="google-site-verification" content="${esc(site.googleSiteVerification)}">` : ''}
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="alternate" type="application/rss+xml" title="${esc(site.title)} RSS" href="/feed.xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="stylesheet" href="${PRETENDARD}">
<link rel="stylesheet" href="${assets.css}">
<script>${JS_BOOT}</script>
<script src="${assets.js}" defer></script>
${page.jsonLd ? html`<script type="application/ld+json">${JSON.stringify(page.jsonLd).replace(/</g, '\\u003c')}</script>` : ''}
${
  site.googleAnalyticsId && !ctx.dev
    ? html`<script async src="https://www.googletagmanager.com/gtag/js?id=${esc(site.googleAnalyticsId)}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${esc(site.googleAnalyticsId)}');</script>`
    : ''
}
</head>`;
}

function globalNav(ctx, page) {
  const { site, allCategories: categories, recent, githubUrl } = ctx;
  const postCount = categories.reduce((sum, c) => sum + c.count, 0);
  const current = (href) => (page.path === href || (href !== '/' && page.path.startsWith(href)) ? ' aria-current="page"' : '');
  const quickLinks = html`<p class="gn-flyout-label">빠른 링크</p>
<ul class="search-quicklinks">${recent.map(
    (p) => html`<li><a href="${p.url}">${icons.arrowRight({ size: 14 })}<span>${esc(p.title)}</span></a></li>`,
  )}</ul>`;

  // 모바일 메뉴: 첫 화면은 모든 글, 카테고리 목록, 소개와 GitHub. 하위 카테고리가 있으면 한 단계 더 들어가는 패널
  const row = ({ label, desc = '', count = null, external = false }) =>
    html`<span class="gn-mobile-text"><span class="gn-mobile-name">${esc(label)}</span>${desc ? html`<span class="gn-mobile-desc">${esc(desc)}</span>` : ''}</span>${
      count === null ? '' : html`<span class="gn-flyout-count">${count}</span>`
    }${external ? icons.arrowUpRight({ size: 16 }) : icons.chevronRight({ size: 16 })}`;
  const linkRow = (o) =>
    html`<li><a class="gn-mobile-link" href="${esc(o.href)}"${o.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${row(o)}</a></li>`;
  const drillRow = (target, o) =>
    html`<li><button type="button" class="gn-mobile-link" data-panel-open="${target}" aria-controls="${target}">${row(o)}</button></li>`;
  const panelHead = (back, title) => html`<div class="gn-mobile-head">
        <button type="button" class="gn-mobile-back" data-panel-back>${icons.chevronLeft({ size: 18 })}<span>${esc(back)}</span></button>
        <p class="gn-mobile-title">${esc(title)}</p>
      </div>`;
  const cats = categories.map((c, i) => ({ ...c, panelId: `gn-panel-cat-${i}` }));

  const mobileMenu = html`<div class="gn-mobile" id="gn-mobile" data-mobile-menu>
    <div class="gn-mobile-panel is-active" id="gn-panel-root" data-panel>
      <p class="gn-mobile-label">글</p>
      <ul class="gn-mobile-list">${linkRow({ href: '/posts/', label: '모든 글', count: postCount })}${cats.map((c) =>
        c.subcategories.length
          ? drillRow(c.panelId, { label: c.name, desc: c.description, count: c.count })
          : linkRow({ href: categoryUrl(c.name), label: c.name, desc: c.description, count: c.count }),
      )}</ul>
      <p class="gn-mobile-label">더 알아보기</p>
      <ul class="gn-mobile-list">${linkRow({ href: '/about/', label: '소개' })}${
        githubUrl ? linkRow({ href: githubUrl, label: 'GitHub', desc: site.author.github, external: true }) : ''
      }</ul>
    </div>
    ${cats
      .filter((c) => c.subcategories.length)
      .map(
        (c) => html`<div class="gn-mobile-panel" id="${c.panelId}" data-panel>
      ${panelHead('뒤로', c.name)}
      <ul class="gn-mobile-list">${c.subcategories.map((s) => linkRow({ href: categoryUrl(c.name, s.name), label: s.name, count: s.count }))}</ul>
    </div>`,
      )}
  </div>`;

  return html`<header class="gn" data-gn>
  <div class="gn-bar">
    <nav class="gn-content" aria-label="글로벌 내비게이션">
      <a class="gn-brand" href="/" aria-label="${esc(site.title)} 홈">${esc(site.title)}</a>
      <ul class="gn-list">
        <li class="gn-item gn-item--dropdown" data-flyout-item>
          <a class="gn-link" href="/posts/"${current('/posts/')}>글</a>
          <button type="button" class="gn-flyout-trigger" data-flyout-trigger aria-expanded="false" aria-controls="gn-flyout-posts" aria-label="카테고리 메뉴 열기">${icons.chevronDown({ size: 14 })}</button>
          <div class="gn-flyout" id="gn-flyout-posts" data-flyout>
            <div class="gn-flyout-panel">
              <a class="gn-flyout-all" href="/posts/">
                <span>모든 글 보기</span>
                <span class="gn-flyout-count">${postCount}</span>
              </a>
              ${
                categories.length
                  ? html`<p class="gn-flyout-label">카테고리</p>
              <ul class="gn-flyout-cats">${categories.map(
                (c) => html`<li class="gn-flyout-cat-item${c.subcategories.length ? ' has-sub' : ''}" data-flyout-cat>
                  <a class="gn-flyout-cat" href="${categoryUrl(c.name)}"${c.subcategories.length ? ' aria-haspopup="true"' : ''}>
                    <span class="gn-flyout-cat-text"><span class="gn-flyout-cat-name">${esc(c.name)}</span>${c.description ? html`<span class="gn-flyout-cat-desc">${esc(c.description)}</span>` : ''}</span>
                    <span class="gn-flyout-count">${c.count}</span>
                    ${c.subcategories.length ? icons.chevronRight({ size: 14, cls: 'gn-flyout-cat-arrow' }) : ''}
                  </a>
                  ${
                    c.subcategories.length
                      ? html`<div class="gn-flyout-side" aria-label="${esc(c.name)} 하위 카테고리">
                    <ul class="gn-flyout-side-panel">${c.subcategories.map(
                      (s) => html`<li><a class="gn-flyout-sub" href="${categoryUrl(c.name, s.name)}"><span>${esc(s.name)}</span><span class="gn-flyout-count">${s.count}</span></a></li>`,
                    )}</ul>
                  </div>`
                      : ''
                  }
                </li>`,
              )}</ul>`
                  : ''
              }
            </div>
          </div>
        </li>
        <li class="gn-item"><a class="gn-link" href="/about/"${current('/about/')}>소개</a></li>
        ${githubUrl ? html`<li class="gn-item"><a class="gn-link" href="${githubUrl}" target="_blank" rel="noopener noreferrer">GitHub</a></li>` : ''}
      </ul>
      <div class="gn-actions">
        <button type="button" class="gn-icon" data-search-open aria-label="검색 ( / )" aria-expanded="false" aria-controls="gn-search">${icons.search({ size: 17 })}</button>
        <button type="button" class="gn-icon gn-menu-trigger" data-menu-toggle aria-label="메뉴" aria-expanded="false" aria-controls="gn-mobile"><span class="gn-menu-bar"></span><span class="gn-menu-bar"></span><span class="gn-menu-bar"></span></button>
      </div>
    </nav>
  </div>

  <div class="gn-search" id="gn-search" data-search-panel>
    <div class="gn-search-content">
      <form class="gn-search-form" role="search" action="/posts/" data-search-form>
        ${icons.search({ size: 22, cls: 'gn-search-icon' })}
        <input class="gn-search-input" type="search" name="q" placeholder="블로그 검색" autocomplete="off" spellcheck="false" aria-label="블로그 검색" data-search-input>
        <button type="button" class="gn-search-close" data-search-close aria-label="검색 닫기">${icons.close({ size: 18 })}</button>
      </form>
      <div class="gn-search-results" data-search-results aria-live="polite">${quickLinks}</div>
    </div>
  </div>

${mobileMenu}
</header>
<div class="gn-curtain" data-curtain></div>`;
}

function footer(ctx, page) {
  const { site, allCategories: categories, githubUrl, year } = ctx; // 푸터도 글이 없는 카테고리까지 모두 표시
  const crumbs = page.breadcrumbs || [];
  const connect = [
    githubUrl && { label: 'GitHub', href: githubUrl, external: true },
    { label: 'RSS 피드', href: '/feed.xml' },
    site.author.email && { label: '이메일', href: `mailto:${site.author.email}` },
    site.author.linkedin && { label: 'LinkedIn', href: site.author.linkedin, external: true },
  ].filter(Boolean);
  const ext = (l) => (l.external ? ' target="_blank" rel="noopener noreferrer"' : '');

  return html`<footer class="gf">
  <div class="gf-content">
    ${site.footerNote ? html`<div class="gf-notes"><p>${esc(site.footerNote)}</p></div>` : ''}
    ${
      crumbs.length
        ? html`<nav class="gf-breadcrumbs" aria-label="현재 위치">
      <ol>
        <li><a href="/">${esc(site.title)}</a></li>
        ${crumbs.map((c) => html`<li>${c.href ? html`<a href="${c.href}">${esc(c.label)}</a>` : html`<span aria-current="page">${esc(c.label)}</span>`}</li>`)}
      </ol>
    </nav>`
        : ''
    }
    <nav class="gf-directory" aria-label="사이트 맵">
      <div class="gf-col">
        <h2 class="gf-col-title">둘러보기</h2>
        <ul><li><a href="/">홈</a></li><li><a href="/posts/">모든 글</a></li><li><a href="/about/">소개</a></li></ul>
      </div>
      ${
        categories.length
          ? html`<div class="gf-col">
        <h2 class="gf-col-title">카테고리</h2>
        <ul>${categories.slice(0, 8).map((c) => html`<li><a href="${categoryUrl(c.name)}">${esc(c.name)}</a></li>`)}</ul>
      </div>`
          : ''
      }
      <div class="gf-col">
        <h2 class="gf-col-title">연결</h2>
        <ul>${connect.map((l) => html`<li><a href="${esc(l.href)}"${ext(l)}>${esc(l.label)}</a></li>`)}</ul>
      </div>
    </nav>
    <div class="gf-legal">
      <p>Copyright © ${year} ${esc(site.author.name)}. All rights reserved.</p>
    </div>
  </div>
</footer>`;
}

/**
 * @param ctx  빌드 공통 정보 (site, categories, recent, assets …)
 * @param page { title, description, path, type, image, htmlClass, localnav, content, breadcrumbs, jsonLd, noindex }
 */
export function layout(ctx, page) {
  return html`<!DOCTYPE html>
<html lang="${ctx.site.lang || 'ko'}" class="${page.htmlClass || ''}">
${head(ctx, page)}
<body>
<a class="skip-link" href="#main">본문으로 건너뛰기</a>
${globalNav(ctx, page)}
${page.localnav || ''}
<main id="main">
${page.content}
</main>
${footer(ctx, page)}
${ctx.dev ? LIVE_RELOAD : ''}
</body>
</html>
`;
}
