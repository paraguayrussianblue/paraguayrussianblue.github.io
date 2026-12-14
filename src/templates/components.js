// 여러 페이지에서 함께 쓰는 조각들

import { esc, html } from '../lib/utils.js';

export const categoryUrl = (name, sub = '') =>
  `/posts/?category=${encodeURIComponent(name)}${sub ? `&sub=${encodeURIComponent(sub)}` : ''}`;
export const tagUrl = (name) => `/posts/?tag=${encodeURIComponent(name)}`;

/** 앱 아이콘 모양의 카테고리 아이콘 */
export const appIcon = (icon, cls = '') => html`<span class="app-icon${cls ? ` ${cls}` : ''}" aria-hidden="true">${esc(icon)}</span>`;

/** 썸네일이 있으면 이미지, 없으면 카테고리 색으로 만든 커버 */
export function cover(post, { size = 'md', eager = false } = {}) {
  if (post.thumbnail) {
    return html`<div class="cover cover--image"><img src="${esc(post.thumbnail)}" alt="" ${eager ? '' : 'loading="lazy" '}decoding="async"></div>`;
  }
  return html`<div class="cover cover--${size} c-${post.color}">${appIcon(post.icon)}</div>`;
}

/** 글 카드 (그리드/선반 공용) */
export function postCard(post, { level = 3, eager = false } = {}) {
  return html`<a class="card c-${post.color}" href="${post.url}">
  <div class="card-media">${cover(post, { eager })}</div>
  <div class="card-body">
    <p class="card-eyebrow">${esc(post.categoryLabel)}</p>
    <h${level} class="card-title">${esc(post.title)}</h${level}>
    <p class="card-desc">${esc(post.description)}</p>
    <p class="card-meta"><time datetime="${post.iso}">${post.dateText}</time><span aria-hidden="true"> · </span>${post.minutes}분</p>
  </div>
</a>`;
}

/** 애플 스토어 스타일 2톤 헤드라인: "최근 글. 회색 부연 설명" */
export const headline = (main, sub, { tag = 'h2', cls = 'section-headline', id = '' } = {}) =>
  html`<${tag} class="${cls}"${id ? ` id="${id}"` : ''}>${esc(main)}${sub ? html` <span class="text-secondary">${esc(sub)}</span>` : ''}</${tag}>`;

/** 그라디언트가 들어간 여러 줄 제목 (마지막 줄 강조) */
export const gradientLines = (lines) => {
  const list = Array.isArray(lines) ? lines : [lines];
  return list
    .map((line, i) => (i === list.length - 1 ? `<span class="text-gradient">${esc(line)}</span>` : `<span class="line">${esc(line)}</span>`))
    .join('');
};
