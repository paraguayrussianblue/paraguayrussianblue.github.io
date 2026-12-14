// 글 상세: 로컬 내비(제목·목차·링크 복사·진행바) + 본문 + 목차 사이드바 + 이전/다음 + 관련 글 + 댓글

import { esc, html, initialOf } from '../lib/utils.js';
import { icons } from './icons.js';
import { categoryUrl, headline, postCard, tagUrl } from './components.js';

const tocList = (toc) =>
  html`<ol class="toc-list">${toc.map(
    (h) => html`<li class="toc-l${h.level}"><a href="#${esc(h.id)}" data-toc-link="${esc(h.id)}">${esc(h.text)}</a></li>`,
  )}</ol>`;

export function postLocalNav(post) {
  return html`<nav class="ln" aria-label="글 내비게이션" data-localnav>
  <div class="ln-content">
    <a class="ln-title" href="#top">${esc(post.title)}</a>
    <div class="ln-actions">
      ${
        post.toc.length
          ? html`<button type="button" class="ln-link" data-toc-toggle aria-expanded="false" aria-controls="ln-toc">목차${icons.chevronDown({ size: 12, cls: 'ln-chevron' })}</button>`
          : ''
      }
      <button type="button" class="ln-button" data-copy-link>링크 복사</button>
    </div>
  </div>
  <div class="ln-progress" aria-hidden="true"><span data-progress></span></div>
  ${post.toc.length ? html`<div class="ln-toc" id="ln-toc" data-toc-panel><p class="ln-toc-label">목차</p>${tocList(post.toc)}</div>` : ''}
</nav>`;
}

export function postPage(ctx, { post, related, profile }) {
  const { site, giscus } = ctx;
  const author = profile.name || site.author.name;
  const avatar = profile.avatar
    ? html`<img src="${esc(profile.avatar)}" alt="" loading="lazy">`
    : esc(profile.monogram || initialOf(author));

  const article = html`<article class="post c-${post.color}" data-article>
  <header class="post-header" id="top">
    <div class="post-container">
      <p class="post-eyebrow reveal"><a class="post-category" href="${categoryUrl(post.category)}">${esc(post.category)}</a><span aria-hidden="true">·</span>${
        post.subcategory
          ? html`<a class="post-category" href="${categoryUrl(post.category, post.subcategory)}">${esc(post.subcategory)}</a><span aria-hidden="true">·</span>`
          : ''
      }<time datetime="${post.iso}">${post.dateText}</time></p>
      <h1 class="post-title reveal" style="--delay:.06s">${esc(post.title)}</h1>
      ${post.hasDescription ? html`<p class="post-lede reveal" style="--delay:.12s">${esc(post.description)}</p>` : ''}
      <div class="post-meta reveal" style="--delay:.18s">
        <a class="avatar" href="/about/" aria-label="${esc(author)} 소개">${avatar}</a>
        <div>
          <a class="post-author" href="/about/">${esc(author)}</a>
          <span class="post-sub">${post.minutes}분 분량${post.updatedText ? html`<span aria-hidden="true"> · </span>${post.updatedText} 수정` : ''}</span>
        </div>
      </div>
    </div>
  </header>

  ${
    post.thumbnail && post.showCover
      ? html`<figure class="post-hero reveal"><img src="${esc(post.thumbnail)}" alt="" decoding="async"></figure>`
      : ''
  }

  <div class="post-layout">
    <div class="post-body prose">
${post.html}
    </div>
    ${post.toc.length ? html`<aside class="post-toc" aria-label="목차"><p class="post-toc-label">이 글의 목차</p>${tocList(post.toc)}</aside>` : ''}
  </div>

  <footer class="post-container post-footer">
    ${
      post.tags.length
        ? html`<ul class="tag-list" aria-label="태그">${post.tags.map((t) => html`<li><a class="tag" href="${tagUrl(t)}">#${esc(t)}</a></li>`)}</ul>`
        : '<span></span>'
    }
    <button type="button" class="share-button" data-copy-link aria-label="글 링크 복사">${icons.link({ size: 18 })}<span>링크 복사</span></button>
  </footer>
</article>`;

  const pager =
    post.older || post.newer
      ? html`<nav class="post-container post-pager" aria-label="이전 글과 다음 글">
  ${post.older ? html`<a class="pager-link pager-prev" href="${post.older.url}"><span class="pager-label">${icons.chevronLeft({ size: 14, stroke: 2 })}이전 글</span><span class="pager-title">${esc(post.older.title)}</span></a>` : '<span></span>'}
  ${post.newer ? html`<a class="pager-link pager-next" href="${post.newer.url}"><span class="pager-label">다음 글${icons.chevronRight({ size: 14, stroke: 2 })}</span><span class="pager-title">${esc(post.newer.title)}</span></a>` : '<span></span>'}
</nav>`
      : '';

  const comments = giscus
    ? html`<section class="post-container comments" id="comments" aria-labelledby="comments-title">
  <h2 class="comments-title" id="comments-title">댓글</h2>
  <div class="giscus" data-giscus="${esc(JSON.stringify(giscus))}"></div>
</section>`
    : '';

  const relatedSection = related.length
    ? html`<section class="section section-alt related" aria-labelledby="related-title">
  <div class="container">
    ${headline('함께 읽으면 좋은 글', '', { id: 'related-title' })}
    <ul class="card-grid">${related.map((p) => html`<li>${postCard(p)}</li>`)}</ul>
  </div>
</section>`
    : '';

  return html`${article}
${pager}
${comments}
${relatedSection}`;
}
