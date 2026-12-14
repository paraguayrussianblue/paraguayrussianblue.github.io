// 모든 페이지의 공통 뼈대: <head>, 글로벌 내비게이션, 푸터

import { esc, html } from '../lib/utils.js';
import { icons } from './icons.js';
import { categoryUrl } from './components.js';

const PRETENDARD = 'https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css';

// 첫 페인트 전에 테마를 정해 깜빡임을 막는 인라인 스크립트
const THEME_BOOT = `(function(){var d=document.documentElement,t;d.classList.add('js');try{t=localStorage.getItem('theme')}catch(e){}if(t!=='light'&&t!=='dark'){t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}d.setAttribute('data-theme',t);var m=document.querySelector('meta[name=theme-color]');if(m)m.content=t==='dark'?'#161617':'#fafafc'})();`;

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
<script>${THEME_BOOT}</script>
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
  const { site, categories, recent, githubUrl } = ctx;
  const current = (href) => (page.path === href || (href !== '/' && page.path.startsWith(href)) ? ' aria-current="page"' : '');
  const quickLinks = html`<p class="gn-flyout-label">빠른 링크</p>
<ul class="search-quicklinks">${recent.map(
    (p) => html`<li><a href="${p.url}">${icons.arrowRight({ size: 14 })}<span>${esc(p.title)}</span></a></li>`,
  )}</ul>`;

  return html`<header class="gn" data-gn>
  <div class="gn-bar">
    <nav class="gn-content" aria-label="글로벌 내비게이션">
      <a class="gn-brand" href="/" aria-label="${esc(site.title)} 홈">${esc(site.title)}</a>
      <ul class="gn-list">
        <li class="gn-item" data-flyout-item>
          <a class="gn-link" href="/posts/"${current('/posts/')}>글</a>
          <button type="button" class="gn-flyout-trigger" data-flyout-trigger aria-expanded="false" aria-controls="gn-flyout-posts" aria-label="글 메뉴 열기">${icons.chevronDown({ size: 12 })}</button>
        </li>
        <li class="gn-item"><a class="gn-link" href="/about/"${current('/about/')}>소개</a></li>
        ${githubUrl ? html`<li class="gn-item"><a class="gn-link" href="${githubUrl}" target="_blank" rel="noopener noreferrer">GitHub</a></li>` : ''}
      </ul>
      <div class="gn-actions">
        <button type="button" class="gn-icon" data-search-open aria-label="검색 ( / )" aria-expanded="false" aria-controls="gn-search">${icons.search({ size: 17 })}</button>
        <button type="button" class="gn-icon" data-theme-toggle aria-label="다크 모드 전환">${icons.moon({ size: 17, cls: 'icon-moon' })}${icons.sun({ size: 17, cls: 'icon-sun' })}</button>
        <button type="button" class="gn-icon gn-menu-trigger" data-menu-toggle aria-label="메뉴" aria-expanded="false" aria-controls="gn-mobile"><span class="gn-menu-bar"></span><span class="gn-menu-bar"></span></button>
      </div>
    </nav>
  </div>

  <div class="gn-flyout" id="gn-flyout-posts" data-flyout>
    <div class="gn-flyout-content">
      <div class="gn-flyout-group gn-flyout-group--primary" style="--i:0">
        <p class="gn-flyout-label">카테고리 탐색</p>
        <ul>
          <li><a href="/posts/">모든 글</a></li>
          ${categories.slice(0, 6).map((c) => html`<li><a href="${categoryUrl(c.name)}">${esc(c.name)}</a></li>`)}
        </ul>
      </div>
      <div class="gn-flyout-group" style="--i:1">
        <p class="gn-flyout-label">최근 글</p>
        <ul>${recent.map((p) => html`<li><a href="${p.url}">${esc(p.title)}</a></li>`)}</ul>
      </div>
      <div class="gn-flyout-group" style="--i:2">
        <p class="gn-flyout-label">더 보기</p>
        <ul>
          <li><a href="/about/">소개</a></li>
          ${githubUrl ? html`<li><a href="${githubUrl}" target="_blank" rel="noopener noreferrer">GitHub</a></li>` : ''}
          <li><a href="/feed.xml">RSS 구독</a></li>
        </ul>
      </div>
    </div>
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

  <div class="gn-mobile" id="gn-mobile" data-mobile-menu>
    <ul class="gn-mobile-list">
      <li style="--i:0"><a href="/"${page.path === '/' ? ' aria-current="page"' : ''}>홈</a></li>
      <li style="--i:1"><a href="/posts/"${current('/posts/')}>모든 글</a></li>
      <li style="--i:2"><a href="/about/"${current('/about/')}>소개</a></li>
      ${githubUrl ? html`<li style="--i:3"><a href="${githubUrl}" target="_blank" rel="noopener noreferrer">GitHub</a></li>` : ''}
    </ul>
    ${
      categories.length
        ? html`<div class="gn-mobile-sub" style="--i:4">
      <p class="gn-flyout-label">카테고리</p>
      <ul>${categories.map((c) => html`<li><a href="${categoryUrl(c.name)}">${esc(c.name)} <span>${c.count}</span></a></li>`)}</ul>
    </div>`
        : ''
    }
  </div>
</header>
<div class="gn-curtain" data-curtain></div>`;
}

function footer(ctx, page) {
  const { site, categories, githubUrl, year } = ctx;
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
<html lang="${ctx.site.lang || 'ko'}" class="${page.htmlClass || ''}" data-theme="light">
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
