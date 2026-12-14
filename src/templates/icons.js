// 인라인 SVG 아이콘 (모두 currentColor 사용)

const svg = (body, { size = 20, cls = '', stroke = 1.5 } = {}) =>
  `<svg class="icon${cls ? ` ${cls}` : ''}" width="${size}" height="${size}" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;

export const icons = {
  search: (o) => svg('<circle cx="8.6" cy="8.6" r="5.6"/><path d="m12.8 12.8 4.4 4.4"/>', o),
  moon: (o) => svg('<path d="M16.6 12.3A7 7 0 0 1 7.7 3.4a7 7 0 1 0 8.9 8.9Z"/>', o),
  sun: (o) =>
    svg(
      '<circle cx="10" cy="10" r="3.4"/><path d="M10 2.2v1.6M10 16.2v1.6M2.2 10h1.6M16.2 10h1.6M4.5 4.5l1.1 1.1M14.4 14.4l1.1 1.1M4.5 15.5l1.1-1.1M14.4 5.6l1.1-1.1"/>',
      o,
    ),
  chevronDown: (o) => svg('<path d="m5.5 8 4.5 4.5L14.5 8"/>', o),
  chevronRight: (o) => svg('<path d="m8 5.5 4.5 4.5L8 14.5"/>', o),
  chevronLeft: (o) => svg('<path d="M12 5.5 7.5 10l4.5 4.5"/>', o),
  arrowRight: (o) => svg('<path d="M4 10h11.5M11 5.5l4.5 4.5-4.5 4.5"/>', o),
  arrowUpRight: (o) => svg('<path d="M6 14 14 6M7.5 6H14v6.5"/>', o),
  close: (o) => svg('<path d="m5 5 10 10M15 5 5 15"/>', o),
  link: (o) =>
    svg(
      '<path d="M8.6 11.4a3.3 3.3 0 0 0 4.7 0l2.6-2.6a3.3 3.3 0 0 0-4.7-4.7l-1 1"/><path d="M11.4 8.6a3.3 3.3 0 0 0-4.7 0l-2.6 2.6a3.3 3.3 0 0 0 4.7 4.7l1-1"/>',
      o,
    ),
  list: (o) => svg('<path d="M7 5.5h9M7 10h9M7 14.5h9M3.8 5.5h.01M3.8 10h.01M3.8 14.5h.01"/>', o),
  github: (o) =>
    svg(
      '<path fill="currentColor" stroke="none" transform="translate(2 2)" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/>',
      o,
    ),
  mail: (o) => svg('<rect x="2.5" y="4.5" width="15" height="11" rx="2"/><path d="m3.5 6 6.5 5 6.5-5"/>', o),
  linkedin: (o) =>
    svg('<rect x="2.5" y="2.5" width="15" height="15" rx="3"/><path d="M6.5 9v5M6.5 6.2v.01M9.5 14V9M9.5 11.2c0-1.4.9-2.2 2-2.2s2 .8 2 2.2V14"/>', o),
  solved: (o) => svg('<rect x="2.5" y="2.5" width="15" height="15" rx="3"/><path d="m6.5 10.2 2.4 2.4 4.6-5"/>', o),
  graduation: (o) => svg('<path d="m10 4 8 3.8-8 3.8-8-3.8z"/><path d="M5.5 9.5v3.8c0 1.2 2 2.4 4.5 2.4s4.5-1.2 4.5-2.4V9.5M18 7.8v4.4"/>', o),
  briefcase: (o) =>
    svg('<rect x="2.5" y="6" width="15" height="10.5" rx="2"/><path d="M7 6V4.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V6M2.5 10.5h15"/>', o),
};
