// /posts/ : 모든 글 + 카테고리/태그/검색어 필터 (?category= / ?tag= / ?q=) + 페이지 (?page=, 12편씩)

import { esc, html } from '../lib/utils.js';
import { categoryUrl, headline, postCard, tagUrl } from './components.js';

export function archivePage(ctx, { posts, categories, tags }) {
  const chips = [
    html`<a class="chip" href="/posts/" data-filter-category="">전체<span class="chip-count">${posts.length}</span></a>`,
    ...categories.map(
      (c) =>
        html`<a class="chip" href="${categoryUrl(c.name)}" data-filter-category="${esc(c.name)}">${esc(c.name)}<span class="chip-count">${c.count}</span></a>`,
    ),
  ];

  // 하위 카테고리 칩: 해당 카테고리를 골랐을 때만 보입니다.
  const subBars = categories
    .filter((c) => c.subcategories.length)
    .map(
      (c) => html`<nav class="filter-bar filter-bar-sub" aria-label="${esc(c.name)} 하위 카테고리" data-sub-bar="${esc(c.name)}" hidden>
      <a class="chip chip-sub" href="${categoryUrl(c.name)}" data-filter-category="${esc(c.name)}" data-filter-sub="">전체<span class="chip-count">${c.count}</span></a>
      ${c.subcategories.map(
        (s) =>
          html`<a class="chip chip-sub" href="${categoryUrl(c.name, s.name)}" data-filter-category="${esc(c.name)}" data-filter-sub="${esc(s.name)}">${esc(s.name)}<span class="chip-count">${s.count}</span></a>`,
      )}
    </nav>`,
    );

  return html`<section class="page-header">
  <div class="container">${headline('모든 글', '', { tag: 'h1', cls: 'page-title' })}</div>
</section>

<section class="section section-alt section-archive">
  <div class="container">
    <nav class="filter-bar" aria-label="카테고리 필터" data-filter-bar>${chips}</nav>
    ${subBars}
    <div class="filter-status" data-filter-status hidden>
      <p data-filter-label></p>
      <a class="filter-clear" href="/posts/" data-filter-clear>필터 해제</a>
    </div>
    <ul class="card-grid" data-post-grid>
      ${posts.map(
        (p, i) =>
          html`<li data-category="${esc(p.category)}" data-sub="${esc(p.subcategory)}" data-tags="|${esc(p.tags.join('|'))}|" data-text="${esc(
            [p.title, p.description, p.category, p.subcategory, ...p.tags].join(' ').toLowerCase(),
          )}">${postCard(p, { level: 2, eager: i < 6 })}</li>`,
      )}
    </ul>
    <nav class="pagination" aria-label="글 목록 페이지" data-pagination hidden></nav>
    <p class="empty-state" data-filter-empty${posts.length ? ' hidden' : ''}>조건에 맞는 글이 없습니다.</p>
  </div>
</section>

${
  tags.length
    ? html`<section class="section" aria-labelledby="tags-title">
  <div class="container">
    ${headline('태그', '', { id: 'tags-title' })}
    <ul class="tag-cloud">
      ${tags.map((t) => html`<li><a class="tag" href="${tagUrl(t.name)}" data-filter-tag="${esc(t.name)}">#${esc(t.name)}<span>${t.count}</span></a></li>`)}
    </ul>
  </div>
</section>`
    : ''
}`;
}
