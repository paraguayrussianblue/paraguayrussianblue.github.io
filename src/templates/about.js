// /about/ : content/profile.yml 로 만드는 소개 페이지 (면접용 한 장짜리 프로필)

import { esc, html, initialOf } from '../lib/utils.js';
import { appIcon, headline, postCard } from './components.js';
import { icons } from './icons.js';

const ext = (url) => (/^https?:\/\//.test(url) ? ' target="_blank" rel="noopener noreferrer"' : '');
const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);
// YAML 에서 "예: 설명" 처럼 따옴표 없이 콜론을 쓰면 객체가 되므로 다시 문장으로 복원
const text = (v) =>
  v && typeof v === 'object' && !Array.isArray(v)
    ? Object.entries(v).map(([k, val]) => (val == null ? k : `${k}: ${val}`)).join(', ')
    : String(v ?? '');
const texts = (v) => list(v).map(text);

export function aboutPage(ctx, { profile, posts, categories }) {
  const { site } = ctx;
  const name = profile.name || site.author.name;
  // profile.yml 에 없으면 site.config.js 의 author 값을 씁니다.
  const links = {
    ...profile.links,
    email: profile.links?.email || site.author.email || '',
    github: profile.links?.github || (site.author.github ? `https://github.com/${site.author.github}` : ''),
    linkedin: profile.links?.linkedin || site.author.linkedin || '',
  };
  const fill = (v) =>
    String(v ?? '')
      .replace('{posts}', posts.length)
      .replace('{categories}', categories.length);

  const contactButtons = [
    links.email && { label: '이메일 보내기', href: `mailto:${links.email}`, primary: true },
    links.resume && { label: '이력서 보기', href: links.resume },
    links.github && { label: 'GitHub', href: links.github },
    links.linkedin && { label: 'LinkedIn', href: links.linkedin },
  ].filter(Boolean);
  if (contactButtons.length && !contactButtons.some((b) => b.primary)) contactButtons[0].primary = true;
  const buttons = contactButtons.map(
    (b) => html`<a class="button${b.primary ? '' : ' button-secondary'}" href="${esc(b.href)}"${ext(b.href)}>${esc(b.label)}</a>`,
  );

  const avatar = profile.avatar
    ? html`<img class="about-avatar" src="${esc(profile.avatar)}" alt="${esc(name)} 프로필 사진">`
    : appIcon(profile.monogram || initialOf(name), 'app-icon--xl c-indigo');

  // 상단 프로필 카드: GitHub · 이메일 · LinkedIn · 학력
  const shortUrl = (url) => String(url).replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
  const linkRow = (icon, label, href, shown) =>
    html`<div class="profile-row">
      <dt>${icon({ size: 20 })}<span>${label}</span></dt>
      <dd><a href="${esc(href)}"${ext(href)}>${esc(shown)}</a></dd>
    </div>`;
  const schools = list(profile.education);
  const rows = [
    links.github && linkRow(icons.github, 'GitHub', links.github, shortUrl(links.github)),
    links.email && linkRow(icons.mail, '이메일', `mailto:${links.email}`, links.email),
    links.linkedin && linkRow(icons.linkedin, 'LinkedIn', links.linkedin, shortUrl(links.linkedin)),
    schools.length &&
      html`<div class="profile-row">
      <dt>${icons.graduation({ size: 20 })}<span>학력</span></dt>
      <dd><ul class="profile-career">${schools.map(
        (e) => html`<li>
          <span class="profile-career-title">${esc(text(e.title || ''))}${e.role ? html` · ${esc(text(e.role))}` : ''}</span>
          ${e.period ? html`<span class="profile-career-period">${esc(text(e.period))}</span>` : ''}
        </li>`,
      )}</ul></dd>
    </div>`,
    links.solvedac && linkRow(icons.solved, 'solved.ac', links.solvedac, shortUrl(links.solvedac)),
  ].filter(Boolean);

  const hero = html`<section class="about-hero">
  <div class="container">
    <div class="about-visual reveal">${avatar}</div>
    <h1 class="about-name reveal" style="--delay:.06s">${esc(name)}</h1>
    ${profile.role ? html`<p class="about-role reveal" style="--delay:.1s">${esc(profile.role)}</p>` : ''}
    ${rows.length ? html`<dl class="profile-card reveal" style="--delay:.16s">${rows}</dl>` : ''}
  </div>
</section>`;

  const highlights = list(profile.highlights).length
    ? (alt) => html`<section class="section${alt}" aria-label="한눈에 보기">
  <div class="container">
    <ul class="highlight-grid">${list(profile.highlights).map(
      (h, i) => html`<li class="highlight reveal" style="--delay:${i * 0.06}s"><span class="highlight-value">${esc(fill(h.value))}</span><span class="highlight-label">${esc(fill(h.label))}</span></li>`,
    )}</ul>
  </div>
</section>`
    : null;

  const skills = list(profile.skills).length
    ? (alt) => html`<section class="section${alt}" aria-labelledby="skills-title">
  <div class="container">
    <div class="reveal">${headline('기술 스택', '', { id: 'skills-title' })}</div>
    <div class="skill-grid">${list(profile.skills).map(
      (s, i) => html`<div class="skill-card reveal" style="--delay:${(i % 3) * 0.06}s">
      <h3>${esc(text(s.group))}</h3>
      <ul class="pill-list">${texts(s.items).map((it) => html`<li class="pill">${esc(it)}</li>`)}</ul>
    </div>`,
    )}</div>
  </div>
</section>`
    : null;

  const timeline = (items) =>
    html`<ol class="timeline">${items.map(
      (e) => html`<li class="timeline-item reveal">
      <p class="timeline-period">${esc(text(e.period || ''))}</p>
      <div class="timeline-main">
        <h3 class="timeline-title">${esc(text(e.title || ''))}</h3>
        ${e.role ? html`<p class="timeline-role">${esc(text(e.role))}</p>` : ''}
        ${e.summary ? html`<p class="timeline-summary">${esc(text(e.summary))}</p>` : ''}
        ${list(e.points).length ? html`<ul class="timeline-points">${texts(e.points).map((pt) => html`<li>${esc(pt)}</li>`)}</ul>` : ''}
        ${list(e.stack).length ? html`<ul class="pill-list">${texts(e.stack).map((it) => html`<li class="pill">${esc(it)}</li>`)}</ul>` : ''}
      </div>
    </li>`,
    )}</ol>`;

  const experience = list(profile.experience).length
    ? (alt) => html`<section class="section${alt}" aria-labelledby="exp-title">
  <div class="container">
    <div class="reveal">${headline('경력', '', { id: 'exp-title' })}</div>
    ${timeline(list(profile.experience))}
  </div>
</section>`
    : null;

  const projects = list(profile.projects).length
    ? (alt) => html`<section class="section${alt}" aria-labelledby="projects-title">
  <div class="container">
    <div class="reveal">${headline('프로젝트', '', { id: 'projects-title' })}</div>
    <div class="project-grid">${list(profile.projects).map(
      (p, i) => html`<article class="project reveal" style="--delay:${(i % 2) * 0.08}s">
      ${p.period ? html`<p class="project-period">${esc(text(p.period))}</p>` : ''}
      <h3 class="project-name">${esc(text(p.name))}</h3>
      ${p.description ? html`<p class="project-desc">${esc(text(p.description))}</p>` : ''}
      ${list(p.points).length ? html`<ul class="timeline-points">${texts(p.points).map((pt) => html`<li>${esc(pt)}</li>`)}</ul>` : ''}
      ${list(p.stack).length ? html`<ul class="pill-list">${texts(p.stack).map((it) => html`<li class="pill">${esc(it)}</li>`)}</ul>` : ''}
      ${list(p.links).length ? html`<p class="project-links">${list(p.links).map((l) => html`<a class="link-chevron" href="${esc(l.url)}"${ext(l.url)}>${esc(l.label)}</a>`)}</p>` : ''}
    </article>`,
    )}</div>
  </div>
</section>`
    : null;

  const education = list(profile.education).length
    ? (alt) => html`<section class="section${alt}" aria-labelledby="edu-title">
  <div class="container">
    <div class="reveal">${headline('학력 · 자격', '', { id: 'edu-title' })}</div>
    ${timeline(list(profile.education))}
  </div>
</section>`
    : null;

  const writing = posts.length
    ? (alt) => html`<section class="section${alt}" aria-labelledby="writing-title">
  <div class="container">
    <div class="reveal">${headline('최근에 쓴 글', '', { id: 'writing-title' })}</div>
    <ul class="card-grid">${posts.slice(0, 3).map((p) => html`<li>${postCard(p)}</li>`)}</ul>
  </div>
</section>`
    : null;

  const contact = buttons.length
    ? html`<section class="section section-contact" aria-labelledby="contact-title">
  <div class="container">
    <div class="contact-card reveal">
      <p class="contact-eyebrow">Contact</p>
      <h2 class="contact-title" id="contact-title">${esc(profile.contactMessage || '채용, 협업, 글에 대한 의견 모두 환영합니다.')}</h2>
      <div class="cta-row">${buttons}</div>
    </div>
  </div>
</section>`
    : '';

  // 흰 배경 / 회색 배경을 번갈아 쓰되, 실제로 있는 섹션만 기준으로 정합니다.
  // (히어로가 흰색이므로 첫 섹션은 회색부터. 상자 색은 CSS 에서 배경과 반대로 맞춥니다.)
  const bands = [highlights, skills, experience, projects, education, writing]
    .filter(Boolean)
    .map((band, i) => band(i % 2 === 0 ? ' section-alt' : ''));

  return html`${hero}
${bands}
${contact}`;
}
