// 공통 유틸리티: HTML 이스케이프, 템플릿 태그, 슬러그, 날짜 처리

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** HTML 텍스트/속성에 넣을 값을 이스케이프합니다. */
export const esc = (value = '') => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

const renderValue = (v) => {
  if (Array.isArray(v)) return v.map(renderValue).join('');
  if (v === null || v === undefined || v === false) return '';
  return String(v);
};

/**
 * 템플릿 리터럴 태그. 배열은 이어 붙이고 null/false 는 지웁니다.
 * 이스케이프는 하지 않으므로 사용자 입력은 반드시 esc() 를 거쳐야 합니다.
 */
export const html = (strings, ...values) =>
  strings.reduce((out, s, i) => out + s + (i < values.length ? renderValue(values[i]) : ''), '');

/** 한글을 보존하는 슬러그 생성 (제목 앵커 등에 사용) */
export function slugify(text) {
  return (
    String(text)
      .normalize('NFC')
      .trim()
      .toLowerCase()
      .replace(/<[^>]*>/g, '')
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/[\s_]+/g, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '') || 'section'
  );
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };

/** HTML 태그를 지우고 공백을 정리한 순수 텍스트 */
export function stripHtml(input = '') {
  return String(input)
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e) => ENTITIES[e])
    .replace(/\s+/g, ' ')
    .trim();
}

export function truncate(text, max) {
  const chars = [...text];
  return chars.length > max ? chars.slice(0, max).join('').trimEnd() + '…' : text;
}

export const pad = (n) => String(n).padStart(2, '0');

/**
 * 'YYYY-MM-DD', 'YYYY-MM-DD HH:mm', 'YYYY-MM-DDTHH:mm:ss' 형식을 읽습니다.
 * 값은 "블로그 시간대 기준 벽시계 시각"으로 보고 UTC 필드에 그대로 담습니다.
 */
export function parseDate(value, file = '') {
  if (value instanceof Date) return value;
  const m = String(value).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) throw new Error(`${file}: 날짜 형식을 읽을 수 없습니다 → "${value}" (예: 2026-12-14)`);
  const [, y, mo, d, h = 0, mi = 0, s = 0] = m;
  return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s));
}

/** 2026년 12월 14일 */
export const formatDate = (d) => `${d.getUTCFullYear()}년 ${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`;

/** 2026.12.14 */
export const formatDateShort = (d) => `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}`;

/** ISO 8601 (시간대 포함) — 2026-12-14T00:00:00+09:00 */
export const isoDate = (d, tz = '+09:00') =>
  `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(d.getUTCHours())}:${pad(
    d.getUTCMinutes(),
  )}:${pad(d.getUTCSeconds())}${tz}`;

/** RSS 용 RFC 822 날짜 */
export function rfc822(d, tz = '+09:00') {
  const sign = tz.startsWith('-') ? -1 : 1;
  const [hh, mm] = tz.replace(/^[+-]/, '').split(':').map(Number);
  const offsetMs = sign * ((hh || 0) * 60 + (mm || 0)) * 60_000;
  return new Date(d.getTime() - offsetMs).toUTCString();
}

/** 상대 경로(src/href)를 절대 URL 로 바꿉니다 (RSS 등 외부에서 읽힐 HTML 용). */
export function absolutizeUrls(htmlText, pageUrl, siteUrl) {
  return htmlText.replace(/\s(src|href)="([^"]*)"/g, (all, attr, value) => {
    if (!value || /^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(value)) return all;
    const abs = value.startsWith('/') ? siteUrl + value : new URL(value, pageUrl).href;
    return ` ${attr}="${abs}"`;
  });
}

/** 카테고리 이름 → 색상 키 (설정이 없을 때 해시로 고르기) */
export const PALETTE = ['blue', 'purple', 'green', 'orange', 'pink', 'teal', 'indigo', 'red'];
export function colorFor(name) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}

/** 카테고리 아이콘에 들어갈 한 글자 */
export const initialOf = (name) => [...String(name).trim()][0]?.toUpperCase() || '#';
