// 글 상세: 로컬 내비(제목, 목차, 링크 복사, 진행바) + 본문 + 목차 사이드바 + 댓글 + 관련 글(같은 카테고리나 태그)

import { esc, html, initialOf } from '../lib/utils.js';
import { icons } from './icons.js';
import { categoryUrl, headline, postCard, tagUrl } from './components.js';

// 관련 글은 처음에 2편만 보이고, '더 보기'를 누를 때마다 2편씩 펼칩니다.
const RELATED_STEP = 2;

// 관련 글이 왜 추천됐는지: 겹치는 카테고리(하위 카테고리까지 같으면 함께)와 겹치는 태그
const relatedReasons = (post, other) => {
  const out = [];
  if (other.category === post.category) {
    out.push(post.subcategory && other.subcategory === post.subcategory ? `${post.category} / ${post.subcategory}` : post.category);
  }
  for (const t of other.tags) if (post.tags.includes(t)) out.push(`#${t}`);
  return out;
};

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
      <p class="post-eyebrow"><a class="post-category" href="${categoryUrl(post.category)}">${esc(post.category)}</a>${
        post.subcategory
          ? html`<a class="post-category" href="${categoryUrl(post.category, post.subcategory)}">${esc(post.subcategory)}</a>`
          : ''
      }<time datetime="${post.iso}">${post.dateText}</time></p>
      <h1 class="post-title">${esc(post.title)}</h1>
      ${post.hasDescription ? html`<p class="post-lede">${esc(post.description)}</p>` : ''}
      <div class="post-meta">
        <a class="avatar" href="/about/" aria-label="${esc(author)} 소개">${avatar}</a>
        <div>
          <a class="post-author" href="/about/">${esc(author)}</a>
          ${post.updatedText ? html`<span class="post-sub">${post.updatedText} 수정</span>` : ''}
        </div>
      </div>
    </div>
  </header>

  ${
    post.thumbnail && post.showCover
      ? html`<figure class="post-hero"><img src="${esc(post.thumbnail)}" alt="" decoding="async"></figure>`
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
    <ul class="card-grid card-grid--2" id="related-list" data-related-list>${related.map(
      (p, i) => html`<li${i >= RELATED_STEP ? ' hidden' : ''}>${postCard(p, { reasons: relatedReasons(post, p) })}</li>`,
    )}</ul>
    ${
      related.length > RELATED_STEP
        ? html`<div class="more-row"><button type="button" class="button button-secondary" data-related-more aria-controls="related-list">더 보기</button></div>`
        : ''
    }
  </div>
</section>`
    : '';

  return html`${article}
${comments}
${relatedSection}`;
}
