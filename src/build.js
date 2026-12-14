// 정적 사이트 빌드: content/ + static/ → dist/
//   node src/build.js            배포용 빌드 (draft 제외)
//   node src/build.js --drafts   draft 포함
//   node src/build.js --dev      개발 서버용 (draft 포함 + 라이브 리로드)

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { createMarkdown } from './lib/markdown.js';
import { collectCategories, collectTags, loadPosts, loadYaml, relatedPosts } from './lib/content.js';
import { layout } from './templates/layout.js';
import { homePage } from './templates/home.js';
import { archivePage } from './templates/archive.js';
import { postLocalNav, postPage } from './templates/post.js';
import { aboutPage } from './templates/about.js';
import { notFoundPage, robots, rssFeed, searchIndex, sitemap } from './templates/extra.js';
import { categoryUrl } from './templates/components.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(ROOT, 'dist');
process.chdir(ROOT);

const dev = process.argv.includes('--dev');
const includeDrafts = dev || process.argv.includes('--drafts');

async function build() {
  const started = performance.now();
  const site = (await import(pathToFileURL(path.join(ROOT, 'site.config.js')).href)).default;
  site.url = site.url.replace(/\/+$/, '');

  const profile = loadYaml(path.join(ROOT, 'content', 'profile.yml'));
  const md = createMarkdown(site);
  const posts = loadPosts({ dir: path.join(ROOT, 'content', 'posts'), md, site, includeDrafts });
  const categories = collectCategories(posts, site);
  // 상단 메뉴와 /posts/ 필터에는 site.config.js 의 카테고리·하위 카테고리를 글이 없어도 모두 보여줍니다.
  const allCategories = collectCategories(posts, site, { includeEmpty: true });
  const tags = collectTags(posts);

  // 1) 출력 폴더 초기화 + 정적 파일 복사
  fs.rmSync(DIST, { recursive: true, force: true });
  fs.cpSync(path.join(ROOT, 'static'), DIST, { recursive: true });

  // 2) 폴더형 글(content/posts/<slug>/index.md)의 이미지 등 첨부 파일 복사
  //    (Windows 에서는 filter 에 \\?\ 접두어가 붙은 경로가 넘어오므로 정규화해서 비교)
  const normalize = (p) => path.resolve(p.replace(/^\\\\\?\\/, ''));
  for (const p of posts) {
    if (!p.assetDir) continue;
    const skip = normalize(path.join(p.assetDir, 'index.md'));
    fs.cpSync(p.assetDir, path.join(DIST, 'posts', p.slug), { recursive: true, filter: (src) => normalize(src) !== skip });
  }

  // 3) CSS/JS 캐시 무효화를 위한 내용 해시
  const versioned = (rel) => {
    const hash = crypto.createHash('sha1').update(fs.readFileSync(path.join(DIST, rel))).digest('hex').slice(0, 10);
    return `/${rel}?v=${hash}`;
  };

  const ctx = {
    site,
    dev,
    year: new Date().getFullYear(),
    categories,
    allCategories,
    recent: posts.slice(0, 5),
    assets: { css: versioned('assets/css/main.css'), js: versioned('assets/js/main.js') },
    githubUrl: site.author.github ? `https://github.com/${site.author.github}` : '',
    giscus:
      site.giscus?.repo && site.giscus.repoId && site.giscus.category && site.giscus.categoryId
        ? { repo: site.giscus.repo, repoId: site.giscus.repoId, category: site.giscus.category, categoryId: site.giscus.categoryId }
        : null,
  };

  let pages = 0;
  const write = (rel, content) => {
    const file = path.join(DIST, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
    if (rel.endsWith('.html')) pages++;
  };

  const authorName = profile.name || site.author.name;

  // 4) 페이지
  write(
    'index.html',
    layout(ctx, {
      path: '/',
      htmlClass: 'page-home',
      content: homePage(ctx, { posts, categories, profile }),
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'WebSite',
        name: site.title,
        url: `${site.url}/`,
        description: site.description,
        author: { '@type': 'Person', name: authorName },
      },
    }),
  );

  write(
    'posts/index.html',
    layout(ctx, {
      title: '모든 글',
      description: `${site.title}의 모든 글 — ${categories.map((c) => c.name).join(', ')}`,
      path: '/posts/',
      htmlClass: 'page-archive',
      breadcrumbs: [{ label: '모든 글' }],
      content: archivePage(ctx, { posts, categories: allCategories, tags }),
    }),
  );

  for (const post of posts) {
    write(
      `posts/${post.slug}/index.html`,
      layout(ctx, {
        title: post.title,
        description: post.description,
        path: post.url,
        type: 'article',
        image: post.thumbnail,
        published: post.iso,
        modified: post.updatedIso,
        tags: post.tags,
        htmlClass: 'page-post',
        localnav: postLocalNav(post),
        breadcrumbs: [
          { label: '모든 글', href: '/posts/' },
          { label: post.category, href: categoryUrl(post.category) },
          ...(post.subcategory ? [{ label: post.subcategory, href: categoryUrl(post.category, post.subcategory) }] : []),
          { label: post.title },
        ],
        content: postPage(ctx, { post, related: relatedPosts(post, posts), profile }),
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          description: post.description,
          datePublished: post.iso,
          dateModified: post.updatedIso || post.iso,
          author: { '@type': 'Person', name: authorName, url: `${site.url}/about/` },
          mainEntityOfPage: site.url + post.url,
          ...(post.thumbnail ? { image: post.thumbnail.startsWith('http') ? post.thumbnail : site.url + post.thumbnail } : {}),
          keywords: post.tags.join(', '),
        },
      }),
    );
  }

  write(
    'about/index.html',
    layout(ctx, {
      title: '소개',
      description: profile.intro || `${authorName} 소개`,
      path: '/about/',
      htmlClass: 'page-about',
      breadcrumbs: [{ label: '소개' }],
      content: aboutPage(ctx, { profile, posts, categories }),
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'ProfilePage',
        mainEntity: { '@type': 'Person', name: authorName, jobTitle: profile.role || undefined, url: `${site.url}/about/` },
      },
    }),
  );

  write('404.html', layout(ctx, { title: '페이지를 찾을 수 없습니다', path: '/404.html', noindex: true, htmlClass: 'page-404', content: notFoundPage() }));

  // 5) 기계용 파일
  write('feed.xml', rssFeed(site, posts));
  write('sitemap.xml', sitemap(site, posts));
  write('robots.txt', robots(site));
  write('search.json', searchIndex(posts));
  write('.nojekyll', '');

  const ms = Math.round(performance.now() - started);
  const drafts = posts.filter((p) => p.draft).length;
  console.log(`✓ 빌드 완료 — 글 ${posts.length}편${drafts ? ` (초안 ${drafts}편 포함)` : ''}, HTML ${pages}개 · ${ms}ms`);
}

build().catch((err) => {
  console.error(`✗ 빌드 실패: ${err.message}`);
  if (process.env.DEBUG) console.error(err);
  process.exit(1);
});
