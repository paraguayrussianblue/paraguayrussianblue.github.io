/* Kihyun.log — 클라이언트 스크립트 (외부 라이브러리 없음)
   글로벌 내비(플라이아웃/검색/모바일 메뉴), 등장 애니메이션, 선반, 글 목록 필터,
   글 상세(진행바/목차/스크롤스파이/코드, 링크 복사/giscus) */
(() => {
  'use strict';

  const $ = (sel, el = document) => el.querySelector(sel);
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  const root = document.documentElement;
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const escHTML = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* ── 토스트 ─────────────────────────────────────────────── */
  let toastEl;
  let toastTimer;
  function toast(message) {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = message;
    requestAnimationFrame(() => toastEl.classList.add('is-visible'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 1800);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      ta.remove();
      return ok;
    }
  }

  /* ── 글로벌 내비게이션 ──────────────────────────────────── */
  const gn = $('[data-gn]');
  const curtain = $('[data-curtain]');
  const desktop = matchMedia('(min-width: 834px)');
  const canHover = matchMedia('(hover: hover)');
  const searchButtons = $$('[data-search-open]');
  const menuButton = $('[data-menu-toggle]');
  const flyoutItem = $('[data-flyout-item]');
  const flyoutButton = $('[data-flyout-trigger]');
  const searchInput = $('[data-search-input]');
  const searchResults = $('[data-search-results]');
  let openName = null;
  let closeToc = () => {};
  let resetFlyoutCats = () => {};

  function setExpanded(name, value) {
    if (name === 'flyout') flyoutButton?.setAttribute('aria-expanded', String(value));
    if (name === 'search') searchButtons.forEach((b) => b.setAttribute('aria-expanded', String(value)));
    if (name === 'menu' && menuButton) {
      menuButton.setAttribute('aria-expanded', String(value));
      menuButton.setAttribute('aria-label', value ? '메뉴 닫기' : '메뉴');
    }
  }

  function openPanel(name) {
    if (!gn || openName === name) return;
    if (openName) closePanel();
    openName = name;
    gn.classList.add('is-open', `is-${name}-open`);
    if (name !== 'flyout') curtain?.classList.add('is-visible'); // 드롭다운은 화면을 가리지 않음
    setExpanded(name, true);
    if (name === 'menu' || (name === 'search' && !desktop.matches)) root.classList.add('is-locked');
    if (name === 'search') {
      loadIndex();
      setTimeout(() => searchInput?.focus(), 80);
    }
  }

  function closePanel() {
    if (!openName) return null;
    const name = openName;
    openName = null;
    gn.classList.remove('is-open', `is-${name}-open`);
    curtain?.classList.remove('is-visible');
    setExpanded(name, false);
    root.classList.remove('is-locked');
    if (name === 'menu') setTimeout(() => resetPanels(), 320);
    if (name === 'flyout') resetFlyoutCats(); // 닫히는 애니메이션이 끝난 뒤 첫 화면으로
    return name;
  }

  // 플라이아웃: 마우스를 올리면 살짝 늦게 열고, 벗어나면 살짝 늦게 닫기
  if (gn && flyoutItem) {
    let timer;
    const later = (fn, ms) => {
      clearTimeout(timer);
      timer = setTimeout(fn, ms);
    };
    flyoutItem.addEventListener('mouseenter', () => {
      if (desktop.matches && canHover.matches && openName !== 'search') later(() => openPanel('flyout'), 120);
    });
    gn.addEventListener('mouseover', (e) => {
      const inside = e.target.closest('[data-flyout-item], [data-flyout]');
      if (openName === 'flyout') inside ? clearTimeout(timer) : later(closePanel, 180);
      else if (!inside) clearTimeout(timer);
    });
    gn.addEventListener('mouseleave', () => {
      if (openName === 'flyout') later(closePanel, 180);
      else clearTimeout(timer);
    });
    flyoutButton?.addEventListener('click', () => (openName === 'flyout' ? closePanel() : openPanel('flyout')));
    // 카테고리에 마우스를 올리면 옆에 하위 카테고리 펼치기.
    // 하위 메뉴로 대각선으로 이동하다 다른 카테고리를 스쳐도 바로 바뀌지 않도록 살짝 기다립니다.
    const catItems = $$('[data-flyout-cat]', flyoutItem);
    let activeCat = null;
    let catTimer;
    const setActiveCat = (item) => {
      if (activeCat === item) return;
      activeCat?.classList.remove('is-active');
      activeCat = item;
      if (!item) return;
      item.classList.add('is-active');
    };
    // 오른쪽 공간이 모자란 하위 메뉴는 왼쪽으로 펼치기 (화살표 방향도 함께 바뀜).
    // 메뉴를 열 때 미리 재 두어서, 마우스를 올리기 전부터 화살표가 맞는 방향을 가리키게 합니다.
    const updateFlips = () =>
      catItems.forEach((item) => {
        const side = $('.gn-flyout-side', item);
        if (!side) return;
        item.classList.remove('is-flip');
        if (side.getBoundingClientRect().right > innerWidth - 8) item.classList.add('is-flip');
      });
    flyoutItem.addEventListener('mouseenter', updateFlips);
    flyoutItem.addEventListener('focusin', updateFlips);
    addEventListener('resize', updateFlips);
    catItems.forEach((item) =>
      item.addEventListener('mouseenter', () => {
        clearTimeout(catTimer);
        catTimer = setTimeout(() => setActiveCat(item), activeCat ? 140 : 0);
      }),
    );
    // '모든 글 보기'로 올라가면 펼친 하위 메뉴 닫기
    $('.gn-flyout-all', flyoutItem)?.addEventListener('mouseenter', () => {
      clearTimeout(catTimer);
      catTimer = setTimeout(() => setActiveCat(null), 140);
    });
    // 키보드: Tab 으로 카테고리에 들어오면 그 하위 메뉴를 펼치기
    catItems.forEach((item) => item.addEventListener('focusin', () => setActiveCat(item)));
    resetFlyoutCats = () => {
      clearTimeout(catTimer);
      setActiveCat(null);
    };
    flyoutItem.addEventListener('mouseleave', resetFlyoutCats);
    // 드롭다운 바깥을 누르면 닫기 (커튼이 없으므로 직접 처리)
    document.addEventListener('click', (e) => {
      if (openName === 'flyout' && !flyoutItem.contains(e.target)) closePanel();
    });
    // 키보드로 드롭다운 밖으로 이동하면 닫기
    flyoutItem.addEventListener('focusout', (e) => {
      if (openName === 'flyout' && !flyoutItem.contains(e.relatedTarget)) closePanel();
    });
  }

  searchButtons.forEach((b) => b.addEventListener('click', () => (openName === 'search' ? closePanel() : openPanel('search'))));
  $('[data-search-close]')?.addEventListener('click', () => {
    closePanel();
    searchButtons[0]?.focus();
  });
  menuButton?.addEventListener('click', () => (openName === 'menu' ? closePanel() : openPanel('menu')));
  // 모바일 메뉴: 한 단계씩 들어가는 패널 (메뉴 → 글 → 카테고리)
  const panelStack = [$('#gn-panel-root')].filter(Boolean);
  const showPanel = (next, prev, forward) => {
    prev.classList.remove('is-active');
    prev.classList.toggle('is-behind', forward);
    next.classList.remove('is-behind');
    next.classList.add('is-active');
    next.scrollTop = 0;
    // 화면 읽기 프로그램, 키보드 사용자를 위해 새 패널의 첫 버튼으로 포커스 이동
    if (document.activeElement?.closest('[data-panel]')) setTimeout(() => $('[data-panel-back], .gn-mobile-link', next)?.focus({ preventScroll: true }), 40);
  };
  $$('[data-panel-open]').forEach((button) =>
    button.addEventListener('click', () => {
      const next = document.getElementById(button.dataset.panelOpen);
      if (!next) return;
      showPanel(next, panelStack.at(-1), true);
      panelStack.push(next);
    }),
  );
  $$('[data-panel-back]').forEach((button) =>
    button.addEventListener('click', () => {
      if (panelStack.length < 2) return;
      const current = panelStack.pop();
      showPanel(panelStack.at(-1), current, false);
    }),
  );
  // 메뉴를 닫으면 다음에 열 때 첫 화면부터 보이도록 되돌리기
  const resetPanels = () => {
    $$('[data-panel]').forEach((p) => p.classList.remove('is-active', 'is-behind'));
    panelStack.splice(1);
    panelStack[0]?.classList.add('is-active');
  };

  curtain?.addEventListener('click', closePanel);
  desktop.addEventListener('change', () => {
    if (openName === 'menu' || openName === 'flyout') closePanel();
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const name = closePanel();
      if (name === 'search') searchButtons[0]?.focus();
      if (name === 'menu') menuButton?.focus();
      if (name === 'flyout' && gn.contains(document.activeElement)) flyoutButton?.focus();
      closeToc();
      return;
    }
    const typing = e.target.closest?.('input, textarea, select, [contenteditable="true"]');
    const cmdK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k';
    if (cmdK || (!typing && e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey)) {
      e.preventDefault();
      openPanel('search');
    }
  });

  /* ── 검색 ──────────────────────────────────────────────── */
  const quickLinksHTML = searchResults?.innerHTML || '';
  let searchIndex = null;
  let indexPromise = null;

  function loadIndex() {
    if (!indexPromise) {
      indexPromise = fetch('/search.json')
        .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
        .then((data) => (searchIndex = data))
        .catch(() => {
          indexPromise = null;
          return [];
        });
    }
    return indexPromise;
  }

  function highlight(text, terms) {
    const lower = text.toLowerCase();
    const marks = new Array(text.length).fill(false);
    for (const t of terms) {
      for (let i = lower.indexOf(t); t && i !== -1; i = lower.indexOf(t, i + t.length)) marks.fill(true, i, i + t.length);
    }
    let out = '';
    let open = false;
    for (let i = 0; i < text.length; i++) {
      if (marks[i] !== open) {
        out += marks[i] ? '<mark>' : '</mark>';
        open = marks[i];
      }
      out += escHTML(text[i]);
    }
    return open ? `${out}</mark>` : out;
  }

  function snippetOf(post, terms) {
    const pick = (text) => {
      const lower = text.toLowerCase();
      const pos = Math.min(...terms.map((t) => lower.indexOf(t)).filter((i) => i >= 0));
      if (!Number.isFinite(pos)) return '';
      const start = Math.max(0, pos - 36);
      const end = Math.min(text.length, pos + 90);
      return (start > 0 ? '…' : '') + text.slice(start, end) + (end < text.length ? '…' : '');
    };
    return pick(post.d) || pick(post.x) || post.d;
  }

  function search(query) {
    const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = [];
    for (const p of searchIndex || []) {
      const fields = { t: p.t.toLowerCase(), d: p.d.toLowerCase(), c: p.c.toLowerCase(), g: p.g.map((g) => g.toLowerCase()), x: p.x.toLowerCase() };
      let score = 0;
      const allMatch = terms.every((t) => {
        let s = 0;
        if (fields.t.includes(t)) s += 10;
        if (fields.g.some((g) => g.includes(t))) s += 6;
        if (fields.c.includes(t)) s += 4;
        if (fields.d.includes(t)) s += 3;
        if (fields.x.includes(t)) s += 1;
        score += s;
        return s > 0;
      });
      if (allMatch) hits.push({ p, score });
    }
    return { terms, hits: hits.sort((a, b) => b.score - a.score).slice(0, 8) };
  }

  let searchTimer;
  async function renderSearch() {
    const q = searchInput.value.trim();
    if (!q) {
      searchResults.innerHTML = quickLinksHTML;
      return;
    }
    await loadIndex();
    if (searchInput.value.trim() !== q) return;
    const { terms, hits } = search(q);
    if (!hits.length) {
      searchResults.innerHTML = `<p class="search-empty">‘${escHTML(q)}’에 대한 검색 결과가 없습니다.</p>`;
      return;
    }
    searchResults.innerHTML =
      `<p class="gn-flyout-label">검색 결과 ${hits.length}건</p><div class="search-results">` +
      hits
        .map(
          ({ p }) =>
            `<a class="search-result" href="${escHTML(p.u)}"><span class="search-result-meta">${escHTML(p.c)}, ${escHTML(p.dt)}</span>` +
            `<span class="search-result-title">${highlight(p.t, terms)}</span>` +
            `<span class="search-result-snippet">${highlight(snippetOf(p, terms), terms)}</span></a>`,
        )
        .join('') +
      '</div>';
  }

  if (searchInput && searchResults) {
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(renderSearch, 60);
    });
    $('[data-search-form]')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      await renderSearch();
      const first = $('a', searchResults);
      if (first && searchInput.value.trim()) location.href = first.href;
    });
    // ↑ ↓ 로 결과 사이를 이동
    $('[data-search-panel]')?.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const links = $$('a', searchResults);
      if (!links.length) return;
      e.preventDefault();
      const i = links.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') (links[i + 1] || links[0]).focus();
      else if (i <= 0) searchInput.focus();
      else links[i - 1].focus();
    });
  }


  /* ── 가로 선반 ─────────────────────────────────────────── */
  $$('[data-shelf]').forEach((shelf) => {
    const track = $('[data-shelf-track]', shelf);
    const prev = $('[data-shelf-prev]', shelf);
    const next = $('[data-shelf-next]', shelf);
    if (!track) return;
    const update = () => {
      const max = track.scrollWidth - track.clientWidth;
      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = track.scrollLeft >= max - 4;
      shelf.classList.toggle('is-static', max <= 4);
    };
    const step = () => {
      const item = $('.shelf-item', track);
      const w = item ? item.getBoundingClientRect().width + 20 : 320;
      return Math.max(w, Math.floor(track.clientWidth / w - 0.3) * w);
    };
    const go = (dir) => track.scrollBy({ left: dir * step(), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    prev?.addEventListener('click', () => go(-1));
    next?.addEventListener('click', () => go(1));
    let raf;
    track.addEventListener('scroll', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    }, { passive: true });
    addEventListener('resize', update);
    update();
  });

  /* ── 글 목록 필터 (?category= ?sub= ?tag= ?q=) + 페이지 (?page=) ── */
  const grid = $('[data-post-grid]');
  if (grid) {
    const PER_PAGE = 12;
    const items = [...grid.children];
    const chips = $$('[data-filter-category]');
    const status = $('[data-filter-status]');
    const label = $('[data-filter-label]');
    const empty = $('[data-filter-empty]');
    const subBars = $$('[data-sub-bar]');
    const pager = $('[data-pagination]');

    // 현재 필터는 그대로 두고 page 만 바꾼 주소 (1페이지는 page 를 생략)
    const pageUrl = (n) => {
      const params = new URLSearchParams(location.search);
      if (n > 1) params.set('page', n);
      else params.delete('page');
      const qs = params.toString();
      return `${location.pathname}${qs ? `?${qs}` : ''}`;
    };

    // 페이지가 많으면 처음/끝/현재 주변만 보여주고 사이는 … 로 줄임
    const pageList = (page, pages) => {
      if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
      const nums = [...new Set([1, 2, page - 1, page, page + 1, pages - 1, pages])]
        .filter((n) => n >= 1 && n <= pages)
        .sort((a, b) => a - b);
      const out = [];
      nums.forEach((n, i) => {
        const gap = i ? n - nums[i - 1] : 1;
        if (gap === 2) out.push(n - 1);
        else if (gap > 2) out.push('…');
        out.push(n);
      });
      return out;
    };

    const renderPager = (page, pages) => {
      if (!pager) return;
      pager.hidden = pages <= 1;
      if (pages <= 1) {
        pager.innerHTML = '';
        return;
      }
      const link = (n, text, cls = '', aria = '') =>
        `<a class="page-link${cls}" href="${escHTML(pageUrl(n))}" data-page="${n}"${aria}>${text}</a>`;
      const off = (text, cls) => `<span class="page-link ${cls} is-disabled" aria-hidden="true">${text}</span>`;
      pager.innerHTML =
        (page > 1 ? link(page - 1, '이전', ' page-prev', ' aria-label="이전 페이지"') : off('이전', 'page-prev')) +
        pageList(page, pages)
          .map((n) =>
            n === '…'
              ? '<span class="page-gap" aria-hidden="true">…</span>'
              : n === page
                ? `<span class="page-link is-current" aria-current="page">${n}</span>`
                : link(n, n, '', ` aria-label="${n}페이지"`),
          )
          .join('') +
        (page < pages ? link(page + 1, '다음', ' page-next', ' aria-label="다음 페이지"') : off('다음', 'page-next'));
    };

    const apply = () => {
      const params = new URLSearchParams(location.search);
      const cat = params.get('category') || '';
      const sub = cat ? params.get('sub') || '' : '';
      const tag = params.get('tag') || '';
      const q = (params.get('q') || '').trim().toLowerCase();
      const terms = q.split(/\s+/).filter(Boolean);
      const matched = items.filter(
        (li) =>
          (!cat || li.dataset.category === cat) &&
          (!sub || li.dataset.sub === sub) &&
          (!tag || li.dataset.tags.includes(`|${tag}|`)) &&
          terms.every((t) => li.dataset.text.includes(t)),
      );
      const shown = matched.length;
      const pages = Math.max(1, Math.ceil(shown / PER_PAGE));
      const page = Math.min(Math.max(parseInt(params.get('page'), 10) || 1, 1), pages);
      const onPage = new Set(matched.slice((page - 1) * PER_PAGE, page * PER_PAGE));
      for (const li of items) li.hidden = !onPage.has(li);
      renderPager(page, pages);
      chips.forEach((c) => {
        const isSub = 'filterSub' in c.dataset;
        const on = isSub
          ? c.dataset.filterCategory === cat && c.dataset.filterSub === sub
          : c.dataset.filterCategory === cat && (cat !== '' || (!tag && !q));
        c.classList.toggle('is-active', on);
        if (on) c.setAttribute('aria-current', 'true');
        else c.removeAttribute('aria-current');
      });
      subBars.forEach((bar) => (bar.hidden = bar.dataset.subBar !== cat));
      if (status && label) {
        const parts = [];
        if (tag) parts.push(`<strong>#${escHTML(tag)}</strong> 태그`);
        if (q) parts.push(`<strong>‘${escHTML(q)}’</strong> 검색`);
        status.hidden = parts.length === 0;
        label.innerHTML = parts.length ? `${parts.join(', ')} 결과 ${shown}편${cat ? ` (${escHTML(sub ? `${cat} / ${sub}` : cat)})` : ''}` : '';
      }
      if (empty) empty.hidden = shown > 0;
    };

    const navigate = (url) => {
      history.pushState(null, '', url);
      apply();
    };
    chips.forEach((c) =>
      c.addEventListener('click', (e) => {
        e.preventDefault();
        const name = c.dataset.filterCategory;
        const subName = c.dataset.filterSub || '';
        navigate(
          name
            ? `/posts/?category=${encodeURIComponent(name)}${subName ? `&sub=${encodeURIComponent(subName)}` : ''}`
            : '/posts/',
        );
      }),
    );
    $$('[data-filter-tag]').forEach((a) =>
      a.addEventListener('click', (e) => {
        e.preventDefault();
        navigate(`/posts/?tag=${encodeURIComponent(a.dataset.filterTag)}`);
        $('[data-filter-bar]')?.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
      }),
    );
    $('[data-filter-clear]')?.addEventListener('click', (e) => {
      e.preventDefault();
      navigate('/posts/');
    });
    // 페이지를 넘기면 목록 맨 위(필터 줄)로 돌아갑니다.
    pager?.addEventListener('click', (e) => {
      const a = e.target.closest('[data-page]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      navigate(a.getAttribute('href'));
      $('[data-filter-bar]')?.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    });
    addEventListener('popstate', apply);
    apply();
  }

  /* ── 함께 읽으면 좋은 글: 더 보기 (2편씩 펼침) / 접기 ──────── */
  const relatedMore = $('[data-related-more]');
  if (relatedMore) {
    const STEP = 2;
    const list = $('[data-related-list]');
    const items = [...list.children];
    const sync = () => {
      const done = !items.some((li) => li.hidden);
      relatedMore.textContent = done ? '접기' : '더 보기';
      relatedMore.setAttribute('aria-expanded', String(done));
    };
    relatedMore.addEventListener('click', () => {
      if (!items.some((li) => li.hidden)) {
        // 모두 펼친 상태 → 처음 2편만 남기고, 섹션 제목이 보이도록 되돌아감
        items.forEach((li, i) => (li.hidden = i >= STEP));
        sync();
        const title = $('#related-title');
        if (title && title.getBoundingClientRect().top < 0) {
          title.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
        }
        return;
      }
      const next = items.filter((li) => li.hidden).slice(0, STEP);
      next.forEach((li) => (li.hidden = false));
      // 키보드 사용자를 위해 새로 펼친 첫 글로 포커스 이동
      next[0]?.querySelector('a')?.focus({ preventScroll: true });
      sync();
    });
    sync();
  }

  /* ── 글 상세 ───────────────────────────────────────────── */
  const article = $('[data-article]');
  if (article) {
    const body = $('.post-body', article) || article;
    const bar = $('[data-progress]');
    const localnav = $('[data-localnav]');
    const tocToggle = $('[data-toc-toggle]');
    const tocPanel = $('[data-toc-panel]');
    const tocLinks = $$('[data-toc-link]');
    const headings = [...new Set(tocLinks.map((a) => a.dataset.tocLink))].map((id) => document.getElementById(id)).filter(Boolean);
    let ticking = false;
    let lastActive;

    const onScroll = () => {
      ticking = false;
      const navH = localnav?.offsetHeight || 0;
      const rect = body.getBoundingClientRect();
      const total = rect.height - innerHeight + navH;
      const progress = total > 0 ? Math.min(1, Math.max(0, (navH - rect.top) / total)) : 1;
      if (bar) bar.style.transform = `scaleX(${progress})`;

      let active = null;
      for (const h of headings) {
        if (h.getBoundingClientRect().top - navH - 40 <= 0) active = h.id;
        else break;
      }
      if (active !== lastActive) {
        lastActive = active;
        tocLinks.forEach((a) => a.classList.toggle('is-active', a.dataset.tocLink === active));
      }
    };
    addEventListener('scroll', () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    }, { passive: true });
    addEventListener('resize', onScroll);
    onScroll();

    if (localnav && tocToggle && tocPanel) {
      closeToc = () => {
        localnav.classList.remove('is-toc-open');
        tocToggle.setAttribute('aria-expanded', 'false');
      };
      tocToggle.addEventListener('click', () => {
        const open = !localnav.classList.contains('is-toc-open');
        localnav.classList.toggle('is-toc-open', open);
        tocToggle.setAttribute('aria-expanded', String(open));
      });
      tocPanel.addEventListener('click', (e) => {
        if (e.target.closest('a')) closeToc();
      });
      document.addEventListener('click', (e) => {
        if (!e.target.closest('[data-toc-panel], [data-toc-toggle]')) closeToc();
      });
    }

    // 댓글(giscus): 설정이 있을 때만, 현재 테마로 불러오기
    const giscusBox = $('.giscus[data-giscus]');
    if (giscusBox) {
      const conf = JSON.parse(giscusBox.dataset.giscus);
      const s = document.createElement('script');
      const attrs = {
        src: 'https://giscus.app/client.js',
        'data-repo': conf.repo,
        'data-repo-id': conf.repoId,
        'data-category': conf.category,
        'data-category-id': conf.categoryId,
        'data-mapping': 'pathname',
        'data-strict': '0',
        'data-reactions-enabled': '1',
        'data-emit-metadata': '0',
        'data-input-position': 'top',
        'data-theme': 'light',
        'data-lang': 'ko',
        'data-loading': 'lazy',
        crossorigin: 'anonymous',
      };
      for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
      s.async = true;
      giscusBox.parentNode.appendChild(s);
    }
  }

  /* ── 복사 버튼 (코드 / 글 링크 / 제목 앵커) ─────────────── */
  document.addEventListener('click', async (e) => {
    const codeButton = e.target.closest('[data-copy-code]');
    if (codeButton) {
      const code = codeButton.closest('.codeblock')?.querySelector('code');
      if (!code) return;
      const ok = await copyText(code.innerText.replace(/\n$/, ''));
      codeButton.textContent = ok ? '복사됨' : '복사 실패';
      codeButton.classList.toggle('is-copied', ok);
      clearTimeout(codeButton._timer);
      codeButton._timer = setTimeout(() => {
        codeButton.textContent = '복사';
        codeButton.classList.remove('is-copied');
      }, 1600);
      return;
    }
    if (e.target.closest('[data-copy-link]')) {
      const ok = await copyText(location.origin + location.pathname);
      toast(ok ? '글 링크를 복사했습니다.' : '링크를 복사하지 못했습니다.');
      return;
    }
    const anchor = e.target.closest('.heading-anchor');
    if (anchor) {
      const ok = await copyText(location.origin + location.pathname + anchor.getAttribute('href'));
      if (ok) toast('섹션 링크를 복사했습니다.');
    }
  });
})();
