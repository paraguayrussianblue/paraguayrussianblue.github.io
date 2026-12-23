// Markdown → HTML 렌더러 (markdown-it + highlight.js)
// - 제목 앵커/목차 수집, 코드 블록(언어 라벨, 제목, 복사 버튼), 콜아웃(> [!NOTE]),
//   단독 이미지를 <figure> 로, 표 가로 스크롤, 외부 링크 새 탭

import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';
import { esc, slugify } from './utils.js';

const CALLOUTS = {
  note: { label: '참고', icon: '<circle cx="10" cy="10" r="7.75"/><path d="M10 9v5M10 6.25v.01"/>' },
  tip: {
    label: '팁',
    icon: '<path d="M7.75 15h4.5M8.25 17.5h3.5M10 2.5a5.5 5.5 0 0 0-3.25 9.94c.47.35.75.9.75 1.48V13h5v-.08c0-.58.28-1.13.75-1.48A5.5 5.5 0 0 0 10 2.5Z"/>',
  },
  important: { label: '중요', icon: '<rect x="2.75" y="2.75" width="14.5" height="14.5" rx="4"/><path d="M10 6v5M10 13.75v.01"/>' },
  warning: { label: '주의', icon: '<path d="M10 3 2.5 16.5h15L10 3Z"/><path d="M10 8.25v4M10 14.5v.01"/>' },
  caution: { label: '경고', icon: '<path d="M7 2.5h6L17.5 7v6L13 17.5H7L2.5 13V7Z"/><path d="M10 6.5v4.5M10 13.75v.01"/>' },
};

const LANG_LABELS = {
  html: 'HTML', xml: 'XML', svg: 'SVG', sh: 'Shell', shell: 'Shell', bash: 'Bash', zsh: 'Shell', console: 'Terminal',
  text: 'Text', txt: 'Text', plaintext: 'Text', js: 'JavaScript', jsx: 'JSX', ts: 'TypeScript', tsx: 'TSX',
  kt: 'Kotlin', yml: 'YAML', dockerfile: 'Dockerfile', http: 'HTTP', json: 'JSON', sql: 'SQL', diff: 'Diff',
  md: 'Markdown', py: 'Python', rb: 'Ruby', cs: 'C#', cpp: 'C++', gradle: 'Gradle', groovy: 'Groovy',
};

const callIcon = (name) =>
  `<svg class="callout-icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CALLOUTS[name].icon}</svg>`;

/** 펜스 info 문자열의 key="value" 속성 (예: ```java title="Main.java") */
function parseInfoAttrs(text) {
  const attrs = {};
  for (const m of text.matchAll(/(\w+)=(?:"([^"]*)"|'([^']*)'|(\S+))/g)) attrs[m[1]] = m[2] ?? m[3] ?? m[4];
  return attrs;
}

export function createMarkdown(site) {
  const md = new MarkdownIt({ html: true, linkify: true, typographer: false });
  const siteUrl = site.url.replace(/\/$/, '');

  // ── 콜아웃: > [!NOTE] / [!TIP] / [!IMPORTANT] / [!WARNING] / [!CAUTION] (+ 선택 제목)
  md.core.ruler.after('block', 'callouts', (state) => {
    const tokens = state.tokens;
    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== 'blockquote_open') continue;
      const inline = tokens[i + 2];
      if (tokens[i + 1]?.type !== 'paragraph_open' || inline?.type !== 'inline') continue;
      const m = inline.content.match(/^\[!(note|tip|important|warning|caution)\][ \t]*([^\n]*)(?:\n|$)/i);
      if (!m) continue;
      const meta = { callout: m[1].toLowerCase(), title: m[2].trim() };
      inline.content = inline.content.slice(m[0].length);
      if (!inline.content.trim()) tokens[i + 1].hidden = tokens[i + 3].hidden = true;
      tokens[i].meta = meta;
      for (let j = i + 1, depth = 1; j < tokens.length; j++) {
        if (tokens[j].type === 'blockquote_open') depth++;
        if (tokens[j].type === 'blockquote_close' && --depth === 0) {
          tokens[j].meta = meta;
          break;
        }
      }
    }
  });

  md.renderer.rules.blockquote_open = (tokens, idx, opts, env, self) => {
    const meta = tokens[idx].meta;
    if (!meta?.callout) return self.renderToken(tokens, idx, opts);
    const title = meta.title || CALLOUTS[meta.callout].label;
    return `<aside class="callout callout-${meta.callout}">\n<p class="callout-title">${callIcon(meta.callout)}<span>${md.renderInline(title, env)}</span></p>\n`;
  };
  md.renderer.rules.blockquote_close = (tokens, idx, opts, env, self) =>
    tokens[idx].meta?.callout ? '</aside>\n' : self.renderToken(tokens, idx, opts);

  // ── 이미지 하나만 있는 문단은 <figure> 로 (title 속성 → 캡션)
  md.core.ruler.push('figures', (state) => {
    const t = state.tokens;
    for (let i = 1; i < t.length - 1; i++) {
      if (t[i].type !== 'inline' || t[i - 1].type !== 'paragraph_open' || !t[i].children) continue;
      const kids = t[i].children.filter((c) => !(c.type === 'text' && !c.content.trim()) && c.type !== 'softbreak');
      if (kids.length === 1 && kids[0].type === 'image') {
        t[i - 1].hidden = t[i + 1].hidden = true;
        kids[0].meta = { ...(kids[0].meta || {}), figure: true };
      }
    }
  });

  md.renderer.rules.image = (tokens, idx, opts, env, self) => {
    const token = tokens[idx];
    // ![설명|480](src) 처럼 대체 텍스트 끝에 |숫자 를 붙이면 그 너비(px)로 표시 (화면이 좁으면 자동으로 줄어듦)
    const [, alt, width] = self.renderInlineAsText(token.children || [], opts, env).match(/^([\s\S]*?)(?:\s*\|\s*(\d+))?$/);
    const src = token.attrGet('src') || '';
    const title = token.attrGet('title');
    const size = width ? ` style="width:${width}px"` : '';
    if (token.meta?.figure) {
      const img = `<img src="${esc(src)}" alt="${esc(alt)}"${size} loading="lazy" decoding="async">`;
      return `<figure class="figure">${img}${title ? `<figcaption>${esc(title)}</figcaption>` : ''}</figure>\n`;
    }
    return `<img src="${esc(src)}" alt="${esc(alt)}"${size}${title ? ` title="${esc(title)}"` : ''} loading="lazy" decoding="async">`;
  };

  // ── 제목: id 부여 + 앵커 + 목차 수집 (h2, h3)
  md.renderer.rules.heading_open = (tokens, idx, opts, env, self) => {
    const token = tokens[idx];
    const inline = tokens[idx + 1];
    const text = (inline.children || [])
      .filter((c) => c.type === 'text' || c.type === 'code_inline')
      .map((c) => c.content)
      .join('')
      .trim();
    env.slugs ??= new Map();
    const base = token.attrGet('id') || slugify(text);
    const n = env.slugs.get(base) || 0;
    env.slugs.set(base, n + 1);
    const id = n ? `${base}-${n}` : base;
    token.attrSet('id', id);
    const level = Number(token.tag.slice(1));
    if (level === 2 || level === 3) (env.toc ??= []).push({ level, id, text });
    return self.renderToken(tokens, idx, opts);
  };
  md.renderer.rules.heading_close = (tokens, idx, opts, env, self) => {
    const id = tokens[idx - 2].attrGet('id');
    return `<a class="heading-anchor" href="#${esc(id)}" aria-label="이 섹션으로 연결되는 링크">#</a>${self.renderToken(tokens, idx, opts)}`;
  };

  // ── 코드 블록
  md.renderer.rules.fence = (tokens, idx) => {
    const token = tokens[idx];
    const info = token.info ? md.utils.unescapeAll(token.info).trim() : '';
    const [rawLang = '', ...rest] = info.split(/\s+/);
    const lang = rawLang.toLowerCase();
    const attrs = parseInfoAttrs(rest.join(' '));
    const language = lang && hljs.getLanguage(lang);
    const code = language
      ? hljs.highlight(token.content, { language: lang, ignoreIllegals: true }).value
      : esc(token.content);
    const label = attrs.title || LANG_LABELS[lang] || language?.name || rawLang;
    return (
      `<div class="codeblock"${lang ? ` data-lang="${esc(lang)}"` : ''}>` +
      `<div class="codeblock-header"><span class="codeblock-title">${esc(label)}</span>` +
      `<button type="button" class="codeblock-copy" data-copy-code>복사</button></div>` +
      `<pre class="codeblock-pre"><code class="hljs${lang ? ` language-${esc(lang)}` : ''}">${code}</code></pre></div>\n`
    );
  };

  // ── 표는 가로 스크롤 래퍼로
  md.renderer.rules.table_open = () => '<div class="table-wrap"><table>\n';
  md.renderer.rules.table_close = () => '</table></div>\n';

  // ── 외부 링크는 새 탭
  md.renderer.rules.link_open = (tokens, idx, opts, env, self) => {
    const href = tokens[idx].attrGet('href') || '';
    if (/^https?:\/\//i.test(href) && !href.startsWith(siteUrl)) {
      tokens[idx].attrSet('target', '_blank');
      tokens[idx].attrSet('rel', 'noopener noreferrer');
    }
    return self.renderToken(tokens, idx, opts);
  };

  return {
    render(source) {
      const env = {};
      const htmlOut = md.render(source, env);
      return { html: htmlOut, toc: env.toc || [] };
    },
  };
}
