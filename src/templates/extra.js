// 404 페이지와 기계용 파일들 (RSS, sitemap, robots, 검색 인덱스)

import { absolutizeUrls, esc, html, rfc822, truncate } from '../lib/utils.js';

export function notFoundPage() {
  return html`<section class="notfound">
  <div class="container">
    <p class="notfound-code reveal" aria-hidden="true">404</p>
    <h1 class="notfound-title reveal" style="--delay:.08s">페이지를 찾을 수 없습니다.</h1>
    <p class="notfound-text reveal" style="--delay:.16s">주소가 바뀌었거나 삭제된 글일 수 있습니다. 검색으로 찾아보세요.</p>
    <div class="cta-row reveal" style="--delay:.24s">
      <button type="button" class="button" data-search-open>블로그 검색</button>
      <a class="button button-secondary" href="/">홈으로</a>
    </div>
  </div>
</section>`;
}

const cdata = (s) => `<![CDATA[${String(s).replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;

export function rssFeed(site, posts) {
  const items = posts.slice(0, 30).map((p) => {
    const link = site.url + p.url;
    return `    <item>
      <title>${esc(p.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${rfc822(p.date, site.timezone)}</pubDate>
      <category>${esc(p.categoryLabel)}</category>
      <description>${esc(p.description)}</description>
      <content:encoded>${cdata(absolutizeUrls(p.html, link, site.url))}</content:encoded>
    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${esc(site.title)}</title>
    <link>${site.url}/</link>
    <description>${esc(site.description)}</description>
    <language>ko</language>
    <atom:link href="${site.url}/feed.xml" rel="self" type="application/rss+xml"/>
    ${posts[0] ? `<lastBuildDate>${rfc822(posts[0].updated || posts[0].date, site.timezone)}</lastBuildDate>` : ''}
${items.join('\n')}
  </channel>
</rss>
`;
}

export function sitemap(site, posts) {
  const urls = [
    { loc: '/', lastmod: posts[0]?.iso },
    { loc: '/posts/', lastmod: posts[0]?.iso },
    { loc: '/about/' },
    ...posts.map((p) => ({ loc: p.url, lastmod: p.updatedIso || p.iso })),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${site.url}${encodeURI(u.loc)}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
}

export const robots = (site) => `User-agent: *\nAllow: /\n\nSitemap: ${site.url}/sitemap.xml\n`;

/** 클라이언트 검색용 인덱스 (짧은 키로 용량 절약) */
export function searchIndex(posts) {
  return JSON.stringify(
    posts.map((p) => ({
      t: p.title,
      u: p.url,
      d: p.description,
      c: p.categoryLabel,
      g: p.tags,
      dt: p.dateText,
      x: truncate(p.text, 6000),
    })),
  );
}
