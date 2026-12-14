// 콘텐츠 로딩: content/posts 의 Markdown 글과 content/profile.yml

import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';
import { parseDate, formatDate, formatDateShort, isoDate, stripHtml, truncate, colorFor, initialOf } from './utils.js';

/** --- 로 감싼 YAML front matter 와 본문을 분리합니다. */
export function parseFrontMatter(raw, file = '') {
  const text = raw.replace(/^﻿/, '');
  if (!/^---[ \t]*\r?\n/.test(text)) return { data: {}, body: text };
  const rest = text.slice(text.indexOf('\n') + 1);
  const close = rest.match(/^---[ \t]*$/m);
  if (!close) throw new Error(`${file}: front matter 를 닫는 '---' 가 없습니다.`);
  let data;
  try {
    data = yaml.load(rest.slice(0, close.index), { schema: yaml.CORE_SCHEMA }) || {};
  } catch (err) {
    throw new Error(`${file}: front matter YAML 오류 — 콜론(:)이나 #이 들어간 값은 "큰따옴표"로 감싸세요.\n  ${err.message.split('\n')[0]}`);
  }
  const body = rest.slice(close.index + close[0].length).replace(/^\r?\n/, '');
  return { data, body };
}

export function loadYaml(file) {
  if (!fs.existsSync(file)) return {};
  return yaml.load(fs.readFileSync(file, 'utf8'), { schema: yaml.CORE_SCHEMA }) || {};
}

const toList = (v) =>
  (Array.isArray(v) ? v : typeof v === 'string' ? v.split(',') : [])
    .map((s) => String(s).trim())
    .filter(Boolean);

/** front matter 의 이미지 경로를 사이트 기준 URL 로 */
function resolveAsset(src, postUrl) {
  if (!src) return null;
  if (/^(?:https?:)?\/\//.test(src) || src.startsWith('/')) return src;
  return postUrl + src.replace(/^\.\//, '');
}

/** 한국어 기준 분당 약 500자 + 코드는 줄 단위로 가산 */
function readingMinutes(htmlText) {
  const codeLines = (htmlText.match(/<pre[\s\S]*?<\/pre>/g) || []).join('').split('\n').length;
  const prose = stripHtml(htmlText.replace(/<pre[\s\S]*?<\/pre>/g, ''));
  const chars = prose.replace(/\s/g, '').length;
  return Math.max(1, Math.round(chars / 500 + codeLines / 40));
}

export function loadPosts({ dir, md, site, includeDrafts = false }) {
  if (!fs.existsSync(dir)) return [];
  const posts = [];
  const seen = new Map();

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('_') || entry.name.startsWith('.')) continue;
    let file;
    let assetDir = null;
    let base;
    if (entry.isFile() && entry.name.endsWith('.md')) {
      file = path.join(dir, entry.name);
      base = entry.name.slice(0, -3);
    } else if (entry.isDirectory() && fs.existsSync(path.join(dir, entry.name, 'index.md'))) {
      file = path.join(dir, entry.name, 'index.md');
      assetDir = path.join(dir, entry.name);
      base = entry.name;
    } else continue;

    const rel = path.relative(process.cwd(), file);
    const { data, body } = parseFrontMatter(fs.readFileSync(file, 'utf8'), rel);
    if (data.draft && !includeDrafts) continue;
    if (!data.title) throw new Error(`${rel}: front matter 에 title 이 필요합니다.`);

    const named = base.match(/^(\d{4}-\d{2}-\d{2})-(.+)$/);
    const slug = String(data.slug || (named ? named[2] : base)).trim();
    if (!/^[\p{L}\p{N}._-]+$/u.test(slug)) throw new Error(`${rel}: slug 에는 문자, 숫자, -, _ 만 쓸 수 있습니다 → "${slug}"`);
    if (seen.has(slug)) throw new Error(`slug 가 겹칩니다: "${slug}" (${seen.get(slug)}, ${rel})`);
    seen.set(slug, rel);

    const dateValue = data.date ?? named?.[1];
    if (!dateValue) throw new Error(`${rel}: date 가 없습니다. (front matter 또는 파일명 YYYY-MM-DD-slug.md)`);
    const date = parseDate(dateValue, rel);
    const updated = data.updated ? parseDate(data.updated, rel) : null;

    const url = `/posts/${slug}/`;
    const { html, toc } = md.render(body);
    const text = stripHtml(html.replace(/<a class="heading-anchor"[^>]*>#<\/a>/g, ''));
    const category = String(data.category || site.defaultCategory || '기타').trim();
    const catConf = site.categories?.[category] || {};
    const subcategory = data.subcategory ? String(data.subcategory).trim() : '';
    if (subcategory && Array.isArray(catConf.subcategories) && !catConf.subcategories.includes(subcategory)) {
      console.warn(`! ${rel}: "${category}" 에 없는 하위 카테고리입니다 → "${subcategory}" (site.config.js 의 subcategories 확인)`);
    }

    posts.push({
      slug,
      url,
      file: rel,
      assetDir,
      title: String(data.title),
      description: data.description ? String(data.description) : truncate(text, 140),
      hasDescription: Boolean(data.description),
      date,
      dateText: formatDate(date),
      dateShort: formatDateShort(date),
      iso: isoDate(date, site.timezone),
      updated,
      updatedText: updated ? formatDate(updated) : null,
      updatedIso: updated ? isoDate(updated, site.timezone) : null,
      category,
      subcategory,
      categoryLabel: subcategory ? `${category} · ${subcategory}` : category,
      color: catConf.color || colorFor(category),
      icon: catConf.icon || initialOf(category),
      tags: toList(data.tags),
      thumbnail: resolveAsset(data.thumbnail, url),
      showCover: data.cover !== false,
      featured: Boolean(data.featured),
      draft: Boolean(data.draft),
      html,
      toc,
      text,
      minutes: readingMinutes(html),
    });
  }

  posts.sort((a, b) => b.date - a.date || a.slug.localeCompare(b.slug));
  posts.forEach((p, i) => {
    p.newer = posts[i - 1] || null;
    p.older = posts[i + 1] || null;
  });
  return posts;
}

/**
 * 카테고리 목록 (site.config.js 에 적은 순서, 그 밖에는 글 수 많은 순).
 * 기본은 글이 있는 카테고리·하위 카테고리만 포함하고, includeEmpty 를 켜면
 * site.config.js 에 적힌 것은 글이 없어도 (count 0) 포함합니다.
 */
export function collectCategories(posts, site, { includeEmpty = false } = {}) {
  const configured = Object.keys(site.categories || {});
  const map = new Map();
  const ensure = (name) => {
    if (!map.has(name)) {
      const conf = site.categories?.[name] || {};
      const index = configured.indexOf(name);
      map.set(name, {
        name,
        color: conf.color || colorFor(name),
        icon: conf.icon || initialOf(name),
        description: conf.description || '',
        order: conf.order ?? (index >= 0 ? index : 999),
        subOrder: Array.isArray(conf.subcategories) ? conf.subcategories : [],
        posts: [],
      });
    }
    return map.get(name);
  };
  if (includeEmpty) configured.forEach(ensure);
  for (const p of posts) ensure(p.category).posts.push(p);
  return [...map.values()]
    .map(({ subOrder, ...c }) => {
      const subs = new Map(includeEmpty ? subOrder.map((name) => [name, 0]) : []);
      for (const p of c.posts) if (p.subcategory) subs.set(p.subcategory, (subs.get(p.subcategory) || 0) + 1);
      const rank = (name) => (subOrder.includes(name) ? subOrder.indexOf(name) : 999);
      const subcategories = [...subs.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => rank(a.name) - rank(b.name) || b.count - a.count || a.name.localeCompare(b.name));
      return { ...c, count: c.posts.length, latest: c.posts[0], subcategories };
    })
    .sort((a, b) => a.order - b.order || b.count - a.count || a.name.localeCompare(b.name));
}

export function collectTags(posts) {
  const map = new Map();
  for (const p of posts) for (const t of p.tags) map.set(t, (map.get(t) || 0) + 1);
  return [...map.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

/** 같은 카테고리/태그를 기준으로 관련 글 고르기 */
export function relatedPosts(post, posts, limit = 3) {
  return posts
    .filter((p) => p !== post)
    .map((p) => ({ p, score: (p.category === post.category ? 3 : 0) + (post.subcategory && p.subcategory === post.subcategory ? 2 : 0) + p.tags.filter((t) => post.tags.includes(t)).length * 2 }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || b.p.date - a.p.date)
    .slice(0, limit)
    .map((x) => x.p);
}
