// 홈: 히어로 → 대표 글 타일 → 최근 글 선반 → 주제

import { esc, html } from '../lib/utils.js';
import { icons } from './icons.js';
import { appIcon, categoryUrl, cover, gradientLines, headline, postCard } from './components.js';

export function homePage(ctx, { posts, categories, profile }) {
  const { site } = ctx;
  const featured = posts.find((p) => p.featured) || posts[0];
  const shelf = posts.filter((p) => p !== featured).slice(0, site.homeShelfCount || 10);
  const name = profile.name || site.author.name;

  // 오른쪽 터미널 카드: 소개 · 주제 폴더 · 최근 글 로그
  const prompt = (cmd) => html`<p class="term-line"><span class="term-prompt">~ $</span> ${cmd}</p>`;
  const terminal = html`<div class="hero-term reveal" style="--delay:.2s">
    <div class="term-bar" aria-hidden="true"><span></span><span></span><span></span><p>kihyun.log — zsh</p></div>
    <div class="term-body">
      ${prompt('whoami')}
      <p class="term-out">${esc(name)}${profile.role ? html` <span class="term-dim">· ${esc(profile.role)}</span>` : ''}</p>
      ${
        categories.length
          ? html`${prompt('ls topics/')}
      <p class="term-out term-dirs">${categories.map(
        (c) => html`<a class="term-dir c-${c.color}" href="${categoryUrl(c.name)}">${esc(c.name)}/</a>`,
      )}</p>`
          : ''
      }
      ${
        posts.length
          ? html`${prompt(`tail -n ${Math.min(3, posts.length)} posts.log`)}
      <ul class="term-log">${posts.slice(0, 3).map(
        (p) => html`<li><a href="${p.url}"><time datetime="${p.iso}">${p.iso.slice(0, 10)}</time><span>${esc(p.title)}</span></a></li>`,
      )}</ul>`
          : ''
      }
      <p class="term-line"><span class="term-prompt">~ $</span> <span class="term-cursor" aria-hidden="true"></span></p>
    </div>
  </div>`;

  const hero = html`<section class="hero">
  <div class="container hero-grid">
    <div class="hero-copy">
      ${site.hero.eyebrow ? html`<p class="hero-eyebrow reveal">${esc(site.hero.eyebrow)}</p>` : ''}
      <h1 class="hero-title reveal" style="--delay:.08s">${gradientLines(site.hero.title)}</h1>
      <p class="hero-subtitle reveal" style="--delay:.16s">${esc(site.hero.subtitle)}</p>
      <div class="cta-row reveal" style="--delay:.24s">
        <a class="button" href="/posts/">글 읽으러 가기</a>
        <a class="button button-secondary" href="/about/">소개 보기</a>
      </div>
      ${
        posts.length
          ? html`<p class="hero-stats reveal" style="--delay:.32s">글 ${posts.length}편<span aria-hidden="true">·</span>주제 ${categories.length}개<span aria-hidden="true">·</span>최근 업데이트 ${posts[0].dateText}</p>`
          : ''
      }
    </div>
    ${terminal}
  </div>
</section>`;

  if (!featured) {
    return html`${hero}<section class="section section-alt"><div class="container empty-state"><p>아직 작성된 글이 없습니다. <code>npm run new -- my-first-post</code> 로 첫 글을 만들어 보세요.</p></div></section>`;
  }

  const featuredTile = html`<section class="tile tile-dark tile-featured c-${featured.color}" aria-labelledby="featured-title">
  <div class="tile-content reveal">
    <p class="tile-eyebrow">${featured.featured ? '추천 글' : '최신 글'}<span aria-hidden="true"> · </span>${esc(featured.category)}</p>
    <h2 class="tile-title" id="featured-title"><a href="${featured.url}">${esc(featured.title)}</a></h2>
    <p class="tile-subtitle">${esc(featured.description)}</p>
    <div class="cta-row">
      <a class="button" href="${featured.url}">읽어보기</a>
      <a class="button button-secondary" href="${categoryUrl(featured.category)}">${esc(featured.category)} 글 더 보기</a>
    </div>
  </div>
  <a class="tile-media reveal" style="--delay:.12s" href="${featured.url}" tabindex="-1" aria-hidden="true">${cover(featured, { size: 'lg', eager: true })}</a>
</section>`;

  const shelfSection = shelf.length
    ? html`<section class="section section-alt" aria-labelledby="shelf-title">
  <div class="container reveal">${headline('최근 글', '', { id: 'shelf-title' })}</div>
  <div class="shelf" data-shelf>
    <ul class="shelf-track" data-shelf-track>
      ${shelf.map((p) => html`<li class="shelf-item">${postCard(p)}</li>`)}
      <li class="shelf-item shelf-item--more"><a class="card card-more" href="/posts/"><span class="card-more-icon">${icons.arrowRight({ size: 22 })}</span><span>모든 글 보기</span></a></li>
    </ul>
    <div class="container shelf-paddles">
      <button type="button" class="paddle" data-shelf-prev aria-label="이전 글들" disabled>${icons.chevronLeft({ size: 18, stroke: 2 })}</button>
      <button type="button" class="paddle" data-shelf-next aria-label="다음 글들">${icons.chevronRight({ size: 18, stroke: 2 })}</button>
    </div>
  </div>
</section>`
    : '';

  const topics = categories.length
    ? html`<section class="section" aria-labelledby="topics-title">
  <div class="container">
    <div class="reveal">${headline('주제별로 둘러보기', '', { id: 'topics-title' })}</div>
    <ul class="topic-grid">
      ${categories.map(
        (c, i) => html`<li class="reveal" style="--delay:${(i % 4) * 0.06}s"><a class="topic c-${c.color}" href="${categoryUrl(c.name)}">
        ${appIcon(c.icon)}
        <span class="topic-name">${esc(c.name)}</span>
        <span class="topic-count">${c.description ? `${esc(c.description)} · ` : ''}글 ${c.count}편</span>
        <span class="topic-latest">최근 · ${esc(c.latest.title)}</span>
      </a></li>`,
      )}
    </ul>
  </div>
</section>`
    : '';

  return html`${hero}
${featuredTile}
${shelfSection}
${topics}`;
}
