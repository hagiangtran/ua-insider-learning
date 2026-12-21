/* ============================================================================
   UA INSIDER #1–#33 · LEARNING APP FOR VIDEO EDITORS
   Zero-dependency vanilla JS · Works over both file:// and http://
   ============================================================================ */

(function () {
  'use strict';

  const DATA = window.UA_SITE_DATA;
  if (!DATA || !Array.isArray(DATA.lessons)) {
    document.getElementById('mainContent').innerHTML =
      '<div style="padding:32px;color:#dc2626;background:#fef2f2;border:1px solid #fecaca;border-radius:12px;">' +
      '<strong>Không tìm thấy dữ liệu bài học.</strong> Hãy chắc chắn file <code>data/site-data.js</code> tồn tại.' +
      '</div>';
    return;
  }

  const LESSONS = DATA.lessons;
  const CORE_LESSONS = LESSONS.filter(l => !l.is_bonus);
  const BONUS_LESSONS = LESSONS.filter(l => l.is_bonus);
  const LESSON_MAP = new Map(LESSONS.map(l => [l.id, l]));
  const MODULES = DATA.modules;
  const GLOSSARY = DATA.glossary;
  const MANIFEST = DATA.manifest;

  const lessonCode = l => (l.code ? l.code : '#' + String(l.id).padStart(2, '0'));

  const STORAGE_KEY = 'ua_insider_ve_state_v1';

  // Crisp MagentX-style geometric SVG icon set (uniform 1.9 stroke weight)
  const svgIcon = (paths, cls = 'ic') =>
    `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
  const ICONS = {
    sun: svgIcon('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/>'),
    moon: svgIcon('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>'),
    arrowRight: svgIcon('<path d="M5 12h14M13 6l6 6-6 6"/>', 'ic ic-sm'),
    arrowLeft: svgIcon('<path d="M19 12H5M11 18l-6-6 6-6"/>', 'ic ic-sm'),
    arrowUpRight: svgIcon('<path d="M7 17 17 7M8 7h9v9"/>', 'ic ic-sm'),
    play: svgIcon('<path d="M7 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>', 'ic ic-sm'),
    sparkles: svgIcon('<path d="M12 3l1.9 5.3L19.2 10l-5.3 1.9L12 17.2l-1.9-5.3L4.8 10l5.3-1.7Z"/><path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8Z"/>', 'ic ic-sm'),
    book: svgIcon('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 19.5V5.5M8.5 7.5h7M8.5 11.5h5"/>', 'ic ic-sm'),
    bulb: svgIcon('<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.7 10.7c.7.6 1.2 1.4 1.3 2.3h4.8c.1-.9.6-1.7 1.3-2.3A6 6 0 0 0 12 3Z"/>', 'ic ic-sm'),
    film: svgIcon('<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="M8 5v14M16 5v14M3 9.5h5M3 14.5h5M16 9.5h5M16 14.5h5"/>', 'ic ic-sm'),
    brain: svgIcon('<path d="M12 5a3 3 0 0 0-6 0 3 3 0 0 0-2 5.2A3 3 0 0 0 5.5 16 3 3 0 0 0 10 19h2"/><path d="M12 5a3 3 0 0 1 6 0 3 3 0 0 1 2 5.2 3 3 0 0 1-1.5 5.8A3 3 0 0 1 14 19h-2M12 5v14"/>', 'ic ic-sm'),
    bookmark: svgIcon('<path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-3.8L6 22Z"/>', 'ic ic-sm'),
    bookmarkFill: svgIcon('<path d="M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-3.8L6 22Z" fill="currentColor"/>', 'ic ic-sm'),
    note: svgIcon('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>', 'ic ic-sm'),
    check: svgIcon('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 'ic ic-sm'),
    checkCircle: svgIcon('<circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/>', 'ic ic-sm'),
    square: svgIcon('<rect x="4" y="4" width="16" height="16" rx="4"/>', 'ic ic-sm'),
    fileText: svgIcon('<path d="M14 2H7a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7z"/><path d="M14 2v5h5M9 13h6M9 17h4"/>', 'ic ic-sm'),
    target: svgIcon('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/>', 'ic ic-sm'),
    clock: svgIcon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>', 'ic ic-sm'),
    shield: svgIcon('<path d="M12 2 4.5 5v6.5c0 5 3.2 8.7 7.5 10.5 4.3-1.8 7.5-5.5 7.5-10.5V5Z"/><path d="m9 12 2 2 4-4"/>', 'ic ic-sm'),
    database: svgIcon('<ellipse cx="12" cy="5.5" rx="7.5" ry="3"/><path d="M4.5 5.5v13c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3v-13M4.5 12c0 1.7 3.4 3 7.5 3s7.5-1.3 7.5-3"/>', 'ic ic-sm'),
    refresh: svgIcon('<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>', 'ic ic-sm'),
    chevDown: svgIcon('<path d="m6 9 6 6 6-6"/>', 'ic ic-sm'),
    chevRight: svgIcon('<path d="m9 6 6 6-6 6"/>', 'ic ic-sm'),
    close: svgIcon('<path d="M6 6l12 12M18 6 6 18"/>', 'ic ic-sm'),
    flame: svgIcon('<path d="M12 3c.8 3 4 4.8 4 8.5a4 4 0 0 1-8 0c0-1.6.7-3 1.7-4.1-.1 1.4.7 2.4 1.5 2.6-.1-2.5-.5-4.7.8-7Z" fill="currentColor" stroke="none"/>', 'ic ic-sm'),
    compass: svgIcon('<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/>', 'ic ic-sm'),
  };

  // Persistent state
  let state = loadState();
  let currentView = 'dashboard'; // 'dashboard' | 'lesson' | 'glossary' | 'manifest'
  let currentLessonId = null;
  let currentFilter = 'all';
  let collapsedModules = new Set();
  let glossaryCategory = 'Tất cả';
  let glossaryQuery = '';
  let activeTocObserver = null;
  let pinnedTooltip = false;

  // Build glossary lookup + regex (longest terms first, skipping tiny ambiguous words inside other words)
  const glossaryLookup = new Map();
  const glossaryPatterns = [];
  GLOSSARY.forEach(entry => {
    const names = [entry.term, ...(entry.aliases || [])];
    names.forEach(n => {
      const clean = n.trim();
      if (!clean) return;
      glossaryLookup.set(clean.toLowerCase(), entry);
      // Avoid matching very short lowercase common words
      if (clean.length >= 2) {
        glossaryPatterns.push(clean);
      }
    });
  });
  glossaryPatterns.sort((a, b) => b.length - a.length);
  const GLOSSARY_REGEX = new RegExp(
    '(?<![\\p{L}\\p{N}_])(' + glossaryPatterns.map(escapeRegex).join('|') + ')(?![\\p{L}\\p{N}_])',
    'gu'
  );
  // Avoid matching very short lowercase common words
  const STRICT_CASE_TERMS = new Set(['UA', 'CV', 'Sub', 'CPI', 'CPM', 'CTR', 'CVR', 'IPM', 'ROAS', 'LTV', 'CAC', 'ARPU', 'ARPDAU', 'IAA', 'IAP', 'MMP', 'SKAN', 'ASO', 'DAU', 'CTIT', 'UGC', 'eCPM', 'Broad', 'Scale', 'Churn', 'MCC', 'GA4', 'FAN', 'WTF', 'ROI', 'IEC']);

  // DOM refs
  const els = {
    sidebar: document.getElementById('sidebar'),
    sidebarOverlay: document.getElementById('sidebarOverlay'),
    sidebarList: document.getElementById('sidebarList'),
    sidebarProgressText: document.getElementById('sidebarProgressText'),
    sidebarProgressFill: document.getElementById('sidebarProgressFill'),
    navDashboard: document.getElementById('navDashboard'),
    navGlossary: document.getElementById('navGlossary'),
    brandHome: document.getElementById('brandHome'),
    sidebarFilters: document.getElementById('sidebarFilters'),
    menuBtn: document.getElementById('menuBtn'),
    searchInput: document.getElementById('searchInput'),
    searchClear: document.getElementById('searchClear'),
    searchResults: document.getElementById('searchResults'),
    modeSwitch: document.getElementById('modeSwitch'),
    tooltipToggle: document.getElementById('tooltipToggle'),
    themeToggle: document.getElementById('themeToggle'),
    themeIcon: document.getElementById('themeIcon'),
    mainContent: document.getElementById('mainContent'),
    tocPanel: document.getElementById('tocPanel'),
    tocNav: document.getElementById('tocNav'),
    glTooltip: document.getElementById('glTooltip'),
    lightbox: document.getElementById('lightbox'),
    lightboxImg: document.getElementById('lightboxImg'),
  };

  function loadState() {
    const defaults = {
      completed: [],
      bookmarks: [],
      notes: {},
      quizAnswers: {}, // { lessonId: { qIdx: optIdx } }
      lastLessonId: null,
      theme: 'light',
      readingMode: 'both',
      tooltips: true,
    };
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaults;
      const parsed = JSON.parse(raw);
      return { ...defaults, ...parsed };
    } catch {
      return defaults;
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch { /* ignore quota errors */ }
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function isDone(id) { return state.completed.includes(id); }
  function isSaved(id) { return state.bookmarks.includes(id); }

  function shortTitle(title) {
    return title.replace(/^\[?UA Insider\s*#?\d+\]?\s*/i, '').replace(/^\[Bổ sung\s*#?\d+\]\s*/i, '').trim();
  }

  function diffBadgeClass(diff) {
    if (diff === 'Dễ') return 'badge-easy';
    if (diff === 'Khó') return 'badge-hard';
    return 'badge-medium';
  }

  // Apply theme, mode, tooltips
  function applyPreferences() {
    document.documentElement.setAttribute('data-theme', state.theme);
    els.themeIcon.innerHTML = state.theme === 'dark' ? ICONS.sun : ICONS.moon;
    document.body.classList.toggle('tooltips-off', !state.tooltips);
    els.tooltipToggle.classList.toggle('active', state.tooltips);
    document.querySelectorAll('[data-mode]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.mode === state.readingMode);
    });
    const contentEl = els.mainContent;
    contentEl.classList.toggle('reading-orig', currentView === 'lesson' && state.readingMode === 'orig');
    contentEl.classList.toggle('reading-summary', currentView === 'lesson' && state.readingMode === 'summary');
  }

  // Render Sidebar
  function renderSidebar() {
    const doneCore = CORE_LESSONS.filter(l => isDone(l.id)).length;
    const pct = Math.round((doneCore / CORE_LESSONS.length) * 100);
    els.sidebarProgressText.textContent = `${doneCore} / ${CORE_LESSONS.length} bài (${pct}%)`;
    els.sidebarProgressFill.style.width = `${pct}%`;

    els.navDashboard.classList.toggle('active', currentView === 'dashboard');
    els.navGlossary.classList.toggle('active', currentView === 'glossary');

    document.querySelectorAll('#sidebarFilters .filter-chip').forEach(chip => {
      chip.classList.toggle('active', chip.dataset.filter === currentFilter);
    });

    const filteredLessons = LESSONS.filter(l => {
      if (currentFilter === 'unread') return !isDone(l.id);
      if (currentFilter === 'done') return isDone(l.id);
      if (currentFilter === 'saved') return isSaved(l.id);
      return true;
    });

    if (filteredLessons.length === 0) {
      els.sidebarList.innerHTML = `<div class="sidebar-empty">Không có bài nào trong bộ lọc này.</div>`;
      return;
    }

    const byModule = new Map();
    filteredLessons.forEach(l => {
      if (!byModule.has(l.module_id)) byModule.set(l.module_id, []);
      byModule.get(l.module_id).push(l);
    });

    let html = '';
    MODULES.forEach(mod => {
      const items = byModule.get(mod.id);
      if (!items || items.length === 0) return;
      const isCollapsed = collapsedModules.has(mod.id) && currentFilter === 'all';
      const modDone = mod.lesson_ids.filter(id => isDone(id)).length;
      html += `<div class="module-group">`;
      html += `<div class="module-header ${mod.ve_focus ? 've-focus' : ''}" data-mod="${mod.id}">
        <span class="module-header-left">${isCollapsed ? ICONS.chevRight : ICONS.chevDown}<span>${escapeHtml(mod.short_title)}</span></span>
        <span class="mod-badge">${mod.ve_focus ? 'HOT · ' : ''}${modDone}/${mod.lesson_ids.length}</span>
      </div>`;
      if (!isCollapsed) {
        items.forEach(l => {
          const active = currentView === 'lesson' && currentLessonId === l.id;
          const done = isDone(l.id);
          const saved = isSaved(l.id);
          const hasNote = !!(state.notes[l.id] && state.notes[l.id].trim());
          html += `<div class="lesson-item ${active ? 'active' : ''} ${done ? 'done' : ''}" data-lesson="${l.id}">
            <span class="lesson-num">${done ? ICONS.check : lessonCode(l)}</span>
            <span class="lesson-item-title">${escapeHtml(shortTitle(l.title))}</span>
            <span class="lesson-item-icons">
              ${saved ? `<span title="Đã lưu">${ICONS.bookmarkFill}</span>` : ''}
              ${hasNote ? `<span title="Có ghi chú">${ICONS.note}</span>` : ''}
            </span>
          </div>`;
        });
      }
      html += `</div>`;
    });

    html += `<div style="padding:10px 8px 4px;border-top:1px solid var(--border);margin-top:8px;">
      <button type="button" class="shortcut-btn" id="navManifestSide" style="width:100%;">${ICONS.database}<span>Kiểm tra dữ liệu (${MANIFEST.total_fetched}/33)</span></button>
    </div>`;

    els.sidebarList.innerHTML = html;

    // Bind module toggles
    els.sidebarList.querySelectorAll('.module-header').forEach(h => {
      h.addEventListener('click', () => {
        const mid = Number(h.dataset.mod);
        if (collapsedModules.has(mid)) collapsedModules.delete(mid);
        else collapsedModules.add(mid);
        renderSidebar();
      });
    });

    // Bind lesson clicks
    els.sidebarList.querySelectorAll('.lesson-item').forEach(item => {
      item.addEventListener('click', () => {
        navigate(`lesson-${item.dataset.lesson}`);
        closeMobileSidebar();
      });
    });

    const manBtn = document.getElementById('navManifestSide');
    if (manBtn) {
      manBtn.addEventListener('click', () => {
        navigate('manifest');
        closeMobileSidebar();
      });
    }
  }

  function closeMobileSidebar() {
    els.sidebar.classList.remove('open');
    els.sidebarOverlay.classList.remove('open');
  }

  // Navigation via hash
  function navigate(route) {
    if (window.location.hash !== '#' + route) {
      window.location.hash = '#' + route;
    } else {
      handleRoute();
    }
  }

  function handleRoute() {
    const hash = (window.location.hash || '#dashboard').replace(/^#/, '');
    hideTooltip(true);
    closeSearch();

    if (hash.startsWith('lesson-')) {
      const id = parseInt(hash.replace('lesson-', ''), 10);
      if (LESSON_MAP.has(id)) {
        currentView = 'lesson';
        currentLessonId = id;
        state.lastLessonId = id;
        saveState();
        const l = LESSON_MAP.get(id);
        collapsedModules.delete(l.module_id);
        document.title = `${lessonCode(l)} · ${shortTitle(l.title)} | UA Insider`;
        renderLesson(l);
      } else {
        currentView = 'dashboard';
        document.title = 'UA Insider #1–#33 · Lộ Trình Chuyển Ngành UA Marketing';
        renderDashboard();
      }
    } else if (hash === 'glossary') {
      currentView = 'glossary';
      currentLessonId = null;
      document.title = 'Từ điển UA cho người mới | UA Insider';
      renderGlossary();
    } else if (hash === 'manifest') {
      currentView = 'manifest';
      currentLessonId = null;
      document.title = 'Báo cáo dữ liệu 33 bài gốc | UA Insider';
      renderManifest();
    } else {
      currentView = 'dashboard';
      currentLessonId = null;
      document.title = 'UA Insider #1–#33 · Lộ Trình Chuyển Ngành UA Marketing';
      renderDashboard();
    }

    els.mainContent.classList.toggle('wide', currentView !== 'lesson' || (currentLessonId && LESSON_MAP.get(currentLessonId) && (LESSON_MAP.get(currentLessonId).slides || LESSON_MAP.get(currentLessonId).sheets)));
    els.tocPanel.classList.toggle('visible', currentView === 'lesson');
    applyPreferences();
    renderSidebar();
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    updateReadProgress();
  }

  // ==========================================================================
  // DASHBOARD VIEW
  // ==========================================================================
  function renderDashboard() {
    const doneCount = CORE_LESSONS.filter(l => isDone(l.id)).length;
    const doneBonus = BONUS_LESSONS.filter(l => isDone(l.id)).length;
    const savedCount = state.bookmarks.length;
    const notesCount = Object.values(state.notes).filter(v => v && v.trim()).length;
    const pct = Math.round((doneCount / CORE_LESSONS.length) * 100);
    const totalWords = CORE_LESSONS.reduce((s, l) => s + (l.wordcount_extracted || 0), 0);

    const ringC = 2 * Math.PI * 46;
    const ringOffset = ringC - (ringC * pct) / 100;

    let nextLesson = null;
    if (state.lastLessonId && LESSON_MAP.has(state.lastLessonId) && !isDone(state.lastLessonId)) {
      nextLesson = LESSON_MAP.get(state.lastLessonId);
    } else if (state.lastLessonId) {
      nextLesson = CORE_LESSONS.find(l => l.id > state.lastLessonId && !isDone(l.id))
        || CORE_LESSONS.find(l => !isDone(l.id))
        || CORE_LESSONS[0];
    } else {
      nextLesson = CORE_LESSONS.find(l => !isDone(l.id)) || CORE_LESSONS[0];
    }
    const isResuming = !!(state.lastLessonId && !isDone(nextLesson.id) && doneCount < CORE_LESSONS.length);

    let html = `
      <section class="hero-bento">
        <div class="hero-bento-left">
          <div class="hero-watermark" aria-hidden="true">UA&gt;</div>
          <div class="hero-kicker"><span class="live-dot"></span><span>YouTube / Video Editor → UA Marketing</span></div>
          <h1 class="hero-title">Chuyển ngành sang<br><span class="mx-serif-accent">UA Marketing</span><span class="hero-dot">.</span></h1>
          <p class="hero-desc">
            Trọn bộ <strong>33 bài gốc của Long Phan</strong> kèm <strong>3 tài liệu Google Ads thực chiến</strong>,
            diễn giải bằng ẩn dụ YouTube/Video quen thuộc nhưng tập trung vào kỹ năng của một <strong>UA Marketer</strong>:
            đọc số (CPI, IPM, ROAS, LTV, eCPM), scale campaign &amp; brief creative.
          </p>
          <div class="hero-actions">
            <button type="button" class="btn btn-mint" id="heroStartBtn">
              ${ICONS.play}<span>${isResuming ? 'Học tiếp ' + lessonCode(nextLesson) : 'Bắt đầu ' + lessonCode(nextLesson)}</span>${ICONS.arrowRight}
            </button>
            <button type="button" class="btn btn-glass" id="heroVeTrackBtn">${ICONS.target}<span>Chặng lõi #13–#18</span></button>
            <button type="button" class="btn btn-glass" id="heroGlossaryBtn">${ICONS.book}<span>Từ điển (${GLOSSARY.length})</span></button>
          </div>
        </div>

        <div class="hero-bento-right">
          <div class="hero-radar-card">
            <div class="radar-ring-wrap">
              <svg class="radar-ring" viewBox="0 0 112 112" aria-hidden="true">
                <circle cx="56" cy="56" r="46" stroke="rgba(242,247,245,0.12)" stroke-width="8" fill="none"/>
                <circle cx="56" cy="56" r="46" stroke="#00f7a9" stroke-width="8" fill="none"
                  stroke-linecap="round"
                  stroke-dasharray="${ringC.toFixed(1)}"
                  stroke-dashoffset="${ringOffset.toFixed(1)}"
                  transform="rotate(-90 56 56)"/>
              </svg>
              <div class="radar-center">
                <div class="radar-pct">${pct}%</div>
                <div class="radar-sub">${doneCount}/${CORE_LESSONS.length} gốc</div>
              </div>
            </div>
            <div class="radar-meta">
              <div class="radar-row"><span>Bài bổ sung</span><strong>${doneBonus}/${BONUS_LESSONS.length}</strong></div>
              <div class="radar-row"><span>Đã lưu</span><strong>${savedCount}</strong></div>
              <div class="radar-row"><span>Ghi chú</span><strong>${notesCount}</strong></div>
            </div>
          </div>

          <button type="button" class="hero-next-card" id="continueBtn">
            <div class="hnc-top">
              <span class="cb-label"><span class="live-dot"></span><span>${isResuming && nextLesson.id === state.lastLessonId ? 'Đang học dở' : 'Bài tiếp theo'}</span></span>
              <span class="hnc-code">${lessonCode(nextLesson)}</span>
            </div>
            <div class="hnc-title">${escapeHtml(shortTitle(nextLesson.title))}</div>
            <div class="hnc-foot">
              <span>${escapeHtml(nextLesson.guide.difficulty)} · ~${nextLesson.guide.read_minutes} phút</span>
              <span class="hnc-go">Mở ngay ${ICONS.arrowRight}</span>
            </div>
          </button>
        </div>
      </section>

      <div class="ledger-strip" aria-label="Thống kê kho học liệu">
        <div class="ledger-item">
          <div class="ledger-num">${CORE_LESSONS.length}<span class="ledger-plus">+${BONUS_LESSONS.length}</span></div>
          <div class="ledger-lbl">Bài gốc &amp; thực chiến</div>
        </div>
        <div class="ledger-item">
          <div class="ledger-num">${totalWords.toLocaleString('vi-VN')}</div>
          <div class="ledger-lbl">Từ nội dung gốc</div>
        </div>
        <div class="ledger-item">
          <div class="ledger-num">160</div>
          <div class="ledger-lbl">Callout góc nhìn UA</div>
        </div>
        <div class="ledger-item">
          <div class="ledger-num">148</div>
          <div class="ledger-lbl">Câu hỏi tự kiểm tra</div>
        </div>
        <div class="ledger-item">
          <div class="ledger-num">${MANIFEST.images_downloaded_local + 15}</div>
          <div class="ledger-lbl">Ảnh HD offline</div>
        </div>
      </div>

      <div class="section-heading">
        <div>
          <div class="section-kicker">ROADMAP · 7 CHẶNG + BỔ SUNG</div>
          <span>Lộ trình học <span class="mx-serif-accent">từ nền tảng tới thực chiến</span></span>
        </div>
        <button type="button" class="icon-btn" id="dashManifestBtn" style="font-size:12px;">${ICONS.database}<span>Kiểm tra 33 bài gốc</span></button>
      </div>
      <div class="bento-roadmap">
    `;

    MODULES.forEach(mod => {
      const doneInMod = mod.lesson_ids.filter(id => isDone(id)).length;
      const modPct = Math.round((doneInMod / mod.lesson_ids.length) * 100);
      const chips = mod.lesson_ids.map(id => {
        const ls = LESSON_MAP.get(id);
        if (!ls) return '';
        const dCls = isDone(id) ? 'chip-done' : '';
        return `<button type="button" class="rm-chip ${dCls}" data-jump-chip="${id}" title="${escapeHtml(shortTitle(ls.title))}">${lessonCode(ls)}</button>`;
      }).join('');

      if (mod.is_bonus) {
        // Signature MagentX Sky-Blue Studio Showcase Band for BS1-BS3!
        const bonusCards = mod.lesson_ids.map(id => {
          const ls = LESSON_MAP.get(id);
          if (!ls) return '';
          return `
            <button type="button" class="sky-subcard" data-jump-chip="${id}">
              <div class="ssc-top">
                <span class="ssc-code">${lessonCode(ls)}</span>
                <span class="ssc-diff">${escapeHtml(ls.guide.difficulty)}</span>
              </div>
              <div class="ssc-title">${escapeHtml(shortTitle(ls.title))}</div>
              <div class="ssc-foot"><span>~${ls.guide.read_minutes} phút</span><span>Mở bài ${ICONS.arrowRight}</span></div>
            </button>
          `;
        }).join('');
        html += `
          <div class="bento-sky-band" data-open-lesson="${mod.lesson_ids[0]}">
            <div class="sky-head">
              <div>
                <div class="sky-kicker">TÀI LIỆU BỔ SUNG · ADS &amp; AI CREATIVE</div>
                <div class="sky-title">${escapeHtml(mod.title)}</div>
                <div class="sky-desc">${escapeHtml(mod.description)}</div>
              </div>
              <span class="sky-progress">${doneInMod}/${mod.lesson_ids.length} xong</span>
            </div>
            <div class="sky-grid">${bonusCards}</div>
          </div>
        `;
      } else if (mod.ve_focus) {
        // Signature Dark Obsidian Featured Banner for Chặng 4!
        html += `
          <div class="module-card bento-featured ve-highlight" data-open-lesson="${mod.lesson_ids[0]}">
            <div class="bf-left">
              <div class="mc-top">
                <span class="mc-range">${ICONS.flame} CHẶNG TRỌNG TÂM · #13 → #18</span>
                <span class="mc-progress">${doneInMod} / ${mod.lesson_ids.length} xong</span>
              </div>
              <div class="mc-title bf-title">${escapeHtml(mod.title)}</div>
              <div class="mc-desc">${escapeHtml(mod.description)}</div>
              <div class="rm-chips">${chips}</div>
            </div>
            <div class="bf-right">
              <div class="bf-big-num">04</div>
              <div class="progress-track" style="height:6px;width:100%;">
                <div class="progress-fill" style="width:${modPct}%"></div>
              </div>
              <span class="bf-cta">Vào chặng lõi ${ICONS.arrowRight}</span>
            </div>
          </div>
        `;
      } else {
        const range = `#${String(mod.lesson_ids[0]).padStart(2, '0')} → #${String(mod.lesson_ids[mod.lesson_ids.length - 1]).padStart(2, '0')}`;
        html += `
          <div class="module-card bento-std" data-open-lesson="${mod.lesson_ids[0]}">
            <div class="mc-top">
              <span class="mc-range">${range}</span>
              <span class="mc-stage-num">0${mod.id}</span>
            </div>
            <div class="mc-title">${escapeHtml(mod.title)}</div>
            <div class="mc-desc">${escapeHtml(mod.description)}</div>
            <div class="rm-chips">${chips}</div>
            <div class="mc-foot">
              <div class="progress-track" style="height:5px;flex:1;">
                <div class="progress-fill" style="width:${modPct}%"></div>
              </div>
              <span class="mc-progress">${doneInMod}/${mod.lesson_ids.length}</span>
            </div>
          </div>
        `;
      }
    });

    html += `</div>

      <div class="how-to-card">
        <div class="how-to-head">
          <span class="mx-icon-badge">${ICONS.bulb}</span>
          <h3>Quy trình 3 bước học hiệu quả cho <span class="mx-serif-accent">người chuyển ngành</span></h3>
        </div>
        <div class="how-to-grid">
          <div class="how-to-step">
            <div class="how-to-step-num">01 · KHỞI ĐỘNG</div>
            <strong>Đọc "Trước khi đọc" (30 giây)</strong>
            Nắm mục tiêu bài &amp; thuật ngữ mới. Bật nút <em>Tooltip</em> trên thanh đầu để bấm xem nghĩa ngay trong bài.
          </div>
          <div class="how-to-step">
            <div class="how-to-step-num">02 · HIỂU SÂU</div>
            <strong>Bật chế độ "Song song"</strong>
            Vừa đọc bài gốc của Long Phan vừa đối chiếu hộp <em>Góc nhìn UA Marketer</em> &amp; công thức tính số.
          </div>
          <div class="how-to-step">
            <div class="how-to-step-num">03 · CHỐT KIẾN THỨC</div>
            <strong>Làm Quiz &amp; ghi checklist UA</strong>
            Kiểm tra lại tư duy đọc số/scale campaign trước khi tick hoàn thành.
          </div>
        </div>
      </div>`;

    // Extra announcement post note
    const extra = MANIFEST.extra_non_numbered_posts || [];
    html += `
      <div class="author-footer-card">
        <strong>Ghi công nguồn & bản quyền nội dung gốc:</strong>
        Toàn bộ 33 bài viết gốc được thu thập công khai từ Substack
        <a href="https://longphan28blog.substack.com/archive?sort=new" target="_blank" rel="noopener">Long Phan | UA Insider</a>
        cho mục đích học tập cá nhân. Mỗi bài đều có liên kết quay về bài viết gốc.
        Các khung <em>Góc nhìn UA Marketer</em>, ví dụ tính số, <em>Tóm tắt 3 ý</em>, <em>Ứng dụng thực chiến</em> và <em>Quiz</em> là lớp biên tập bổ trợ học tập được tách bạch rõ ràng với lời tác giả.
        ${extra.length ? `<br><br><strong>Ghi chú kho lưu trữ:</strong> Ngoài 33 bài đánh số <code>#1–#33</code>, archive còn có 1 bài thông báo không đánh số: <a href="${escapeHtml(extra[0].url)}" target="_blank" rel="noopener">${escapeHtml(extra[0].title)}</a> (${escapeHtml(extra[0].date)}).` : ''}
      </div>
    `;

    els.mainContent.innerHTML = html;

    document.getElementById('heroStartBtn').addEventListener('click', () => navigate(`lesson-${nextLesson.id}`));
    document.getElementById('continueBtn').addEventListener('click', () => navigate(`lesson-${nextLesson.id}`));
    document.getElementById('heroVeTrackBtn').addEventListener('click', () => navigate('lesson-13'));
    document.getElementById('heroGlossaryBtn').addEventListener('click', () => navigate('glossary'));
    document.getElementById('dashManifestBtn').addEventListener('click', () => navigate('manifest'));
    els.mainContent.querySelectorAll('[data-jump-chip]').forEach(chip => {
      chip.addEventListener('click', e => {
        e.stopPropagation();
        navigate(`lesson-${chip.dataset.jumpChip}`);
      });
    });
    els.mainContent.querySelectorAll('[data-open-lesson]').forEach(card => {
      card.addEventListener('click', () => navigate(`lesson-${card.dataset.openLesson}`));
    });
  }

  // ==========================================================================
  // INLINE CALLOUT INSERTION + TERM HIGHLIGHTING
  // ==========================================================================
  function buildCalloutHtml(c) {
    let formulaHtml = '';
    if (c.formula && c.formula.expression) {
      formulaHtml = `
        <div class="formula-box">
          <div class="formula-eq">${escapeHtml(c.formula.expression)}</div>
          ${c.formula.meaning ? `<div class="formula-row"><strong>Giải nghĩa:</strong> ${escapeHtml(c.formula.meaning)}</div>` : ''}
          ${c.formula.example ? `<div class="formula-row"><strong>Ví dụ tính nhanh:</strong> ${escapeHtml(c.formula.example)}</div>` : ''}
          ${c.formula.benchmark ? `<div class="formula-row"><strong>Ý nghĩa cao/thấp:</strong> ${escapeHtml(c.formula.benchmark)}</div>` : ''}
        </div>
      `;
    }
    return `
      <aside class="inline-callout guide-layer-wrap" role="note">
        <div class="callout-label"><span class="mx-icon-badge mx-icon-badge-sm">${ICONS.bulb}</span><span>${escapeHtml(c.label || 'Góc nhìn UA Marketer')}</span></div>
        ${c.title ? `<div class="callout-title">${escapeHtml(c.title)}</div>` : ''}
        <p>${escapeHtml(c.body).replace(/\n/g, '<br>')}</p>
        ${formulaHtml}
      </aside>
    `;
  }

  function injectCalloutsAndIds(bodyHtml, callouts, lessonId) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div id="__root">${bodyHtml}</div>`, 'text/html');
    const root = doc.getElementById('__root');

    // Add heading IDs for TOC
    const headings = root.querySelectorAll('h2, h3, h4');
    const tocItems = [];
    headings.forEach((h, i) => {
      const text = h.textContent.trim();
      if (!text) return;
      const hid = `l${lessonId}-sec-${i}`;
      h.id = hid;
      tocItems.push({ id: hid, text, level: Number(h.tagName.substring(1)) });
    });

    // Place inline callouts right after the block element containing anchor_text
    const unplaced = [];
    const blocks = Array.from(root.querySelectorAll('h2, h3, h4, h5, p, ul, ol, blockquote, figure, table'));
    (callouts || []).forEach(c => {
      const anchor = (c.anchor_text || '').trim();
      if (!anchor) return;
      const normAnchor = anchor.replace(/\s+/g, ' ').toLowerCase();
      // Prefer deepest matching block (so we don't accidentally match a whole wrapper)
      let target = null;
      for (const el of blocks) {
        const txt = el.textContent.replace(/\s+/g, ' ').toLowerCase();
        if (txt.includes(normAnchor)) {
          target = el;
          // If it's a heading or paragraph, stop at first exact hit for natural reading order
          if (['H2', 'H3', 'H4', 'P', 'UL', 'OL', 'BLOCKQUOTE'].includes(el.tagName)) break;
        }
      }
      if (target) {
        const wrap = doc.createElement('div');
        wrap.innerHTML = buildCalloutHtml(c);
        target.insertAdjacentElement('afterend', wrap.firstElementChild);
      } else {
        unplaced.push(c);
      }
    });

    // Highlight glossary terms safely inside text nodes (skip headings, links, callout headers, formulas, buttons)
    const skipTags = new Set(['A', 'SCRIPT', 'STYLE', 'CODE', 'PRE', 'BUTTON', 'H1', 'H2', 'H3', 'H4', 'H5', 'FIGCAPTION']);
    const usedOnce = new Set(); // highlight first 3 occurrences per term in a lesson so reading stays clean
    const termCount = new Map();

    function walkText(node) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (skipTags.has(node.tagName)) return;
        if (node.classList && (node.classList.contains('callout-label') || node.classList.contains('formula-eq') || node.classList.contains('gl-term'))) return;
        Array.from(node.childNodes).forEach(walkText);
      } else if (node.nodeType === Node.TEXT_NODE) {
        const val = node.nodeValue;
        if (!val || !val.trim()) return;
        GLOSSARY_REGEX.lastIndex = 0;
        let match;
        let lastIdx = 0;
        let replaced = false;
        const frag = doc.createDocumentFragment();
        while ((match = GLOSSARY_REGEX.exec(val)) !== null) {
          const matchedText = match[0];
          const key = matchedText.toLowerCase();
          const entry = glossaryLookup.get(key);
          if (!entry) continue;
          // Strict case check for short acronyms
          if (STRICT_CASE_TERMS.has(entry.term) && matchedText !== entry.term && matchedText !== entry.term.toUpperCase()) {
            const isExactAlias = (entry.aliases || []).some(a => a.toLowerCase() === key && a.length > 4);
            if (!isExactAlias) continue;
          }
          const cnt = termCount.get(entry.term) || 0;
          if (cnt >= 3) continue; // avoid visual clutter
          termCount.set(entry.term, cnt + 1);
          usedOnce.add(entry.term);

          if (match.index > lastIdx) {
            frag.appendChild(doc.createTextNode(val.slice(lastIdx, match.index)));
          }
          const span = doc.createElement('span');
          span.className = 'gl-term';
          span.setAttribute('data-term', entry.term);
          span.setAttribute('tabindex', '0');
          span.textContent = matchedText;
          frag.appendChild(span);
          lastIdx = match.index + matchedText.length;
          replaced = true;
        }
        if (replaced) {
          if (lastIdx < val.length) {
            frag.appendChild(doc.createTextNode(val.slice(lastIdx)));
          }
          node.parentNode.replaceChild(frag, node);
        }
      }
    }
    walkText(root);

    // Append any unplaced callouts cleanly at the end of original section
    if (unplaced.length) {
      unplaced.forEach(c => {
        const wrap = doc.createElement('div');
        wrap.innerHTML = buildCalloutHtml(c);
        root.appendChild(wrap.firstElementChild);
      });
    }

    return { html: root.innerHTML, tocItems };
  }

  // Safe HTML text-node glossary highlighter (reusable inside Slides & Sheets!)
  function highlightTermsHtml(rawHtml) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<div id="__hl">${rawHtml}</div>`, 'text/html');
    const root = doc.getElementById('__hl');
    const termCount = new Map();
    const skipTags = new Set(['A', 'SCRIPT', 'STYLE', 'CODE', 'PRE', 'BUTTON']);
    function walk(node) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (skipTags.has(node.tagName)) return;
        if (node.classList && node.classList.contains('gl-term')) return;
        Array.from(node.childNodes).forEach(walk);
      } else if (node.nodeType === Node.TEXT_NODE) {
        const val = node.nodeValue;
        if (!val || !val.trim()) return;
        GLOSSARY_REGEX.lastIndex = 0;
        let match, lastIdx = 0, replaced = false;
        const frag = doc.createDocumentFragment();
        while ((match = GLOSSARY_REGEX.exec(val)) !== null) {
          const matchedText = match[0];
          const key = matchedText.toLowerCase();
          const entry = glossaryLookup.get(key);
          if (!entry) continue;
          if (STRICT_CASE_TERMS.has(entry.term) && matchedText !== entry.term && matchedText !== entry.term.toUpperCase()) {
            const isExactAlias = (entry.aliases || []).some(a => a.toLowerCase() === key && a.length > 4);
            if (!isExactAlias) continue;
          }
          const cnt = termCount.get(entry.term) || 0;
          if (cnt >= 4) continue;
          termCount.set(entry.term, cnt + 1);
          if (match.index > lastIdx) frag.appendChild(doc.createTextNode(val.slice(lastIdx, match.index)));
          const span = doc.createElement('span');
          span.className = 'gl-term';
          span.setAttribute('data-term', entry.term);
          span.setAttribute('tabindex', '0');
          span.textContent = matchedText;
          frag.appendChild(span);
          lastIdx = match.index + matchedText.length;
          replaced = true;
        }
        if (replaced) {
          if (lastIdx < val.length) frag.appendChild(doc.createTextNode(val.slice(lastIdx)));
          node.parentNode.replaceChild(frag, node);
        }
      }
    }
    walk(root);
    return root.innerHTML;
  }

  function bindGlossaryTermsIn(containerEl) {
    if (!containerEl) return;
    containerEl.querySelectorAll('.gl-term').forEach(el => {
      el.addEventListener('mouseenter', () => {
        if (!state.tooltips || pinnedTooltip) return;
        showTooltipForTerm(el.dataset.term, el, false);
      });
      el.addEventListener('mouseleave', () => {
        if (!pinnedTooltip) hideTooltip(false);
      });
      el.addEventListener('click', e => {
        if (!state.tooltips) return;
        e.stopPropagation();
        showTooltipForTerm(el.dataset.term, el, true);
      });
    });
  }

  // ==========================================================================
  // NATIVE-LIKE SLIDES VIEWER (BS2) & SHEETS WORKBOOK (BS3)
  // ==========================================================================
  function renderSlidesViewerHtml(lesson) {
    const slides = lesson.slides || [];
    const docLabel = lesson.doc_label || shortTitle(lesson.title);
    const isUnity = lesson.doc_accent === 'unity';
    const shortCover = isUnity ? 'Unity Ads' : 'GG ads';
    const iconSvg = isUnity
      ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#1e293b"/><path d="M12 7.2 16.5 9.8v4.4L12 16.8l-4.5-2.6V9.8L12 7.2Z" stroke="#00f7a9" stroke-width="1.7" stroke-linejoin="round"/></svg>`
      : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#f4b400"/><rect x="6.5" y="8" width="11" height="8" rx="1" fill="#fff"/></svg>`;
    const thumbs = slides.map((s, i) => {
      const isRedacted = /ĐÃ ẨN/i.test(s.title) || /\[ĐÃ ẨN/i.test(s.text || '');
      let thumbBody;
      if (s.img && s.num > 1) {
        thumbBody = `<img src="${escapeHtml(s.img)}" alt="Slide ${s.num}" loading="lazy">`;
      } else if (s.num === 1) {
        thumbBody = `<div class="sv-thumb-cover ${isUnity ? 'sv-thumb-unity' : ''}">${escapeHtml(shortCover)}</div>`;
      } else if (isRedacted) {
        thumbBody = `<div class="sv-thumb-cover sv-thumb-redacted">Ẩn</div>`;
      } else {
        thumbBody = `<div class="sv-thumb-cover sv-thumb-blank">Text</div>`;
      }
      return `
      <button type="button" class="sv-thumb ${i === 0 ? 'active' : ''}" data-slide-idx="${i}" title="Slide ${s.num}: ${escapeHtml(s.title)}">
        <span class="sv-thumb-num">${String(s.num).padStart(2, '0')}</span>
        ${thumbBody}
      </button>
    `;
    }).join('');

    return `
      <div class="slides-viewer ${isUnity ? 'sv-unity' : ''}" id="slidesViewer">
        <div class="sv-topbar">
          <div class="sv-brand">
            <span class="sv-icon" aria-hidden="true">
              ${iconSvg}
            </span>
            <div>
              <div class="sv-doc-title">${escapeHtml(docLabel)}</div>
              <div class="sv-doc-sub">${slides.length} slide · Dùng phím ← / → để chuyển trang · Bấm ảnh để phóng to 1:1</div>
            </div>
          </div>
          <div class="sv-actions">
            <span class="sv-counter" id="svCounter">01 / ${String(slides.length).padStart(2, '0')}</span>
            <button type="button" class="sv-btn" id="svToggleScroll">Cuộn dọc</button>
            <button type="button" class="sv-btn" id="svFullscreen">Toàn màn hình</button>
            ${lesson.url ? `<a class="sv-btn sv-btn-accent" href="${escapeHtml(lesson.url)}" target="_blank" rel="noopener">Slides gốc ↗</a>` : ''}
          </div>
        </div>

        <div class="sv-stage-wrap" id="svStageWrap">
          <button type="button" class="sv-nav sv-prev" id="svPrev" aria-label="Slide trước">‹</button>
          <div class="sv-slide-canvas" id="svCanvas"></div>
          <button type="button" class="sv-nav sv-next" id="svNext" aria-label="Slide tiếp theo">›</button>
        </div>

        <div class="sv-notes-bar" id="svNotesBar"></div>

        <div class="sv-filmstrip" id="svFilmstrip" role="tablist" aria-label="Danh sách ${slides.length} slide">
          ${thumbs}
        </div>
      </div>
      <div id="svScrollFallback" style="display:none;"></div>
    `;
  }

  function bindSlidesViewer(lesson, fallbackHtml) {
    const slides = lesson.slides || [];
    const viewer = document.getElementById('slidesViewer');
    if (!viewer || !slides.length) return;
    const docLabel = lesson.doc_label || shortTitle(lesson.title);
    const isUnity = lesson.doc_accent === 'unity';
    const canvas = document.getElementById('svCanvas');
    const counter = document.getElementById('svCounter');
    const notesBar = document.getElementById('svNotesBar');
    const filmstrip = document.getElementById('svFilmstrip');
    const prevBtn = document.getElementById('svPrev');
    const nextBtn = document.getElementById('svNext');
    const scrollFallback = document.getElementById('svScrollFallback');
    const toggleScrollBtn = document.getElementById('svToggleScroll');
    const fsBtn = document.getElementById('svFullscreen');

    let idx = 0;
    let isScrollMode = false;

    function showSlide(newIdx) {
      idx = Math.max(0, Math.min(slides.length - 1, newIdx));
      const s = slides[idx];
      const isRedacted = /ĐÃ ẨN/i.test(s.title) || /\[ĐÃ ẨN/i.test(s.text || '');
      counter.textContent = `${String(s.num).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      prevBtn.disabled = idx === 0;
      nextBtn.disabled = idx === slides.length - 1;

      if (s.num === 1) {
        canvas.innerHTML = `
          <div class="sv-cover-slide ${isUnity ? 'sv-cover-unity' : ''}">
            <div class="sv-cover-kicker">${escapeHtml(docLabel.toUpperCase())}</div>
            <div class="sv-cover-title">${escapeHtml(s.title || docLabel)}</div>
            <div class="sv-cover-sub">${highlightTermsHtml(escapeHtml(s.text).replace(/\n/g, '<br>'))}</div>
            <div class="sv-cover-pill">${slides.length} slide hướng dẫn từng bước →</div>
          </div>
        `;
      } else if (isRedacted) {
        canvas.innerHTML = `
          <div class="sv-content-slide sv-slide-text-only">
            <div class="sv-slide-head">
              <span class="sv-slide-num-tag sv-tag-redacted">SLIDE ${String(s.num).padStart(2, '0')} · ĐÃ ẨN BẢO MẬT</span>
              <div class="sv-slide-title">${escapeHtml(s.title)}</div>
            </div>
            <div class="sv-slide-redacted">
              <div class="sv-redacted-icon">${ICONS.shield}</div>
              <div class="sv-redacted-body">${escapeHtml(s.text).replace(/\n/g, '<br>')}</div>
            </div>
          </div>
        `;
      } else if (!s.img) {
        canvas.innerHTML = `
          <div class="sv-content-slide sv-slide-text-only">
            <div class="sv-slide-head">
              <span class="sv-slide-num-tag">SLIDE ${String(s.num).padStart(2, '0')}</span>
              <div class="sv-slide-title">${highlightTermsHtml(escapeHtml(s.title))}</div>
            </div>
            <div class="sv-slide-text-card">${highlightTermsHtml(escapeHtml(s.text).replace(/\n/g, '<br>'))}</div>
          </div>
        `;
      } else {
        canvas.innerHTML = `
          <div class="sv-content-slide">
            <div class="sv-slide-head">
              <span class="sv-slide-num-tag">SLIDE ${String(s.num).padStart(2, '0')}</span>
              <div class="sv-slide-title">${highlightTermsHtml(escapeHtml(s.title))}</div>
              <div class="sv-slide-text">${highlightTermsHtml(escapeHtml(s.text).replace(/\n/g, '<br>'))}</div>
            </div>
            <div class="sv-slide-img-wrap">
              <img src="${escapeHtml(s.img)}" alt="Slide ${s.num}: ${escapeHtml(s.title)}" id="svActiveImg" title="Bấm để phóng to 1:1">
            </div>
          </div>
        `;
        const activeImg = document.getElementById('svActiveImg');
        if (activeImg) activeImg.addEventListener('click', () => openLightbox(s.img, `Slide ${s.num}: ${s.title}`));
      }

      notesBar.innerHTML = `
        <span class="sv-note-tag">GÓC NHÌN UA MARKETER</span>
        <span class="sv-note-text">${highlightTermsHtml(escapeHtml(s.note))}</span>
      `;
      bindGlossaryTermsIn(canvas);
      bindGlossaryTermsIn(notesBar);

      filmstrip.querySelectorAll('.sv-thumb').forEach((t, ti) => {
        const active = ti === idx;
        t.classList.toggle('active', active);
        if (active) t.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });
    }

    prevBtn.addEventListener('click', () => showSlide(idx - 1));
    nextBtn.addEventListener('click', () => showSlide(idx + 1));
    filmstrip.querySelectorAll('.sv-thumb').forEach(btn => {
      btn.addEventListener('click', () => showSlide(Number(btn.dataset.slideIdx)));
    });

    toggleScrollBtn.addEventListener('click', () => {
      isScrollMode = !isScrollMode;
      if (isScrollMode) {
        scrollFallback.innerHTML = fallbackHtml;
        scrollFallback.style.display = 'block';
        document.getElementById('svStageWrap').style.display = 'none';
        notesBar.style.display = 'none';
        filmstrip.style.display = 'none';
        toggleScrollBtn.textContent = 'Xem dạng Slide';
        scrollFallback.querySelectorAll('.orig-figure img').forEach(img => {
          img.addEventListener('click', () => openLightbox(img.src, img.alt));
        });
      } else {
        scrollFallback.style.display = 'none';
        document.getElementById('svStageWrap').style.display = '';
        notesBar.style.display = '';
        filmstrip.style.display = '';
        toggleScrollBtn.textContent = 'Cuộn dọc';
      }
    });

    fsBtn.addEventListener('click', () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else viewer.requestFullscreen?.();
    });
    document.addEventListener('fullscreenchange', () => {
      const btn = document.getElementById('svFullscreen');
      if (btn) btn.textContent = document.fullscreenElement === viewer ? 'Thoát toàn màn hình' : 'Toàn màn hình';
    });

    // Keyboard arrow navigation when on BS2 slide mode
    if (window.__bs2KeyHandler) document.removeEventListener('keydown', window.__bs2KeyHandler);
    window.__bs2KeyHandler = e => {
      if (currentLessonId !== lesson.id || isScrollMode) return;
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      if (els.lightbox.classList.contains('open')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); showSlide(idx + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); showSlide(idx - 1); }
    };
    document.addEventListener('keydown', window.__bs2KeyHandler);

    showSlide(0);
  }

  function renderSheetsViewerHtml(lesson) {
    const sheets = lesson.sheets || [];
    const tabs = sheets.map((sh, i) => `
      <button type="button" class="sh-tab ${i === 0 ? 'active' : ''}" data-sheet-idx="${i}">
        <span class="sh-tab-dot"></span>${escapeHtml(sh.name)}
      </button>
    `).join('');

    return `
      <div class="sheets-viewer" id="sheetsViewer">
        <div class="sh-topbar">
          <div class="sh-brand">
            <span class="sh-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none"><rect x="3" y="3" width="18" height="18" rx="2.5" fill="#0f9d58"/><path d="M7 9h10M7 13h10M7 17h10M11 6v12" stroke="#fff" stroke-width="1.5"/></svg>
            </span>
            <div>
              <div class="sh-doc-title">Quy trình test game/app</div>
              <div class="sh-doc-sub">${sheets.length} sheet · Bấm bất kỳ ô nào để xem nội dung đầy đủ trên thanh fx</div>
            </div>
          </div>
          <div class="sh-actions">
            <input type="text" class="sh-search" id="shSearch" placeholder="Lọc dòng trong sheet...">
            <button type="button" class="sv-btn sh-fs-btn" id="shFullscreen">Toàn màn hình</button>
            ${lesson.url ? `<a class="sv-btn sh-btn-accent" href="${escapeHtml(lesson.url)}" target="_blank" rel="noopener">Sheets gốc ↗</a>` : ''}
          </div>
        </div>

        <div class="sh-fx-bar">
          <span class="sh-cell-ref" id="shCellRef">A1</span>
          <span class="sh-fx-label">fx</span>
          <div class="sh-fx-value" id="shFxValue">Bấm vào một ô bất kỳ để xem nội dung chi tiết tại đây.</div>
        </div>

        <div class="sh-grid-scroll" id="shGridScroll" tabindex="0" role="region" aria-label="Bảng tính Google Sheets"></div>

        <div class="sh-tabs-bar" role="tablist" aria-label="Các trang tính">
          <span class="sh-tabs-plus" aria-hidden="true">≡</span>
          ${tabs}
        </div>
      </div>
    `;
  }

  function bindSheetsViewer(lesson) {
    const sheets = lesson.sheets || [];
    const viewer = document.getElementById('sheetsViewer');
    if (!viewer || !sheets.length) return;
    const gridScroll = document.getElementById('shGridScroll');
    const cellRef = document.getElementById('shCellRef');
    const fxVal = document.getElementById('shFxValue');
    const searchEl = document.getElementById('shSearch');
    const shFsBtn = document.getElementById('shFullscreen');

    let activeSheetIdx = 0;
    let query = '';

    function renderGrid() {
      const sh = sheets[activeSheetIdx];
      const q = query.trim().toLowerCase();
      const colHeads = sh.cols.map((c, ci) =>
        `<th class="sh-col-hdr" style="min-width:${sh.col_widths[ci] || 180}px;">${c}</th>`
      ).join('');

      let bodyRows = '';
      sh.rows.forEach((r, ri) => {
        const joined = r.cells.join(' ').toLowerCase();
        if (q && r.type !== 'banner' && r.type !== 'header' && !joined.includes(q)) return;
        const rowNum = ri + 1;
        if (r.type === 'banner' || r.type === 'section' || r.type === 'subsection') {
          const cls = `sh-row-${r.type}`;
          const cellHtml = r.type === 'banner' ? escapeHtml(r.cells[0]) : highlightTermsHtml(escapeHtml(r.cells[0]));
          bodyRows += `<tr class="${cls}">
            <th class="sh-row-hdr">${rowNum}</th>
            <td colspan="${sh.cols.length}" class="sh-merged-cell" data-ref="A${rowNum}">${cellHtml}</td>
          </tr>`;
        } else {
          const rCls = r.type === 'header' ? 'sh-row-header' : '';
          const tds = r.cells.map((val, ci) => {
            const ref = `${sh.cols[ci]}${rowNum}`;
            const rawHtml = escapeHtml(val).replace(/\n/g, '<br>');
            const content = r.type === 'header' ? rawHtml : highlightTermsHtml(rawHtml);
            return `<td data-ref="${ref}" class="sh-cell">${content}</td>`;
          }).join('');
          bodyRows += `<tr class="${rCls}"><th class="sh-row-hdr">${rowNum}</th>${tds}</tr>`;
        }
      });

      gridScroll.innerHTML = `
        <table class="sh-table">
          <thead><tr><th class="sh-corner"></th>${colHeads}</tr></thead>
          <tbody>${bodyRows}</tbody>
        </table>
      `;

      gridScroll.querySelectorAll('td[data-ref]').forEach(td => {
        td.addEventListener('click', e => {
          if (e.target.closest && e.target.closest('.gl-term')) return;
          gridScroll.querySelectorAll('.sh-selected').forEach(x => x.classList.remove('sh-selected'));
          td.classList.add('sh-selected');
          cellRef.textContent = td.dataset.ref;
          fxVal.textContent = td.innerText.trim() || '(ô trống)';
        });
      });

      bindGlossaryTermsIn(gridScroll);

      const firstCell = gridScroll.querySelector('td[data-ref]');
      if (firstCell) {
        cellRef.textContent = firstCell.dataset.ref;
        fxVal.textContent = firstCell.innerText.trim();
      }
    }

    if (shFsBtn) {
      shFsBtn.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else viewer.requestFullscreen?.();
      });
      document.addEventListener('fullscreenchange', () => {
        const btn = document.getElementById('shFullscreen');
        if (btn) btn.textContent = document.fullscreenElement === viewer ? 'Thoát toàn màn hình' : 'Toàn màn hình';
      });
    }

    viewer.querySelectorAll('.sh-tab').forEach(btn => {
      btn.addEventListener('click', () => {
        activeSheetIdx = Number(btn.dataset.sheetIdx);
        viewer.querySelectorAll('.sh-tab').forEach(b => b.classList.toggle('active', b === btn));
        renderGrid();
      });
    });

    searchEl.addEventListener('input', e => {
      query = e.target.value;
      renderGrid();
    });

    renderGrid();
  }
  function renderLesson(lesson) {
    const mod = MODULES.find(m => m.id === lesson.module_id);
    const g = lesson.guide;
    const done = isDone(lesson.id);
    const saved = isSaved(lesson.id);
    const prevLesson = LESSON_MAP.get(lesson.id - 1);
    const nextLesson = LESSON_MAP.get(lesson.id + 1);

    const { html: enrichedBody, tocItems } = injectCalloutsAndIds(lesson.body_html, g.inline_callouts, lesson.id);

    // Quiz saved state
    const savedQuiz = state.quizAnswers[lesson.id] || {};
    const quizCount = (g.quiz || []).length;
    let correctCount = 0;
    let answeredCount = 0;
    (g.quiz || []).forEach((q, idx) => {
      if (savedQuiz[idx] !== undefined) {
        answeredCount++;
        if (savedQuiz[idx] === q.answer_index) correctCount++;
      }
    });

    const beforeTermsHtml = (g.before_reading.key_terms || []).map(t => {
      const hasEntry = findGlossaryEntry(t);
      return `<button class="term-pill" data-term-pill="${escapeHtml(t)}" title="${hasEntry ? 'Bấm để xem giải thích' : 'Thuật ngữ trong bài'}">${escapeHtml(t)}</button>`;
    }).join('');

    const html = `
      <div class="lesson-breadcrumb">
        <button id="bcHome">Trang chủ</button>
        <span>›</span>
        <span>${escapeHtml(mod ? mod.short_title : 'Lộ trình')}</span>
        <span>›</span>
        <strong style="color:var(--text);">Bài #${String(lesson.id).padStart(2, '0')}</strong>
      </div>

      <header class="lesson-header">
        <div class="lesson-badges">
          <span class="badge badge-num">${lesson.is_bonus ? 'Bài bổ sung · ' + lessonCode(lesson) : 'UA Insider ' + lessonCode(lesson)}</span>
          <span class="badge ${diffBadgeClass(g.difficulty)}">Độ khó: ${escapeHtml(g.difficulty)}</span>
          <span class="badge">${ICONS.clock}<span>~${g.read_minutes} phút đọc</span></span>
          <span class="badge">${ICONS.fileText}<span>${lesson.wordcount_extracted.toLocaleString('vi-VN')} từ ${lesson.is_bonus ? 'tài liệu' : 'gốc'}</span></span>
          <span class="badge badge-ok">${ICONS.shield}<span>${lesson.is_bonus ? 'Tài liệu bổ sung' : 'Đầy đủ 100%'}</span></span>
        </div>
        <h1 class="lesson-title">${escapeHtml(shortTitle(lesson.title))}</h1>
        ${lesson.subtitle ? `<p class="lesson-subtitle">${escapeHtml(lesson.subtitle)}</p>` : ''}
        <div class="lesson-meta-bar">
          <div class="lesson-meta-left">
            <span>Nguồn: <strong>${escapeHtml(lesson.author)}</strong></span>
            <span>·</span>
            <span>Cập nhật ${escapeHtml(lesson.date)}</span>
            ${lesson.url ? `<span>·</span><a href="${escapeHtml(lesson.url)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:3px;">Bài gốc Substack ${ICONS.arrowUpRight}</a>` : ''}
          </div>
          <div class="lesson-actions">
            <button type="button" class="icon-btn ${saved ? 'active' : ''}" id="bookmarkBtn">
              ${saved ? ICONS.bookmarkFill : ICONS.bookmark}<span>${saved ? 'Đã lưu' : 'Lưu bài'}</span>
            </button>
            <button type="button" class="btn ${done ? 'btn-success' : 'btn-primary'}" id="doneBtn" style="padding:7px 14px;font-size:12.5px;">
              ${done ? ICONS.checkCircle : ICONS.square}<span>${done ? 'Đã học xong' : 'Đánh dấu xong'}</span>
            </button>
          </div>
        </div>
      </header>

      <div class="mobile-mode-bar">
        <button type="button" class="mode-btn ${state.readingMode === 'both' ? 'active' : ''}" data-mode="both">Song song</button>
        <button type="button" class="mode-btn ${state.readingMode === 'orig' ? 'active' : ''}" data-mode="orig">Chỉ gốc</button>
        <button type="button" class="mode-btn ${state.readingMode === 'summary' ? 'active' : ''}" data-mode="summary">Tóm tắt</button>
      </div>

      <section class="before-box">
        <div class="before-box-head">
          <span class="before-box-title"><span class="mx-icon-badge mx-icon-badge-sm mx-icon-badge-sky">${ICONS.compass}</span><span>Trước khi đọc</span></span>
          <span style="font-size:11px;color:var(--info-heading);font-weight:700;text-transform:uppercase;letter-spacing:0.05em;">Lớp hướng dẫn · Không phải lời tác giả</span>
        </div>
        <p>${escapeHtml(g.before_reading.overview)}</p>
        <div class="before-terms">
          <span class="before-terms-label">Thuật ngữ mới:</span>
          ${beforeTermsHtml}
        </div>
      </section>

      <div class="orig-layer-wrap">
        <div class="layer-divider">
          <span class="layer-pill-orig">${ICONS.fileText}<span>${lesson.slides ? `Trình chiếu Google Slides gốc (${lesson.slides.length} slide tương tác)` : (lesson.sheets ? `Bảng tính Google Sheets gốc (${lesson.sheets.length} sheet tương tác)` : (lesson.is_bonus ? 'Nội dung tài liệu bổ sung (nguyên văn)' : 'Nội dung gốc — Long Phan | UA Insider'))}</span></span>
        </div>
        ${lesson.slides
          ? renderSlidesViewerHtml(lesson)
          : (lesson.sheets
            ? renderSheetsViewerHtml(lesson)
            : `<article class="orig-content" id="origArticle">${enrichedBody}</article>`)}
        <div class="source-note">
          <span>Nguồn: <strong>${escapeHtml(lesson.title)}</strong> — ${escapeHtml(lesson.author)} (${escapeHtml(lesson.date)})</span>
          ${lesson.url ? `<a href="${escapeHtml(lesson.url)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:3px;">Mở tài liệu gốc ${ICONS.arrowUpRight}</a>` : `<span>Tài liệu ngoài series #1–#33</span>`}
        </div>
      </div>

      <div class="guide-layer-wrap">
        <div class="layer-divider">
          <span class="layer-pill-guide">${ICONS.target}<span>Chốt bài &amp; Ứng dụng cho UA Marketer</span></span>
        </div>

        <section class="end-section summary-section" id="sec-summary">
          <h3><span class="mx-icon-badge">${ICONS.sparkles}</span><span>Tóm tắt 3 ý cốt lõi</span></h3>
          <ul class="summary-list">
            ${(g.summary_3 || []).map((item, i) => `
              <li><span class="sum-num">${i + 1}</span><span>${escapeHtml(item)}</span></li>
            `).join('')}
          </ul>
        </section>

        <section class="end-section ve-section" id="sec-ve">
          <h3><span class="mx-icon-badge">${ICONS.target}</span><span>Ứng dụng cho UA Marketer</span></h3>
          <ul class="ve-list">
            ${((g.ua_marketer_actions || g.video_editor_actions) || []).map(item => `
              <li><span class="ve-check">${ICONS.check}</span><span>${escapeHtml(item)}</span></li>
            `).join('')}
          </ul>
        </section>

        <section class="end-section quiz-section" id="sec-quiz">
          <h3><span class="mx-icon-badge mx-icon-badge-dark">${ICONS.brain}</span><span>Câu hỏi tự kiểm tra nhanh</span></h3>
          <div id="quizContainer">
            ${(g.quiz || []).map((q, qi) => {
              const picked = savedQuiz[qi];
              const isAnswered = picked !== undefined;
              return `
                <div class="quiz-card" data-qi="${qi}">
                  <div class="quiz-q">Câu ${qi + 1}: ${escapeHtml(q.question)}</div>
                  <div class="quiz-opts">
                    ${q.options.map((opt, oi) => {
                      let cls = '';
                      if (isAnswered) {
                        if (oi === q.answer_index) cls = 'correct';
                        else if (oi === picked) cls = 'wrong';
                      }
                      return `<button type="button" class="quiz-opt ${cls}" data-qi="${qi}" data-oi="${oi}" ${isAnswered ? 'disabled' : ''}>
                        <strong>${String.fromCharCode(65 + oi)}.</strong> ${escapeHtml(opt)}
                      </button>`;
                    }).join('')}
                  </div>
                  <div class="quiz-exp ${isAnswered ? 'show' : ''}">
                    ${isAnswered ? (picked === q.answer_index ? '<strong>Chính xác!</strong> ' : '<strong>Chưa đúng.</strong> ') + escapeHtml(q.explanation) : ''}
                  </div>
                </div>
              `;
            }).join('')}
          </div>
          <div class="quiz-score-bar">
            <span id="quizScoreText">Đã trả lời: ${answeredCount}/${quizCount} · Đúng: ${correctCount}/${quizCount}</span>
            <button type="button" class="icon-btn" id="quizResetBtn" style="height:30px;font-size:12px;">${ICONS.refresh}<span>Làm lại quiz</span></button>
          </div>
        </section>
      </div>

      <section class="notes-section" id="sec-notes">
        <div class="notes-head">
          <h3>${ICONS.note}<span>Ghi chú cá nhân &amp; bài học chuyển ngành UA</span></h3>
          <span class="notes-saved" id="noteSaved" role="status" aria-live="polite">Đã lưu tự động</span>
        </div>
        <textarea class="notes-textarea" id="noteInput" placeholder="Ghi lại ý tưởng test campaign, cách đọc chỉ số, câu hỏi phỏng vấn UA hoặc ý brief creative từ bài #${lesson.id}...">${escapeHtml(state.notes[lesson.id] || '')}</textarea>
      </section>

      <div style="display:flex;justify-content:center;margin:18px 0 8px;">
        <button type="button" class="btn ${done ? 'btn-success' : 'btn-primary'}" id="doneBtnBottom">
          ${done ? ICONS.checkCircle : ICONS.square}<span>${done ? 'Đã hoàn thành bài #' + String(lesson.id).padStart(2, '0') : 'Đánh dấu đã học xong bài #' + String(lesson.id).padStart(2, '0')}</span>
        </button>
      </div>

      <nav class="lesson-pager" aria-label="Điều hướng bài trước/sau">
        <button type="button" class="pager-btn" ${prevLesson ? '' : 'disabled'} id="prevBtn">
          <span class="pager-kicker">← Bài trước</span>
          <span class="pager-title">${prevLesson ? '#' + String(prevLesson.id).padStart(2, '0') + ' · ' + escapeHtml(shortTitle(prevLesson.title)) : 'Đang ở bài đầu tiên'}</span>
        </button>
        <button type="button" class="pager-btn next" ${nextLesson ? '' : 'disabled'} id="nextBtn">
          <span class="pager-kicker">Bài tiếp theo →</span>
          <span class="pager-title">${nextLesson ? '#' + String(nextLesson.id).padStart(2, '0') + ' · ' + escapeHtml(shortTitle(nextLesson.title)) : 'Đã tới bài cuối cùng (#33)'}</span>
        </button>
      </nav>
    `;

    els.mainContent.innerHTML = html;

    // Bind native-like Slides Viewer (BS2) or Sheets Workbook (BS3)
    if (lesson.slides) bindSlidesViewer(lesson, `<article class="orig-content">${enrichedBody}</article>`);
    if (lesson.sheets) bindSheetsViewer(lesson);

    // Build Table of Contents
    const fullToc = [
      ...tocItems,
      { id: 'sec-summary', text: 'Tóm tắt 3 ý cốt lõi', level: 2 },
      { id: 'sec-ve', text: 'Ứng dụng cho UA Marketer', level: 2 },
      { id: 'sec-quiz', text: 'Tự kiểm tra nhanh', level: 2 },
      { id: 'sec-notes', text: 'Ghi chú cá nhân', level: 2 },
    ];
    els.tocNav.innerHTML = fullToc.map(item =>
      `<a class="toc-link ${item.level >= 4 ? 'toc-sub' : ''}" href="#${item.id}" data-toc-id="${item.id}">${escapeHtml(item.text)}</a>`
    ).join('');
    els.tocNav.querySelectorAll('.toc-link').forEach(a => {
      a.addEventListener('click', e => {
        e.preventDefault();
        const target = document.getElementById(a.dataset.tocId);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
    setupTocObserver(fullToc.map(x => x.id));

    // Bind actions
    document.getElementById('bcHome').addEventListener('click', () => navigate('dashboard'));

    const toggleDone = () => {
      const idx = state.completed.indexOf(lesson.id);
      if (idx >= 0) state.completed.splice(idx, 1);
      else state.completed.push(lesson.id);
      saveState();
      renderSidebar();
      renderLesson(lesson);
      applyPreferences();
    };
    document.getElementById('doneBtn').addEventListener('click', toggleDone);
    document.getElementById('doneBtnBottom').addEventListener('click', toggleDone);

    document.getElementById('bookmarkBtn').addEventListener('click', () => {
      const idx = state.bookmarks.indexOf(lesson.id);
      if (idx >= 0) state.bookmarks.splice(idx, 1);
      else state.bookmarks.push(lesson.id);
      saveState();
      renderSidebar();
      renderLesson(lesson);
      applyPreferences();
    });

    if (prevLesson) document.getElementById('prevBtn').addEventListener('click', () => navigate(`lesson-${prevLesson.id}`));
    if (nextLesson) document.getElementById('nextBtn').addEventListener('click', () => navigate(`lesson-${nextLesson.id}`));

    // Mobile mode bar
    els.mainContent.querySelectorAll('.mobile-mode-bar .mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.readingMode = btn.dataset.mode;
        saveState();
        applyPreferences();
      });
    });

    // Notes autosave
    const noteInput = document.getElementById('noteInput');
    const noteSaved = document.getElementById('noteSaved');
    let noteTimer = null;
    noteInput.addEventListener('input', () => {
      state.notes[lesson.id] = noteInput.value;
      saveState();
      noteSaved.classList.add('show');
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => {
        noteSaved.classList.remove('show');
        renderSidebar();
      }, 900);
    });

    // Quiz interaction
    els.mainContent.querySelectorAll('.quiz-opt').forEach(btn => {
      btn.addEventListener('click', () => {
        const qi = Number(btn.dataset.qi);
        const oi = Number(btn.dataset.oi);
        if (!state.quizAnswers[lesson.id]) state.quizAnswers[lesson.id] = {};
        state.quizAnswers[lesson.id][qi] = oi;
        saveState();

        const q = g.quiz[qi];
        const card = btn.closest('.quiz-card');
        card.querySelectorAll('.quiz-opt').forEach(ob => {
          ob.disabled = true;
          const idx = Number(ob.dataset.oi);
          if (idx === q.answer_index) ob.classList.add('correct');
          else if (idx === oi) ob.classList.add('wrong');
        });
        const exp = card.querySelector('.quiz-exp');
        exp.innerHTML = (oi === q.answer_index ? '<strong>Chính xác!</strong> ' : '<strong>Chưa đúng.</strong> ') + escapeHtml(q.explanation);
        exp.classList.add('show');

        // Update score
        let ans = 0, cor = 0;
        g.quiz.forEach((qq, idx) => {
          const pk = state.quizAnswers[lesson.id][idx];
          if (pk !== undefined) { ans++; if (pk === qq.answer_index) cor++; }
        });
        document.getElementById('quizScoreText').textContent = `Đã trả lời: ${ans}/${g.quiz.length} · Đúng: ${cor}/${g.quiz.length}`;
      });
    });

    document.getElementById('quizResetBtn').addEventListener('click', () => {
      delete state.quizAnswers[lesson.id];
      saveState();
      renderLesson(lesson);
      applyPreferences();
    });

    // Bind glossary terms in lesson
    els.mainContent.querySelectorAll('.gl-term').forEach(el => {
      el.addEventListener('mouseenter', e => {
        if (!state.tooltips || pinnedTooltip) return;
        showTooltipForTerm(el.dataset.term, el, false);
      });
      el.addEventListener('mouseleave', () => {
        if (!pinnedTooltip) hideTooltip(false);
      });
      el.addEventListener('click', e => {
        if (!state.tooltips) return;
        e.stopPropagation();
        showTooltipForTerm(el.dataset.term, el, true);
      });
    });

    // Bind "Before Reading" term pills
    els.mainContent.querySelectorAll('.term-pill').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const entry = findGlossaryEntry(btn.dataset.termPill);
        if (entry) showTooltipForTerm(entry.term, btn, true);
        else {
          navigate('glossary');
        }
      });
    });

    // Bind image lightbox (opens high-res zoomable viewer)
    els.mainContent.querySelectorAll('.orig-figure img').forEach(img => {
      img.addEventListener('click', () => openLightbox(img.src, img.alt));
      img.addEventListener('error', () => {
        const orig = img.getAttribute('data-orig-src');
        if (orig && img.src !== orig) {
          img.src = orig;
        }
      });
    });
  }

  function setupTocObserver(ids) {
    if (activeTocObserver) activeTocObserver.disconnect();
    const links = new Map();
    els.tocNav.querySelectorAll('.toc-link').forEach(a => links.set(a.dataset.tocId, a));

    activeTocObserver = new IntersectionObserver(entries => {
      entries.forEach(ent => {
        if (ent.isIntersecting) {
          links.forEach(l => l.classList.remove('active'));
          const hit = links.get(ent.target.id);
          if (hit) hit.classList.add('active');
        }
      });
    }, { rootMargin: '-75px 0px -70% 0px', threshold: 0.01 });

    ids.forEach(id => {
      const el = document.getElementById(id);
      if (el) activeTocObserver.observe(el);
    });
  }

  // ==========================================================================
  // GLOSSARY TOOLTIP & VIEW
  // ==========================================================================
  function findGlossaryEntry(text) {
    if (!text) return null;
    const low = text.trim().toLowerCase();
    if (glossaryLookup.has(low)) return glossaryLookup.get(low);
    return GLOSSARY.find(e =>
      e.term.toLowerCase() === low ||
      low.includes(e.term.toLowerCase()) ||
      e.full.toLowerCase().includes(low)
    ) || null;
  }

  function showTooltipForTerm(termName, anchorEl, pin) {
    const entry = findGlossaryEntry(termName);
    if (!entry) return;
    pinnedTooltip = !!pin;
    // Keep tooltip visible even inside Slides / Sheets Fullscreen mode
    const fsEl = document.fullscreenElement;
    if (fsEl && els.glTooltip.parentElement !== fsEl) {
      fsEl.appendChild(els.glTooltip);
    } else if (!fsEl && els.glTooltip.parentElement !== document.body) {
      document.body.appendChild(els.glTooltip);
    }
    els.glTooltip.innerHTML = `
      <div class="tt-head">
        <span class="tt-term">${escapeHtml(entry.term)}</span>
        <button type="button" class="tt-close" id="ttCloseBtn" aria-label="Đóng">${ICONS.close}</button>
      </div>
      ${entry.full ? `<div class="tt-full">${escapeHtml(entry.full)}</div>` : ''}
      <div>${escapeHtml(entry.def)}</div>
      <div class="tt-ve"><strong>Với UA Marketer:</strong> ${escapeHtml(entry.ua || entry.ve)}</div>
    `;
    els.glTooltip.classList.add('open');

    const closeBtn = document.getElementById('ttCloseBtn');
    if (closeBtn) closeBtn.addEventListener('click', () => hideTooltip(true));

    // Position near anchor cleanly within viewport
    const rect = anchorEl.getBoundingClientRect();
    const ttW = Math.min(340, window.innerWidth - 24);
    els.glTooltip.style.maxWidth = ttW + 'px';
    const ttH = els.glTooltip.offsetHeight || 160;
    let left = rect.left;
    if (left + ttW > window.innerWidth - 12) left = window.innerWidth - ttW - 12;
    if (left < 12) left = 12;
    let top = rect.bottom + 8;
    if (top + ttH > window.innerHeight - 12) {
      top = Math.max(12, rect.top - ttH - 8);
    }
    els.glTooltip.style.left = left + 'px';
    els.glTooltip.style.top = top + 'px';
  }

  function hideTooltip(force) {
    if (force) pinnedTooltip = false;
    els.glTooltip.classList.remove('open');
    if (els.glTooltip.parentElement !== document.body) {
      document.body.appendChild(els.glTooltip);
    }
  }

  function renderGlossary() {
    const cats = ['Tất cả', ...Array.from(new Set(GLOSSARY.map(g => g.category)))];
    const renderCards = () => {
      const q = glossaryQuery.trim().toLowerCase();
      const filtered = GLOSSARY.filter(g => {
        if (glossaryCategory !== 'Tất cả' && g.category !== glossaryCategory) return false;
        if (!q) return true;
        return (
          g.term.toLowerCase().includes(q) ||
          (g.full || '').toLowerCase().includes(q) ||
          g.def.toLowerCase().includes(q) ||
          (g.ua || g.ve || '').toLowerCase().includes(q)
        );
      });
      const grid = document.getElementById('glossaryGrid');
      const countEl = document.getElementById('glossaryCount');
      countEl.textContent = `${filtered.length} / ${GLOSSARY.length} thuật ngữ`;
      if (!filtered.length) {
        grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--text-3);padding:32px;">Không tìm thấy thuật ngữ phù hợp.</div>`;
        return;
      }
      grid.innerHTML = filtered.map(g => `
        <article class="gl-card">
          <div class="gl-card-top">
            <div>
              <div class="gl-card-term">${escapeHtml(g.term)}</div>
              ${g.full ? `<div class="gl-card-full">${escapeHtml(g.full)}</div>` : ''}
            </div>
            <span class="gl-card-cat">${escapeHtml(g.category)}</span>
          </div>
          <div class="gl-card-def">${escapeHtml(g.def)}</div>
          <div class="gl-card-ve"><strong>Góc nhìn UA Marketer:</strong> ${escapeHtml(g.ua || g.ve)}</div>
          ${g.lessons && g.lessons.length ? `
            <div class="gl-card-lessons">
              <span style="font-size:11px;color:var(--text-3);align-self:center;margin-right:2px;">Xem trong bài:</span>
              ${g.lessons.map(id => `<button type="button" class="gl-lesson-link" data-jump="${id}">#${String(id).padStart(2, '0')}</button>`).join('')}
            </div>
          ` : ''}
        </article>
      `).join('');

      grid.querySelectorAll('.gl-lesson-link').forEach(btn => {
        btn.addEventListener('click', () => navigate(`lesson-${btn.dataset.jump}`));
      });
    };

    els.mainContent.innerHTML = `
      <div class="glossary-header">
        <div class="lesson-breadcrumb">
          <button id="glHome">Trang chủ</button>
          <span>›</span>
          <strong style="color:var(--text);">Từ điển UA cho người mới</strong>
        </div>
        <h1 class="lesson-title">Từ điển UA <span class="mx-serif-accent">cho người mới</span></h1>
        <p class="lesson-subtitle">
          Tổng hợp <strong>${GLOSSARY.length} thuật ngữ</strong> cốt lõi xuất hiện xuyên suốt 33 bài UA Insider —
          giải thích bằng ẩn dụ YouTube/Video quen thuộc, kèm cách dùng thực tế của một <strong>UA Marketer</strong>.
        </p>
      </div>

      <div class="glossary-controls">
        <input class="glossary-search" id="glossarySearch" type="text" placeholder="Tra cứu nhanh thuật ngữ (VD: CPI, Hook Rate, ROAS, SKAN...)" value="${escapeHtml(glossaryQuery)}">
        <span style="font-size:13px;color:var(--text-3);font-weight:600;" id="glossaryCount"></span>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:18px;" id="glossaryCats">
        ${cats.map(c => `<button type="button" class="filter-chip ${c === glossaryCategory ? 'active' : ''}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join('')}
      </div>

      <div class="glossary-grid" id="glossaryGrid"></div>
    `;

    document.getElementById('glHome').addEventListener('click', () => navigate('dashboard'));
    document.getElementById('glossarySearch').addEventListener('input', e => {
      glossaryQuery = e.target.value;
      renderCards();
    });
    document.getElementById('glossaryCats').querySelectorAll('.filter-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        glossaryCategory = btn.dataset.cat;
        document.getElementById('glossaryCats').querySelectorAll('.filter-chip').forEach(b =>
          b.classList.toggle('active', b.dataset.cat === glossaryCategory)
        );
        renderCards();
      });
    });

    renderCards();
  }

  // ==========================================================================
  // MANIFEST / DATA AUDIT VIEW
  // ==========================================================================
  function renderManifest() {
    const rows = MANIFEST.lessons.map(m => `
      <tr>
        <td><strong>#${String(m.id).padStart(2, '0')}</strong></td>
        <td><a href="#lesson-${m.id}" style="font-weight:600;">${escapeHtml(m.title)}</a></td>
        <td>${escapeHtml(m.date)}</td>
        <td><span class="badge badge-easy">${escapeHtml(m.status)}</span></td>
        <td style="text-align:right;">${m.wordcount_extracted.toLocaleString('vi-VN')}</td>
        <td style="text-align:right;">${m.images_local}/${m.images_count}</td>
        <td><a href="${escapeHtml(m.url)}" target="_blank" rel="noopener">Mở ↗</a></td>
      </tr>
    `).join('');

    els.mainContent.innerHTML = `
      <div class="lesson-breadcrumb">
        <button id="manHome">Trang chủ</button>
        <span>›</span>
        <strong style="color:var(--text);">Kiểm tra dữ liệu (Manifest)</strong>
      </div>
      <h1 class="lesson-title">Báo cáo tính đầy đủ <span class="mx-serif-accent">33 bài gốc</span></h1>
      <p class="lesson-subtitle">
        Nguồn: <a href="${escapeHtml(MANIFEST.source)}" target="_blank" rel="noopener">${escapeHtml(MANIFEST.source)}</a> ·
        Thu thập thành công <strong>${MANIFEST.total_fetched} / ${MANIFEST.total_expected} bài</strong> ·
        Thiếu: <strong>${MANIFEST.missing_numbers.length}</strong> ·
        Paywall: <strong>0</strong> ·
        Ảnh tải về local offline: <strong>${MANIFEST.images_downloaded_local} / ${MANIFEST.images_total}</strong>.
      </p>
      <div class="manifest-table-wrap">
        <table class="manifest-table">
          <thead>
            <tr>
              <th>Số</th>
              <th>Tiêu đề gốc</th>
              <th>Ngày đăng</th>
              <th>Trạng thái</th>
              <th style="text-align:right;">Số từ</th>
              <th style="text-align:right;">Ảnh local</th>
              <th>Gốc</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
    `;
    document.getElementById('manHome').addEventListener('click', () => navigate('dashboard'));
  }

  // ==========================================================================
  // FULL-TEXT SEARCH
  // ==========================================================================
  function stripSnippet(text, q, radius = 65) {
    const low = text.toLowerCase();
    const idx = low.indexOf(q.toLowerCase());
    if (idx < 0) return escapeHtml(text.slice(0, radius * 2)) + (text.length > radius * 2 ? '...' : '');
    const start = Math.max(0, idx - radius);
    const end = Math.min(text.length, idx + q.length + radius);
    const slice = text.slice(start, end);
    const safe = escapeHtml(slice);
    const re = new RegExp(`(${escapeRegex(escapeHtml(q))})`, 'gi');
    return (start > 0 ? '...' : '') + safe.replace(re, '<mark>$1</mark>') + (end < text.length ? '...' : '');
  }

  function runSearch(query) {
    const q = query.trim();
    els.searchClear.classList.toggle('show', q.length > 0);
    if (q.length < 2) {
      els.searchResults.classList.remove('open');
      return;
    }
    const ql = q.toLowerCase();
    const results = [];

    // 1. Glossary matches
    GLOSSARY.forEach(g => {
      const hay = `${g.term} ${g.full} ${g.def} ${g.ua || g.ve || ''}`;
      if (hay.toLowerCase().includes(ql)) {
        results.push({
          type: 'glossary',
          title: `${g.term}${g.full ? ' — ' + g.full : ''}`,
          snippet: stripSnippet(g.def, q),
          action: () => {
            glossaryQuery = g.term;
            glossaryCategory = 'Tất cả';
            navigate('glossary');
          }
        });
      }
    });

    // 2. Lesson matches (title + guide + original plain text)
    LESSONS.forEach(l => {
      const guideText = [
        l.guide.before_reading.overview,
        ...(l.guide.inline_callouts || []).map(c => `${c.title} ${c.body} ${c.formula ? c.formula.expression + ' ' + c.formula.example : ''}`),
        ...(l.guide.summary_3 || []),
        ...(l.guide.ua_marketer_actions || l.guide.video_editor_actions || [])
      ].join(' · ');

      const inTitle = l.title.toLowerCase().includes(ql);
      const inGuide = guideText.toLowerCase().includes(ql);
      const inOrig = l.plain_text.toLowerCase().includes(ql);

      if (inTitle || inGuide || inOrig) {
        const score = (inTitle ? 10 : 0) + (inGuide ? 4 : 0) + (inOrig ? 2 : 0);
        const snippetSource = inGuide ? guideText : (inOrig ? l.plain_text : l.guide.before_reading.overview);
        results.push({
          type: 'lesson',
          score,
          id: l.id,
          matchWhere: inTitle ? 'Tiêu đề' : (inGuide ? 'Góc nhìn UA' : 'Nội dung gốc'),
          title: `[${lessonCode(l)}] ${shortTitle(l.title)}`,
          snippet: stripSnippet(snippetSource, q),
          action: () => navigate(`lesson-${l.id}`)
        });
      }
    });

    results.sort((a, b) => (a.type === 'glossary' ? 1 : 0) - (b.type === 'glossary' ? 1 : 0) || (b.score || 0) - (a.score || 0));
    const shown = results.slice(0, 24);

    if (!shown.length) {
      els.searchResults.innerHTML = `<div class="sr-header"><span>Không tìm thấy kết quả cho "<strong>${escapeHtml(q)}</strong>"</span></div>`;
    } else {
      els.searchResults.innerHTML = `
        <div class="sr-header">
          <span>Tìm thấy <strong>${results.length}</strong> kết quả (hiển thị ${shown.length})</span>
          <span style="font-size:11px;">ESC để đóng</span>
        </div>
        ${shown.map((r, i) => `
          <div class="sr-item" data-sr="${i}">
            <div class="sr-top">
              <span class="sr-badge ${r.type === 'glossary' ? 'glossary' : ''}">
                ${r.type === 'glossary' ? 'Từ điển' : r.matchWhere}
              </span>
              <span class="sr-title">${escapeHtml(r.title)}</span>
            </div>
            <div class="sr-snippet">${r.snippet}</div>
          </div>
        `).join('')}
      `;
      els.searchResults.querySelectorAll('.sr-item').forEach(item => {
        item.addEventListener('click', () => {
          shown[Number(item.dataset.sr)].action();
          closeSearch();
        });
      });
    }
    els.searchResults.classList.add('open');
  }

  function closeSearch() {
    els.searchResults.classList.remove('open');
  }

  // ==========================================================================
  // GLOBAL EVENT BINDINGS
  // ==========================================================================
  els.brandHome.addEventListener('click', () => { navigate('dashboard'); closeMobileSidebar(); });
  els.navDashboard.addEventListener('click', () => { navigate('dashboard'); closeMobileSidebar(); });
  els.navGlossary.addEventListener('click', () => { navigate('glossary'); closeMobileSidebar(); });

  els.sidebarFilters.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      currentFilter = chip.dataset.filter;
      renderSidebar();
    });
  });

  els.menuBtn.addEventListener('click', () => {
    els.sidebar.classList.toggle('open');
    els.sidebarOverlay.classList.toggle('open');
  });
  els.sidebarOverlay.addEventListener('click', closeMobileSidebar);

  els.modeSwitch.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.readingMode = btn.dataset.mode;
      saveState();
      applyPreferences();
    });
  });

  els.tooltipToggle.addEventListener('click', () => {
    state.tooltips = !state.tooltips;
    if (!state.tooltips) hideTooltip(true);
    saveState();
    applyPreferences();
  });

  els.themeToggle.addEventListener('click', () => {
    document.documentElement.classList.add('theme-switching');
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    saveState();
    applyPreferences();
    void document.documentElement.offsetHeight;
    requestAnimationFrame(() => {
      document.documentElement.classList.remove('theme-switching');
    });
  });

  let searchTimer = null;
  els.searchInput.addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runSearch(e.target.value), 120);
  });
  els.searchInput.addEventListener('focus', () => {
    if (els.searchInput.value.trim().length >= 2) runSearch(els.searchInput.value);
  });
  els.searchClear.addEventListener('click', () => {
    els.searchInput.value = '';
    els.searchClear.classList.remove('show');
    closeSearch();
    els.searchInput.focus();
  });

  document.addEventListener('click', e => {
    if (!els.searchResults.contains(e.target) && !els.searchInput.contains(e.target)) {
      closeSearch();
    }
    if (!els.glTooltip.contains(e.target) && !e.target.classList.contains('gl-term') && !e.target.classList.contains('term-pill')) {
      hideTooltip(true);
    }
  });

  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      els.searchInput.focus();
      els.searchInput.select();
    } else if (e.key === 'Escape') {
      closeSearch();
      hideTooltip(true);
      closeLightbox();
      closeMobileSidebar();
    }
  });

  // Zoomable High-Res Image Lightbox (works even when inside Slides Fullscreen!)
  let lbScale = 0; // 0 = fit screen, >0 = native % scale
  const lbStage = document.getElementById('lbStage');
  const lbZoomLabel = document.getElementById('lbZoomLabel');
  function closeLightbox() {
    els.lightbox.classList.remove('open');
    if (els.lightbox.parentElement !== document.body) {
      document.body.appendChild(els.lightbox);
    }
  }
  function applyLbZoom() {
    if (lbScale === 0) {
      lbStage.classList.remove('zoomed');
      els.lightboxImg.style.width = '';
      lbZoomLabel.textContent = 'Vừa màn hình';
    } else {
      lbStage.classList.add('zoomed');
      const natW = els.lightboxImg.naturalWidth || 1280;
      els.lightboxImg.style.width = Math.round(natW * lbScale) + 'px';
      lbZoomLabel.textContent = Math.round(lbScale * 100) + '%';
    }
  }
  function openLightbox(src, alt) {
    // Ensure lightbox renders above fullscreen element if active
    const fsEl = document.fullscreenElement;
    if (fsEl && els.lightbox.parentElement !== fsEl) {
      fsEl.appendChild(els.lightbox);
    } else if (!fsEl && els.lightbox.parentElement !== document.body) {
      document.body.appendChild(els.lightbox);
    }
    els.lightboxImg.src = src;
    els.lightboxImg.alt = alt || 'Ảnh phóng to';
    lbScale = 0;
    applyLbZoom();
    els.lightbox.classList.add('open');
  }
  document.getElementById('lbZoomIn').addEventListener('click', e => {
    e.stopPropagation();
    lbScale = lbScale === 0 ? 1 : Math.min(2.5, +(lbScale + 0.25).toFixed(2));
    applyLbZoom();
  });
  document.getElementById('lbZoomOut').addEventListener('click', e => {
    e.stopPropagation();
    if (lbScale === 0) return;
    lbScale = lbScale <= 0.75 ? 0 : +(lbScale - 0.25).toFixed(2);
    applyLbZoom();
  });
  document.getElementById('lbReset').addEventListener('click', e => {
    e.stopPropagation();
    lbScale = lbScale === 1 ? 0 : 1;
    applyLbZoom();
  });
  document.getElementById('lbClose').addEventListener('click', e => {
    e.stopPropagation();
    closeLightbox();
  });
  els.lightboxImg.addEventListener('click', e => {
    e.stopPropagation();
    lbScale = lbScale === 0 ? 1 : 0;
    applyLbZoom();
  });
  lbStage.addEventListener('click', e => {
    if (e.target === lbStage) closeLightbox();
  });

  window.addEventListener('hashchange', handleRoute);

  // Reading progress bar along sticky topbar bottom edge
  const readBar = document.getElementById('readProgressBar');
  function updateReadProgress() {
    if (!readBar) return;
    if (currentView !== 'lesson') { readBar.style.width = '0%'; return; }
    const docEl = document.documentElement;
    const max = Math.max(1, docEl.scrollHeight - docEl.clientHeight);
    const pct = Math.min(100, Math.max(0, (window.scrollY / max) * 100));
    readBar.style.width = pct.toFixed(1) + '%';
  }
  window.addEventListener('scroll', updateReadProgress, { passive: true });
  window.addEventListener('hashchange', () => setTimeout(updateReadProgress, 50));

  // Boot!
  handleRoute();
})();
