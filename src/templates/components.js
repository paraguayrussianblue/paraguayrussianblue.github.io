// 여러 페이지에서 함께 쓰는 조각들

import { esc, html } from '../lib/utils.js';

export const categoryUrl = (name, sub = '') =>
  `/posts/?category=${encodeURIComponent(name)}${sub ? `&sub=${encodeURIComponent(sub)}` : ''}`;
export const tagUrl = (name) => `/posts/?tag=${encodeURIComponent(name)}`;

/** 앱 아이콘 모양의 카테고리 아이콘 */
export const appIcon = (icon, cls = '') => html`<span class="app-icon${cls ? ` ${cls}` : ''}" aria-hidden="true">${esc(icon)}</span>`;

/** 썸네일 이미지 커버 */
export const cover = (post, { eager = false } = {}) =>
  html`<div class="cover"><img src="${esc(post.thumbnail)}" alt="" ${eager ? '' : 'loading="lazy" '}decoding="async"></div>`;

/** 글 카드 (그리드/선반 공용). 썸네일이 없으면 커버 없이 글자만 있는 카드가 되고, 요약을 더 길게 보여 줍니다.
 *  reasons: 카드 아래에 '공통'으로 붙일 항목 (관련 글에서 겹치는 카테고리/태그) */
export function postCard(post, { level = 3, eager = false, reasons = [] } = {}) {
  return html`<a class="card c-${post.color}${post.thumbnail ? '' : ' card--text'}" href="${post.url}">
  ${post.thumbnail ? html`<div class="card-media">${cover(post, { eager })}</div>` : ''}
  <div class="card-body">
    <p class="card-eyebrow">${esc(post.categoryLabel)}</p>
    <h${level} class="card-title">${esc(post.title)}</h${level}>
    <p class="card-desc">${esc(post.description)}</p>
    <p class="card-meta"><time datetime="${post.iso}">${post.dateText}</time></p>
    ${
      reasons.length
        ? html`<p class="card-reasons"><span class="card-reasons-label">공통</span>${reasons.map((r) => html`<span class="card-reason">${esc(r)}</span>`)}</p>`
        : ''
    }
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
