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

  // Role-based visibility helpers (bonus BS1-BS6 restricted to admin)
  function canViewBonus() {
    if (!window.UA_AUTH || !window.UA_AUTH.isAuthenticated()) return false;
    return typeof window.UA_AUTH.canViewBonus === 'function'
      ? window.UA_AUTH.canViewBonus() === true
      : false;
  }
  function getVisibleLessons() {
    return canViewBonus() ? LESSONS : CORE_LESSONS;
  }
  function getVisibleBonusLessons() {
    return canViewBonus() ? BONUS_LESSONS : [];
  }
  function getVisibleModules() {
    return canViewBonus() ? MODULES : MODULES.filter(m => !m.is_bonus);
  }
  function isLessonVisible(id) {
    const ls = LESSON_MAP.get(id);
    return Boolean(ls && (!ls.is_bonus || canViewBonus()));
  }

  let noticeTimer = null;
  function showNotice(msg) {
    let el = document.getElementById('uaNoticeToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'uaNoticeToast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.style.cssText = 'position:fixed;bottom:24px;left:50%;transform:translateX(-50%);z-index:9999;background:#0f172a;color:#f8fafc;border:1px solid rgba(0,247,169,0.35);border-radius:10px;padding:10px 18px;font-size:13.5px;font-weight:500;box-shadow:0 12px 32px rgba(0,0,0,0.28);max-width:92vw;text-align:center;transition:opacity 0.25s ease;pointer-events:none;';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = '1';
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => {
      el.style.opacity = '0';
    }, 4000);
  }

  function computeCorpusStats(list) {
    const imgs = new Set();
    const vids = new Set();
    let callouts = 0;
    let quizzes = 0;
    let wordsCore = 0;
    list.forEach(l => {
      if (!l.is_bonus) wordsCore += (l.wordcount_extracted || 0);
      callouts += ((l.guide && l.guide.inline_callouts) || []).length;
      quizzes += ((l.guide && l.guide.quiz) || []).length;
      const html = l.body_html || '';
      for (const m of html.matchAll(/assets\/images\/([^"'\s>]+)/g)) imgs.add(m[1]);
      for (const m of html.matchAll(/assets\/videos\/([^"'\s>]+)/g)) vids.add(m[1]);
      (l.slides || []).forEach(s => {
        if (s.img) {
          const mm = s.img.match(/assets\/images\/(.+)/);
          if (mm) imgs.add(mm[1]);
        }
      });
    });
    return {
      wordsCore,
      callouts,
      quizzes,
      images: imgs.size || MANIFEST.images_downloaded_local,
      videos: vids.size,
    };
  }

  // Live-computed corpus stats (never drift out of sync with data)
  const CORPUS_STATS = computeCorpusStats(LESSONS);
  const CORE_STATS = computeCorpusStats(CORE_LESSONS);

  const lessonCode = l => (l.code ? l.code : '#' + String(l.id).padStart(2, '0'));
  const lessonCodeById = id => {
    const ls = LESSON_MAP.get(id);
    return ls ? lessonCode(ls) : '#' + String(id).padStart(2, '0');
  };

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
    video: svgIcon('<rect x="2.5" y="5.5" width="14" height="13" rx="2.5"/><path d="m16.5 10 5-3v10l-5-3Z"/>', 'ic ic-sm'),
    captions: svgIcon('<rect x="2.5" y="4.5" width="19" height="15" rx="2.5"/><path d="M7 12h3.5M7 15.5h6M13.5 12H17M15.5 15.5H17"/>', 'ic ic-sm'),
    download: svgIcon('<path d="M12 4v11m0 0-4-4m4 4 4-4M4 19h16"/>', 'ic ic-sm'),
  };

  // Full narrated lecture videos embedded per lesson (works offline via file:// and http://)
  const LECTURE_VIDEOS = {
    1: {
      src: 'assets/videos/lesson-1-lecture.mp4',
      poster: 'assets/videos/lesson-1-lecture-poster.png',
      srt: 'assets/videos/lesson-1-lecture.srt',
      vtt: 'assets/videos/lesson-1-lecture.vtt',
      duration: '13:31',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 168, label: 'Mở đầu bài gốc' },
        { time: 200, label: 'Ai đang tham gia trong hệ sinh thái này?' },
        { time: 351, label: 'Ai là người cầm đằng chuôi?' },
        { time: 488, label: 'Kết lại' },
        { time: 526, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 610, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 794, label: 'Kết thúc' },
      ],
    },
    2: {
      src: 'assets/videos/lesson-2-lecture.mp4',
      poster: 'assets/videos/lesson-2-lecture-poster.png',
      srt: 'assets/videos/lesson-2-lecture.srt',
      vtt: 'assets/videos/lesson-2-lecture.vtt',
      duration: '15:04',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 179, label: 'Mở đầu bài gốc' },
        { time: 208, label: 'UA là gì? Làm sao để kéo người dùng về app?' },
        { time: 301, label: 'Mục tiêu thật sự của UA không phải là install' },
        { time: 366, label: 'Chạy theo CPI hay tối ưu ROAS?' },
        { time: 493, label: 'UA không chỉ là media buying' },
        { time: 563, label: 'Những chỉ số căn bản người làm UA phải hiểu' },
        { time: 597, label: 'Kết lại' },
        { time: 635, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 715, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 885, label: 'Kết thúc' },
      ],
    },
    3: {
      src: 'assets/videos/lesson-3-lecture.mp4',
      poster: 'assets/videos/lesson-3-lecture-poster.png',
      srt: 'assets/videos/lesson-3-lecture.srt',
      vtt: 'assets/videos/lesson-3-lecture.vtt',
      duration: '14:29',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 22, label: 'Trước khi đọc' },
        { time: 154, label: 'Mở đầu bài gốc' },
        { time: 209, label: 'Giống nhau: Cùng là mang người dùng về' },
        { time: 248, label: 'Khác nhau #1: Mục tiêu khác nhau' },
        { time: 298, label: 'Khác nhau #2: Môi trường đo lường khác nhau' },
        { time: 362, label: 'Khác nhau #3: Chỉ số khác nhau' },
        { time: 413, label: 'Khác nhau #4: Attribution và công cụ đo lường' },
        { time: 438, label: 'Khác nhau #5: Cách test và phân bổ ngân sách' },
        { time: 464, label: 'Muốn chuyển sang UA: Cần thay đổi tư duy gì?' },
        { time: 537, label: 'Kết lại' },
        { time: 569, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 659, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 849, label: 'Kết thúc' },
      ],
    },
    4: {
      src: 'assets/videos/lesson-4-lecture.mp4',
      poster: 'assets/videos/lesson-4-lecture-poster.png',
      srt: 'assets/videos/lesson-4-lecture.srt',
      vtt: 'assets/videos/lesson-4-lecture.vtt',
      duration: '12:52',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 21, label: 'Trước khi đọc' },
        { time: 167, label: 'Mở đầu bài gốc' },
        { time: 218, label: '1. Ads: Kiếm tiền từ quảng cáo' },
        { time: 328, label: '2. In-App Purchase (IAP): Bán hàng trong app' },
        { time: 358, label: '3. Subscription: Thu tiền theo tháng/năm' },
        { time: 416, label: '4. Freemium: Dùng thử trước, trả phí sau' },
        { time: 477, label: 'Kết lại' },
        { time: 500, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 589, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 754, label: 'Kết thúc' },
      ],
    },
    5: {
      src: 'assets/videos/lesson-5-lecture.mp4',
      poster: 'assets/videos/lesson-5-lecture-poster.png',
      srt: 'assets/videos/lesson-5-lecture.srt',
      vtt: 'assets/videos/lesson-5-lecture.vtt',
      duration: '12:36',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 21, label: 'Trước khi đọc' },
        { time: 123, label: 'Mở đầu bài gốc' },
        { time: 151, label: 'CPI là gì?' },
        { time: 242, label: 'Vì sao CPI thấp chưa chắc đã tốt?' },
        { time: 300, label: 'Vậy khi nào CPI quan trọng?' },
        { time: 358, label: 'Cân bằng CPI và chất lượng user' },
        { time: 382, label: 'Câu chuyện từ thực tế' },
        { time: 449, label: 'Kết lại' },
        { time: 471, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 548, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 738, label: 'Kết thúc' },
      ],
    },
    6: {
      src: 'assets/videos/lesson-6-lecture.mp4',
      poster: 'assets/videos/lesson-6-lecture-poster.png',
      srt: 'assets/videos/lesson-6-lecture.srt',
      vtt: 'assets/videos/lesson-6-lecture.vtt',
      duration: '13:14',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 141, label: 'Mở đầu bài gốc' },
        { time: 179, label: 'ROAS là gì?' },
        { time: 288, label: 'Vì sao ROAS quan trọng hơn CPI?' },
        { time: 308, label: 'ROAS bao nhiêu là tốt?' },
        { time: 371, label: 'Những sai lầm hay gặp khi dùng ROAS' },
        { time: 433, label: 'Làm sao để cải thiện ROAS?' },
        { time: 488, label: 'Kết lại' },
        { time: 517, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 611, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 776, label: 'Kết thúc' },
      ],
    },
    7: {
      src: 'assets/videos/lesson-7-lecture.mp4',
      poster: 'assets/videos/lesson-7-lecture-poster.png',
      srt: 'assets/videos/lesson-7-lecture.srt',
      vtt: 'assets/videos/lesson-7-lecture.vtt',
      duration: '15:09',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 21, label: 'Trước khi đọc' },
        { time: 152, label: 'Mở đầu bài gốc' },
        { time: 190, label: '1. Unpublished – App bị gỡ xuống (nhẹ nhất)' },
        { time: 252, label: '2. Rejected – Chưa kịp lên store đã bị từ chối' },
        { time: 294, label: '3. Removed – App từng live nhưng bị gỡ xuống' },
        { time: 362, label: '4. Suspended – Đình chỉ vĩnh viễn (mất app)' },
        { time: 438, label: '5. Terminated – Mất luôn tài khoản' },
        { time: 503, label: 'Làm sao để không “chết oan”?' },
        { time: 560, label: 'Kết luận' },
        { time: 601, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 709, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 892, label: 'Kết thúc' },
      ],
    },
    8: {
      src: 'assets/videos/lesson-8-lecture.mp4',
      poster: 'assets/videos/lesson-8-lecture-poster.png',
      srt: 'assets/videos/lesson-8-lecture.srt',
      vtt: 'assets/videos/lesson-8-lecture.vtt',
      duration: '19:06',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 217, label: 'Mở đầu bài gốc' },
        { time: 264, label: 'Hành trình của một user – nhìn từ góc của n...' },
        { time: 292, label: '1. Impression – Khi user nhìn thấy bạn lần đầu' },
        { time: 406, label: '2. Click – Khi user bắt đầu tò mò' },
        { time: 507, label: '3. App Store/CH Play – “Trang bán hàng” qua...' },
        { time: 617, label: '4. Install – Khi user bắt đầu “xuống tiền”...' },
        { time: 701, label: '5. First Open & Onboarding – Cài xong rồi,...' },
        { time: 773, label: '6. Value – Khi user thật sự tạo ra doanh thu' },
        { time: 810, label: 'Kết lại' },
        { time: 837, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 945, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1129, label: 'Kết thúc' },
      ],
    },
    9: {
      src: 'assets/videos/lesson-9-lecture.mp4',
      poster: 'assets/videos/lesson-9-lecture-poster.png',
      srt: 'assets/videos/lesson-9-lecture.srt',
      vtt: 'assets/videos/lesson-9-lecture.vtt',
      duration: '20:15',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 161, label: 'Mở đầu bài gốc' },
        { time: 235, label: 'Phần 1. Vì sao người làm UA cần hiểu Policy' },
        { time: 263, label: 'Phần 2. 4 nhóm Policy chính của Google Ads' },
        { time: 349, label: '1. Misleading Ad Design – Quảng cáo “dụ click”' },
        { time: 469, label: '2. Destination Not Working – Đích đến lỗi h...' },
        { time: 536, label: '3. Symbols, Punctuation & Capitalization –...' },
        { time: 630, label: '4. Clickbait Messaging' },
        { time: 660, label: '5. Trademark / Copyright' },
        { time: 721, label: '6. Unidentified Business – Doanh nghiệp khô...' },
        { time: 761, label: '7. Image & Video Quality – Hình ảnh xấu, vi...' },
        { time: 811, label: 'Phần 4. Khi nào nên “cãi”, khi nào nên “né”' },
        { time: 864, label: 'Kết bài: Hiểu luật để chơi lâu, và scale th...' },
        { time: 905, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1007, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1197, label: 'Kết thúc' },
      ],
    },
    10: {
      src: 'assets/videos/lesson-10-lecture.mp4',
      poster: 'assets/videos/lesson-10-lecture-poster.png',
      srt: 'assets/videos/lesson-10-lecture.srt',
      vtt: 'assets/videos/lesson-10-lecture.vtt',
      duration: '23:00',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 22, label: 'Trước khi đọc' },
        { time: 186, label: 'Mở đầu bài gốc' },
        { time: 1046, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1161, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1363, label: 'Kết thúc' },
      ],
    },
    11: {
      src: 'assets/videos/lesson-11-lecture.mp4',
      poster: 'assets/videos/lesson-11-lecture-poster.png',
      srt: 'assets/videos/lesson-11-lecture.srt',
      vtt: 'assets/videos/lesson-11-lecture.vtt',
      duration: '27:34',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 240, label: 'Mở đầu bài gốc' },
        { time: 1329, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1439, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1637, label: 'Kết thúc' },
      ],
    },
    12: {
      src: 'assets/videos/lesson-12-lecture.mp4',
      poster: 'assets/videos/lesson-12-lecture-poster.png',
      srt: 'assets/videos/lesson-12-lecture.srt',
      vtt: 'assets/videos/lesson-12-lecture.vtt',
      duration: '24:24',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 211, label: 'Mở đầu bài gốc' },
        { time: 250, label: '1. eCPM là gì?' },
        { time: 279, label: '2. Công thức tính eCPM' },
        { time: 378, label: '3. Tại sao không dùng CPM mà phải là eCPM?' },
        { time: 410, label: '4. Tam giác quyền lực: CPI - eCPM - Creative' },
        { time: 585, label: '5. Các yếu tố ảnh hưởng đến biến động eCPM' },
        { time: 822, label: '6. Xử lý khủng hoảng khi eCPM bị gãy' },
        { time: 970, label: '7. Cách tối ưu eCPM để tăng LTV' },
        { time: 1045, label: '8. eCPM và câu chuyện của người làm UA' },
        { time: 1113, label: 'KẾT LUẬN' },
        { time: 1174, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1289, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1447, label: 'Kết thúc' },
      ],
    },
    13: {
      src: 'assets/videos/lesson-13-lecture.mp4',
      poster: 'assets/videos/lesson-13-lecture-poster.png',
      srt: 'assets/videos/lesson-13-lecture.srt',
      vtt: 'assets/videos/lesson-13-lecture.vtt',
      duration: '15:43',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 22, label: 'Trước khi đọc' },
        { time: 156, label: 'Mở đầu bài gốc' },
        { time: 173, label: 'Cái Bẫy Tâm Lý' },
        { time: 282, label: '1. Bản Chất Máy Học' },
        { time: 336, label: '2. Điều Kiện Tốt Nghiệp' },
        { time: 433, label: '3. 4 Lỗi Reset Máy Học' },
        { time: 524, label: '4. Chiến Thuật Sinh Tồn' },
        { time: 614, label: 'Kết Luận' },
        { time: 655, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 746, label: 'Quiz (4 câu + 5s)' },
        { time: 922, label: 'Kết thúc' },
      ],
    },
    14: {
      src: 'assets/videos/lesson-14-lecture.mp4',
      poster: 'assets/videos/lesson-14-lecture-poster.png',
      srt: 'assets/videos/lesson-14-lecture.srt',
      vtt: 'assets/videos/lesson-14-lecture.vtt',
      duration: '17:43',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 21, label: 'Trước khi đọc' },
        { time: 146, label: 'Mở đầu bài gốc' },
        { time: 156, label: 'Cái Bẫy Kinh Điển' },
        { time: 205, label: '1. Scale trên Facebook Ads' },
        { time: 326, label: '2. Scale trên Google Ads' },
        { time: 413, label: '3. Scale trên TikTok Ads' },
        { time: 469, label: 'Spark Ads & UGC' },
        { time: 599, label: '4. Khi nào cần phanh gấp?' },
        { time: 725, label: 'Kết luận' },
        { time: 777, label: 'Tóm tắt & Ứng dụng UA' },
        { time: 879, label: 'Quiz (4 câu + 5s)' },
        { time: 1045, label: 'Kết thúc' },
      ],
    },
    15: {
      src: 'assets/videos/lesson-15-lecture.mp4',
      poster: 'assets/videos/lesson-15-lecture-poster.png',
      srt: 'assets/videos/lesson-15-lecture.srt',
      vtt: 'assets/videos/lesson-15-lecture.vtt',
      duration: '15:25',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 21, label: 'Trước khi đọc' },
        { time: 144, label: 'Mở đầu bài gốc' },
        { time: 159, label: 'Vòng Lặp Tâm Lý' },
        { time: 193, label: '1. Bản Chất Bão Hòa' },
        { time: 291, label: '2. Dấu Hiệu Nhận Biết Sớm' },
        { time: 442, label: '3. Phác Đồ Cấp Cứu 3 Cấp' },
        { time: 547, label: 'Cấp 3: Đòn Bẩy AI' },
        { time: 614, label: 'Kết luận' },
        { time: 644, label: 'Tóm tắt & Ứng dụng UA' },
        { time: 735, label: 'Quiz (4 câu + 5s)' },
        { time: 906, label: 'Kết thúc' },
      ],
    },
    16: {
      src: 'assets/videos/lesson-16-lecture.mp4',
      poster: 'assets/videos/lesson-16-lecture-poster.png',
      srt: 'assets/videos/lesson-16-lecture.srt',
      vtt: 'assets/videos/lesson-16-lecture.vtt',
      duration: '14:13',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 21, label: 'Trước khi đọc' },
        { time: 131, label: 'Mở đầu bài gốc' },
        { time: 232, label: '1. Sụp Đổ Target Thủ Công' },
        { time: 294, label: '2. Creative Phân Loại User' },
        { time: 406, label: '3. Tư Duy Cho UA Lead' },
        { time: 522, label: 'Kết luận' },
        { time: 568, label: 'Tóm tắt & Ứng dụng UA' },
        { time: 658, label: 'Quiz (4 câu + 5s)' },
        { time: 834, label: 'Kết thúc' },
      ],
    },
    17: {
      src: 'assets/videos/lesson-17-lecture.mp4',
      poster: 'assets/videos/lesson-17-lecture-poster.png',
      srt: 'assets/videos/lesson-17-lecture.srt',
      vtt: 'assets/videos/lesson-17-lecture.vtt',
      duration: '14:15',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 139, label: 'Mở đầu bài gốc' },
        { time: 259, label: '1. Mở Đầu Thất Bại' },
        { time: 326, label: '2. Khung Tư Duy Hook 3s' },
        { time: 460, label: '3. Quy Trình Test Hook' },
        { time: 530, label: 'Kết luận' },
        { time: 579, label: 'Tóm tắt & Ứng dụng UA' },
        { time: 670, label: 'Quiz (4 câu + 5s)' },
        { time: 838, label: 'Kết thúc' },
      ],
    },
    18: {
      src: 'assets/videos/lesson-18-lecture.mp4',
      poster: 'assets/videos/lesson-18-lecture-poster.png',
      srt: 'assets/videos/lesson-18-lecture.srt',
      vtt: 'assets/videos/lesson-18-lecture.vtt',
      duration: '23:37',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 131, label: 'Mở đầu bài gốc' },
        { time: 189, label: 'Dạng 1: UGC Thực Tế' },
        { time: 322, label: 'Dạng 2: Split-screen' },
        { time: 416, label: 'Dạng 3: Tracking Motion VFX' },
        { time: 508, label: 'Dạng 4: Mô Phỏng Phóng Đại' },
        { time: 606, label: 'Dạng 5: Tái Chế Tốc Độ Cao' },
        { time: 655, label: '2. Quy Trình Đặt Creative' },
        { time: 774, label: 'Giải Phẫu Form Đặt Hàng' },
        { time: 909, label: '3. Đòn Bẩy AI Tạo Ảnh Ads' },
        { time: 1067, label: 'Kết luận' },
        { time: 1129, label: 'Tóm tắt & Ứng dụng UA' },
        { time: 1225, label: 'Quiz (4 câu + 5s)' },
        { time: 1399, label: 'Kết thúc' },
      ],
    },
    19: {
      src: 'assets/videos/lesson-19-lecture.mp4',
      poster: 'assets/videos/lesson-19-lecture-poster.png',
      srt: 'assets/videos/lesson-19-lecture.srt',
      vtt: 'assets/videos/lesson-19-lecture.vtt',
      duration: '15:41',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 22, label: 'Trước khi đọc' },
        { time: 157, label: 'Mở đầu bài gốc' },
        { time: 191, label: '1. Tư duy cấu trúc 3 tầng cốt lõi' },
        { time: 287, label: '2. Chọn đúng mục tiêu - Sai một ly đi một dặm' },
        { time: 356, label: '3. Hai trường phái thiết lập chiến dịch' },
        { time: 454, label: '4. Thiết lập nhóm quảng cáo và tối ưu hoá g...' },
        { time: 603, label: 'TỔNG KẾT' },
        { time: 654, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 748, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 925, label: 'Kết thúc' },
      ],
    },
    20: {
      src: 'assets/videos/lesson-20-lecture.mp4',
      poster: 'assets/videos/lesson-20-lecture-poster.png',
      srt: 'assets/videos/lesson-20-lecture.srt',
      vtt: 'assets/videos/lesson-20-lecture.vtt',
      duration: '17:09',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 22, label: 'Trước khi đọc' },
        { time: 209, label: 'Mở đầu bài gốc' },
        { time: 265, label: 'Cú sốc 1: Sự sụp đổ của hệ quy chiếu dữ liệu' },
        { time: 348, label: 'Cú sốc 2: Bầu trời toàn cầu và sự vô nghĩa...' },
        { time: 401, label: 'Cú sốc 3: Mất đi quyền kiểm soát nhắm mục tiêu' },
        { time: 480, label: '2. Lộ trình lột xác thành UA Marketer thực thụ' },
        { time: 687, label: 'Kết luận' },
        { time: 730, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 824, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1012, label: 'Kết thúc' },
      ],
    },
    21: {
      src: 'assets/videos/lesson-21-lecture.mp4',
      poster: 'assets/videos/lesson-21-lecture-poster.png',
      srt: 'assets/videos/lesson-21-lecture.srt',
      vtt: 'assets/videos/lesson-21-lecture.vtt',
      duration: '17:26',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 23, label: 'Trước khi đọc' },
        { time: 188, label: 'Mở đầu bài gốc' },
        { time: 237, label: '1. Những cái bẫy số liệu' },
        { time: 446, label: '2. Bản chất của tư duy data-driven' },
        { time: 563, label: '3. Từ dữ liệu đến hành động liên phòng ban' },
        { time: 684, label: 'Kết luận' },
        { time: 736, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 838, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1029, label: 'Kết thúc' },
      ],
    },
    22: {
      src: 'assets/videos/lesson-22-lecture.mp4',
      poster: 'assets/videos/lesson-22-lecture-poster.png',
      srt: 'assets/videos/lesson-22-lecture.srt',
      vtt: 'assets/videos/lesson-22-lecture.vtt',
      duration: '15:29',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 23, label: 'Trước khi đọc' },
        { time: 156, label: 'Mở đầu bài gốc' },
        { time: 201, label: '1. Bản chất của sự đầu tư - CAC và LTV' },
        { time: 336, label: '2. Lộ trình 4 giai đoạn phát triển sản phẩm...' },
        { time: 500, label: '3. Từ bỏ tư duy ăn xổi' },
        { time: 573, label: 'Kết luận' },
        { time: 622, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 722, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 913, label: 'Kết thúc' },
      ],
    },
    23: {
      src: 'assets/videos/lesson-23-lecture.mp4',
      poster: 'assets/videos/lesson-23-lecture-poster.png',
      srt: 'assets/videos/lesson-23-lecture.srt',
      vtt: 'assets/videos/lesson-23-lecture.vtt',
      duration: '16:27',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 23, label: 'Trước khi đọc' },
        { time: 179, label: 'Mở đầu bài gốc' },
        { time: 291, label: '1. Bản chất của cá voi trong hệ sinh thái ứ...' },
        { time: 369, label: '2. Thuật toán săn tìm và đấu thầu giá trị' },
        { time: 552, label: '3. Nội dung sáng tạo - Mồi câu định đoạt th...' },
        { time: 638, label: 'Kết luận' },
        { time: 688, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 787, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 970, label: 'Kết thúc' },
      ],
    },
    24: {
      src: 'assets/videos/lesson-24-lecture.mp4',
      poster: 'assets/videos/lesson-24-lecture-poster.png',
      srt: 'assets/videos/lesson-24-lecture.srt',
      vtt: 'assets/videos/lesson-24-lecture.vtt',
      duration: '17:36',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 24, label: 'Trước khi đọc' },
        { time: 195, label: 'Mở đầu bài gốc' },
        { time: 282, label: '1. Ba đòn trừng phạt của SKAdNetwork (SKAN)' },
        { time: 487, label: '2. Chiến thuật sinh tồn và thích nghi trên iOS' },
        { time: 648, label: 'Kết luận' },
        { time: 707, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 814, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1038, label: 'Kết thúc' },
      ],
    },
    25: {
      src: 'assets/videos/lesson-25-lecture.mp4',
      poster: 'assets/videos/lesson-25-lecture-poster.png',
      srt: 'assets/videos/lesson-25-lecture.srt',
      vtt: 'assets/videos/lesson-25-lecture.vtt',
      duration: '29:14',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 21, label: 'Trước khi đọc' },
        { time: 169, label: 'Mở đầu bài gốc' },
        { time: 240, label: '1. Bản chất của ngành công nghiệp gian lận' },
        { time: 273, label: '1.1 Lỗ hổng chí mạng: Mô hình phân bổ nhấp...' },
        { time: 357, label: '1.2 Thảm họa kép: Chảy máu tài chính và Phá...' },
        { time: 422, label: '2. Phân tích 4 kỹ thuật cướp ngân sách kinh...' },
        { time: 438, label: 'Hình thức 1: Tràn ngập nhấp chuột (Click Sp...' },
        { time: 507, label: 'Hình thức 2: Tiêm nhiễm nhấp chuột (Click I...' },
        { time: 604, label: 'Hình thức 3: Nông trại thiết bị (Device Farms)' },
        { time: 660, label: 'Hình thức 4: Giả mạo máy chủ (SDK Spoofing...' },
        { time: 729, label: '3. Đọc dữ liệu thị trường - Tìm dấu vết kẻ...' },
        { time: 752, label: '3.1 Phân tích chỉ số thời gian CTIT (Click-...' },
        { time: 884, label: '3.2 Sự phi lý của Tỷ lệ chuyển đổi (CVR - C...' },
        { time: 995, label: '3.3 Biểu đồ rớt giữ chân người dùng (Retent...' },
        { time: 1035, label: '3.4 Sự bất thường về không gian và thời gian' },
        { time: 1062, label: '4. Thiết lập vành đai phòng thủ cấp độ doan...' },
        { time: 1079, label: 'Tầng 1: Chuyển dịch mục tiêu tối ưu hóa (Sh...' },
        { time: 1131, label: 'Tầng 2: Vô hiệu hóa tại nguồn (Blacklisting...' },
        { time: 1175, label: 'Tầng 3: Sử dụng khiên chắn từ đối tác đo lư...' },
        { time: 1304, label: 'Tầng 4: Xây dựng quy trình hoàn tiền (Refun...' },
        { time: 1343, label: 'Kết luận' },
        { time: 1423, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1526, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1740, label: 'Kết thúc' },
      ],
    },
    26: {
      src: 'assets/videos/lesson-26-lecture.mp4',
      poster: 'assets/videos/lesson-26-lecture-poster.png',
      srt: 'assets/videos/lesson-26-lecture.srt',
      vtt: 'assets/videos/lesson-26-lecture.vtt',
      duration: '30:15',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 19, label: 'Trước khi đọc' },
        { time: 143, label: 'Mở đầu bài gốc' },
        { time: 217, label: '1. Giải mã bản chất của thuật toán cửa hàng...' },
        { time: 249, label: '1.1 Phương trình hai vế của ASO' },
        { time: 321, label: '1.2 Thuật toán hộp đen: Tín hiệu xếp hạng ngầm' },
        { time: 424, label: '2. Nghiên cứu và thao túng từ khoá' },
        { time: 436, label: '2.1 Ma trận chỉ số từ khóa: Volume và Diffi...' },
        { time: 541, label: '2.2 Chiến lược từ khóa đuôi dài (Long-tail...' },
        { time: 599, label: '2.3 Quy trình 4 bước xây dựng bộ từ khóa ch...' },
        { time: 743, label: '3. Tối ưu hoá tỷ lệ chuyển đổi - Điểm chạm...' },
        { time: 771, label: '3.1 Biểu tượng ứng dụng (App Icon) - Cái ne...' },
        { time: 819, label: '3.2 Tiêu đề và Mô tả ngắn (Title & Short De...' },
        { time: 857, label: '3.3 Quy tắc 3 giây của Ảnh chụp màn hình (S...' },
        { time: 956, label: '3.4 Video giới thiệu (App Preview Video)' },
        { time: 991, label: '3.5 Bản địa hóa văn hóa (Cultural Localizat...' },
        { time: 1030, label: '3.6 Dung lượng ứng dụng (App Size) - Rào cả...' },
        { time: 1070, label: '4. Vòng lặp cộng sinh giữa Paid UA và ASO' },
        { time: 1092, label: '4.1 Quảng cáo trả phí làm đòn bẩy cho ASO' },
        { time: 1138, label: '4.2 ASO hoàn hảo giúp giảm nhiệt chi phí qu...' },
        { time: 1240, label: '5. Kỷ luật phối hợp và vận hành đội ngũ' },
        { time: 1257, label: '5.1 Quy trình đặt hàng thiết kế ASO (Order...' },
        { time: 1343, label: '5.2 Sự linh hoạt trong sản xuất và tái chế' },
        { time: 1395, label: 'Kết luận' },
        { time: 1458, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1568, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1801, label: 'Kết thúc' },
      ],
    },
    27: {
      src: 'assets/videos/lesson-27-lecture.mp4',
      poster: 'assets/videos/lesson-27-lecture-poster.png',
      srt: 'assets/videos/lesson-27-lecture.srt',
      vtt: 'assets/videos/lesson-27-lecture.vtt',
      duration: '29:12',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 209, label: 'Mở đầu bài gốc' },
        { time: 272, label: '1. Bản chất của cột sống doanh thu' },
        { time: 329, label: '2. Phân tích doanh thu quảng cáo (IAA In-Ap...' },
        { time: 348, label: '2.1 Các chỉ số sinh tử của mô hình IAA' },
        { time: 468, label: '2.2 Nghệ thuật sắp xếp định dạng quảng cáo...' },
        { time: 624, label: '2.3 Cuộc chiến tối ưu hóa doanh thu quảng cáo' },
        { time: 669, label: '3. Phân tích doanh thu mua hàng và đăng ký...' },
        { time: 696, label: '3.1 Thiết kế Paywall - Cửa ải sinh tử' },
        { time: 845, label: '3.2 Lập bản đồ sự kiện thanh toán (Event Ma...' },
        { time: 905, label: '4. Hybrid Monetization - Mô hình tối thượng' },
        { time: 932, label: '4.1 Phân khúc người dùng dựa trên hành vi' },
        { time: 1051, label: '4.2 Dự đoán LTV Hybrid (Predictive Hybrid LTV)' },
        { time: 1106, label: '5. Vòng lặp cộng sinh giữa MO và UA' },
        { time: 1122, label: '5.1 Doanh thu định đoạt giá thầu (LTV dicta...' },
        { time: 1236, label: '5.2 Đẩy tín hiệu doanh thu vào hệ thống máy...' },
        { time: 1331, label: 'Kết luận' },
        { time: 1399, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1520, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1738, label: 'Kết thúc' },
      ],
    },
    28: {
      src: 'assets/videos/lesson-28-lecture.mp4',
      poster: 'assets/videos/lesson-28-lecture-poster.png',
      srt: 'assets/videos/lesson-28-lecture.srt',
      vtt: 'assets/videos/lesson-28-lecture.vtt',
      duration: '21:59',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 22, label: 'Trước khi đọc' },
        { time: 165, label: 'Mở đầu bài gốc' },
        { time: 229, label: '1. Cấu trúc đội ngũ UA Marketing (Growth Team)' },
        { time: 399, label: '2. Chiến lược vận hành theo 4 giai đoạn vòn...' },
        { time: 416, label: 'Giai đoạn 1: Đánh giá độ sẵn sàng của sản p...' },
        { time: 538, label: 'Giai đoạn 2: Tối ưu hóa Thu hút người dùng...' },
        { time: 559, label: 'Giai đoạn 3: Tăng trưởng quy mô tối đa (Vol...' },
        { time: 639, label: 'Giai đoạn 4: Cập nhật và Nuôi dưỡng dài hạn...' },
        { time: 664, label: '3. Lộ trình thăng tiến của một UA Marketer...' },
        { time: 897, label: 'Kết luận' },
        { time: 955, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1071, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1303, label: 'Kết thúc' },
      ],
    },
    29: {
      src: 'assets/videos/lesson-29-lecture.mp4',
      poster: 'assets/videos/lesson-29-lecture-poster.png',
      srt: 'assets/videos/lesson-29-lecture.srt',
      vtt: 'assets/videos/lesson-29-lecture.vtt',
      duration: '16:52',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 23, label: 'Trước khi đọc' },
        { time: 116, label: 'Mở đầu bài gốc' },
        { time: 214, label: 'Giai đoạn 1: POTENTIAL (Người dùng tiềm năng)' },
        { time: 355, label: 'Giai đoạn 2: ACTIVE (Người dùng hoạt động)' },
        { time: 504, label: 'Giai đoạn 3: DRIFTING (Người dùng đang chán)' },
        { time: 577, label: 'Giai đoạn 4: CHURNED (Người dùng đã rời bỏ)' },
        { time: 691, label: 'Kết luận' },
        { time: 723, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 808, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 995, label: 'Kết thúc' },
      ],
    },
    30: {
      src: 'assets/videos/lesson-30-lecture.mp4',
      poster: 'assets/videos/lesson-30-lecture-poster.png',
      srt: 'assets/videos/lesson-30-lecture.srt',
      vtt: 'assets/videos/lesson-30-lecture.vtt',
      duration: '14:48',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 22, label: 'Trước khi đọc' },
        { time: 100, label: 'Mở đầu bài gốc' },
        { time: 229, label: '1. Phân biệt rạch ròi giữa hướng dẫn sử dụn...' },
        { time: 371, label: '2.Chống lại áp lực thời gian giả tạo' },
        { time: 451, label: '3.Vai trò của tiếp thị vòng đời trong giai...' },
        { time: 562, label: 'Kết luận' },
        { time: 600, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 684, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 871, label: 'Kết thúc' },
      ],
    },
    31: {
      src: 'assets/videos/lesson-31-lecture.mp4',
      poster: 'assets/videos/lesson-31-lecture-poster.png',
      srt: 'assets/videos/lesson-31-lecture.srt',
      vtt: 'assets/videos/lesson-31-lecture.vtt',
      duration: '14:03',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 22, label: 'Trước khi đọc' },
        { time: 105, label: 'Mở đầu bài gốc' },
        { time: 195, label: '1.Hướng dẫn lại từ đầu với trải nghiệm cao cấp' },
        { time: 301, label: '2. Giảm thiểu sự quá tải lựa chọn và làm mớ...' },
        { time: 367, label: '3. Định hình danh tính cá nhân và ứng dụng...' },
        { time: 420, label: '4. Nghệ thuật của sự im lặng và tôn trọng t...' },
        { time: 530, label: 'Kết luận' },
        { time: 561, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 644, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 828, label: 'Kết thúc' },
      ],
    },
    32: {
      src: 'assets/videos/lesson-32-lecture.mp4',
      poster: 'assets/videos/lesson-32-lecture-poster.png',
      srt: 'assets/videos/lesson-32-lecture.srt',
      vtt: 'assets/videos/lesson-32-lecture.vtt',
      duration: '14:07',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 20, label: 'Trước khi đọc' },
        { time: 102, label: 'Mở đầu bài gốc' },
        { time: 143, label: '1.Nhận diện tín hiệu xa lánh từ sớm' },
        { time: 248, label: '2.Chẩn đoán nguyên nhân và neo lại động lực...' },
        { time: 331, label: '3.Tôn trọng trải nghiệm rời bỏ' },
        { time: 403, label: '4.Cái bẫy đắt đỏ của mã giảm giá' },
        { time: 532, label: 'Kết luận' },
        { time: 561, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 646, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 833, label: 'Kết thúc' },
      ],
    },
    33: {
      src: 'assets/videos/lesson-33-lecture.mp4',
      poster: 'assets/videos/lesson-33-lecture-poster.png',
      srt: 'assets/videos/lesson-33-lecture.srt',
      vtt: 'assets/videos/lesson-33-lecture.vtt',
      duration: '16:50',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 22, label: 'Trước khi đọc' },
        { time: 123, label: 'Mở đầu bài gốc' },
        { time: 167, label: '1.Chỉ số sinh tử cho tập người dùng tiềm năng' },
        { time: 347, label: '2.Chỉ số sinh tử cho tập người dùng hoạt động' },
        { time: 457, label: '3.Chỉ số sinh tử cho tập người dùng đang chán' },
        { time: 564, label: '4.Chỉ số sinh tử cho tập người dùng rời bỏ' },
        { time: 671, label: 'Kết luận' },
        { time: 713, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 814, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 993, label: 'Kết thúc' },
      ],
    },
    34: {
      src: 'assets/videos/lesson-34-lecture.mp4',
      poster: 'assets/videos/lesson-34-lecture-poster.png',
      srt: 'assets/videos/lesson-34-lecture.srt',
      vtt: 'assets/videos/lesson-34-lecture.vtt',
      duration: '17:28',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 19, label: 'Trước khi đọc' },
        { time: 196, label: '1. Chuẩn bị sản phẩm trước khi chạy ads' },
        { time: 269, label: '2. Bắt đầu chạy quảng cáo' },
        { time: 340, label: '3. Theo dõi' },
        { time: 484, label: 'PHẦN 2: SCALE CAMP' },
        { time: 740, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 848, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1032, label: 'Kết thúc' },
      ],
    },
    35: {
      src: 'assets/videos/lesson-35-lecture.mp4',
      poster: 'assets/videos/lesson-35-lecture-poster.png',
      srt: 'assets/videos/lesson-35-lecture.srt',
      vtt: 'assets/videos/lesson-35-lecture.vtt',
      duration: '15:28',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 22, label: 'Trước khi đọc' },
        { time: 258, label: 'Slide 01: GG ads' },
        { time: 273, label: 'Slide 02: 1. Link GG × Firebase (Vào MCC Mo...' },
        { time: 323, label: 'Slide 03: Chọn GA app mình chạy → Done' },
        { time: 335, label: 'Slide 04: 2. Link GG × MMP (AppsFlyer, Adjust)' },
        { time: 357, label: 'Slide 05: Bấm “create link ID”' },
        { time: 388, label: 'Slide 06: Chọn MMP (AppsFlyer / Adjust) → f...' },
        { time: 402, label: 'Slide 07: Lấy ID vừa tạo để gắn lên AppsFlyer' },
        { time: 415, label: 'Slide 08: Xác nhận màn hình Link ID' },
        { time: 429, label: 'Slide 09: 3. Setup trên AppsFlyer (Dùng tài...' },
        { time: 444, label: 'Slide 10: Bật in-app event postbacks (Nhớ S...' },
        { time: 480, label: 'Slide 11: Link cost trên AppsFlyer' },
        { time: 493, label: 'Slide 12: Set up events trên Firebase (ad_i...' },
        { time: 544, label: 'Slide 13: 4. Import event lên Google Ads' },
        { time: 556, label: 'Slide 14: Chọn nguồn sự kiện Import' },
        { time: 569, label: 'Slide 15: Select events: session_start, fir...' },
        { time: 588, label: 'Slide 16: Lên camp CPI (auto bid) hoặc ROAS' },
        { time: 636, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 723, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 910, label: 'Kết thúc' },
      ],
    },
    36: {
      src: 'assets/videos/lesson-36-lecture.mp4',
      poster: 'assets/videos/lesson-36-lecture-poster.png',
      srt: 'assets/videos/lesson-36-lecture.srt',
      vtt: 'assets/videos/lesson-36-lecture.vtt',
      duration: '23:08',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 21, label: 'Trước khi đọc' },
        { time: 300, label: 'I. Nhận game mới' },
        { time: 396, label: 'Mục tiêu: làm cho camp spend để có data)' },
        { time: 581, label: 'Mục tiêu: camp spend và k lỗ' },
        { time: 702, label: 'Mục tiêu: max scale và ROI to' },
        { time: 902, label: 'Mục tiêu ưu tiên là PROFIT' },
        { time: 950, label: 'Sheet 2: Benchmark' },
        { time: 1055, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1170, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1369, label: 'Kết thúc' },
      ],
    },
    37: {
      src: 'assets/videos/lesson-37-lecture.mp4',
      poster: 'assets/videos/lesson-37-lecture-poster.png',
      srt: 'assets/videos/lesson-37-lecture.srt',
      vtt: 'assets/videos/lesson-37-lecture.vtt',
      duration: '20:14',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 25, label: 'Trước khi đọc' },
        { time: 242, label: 'Slide 01: UNITY ADS — Điều kiện mở khóa Cam...' },
        { time: 314, label: 'Slide 02: Tạo campaign cho app mới chưa có...' },
        { time: 327, label: 'Slide 03: Giao diện khai báo thông tin ứng...' },
        { time: 338, label: 'Slide 04: Chọn MMP: Adjust hoặc AppsFlyer' },
        { time: 350, label: 'Slide 05: Lấy Attribution Link từ AppsFlyer' },
        { time: 366, label: 'Slide 06: Cấu hình Attribution trên Unity' },
        { time: 378, label: 'Slide 07: Set up trên MMP (AppsFlyer)' },
        { time: 395, label: 'Slide 08: Thông tin kết nối API Unity (ĐÃ Ẩ...' },
        { time: 420, label: 'Slide 09: Chọn Campaign Type (4 loại chiến...' },
        { time: 440, label: 'Slide 10: I. Install Campaign (CPI)' },
        { time: 471, label: 'Slide 11: II. ROAS Campaign (3 loại & Optim...' },
        { time: 527, label: 'Slide 12: IAA ROAS Campaign — Chiến lược D0...' },
        { time: 546, label: 'Slide 13: Hoàn tất 3 phần để xong 1 campaig...' },
        { time: 558, label: 'Slide 14: Add Creative Pack (3 loại định dạng)' },
        { time: 594, label: 'Slide 15: Add Countries & Bids' },
        { time: 613, label: 'Slide 16: Set Budget (Unlimited Total + Dai...' },
        { time: 637, label: 'Slide 17: Go Live & Bắt đầu Learning Phase' },
        { time: 652, label: 'Slide 18: Tại sao bắt buộc tích hợp MMP để...' },
        { time: 682, label: 'Slide 19: Optimal Creative Setup (1/3): Số...' },
        { time: 717, label: 'Slide 20: Optimal Creative Setup (2/3): Đa...' },
        { time: 747, label: 'Slide 21: Optimal Creative Setup (3/3): Rot...' },
        { time: 784, label: 'Slide 22: Optimization Tips (Quy tắc ±15% &...' },
        { time: 849, label: 'Slide 23: III. Creative Testing Campaign' },
        { time: 885, label: 'Slide 24: IV. Retention Campaign' },
        { time: 949, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1042, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 1195, label: 'Kết thúc' },
      ],
    },
    38: {
      src: 'assets/videos/lesson-38-lecture.mp4',
      poster: 'assets/videos/lesson-38-lecture-poster.png',
      srt: 'assets/videos/lesson-38-lecture.srt',
      vtt: 'assets/videos/lesson-38-lecture.vtt',
      duration: '43:28',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 23, label: 'Trước khi đọc' },
        { time: 217, label: 'Nội dung tài liệu' },
        { time: 238, label: 'QUY TRÌNH SỬ DỤNG SEEDANCE 2.0 TRÊN BYTEPLUS' },
        { time: 300, label: '🛑 CÁCH DÙNG NGƯỜI THẬT ĐỂ TẠO RA VIDEO TRÊN...' },
        { time: 324, label: 'Cách khắc Phục ở video dưới đây: Chọn My as...' },
        { time: 338, label: '🕹️ CHẾ ĐỘ TẠO (GENERATION MODE): Seedance 2...' },
        { time: 388, label: 'II.Quy Trình Tính Chi Phí Token (Ngân Sách...' },
        { time: 394, label: '1. Công thức cốt lõi từ hệ thống (Video Tok...' },
        { time: 413, label: '2. Ví dụ cách tính chi phí thực tế' },
        { time: 451, label: '🛠 Mẹo tối ưu chi phí' },
        { time: 488, label: '1.Khung Prompt Toàn Năng (All-in-One Framew...' },
        { time: 545, label: '2.Cách khai báo File Tham Chiếu (Reference)...' },
        { time: 592, label: 'CASE 1: VIDEO EDITING (THAY THẾ & BIẾN ĐỔI...' },
        { time: 665, label: '1.1.1 Thay nhân vật' },
        { time: 764, label: '1.1.2 Thay face' },
        { time: 819, label: '1.1.3 Thay outfit và trang điểm' },
        { time: 973, label: '1.3 Thay background' },
        { time: 985, label: 'CASE 2: COPY MOTION & CAMERA REFERENCE' },
        { time: 997, label: '2.1 Copy MOTION (chuyển động nhân vật / obj...' },
        { time: 1010, label: '2.1.1 Copy action nhân vật: Combat, dance,...' },
        { time: 1070, label: '2.1.2 Copy chuyển động object' },
        { time: 1151, label: '2.2 Copy VFX effect' },
        { time: 1258, label: '2.3 Copy CAMERA MOVEMENT (góc quay)' },
        { time: 1317, label: 'CASE 3: TẠO VIDEO TỪ ẢNH REFERENCE (Image R...' },
        { time: 1342, label: '3.1 Tạo video từ các ảnh (Image Reference _' },
        { time: 1522, label: '3.1 Tạo video từ ảnh STORYBOARD ( Nâng cao)' },
        { time: 1627, label: 'CASE 4: ỨNG DỤNG SEEDANCE VÀO SẢN XUẤT VIDE...' },
        { time: 1853, label: '📌 Lưu ý: Nên áp dụng cho dạng game nào?' },
        { time: 1887, label: 'CASE 5: Video Extension từ Video Reference' },
        { time: 1901, label: 'Thêm cảnh phía SAU video gốc' },
        { time: 2021, label: 'DẠNG 2 — Backward Extension' },
        { time: 2043, label: 'Thêm cảnh phía TRƯỚC video gốc' },
        { time: 2103, label: 'Bảng so sánh 2 dạng' },
        { time: 2122, label: 'Rule chung cho cả 3 dạng' },
        { time: 2147, label: 'V. Các lỗi gay gặp và cách Fix' },
        { time: 2312, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 2413, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 2590, label: 'Kết thúc' },
      ],
    },
    39: {
      src: 'assets/videos/lesson-39-lecture.mp4',
      poster: 'assets/videos/lesson-39-lecture-poster.png',
      srt: 'assets/videos/lesson-39-lecture.srt',
      vtt: 'assets/videos/lesson-39-lecture.vtt',
      duration: '35:07',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 21, label: 'Trước khi đọc' },
        { time: 285, label: 'Slide 01: Monetization Mobile Ads' },
        { time: 299, label: 'Slide 02: Phần 1 · Monetization là gì?' },
        { time: 403, label: 'Slide 03: Phần 1 · 4 cách monetize chính' },
        { time: 469, label: 'Slide 04: Phần 1 · In-app Ads: kiếm tiền từ...' },
        { time: 517, label: 'Slide 05: Phần 2 · Mediation là gì?' },
        { time: 613, label: 'Slide 06: Phần 2 · Các mediation phổ biến' },
        { time: 655, label: 'Slide 07: Phần 2 · Cấu trúc mediation trên...' },
        { time: 707, label: 'Slide 08: Phần 3 · Họ Banner: luôn nằm trên...' },
        { time: 738, label: 'Slide 09: Phần 3 · Họ Native: hoà vào giao...' },
        { time: 770, label: 'Slide 10: Phần 3 · Toàn màn hình và Rewarde...' },
        { time: 804, label: 'Slide 11: Phần 3 · So sánh nhanh các format' },
        { time: 853, label: 'Slide 12: Phần 4 · Dòng tiền trong hệ sinh...' },
        { time: 870, label: 'Slide 13: Phần 4 · Một quảng cáo đi từ requ...' },
        { time: 918, label: 'Slide 14: Phần 4 · Request, Matched request...' },
        { time: 965, label: 'Slide 15: Phần 4 · Show rate, Impression, C...' },
        { time: 1009, label: 'Slide 16: Phần 4 · Chỉ số theo user: ARPU,...' },
        { time: 1137, label: 'Slide 17: Phần 4 · eCPM và các tác nhân ảnh...' },
        { time: 1271, label: 'Slide 18: Phần 4 · Ví dụ tính tay: một ngày...' },
        { time: 1313, label: 'Slide 19: Phần 5 · In-app bidding: Meta cạn...' },
        { time: 1331, label: 'Slide 20: Phần 5 · Waterfall là gì? Hỏi lần...' },
        { time: 1377, label: 'Slide 21: Phần 5 · Waterfall và bidding chạ...' },
        { time: 1455, label: 'Slide 22: Phần 6 · Vòng UA – MO: LTV phải l...' },
        { time: 1568, label: 'Slide 23: Phần 6 · MO cung cấp gì cho UA?' },
        { time: 1628, label: 'Slide 24: Phần 6 · UA cần làm gì với chỉ số...' },
        { time: 1687, label: 'Slide 25: Phần 6 · UA cần làm gì với chỉ số...' },
        { time: 1748, label: 'Tóm Tắt & Ứng Dụng UA' },
        { time: 1854, label: 'Tự kiểm tra nhanh (Quiz)' },
        { time: 2089, label: 'Kết thúc' },
      ],
    },
    99: {
      src: 'assets/videos/lesson-99-lecture.mp4',
      poster: 'assets/videos/lesson-99-lecture-poster.png',
      srt: 'assets/videos/lesson-99-lecture.srt',
      vtt: 'assets/videos/lesson-99-lecture.vtt',
      duration: '44:26',
      resolution: '1080p · 30fps',
      voice: 'VieNeu-TTS · Hải Đăng',
      chapters: [
        { time: 0, label: 'Mở đầu' },
        { time: 17, label: 'Chặng 1 · Nền tảng & Kiếm tiền' },
        { time: 262, label: 'Chặng 2 · Chỉ số đầu & Store' },
        { time: 590, label: 'Chặng 3 · Policy & LTV / eCPM' },
        { time: 939, label: 'Chặng 4 · Ads, AI & Creative' },
        { time: 1397, label: 'Chặng 5 · Chiến lược, Data & iOS' },
        { time: 1921, label: 'Chặng 6 · Bách khoa toàn thư' },
        { time: 2287, label: 'Chặng 7 · Vòng đời & Giữ chân' },
        { time: 2651, label: 'Kết thúc' },
      ],
    },
  };

  function fmtVideoTime(sec) {
    const t = Math.max(0, Math.floor(sec));
    const m = Math.floor(t / 60);
    const s = t % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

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
    sidebarFooter: document.getElementById('sidebarFooter'),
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
    els.searchClear.classList.toggle('show', els.searchInput.value.trim().length > 0);
    const kbdEl = document.getElementById('searchKbd');
    if (kbdEl) kbdEl.classList.toggle('hidden', els.searchInput.value.trim().length > 0);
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

    const filteredLessons = getVisibleLessons().filter(l => {
      if (currentFilter === 'unread') return !isDone(l.id);
      if (currentFilter === 'done') return isDone(l.id);
      if (currentFilter === 'saved') return isSaved(l.id);
      return true;
    });

    if (filteredLessons.length === 0) {
      els.sidebarList.innerHTML = `<div class="sidebar-empty">Không có bài nào trong bộ lọc này.</div>`;
    } else {
      const byModule = new Map();
      filteredLessons.forEach(l => {
        if (!byModule.has(l.module_id)) byModule.set(l.module_id, []);
        byModule.get(l.module_id).push(l);
      });

      let html = '';
      getVisibleModules().forEach(mod => {
        const items = byModule.get(mod.id);
        if (!items || items.length === 0) return;
        const isCollapsed = collapsedModules.has(mod.id) && currentFilter === 'all';
        const modDone = mod.lesson_ids.filter(id => isDone(id)).length;
        html += `<div class="module-group">`;
        html += `<button type="button" class="module-header ${mod.ve_focus ? 've-focus' : ''}" data-mod="${mod.id}" aria-expanded="${!isCollapsed}">
          <span class="module-header-left">${isCollapsed ? ICONS.chevRight : ICONS.chevDown}<span>${escapeHtml(mod.short_title)}</span></span>
          <span class="mod-badge">${mod.ve_focus ? 'HOT · ' : ''}${modDone}/${mod.lesson_ids.length}</span>
        </button>`;
        if (!isCollapsed) {
          items.forEach(l => {
            const active = currentView === 'lesson' && currentLessonId === l.id;
            const done = isDone(l.id);
            const saved = isSaved(l.id);
            const hasNote = !!(state.notes[l.id] && state.notes[l.id].trim());
            const hasVideo = !!LECTURE_VIDEOS[l.id];
            html += `<button type="button" class="lesson-item ${active ? 'active' : ''} ${done ? 'done' : ''}" data-lesson="${l.id}" ${active ? 'aria-current="page"' : ''}>
              <span class="lesson-num">${done ? ICONS.check : lessonCode(l)}</span>
              <span class="lesson-item-title">${escapeHtml(shortTitle(l.title))}</span>
              <span class="lesson-item-icons">
                ${hasVideo ? `<span class="lv-side-ic" title="Có video bài giảng (${LECTURE_VIDEOS[l.id].duration})">${ICONS.video}</span>` : ''}
                ${saved ? `<span title="Đã lưu">${ICONS.bookmarkFill}</span>` : ''}
                ${hasNote ? `<span title="Có ghi chú">${ICONS.note}</span>` : ''}
              </span>
            </button>`;
          });
        }
        html += `</div>`;
        if (mod.id === 7) {
          const exActive = currentView === 'exam';
          html += `<div class="sidebar-exam-slot">
            <button type="button" class="lesson-item sidebar-exam-item ${exActive ? 'active' : ''}" id="navExamAfter33" ${exActive ? 'aria-current="page"' : ''}>
              <span class="lesson-num" style="background:var(--mint);color:var(--mint-ink);border-color:var(--mint);">${ICONS.target}</span>
              <span class="lesson-item-title"><strong>Bộ đề khó (330 câu)</strong></span>
              <span class="lesson-item-icons"><span class="badge" style="font-size:9.5px;padding:1px 6px;background:rgba(0,247,169,0.16);color:var(--mint-text);">10/bài</span></span>
            </button>
          </div>`;
        }
      });

      els.sidebarList.innerHTML = html;

      const examAfter33Btn = document.getElementById('navExamAfter33');
      if (examAfter33Btn) {
        examAfter33Btn.addEventListener('click', () => {
          navigate('exam');
          closeMobileSidebar();
        });
      }

      // Bind module toggles
      els.sidebarList.querySelectorAll('.module-header').forEach(h => {
        h.addEventListener('click', () => {
          const mid = Number(h.dataset.mod);
          if (collapsedModules.has(mid)) collapsedModules.delete(mid);
          else collapsedModules.add(mid);
          renderSidebar();
        });
      });

      // Bind lesson clicks (only actual lessons with data-lesson!)
      els.sidebarList.querySelectorAll('.lesson-item[data-lesson]').forEach(item => {
        item.addEventListener('click', () => {
          navigate(`lesson-${item.dataset.lesson}`);
          closeMobileSidebar();
        });
      });

      // Keep active lesson smoothly visible inside sidebar
      const activeItem = els.sidebarList.querySelector('.lesson-item.active');
      if (activeItem) {
        activeItem.scrollIntoView({ block: 'nearest' });
      }
    }

    if (els.sidebarFooter) {
      const adminBtnHtml = (window.UA_AUTH && window.UA_AUTH.isAdmin && window.UA_AUTH.isAdmin())
        ? `<button type="button" class="sidebar-manifest-btn sidebar-summary-btn ${currentView === 'summary' ? 'active' : ''}" id="navAdminSummarySide">${ICONS.sparkles}<span>Tổng hợp 33 bài</span></button>`
        : '';
      els.sidebarFooter.innerHTML = `${adminBtnHtml}<button type="button" class="sidebar-manifest-btn ${currentView === 'manifest' ? 'active' : ''}" id="navManifestSide">${ICONS.database}<span>Kiểm tra dữ liệu (${MANIFEST.total_fetched}/${MANIFEST.total_expected})</span></button>`;
      const sumBtn = document.getElementById('navAdminSummarySide');
      if (sumBtn) {
        sumBtn.addEventListener('click', () => {
          navigate('summary');
          closeMobileSidebar();
        });
      }
      const manBtn = document.getElementById('navManifestSide');
      if (manBtn) {
        manBtn.addEventListener('click', () => {
          navigate('manifest');
          closeMobileSidebar();
        });
      }
    }
  }

  function closeMobileSidebar() {
    els.sidebar.classList.remove('open');
    els.sidebarOverlay.classList.remove('open');
    els.menuBtn.setAttribute('aria-expanded', 'false');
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
        const l = LESSON_MAP.get(id);
        if (l.is_bonus && !canViewBonus()) {
          currentView = 'dashboard';
          currentLessonId = null;
          try { window.history.replaceState(null, '', '#dashboard'); } catch (_) {}
          document.title = 'UA Insider #1–#33 · Lộ Trình Chuyển Ngành UA Marketing';
          renderDashboard();
          showNotice('Tài liệu bổ sung BS1–BS6 chỉ dành cho tài khoản Quản trị viên.');
        } else {
          currentView = 'lesson';
          currentLessonId = id;
          state.lastLessonId = id;
          saveState();
          collapsedModules.delete(l.module_id);
          document.title = `${lessonCode(l)} · ${shortTitle(l.title)} | UA Insider`;
          renderLesson(l);
        }
      } else {
        currentView = 'dashboard';
        document.title = 'UA Insider #1–#33 · Lộ Trình Chuyển Ngành UA Marketing';
        renderDashboard();
      }
    } else if (hash === 'exam') {
      currentView = 'exam';
      currentLessonId = null;
      document.title = 'Bộ đề khó 330 câu | UA Insider';
      renderAdminExam();
    } else if (hash === 'summary') {
      if (!(window.UA_AUTH && window.UA_AUTH.isAdmin && window.UA_AUTH.isAdmin())) {
        currentView = 'dashboard';
        currentLessonId = null;
        try { window.history.replaceState(null, '', '#dashboard'); } catch (_) {}
        document.title = 'UA Insider #1–#33 · Lộ Trình Chuyển Ngành UA Marketing';
        renderDashboard();
        showNotice('Trang tổng hợp 33 bài chỉ dành cho tài khoản Quản trị viên.');
      } else {
        currentView = 'summary';
        currentLessonId = null;
        document.title = 'Tổng hợp kiến thức 33 bài | UA Insider (Admin)';
        renderAdminSummary();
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
    els.mainContent.classList.remove('view-enter');
    void els.mainContent.offsetWidth;
    els.mainContent.classList.add('view-enter');
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    updateReadProgress();
  }

  // ==========================================================================
  // DASHBOARD VIEW
  // ==========================================================================
  function renderDashboard() {
    const visibleBonus = getVisibleBonusLessons();
    const showBonus = visibleBonus.length > 0;
    const stats = showBonus ? CORPUS_STATS : CORE_STATS;
    const doneCount = CORE_LESSONS.filter(l => isDone(l.id)).length;
    const doneBonus = visibleBonus.filter(l => isDone(l.id)).length;
    const savedCount = state.bookmarks.filter(id => isLessonVisible(id)).length;
    const notesCount = Object.entries(state.notes).filter(([id, v]) => isLessonVisible(Number(id)) && v && v.trim()).length;
    const pct = Math.round((doneCount / CORE_LESSONS.length) * 100);
    const totalWords = stats.wordsCore;

    const ringC = 2 * Math.PI * 46;
    const ringOffset = ringC - (ringC * pct) / 100;

    let nextLesson = null;
    if (state.lastLessonId && isLessonVisible(state.lastLessonId) && !isDone(state.lastLessonId)) {
      nextLesson = LESSON_MAP.get(state.lastLessonId);
    } else if (state.lastLessonId) {
      nextLesson = CORE_LESSONS.find(l => l.id > state.lastLessonId && !isDone(l.id))
        || CORE_LESSONS.find(l => !isDone(l.id))
        || CORE_LESSONS[0];
    } else {
      nextLesson = CORE_LESSONS.find(l => !isDone(l.id)) || CORE_LESSONS[0];
    }
    const isResuming = !!(state.lastLessonId && isLessonVisible(state.lastLessonId) && !isDone(nextLesson.id) && doneCount < CORE_LESSONS.length);

    let html = `
      <section class="hero-bento">
        <div class="hero-bento-left">
          <div class="hero-watermark" aria-hidden="true">UA&gt;</div>
          <div class="hero-route-tag"><span class="live-dot"></span><span>YouTube / Video Editor → UA Marketing</span></div>
          <h1 class="hero-title">Chuyển ngành sang<br><span class="mx-serif-accent">UA Marketing</span><span class="hero-dot">.</span></h1>
          <p class="hero-desc">
            ${showBonus
              ? `Trọn bộ <strong>${CORE_LESSONS.length} bài gốc của Long Phan</strong> kèm <strong>${BONUS_LESSONS.length} tài liệu thực chiến &amp; AI</strong> (Google Ads, Firebase/MMP, Benchmark, Unity Ads, Seedance 2.0), diễn giải bằng ẩn dụ YouTube/Video quen thuộc và tập trung vào kỹ năng của một <strong>UA Marketer</strong>.`
              : `Trọn bộ <strong>${CORE_LESSONS.length} bài gốc của Long Phan</strong>, diễn giải bằng ẩn dụ YouTube/Video quen thuộc và tập trung vào kỹ năng của một <strong>UA Marketer</strong>.`}
          </p>
          <div class="hero-actions">
            <button type="button" class="btn btn-mint" id="heroStartBtn">
              ${ICONS.play}<span>${isResuming ? 'Học tiếp ' + lessonCode(nextLesson) : 'Bắt đầu ' + lessonCode(nextLesson)}</span>${ICONS.arrowRight}
            </button>
            <button type="button" class="btn btn-glass" id="heroVeTrackBtn">${ICONS.target}<span>Chặng lõi #13–#18</span></button>
            <button type="button" class="btn btn-glass" id="heroGlossaryBtn">${ICONS.book}<span>Từ điển (${getVisibleGlossary().length})</span></button>
            ${(window.UA_AUTH && window.UA_AUTH.isAdmin && window.UA_AUTH.isAdmin()) ? `<button type="button" class="btn btn-glass" id="heroAdminSummaryBtn">${ICONS.sparkles}<span>Tổng hợp 33 bài</span></button>` : ''}
          </div>
        </div>

        <div class="hero-bento-right">
          <div class="hero-radar-card">
            <div class="radar-ring-wrap">
              <svg class="radar-ring" viewBox="0 0 112 112" aria-hidden="true">
                <circle cx="56" cy="56" r="46" stroke="rgba(242,247,245,0.12)" stroke-width="7.5" fill="none"/>
                <circle class="radar-ring-progress" id="radarRingArc" cx="56" cy="56" r="46" stroke="#00f7a9" stroke-width="7.5" fill="none"
                  stroke-linecap="round"
                  stroke-dasharray="${ringC.toFixed(1)}"
                  stroke-dashoffset="${ringC.toFixed(1)}"
                  data-target-offset="${ringOffset.toFixed(1)}"
                  transform="rotate(-90 56 56)"/>
              </svg>
              <div class="radar-center">
                <div class="radar-pct">${pct}%</div>
                <div class="radar-sub">${doneCount}/${CORE_LESSONS.length} gốc</div>
              </div>
            </div>
            <div class="radar-meta">
              ${showBonus ? `<div class="radar-row"><span>Bài bổ sung</span><strong>${doneBonus}/${BONUS_LESSONS.length}</strong></div>` : ''}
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
          <div class="ledger-num">${CORE_LESSONS.length}${showBonus ? `<span class="ledger-plus">+${BONUS_LESSONS.length}</span>` : ''}</div>
          <div class="ledger-lbl">${showBonus ? 'Bài gốc &amp; bổ sung' : 'Bài học gốc'}</div>
        </div>
        <div class="ledger-item">
          <div class="ledger-num">${totalWords.toLocaleString('vi-VN')}</div>
          <div class="ledger-lbl">Từ nội dung gốc</div>
        </div>
        <div class="ledger-item">
          <div class="ledger-num">${stats.callouts}</div>
          <div class="ledger-lbl">Callout góc nhìn UA</div>
        </div>
        <div class="ledger-item">
          <div class="ledger-num">${stats.quizzes}</div>
          <div class="ledger-lbl">Câu hỏi tự kiểm tra</div>
        </div>
        <div class="ledger-item">
          <div class="ledger-num">${stats.images}</div>
          <div class="ledger-lbl">Ảnh HD offline · ${stats.videos} MP4</div>
        </div>
      </div>

      <div class="section-heading">
        <h2>Lộ trình học <span class="mx-serif-accent">từ nền tảng tới thực chiến</span></h2>
        <button type="button" class="icon-btn" id="dashManifestBtn" style="font-size:12px;">${ICONS.database}<span>Đối chiếu ${CORE_LESSONS.length} bài gốc</span></button>
      </div>
      <div class="bento-roadmap">
    `;

    getVisibleModules().forEach(mod => {
      const doneInMod = mod.lesson_ids.filter(id => isDone(id)).length;
      const modPct = Math.round((doneInMod / mod.lesson_ids.length) * 100);
      const chips = mod.lesson_ids.map(id => {
        const ls = LESSON_MAP.get(id);
        if (!ls) return '';
        const dCls = isDone(id) ? 'chip-done' : '';
        const vTag = LECTURE_VIDEOS[id] ? ` · Video ${LECTURE_VIDEOS[id].duration}` : '';
        return `<button type="button" class="rm-chip ${dCls}" data-jump-chip="${id}" title="${escapeHtml(shortTitle(ls.title) + vTag)}">${lessonCode(ls)}</button>`;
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
          <div class="module-card bento-featured ve-highlight" data-open-lesson="${mod.lesson_ids[0]}" role="button" tabindex="0">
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
          <div class="module-card bento-std" data-open-lesson="${mod.lesson_ids[0]}" role="button" tabindex="0">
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
    const heroSumBtn = document.getElementById('heroAdminSummaryBtn');
    if (heroSumBtn) heroSumBtn.addEventListener('click', () => navigate('summary'));
    document.getElementById('dashManifestBtn').addEventListener('click', () => navigate('manifest'));
    els.mainContent.querySelectorAll('[data-jump-chip]').forEach(chip => {
      chip.addEventListener('click', e => {
        e.stopPropagation();
        navigate(`lesson-${chip.dataset.jumpChip}`);
      });
    });
    els.mainContent.querySelectorAll('[data-open-lesson]').forEach(card => {
      card.addEventListener('click', () => navigate(`lesson-${card.dataset.openLesson}`));
      if (card.hasAttribute('tabindex')) {
        card.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            navigate(`lesson-${card.dataset.openLesson}`);
          }
        });
      }
    });

    // Smooth authored entrance for progress ring arc
    const arc = document.getElementById('radarRingArc');
    if (arc) {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          arc.style.strokeDashoffset = arc.dataset.targetOffset;
        });
      });
    }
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
    const imageOnlySlides = lesson.id === 39;
    const shortCover = isUnity ? 'Unity Ads' : (imageOnlySlides ? 'BS6' : 'GG ads');
    const iconSvg = isUnity
      ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#1e293b"/><path d="M12 7.2 16.5 9.8v4.4L12 16.8l-4.5-2.6V9.8L12 7.2Z" stroke="#00f7a9" stroke-width="1.7" stroke-linejoin="round"/></svg>`
      : (imageOnlySlides
        ? `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#2e8fd8"/><rect x="6.5" y="8" width="11" height="8" rx="1" fill="#fff"/></svg>`
        : `<svg viewBox="0 0 24 24" width="18" height="18" fill="none"><rect x="3" y="4" width="18" height="16" rx="2.5" fill="#f4b400"/><rect x="6.5" y="8" width="11" height="8" rx="1" fill="#fff"/></svg>`);
    const thumbs = slides.map((s, i) => {
      const isRedacted = /ĐÃ ẨN/i.test(s.title) || /\[ĐÃ ẨN/i.test(s.text || '');
      let thumbBody;
      if (s.img && (imageOnlySlides || s.num > 1)) {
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
      const isRedacted = /ĐÃ ẨN|che mờ khóa/i.test(s.title) || /\[ĐÃ ẨN|đã che mờ/i.test(s.text || '');
      const imageOnlySlides = lesson.id === 39;
      counter.textContent = `${String(s.num).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
      prevBtn.disabled = idx === 0;
      nextBtn.disabled = idx === slides.length - 1;

      if (imageOnlySlides && s.img) {
        canvas.innerHTML = `
          <div class="sv-pure-slide">
            <img src="${escapeHtml(s.img)}" alt="Slide ${s.num}: ${escapeHtml(s.title)}" id="svActiveImg" title="Bấm để phóng to 1:1">
          </div>
        `;
        const activeImg = document.getElementById('svActiveImg');
        if (activeImg) activeImg.addEventListener('click', () => openLightbox(s.img, `Slide ${s.num}: ${s.title}`));
      } else if (s.num === 1) {
        canvas.innerHTML = `
          <div class="sv-cover-slide ${isUnity ? 'sv-cover-unity' : ''}">
            <div class="sv-cover-kicker">${escapeHtml(docLabel.toUpperCase())}</div>
            <div class="sv-cover-title">${escapeHtml(s.title || docLabel)}</div>
            <div class="sv-cover-sub">${highlightTermsHtml(escapeHtml(s.text).replace(/\n/g, '<br>'))}</div>
            <div class="sv-cover-pill">${slides.length} slide hướng dẫn từng bước →</div>
          </div>
        `;
      } else if (isRedacted && s.img) {
        canvas.innerHTML = `
          <div class="sv-pure-slide sv-pure-redacted">
            <span class="sv-slide-num-tag sv-tag-redacted sv-float-tag">SLIDE ${String(s.num).padStart(2, '0')} · ĐÃ CHE MỜ BẢO MẬT</span>
            <img src="${escapeHtml(s.img)}" alt="Slide ${s.num}: ${escapeHtml(s.title)}" id="svActiveImg" title="Bấm để phóng to 1:1">
          </div>
        `;
        const activeImg = document.getElementById('svActiveImg');
        if (activeImg) activeImg.addEventListener('click', () => openLightbox(s.img, `Slide ${s.num}: ${s.title}`));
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
              <div class="sh-doc-sub">${sheets.length} sheet · Bấm ô để xem đầy đủ trên thanh fx</div>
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
      const cols = Array.isArray(sh.cols)
        ? sh.cols
        : Array.from({ length: Number(sh.cols) || (sh.rows && sh.rows[0] ? sh.rows[0].cells.length : 0) }, (_, i) => String.fromCharCode(65 + i));
      const colWidths = Array.isArray(sh.col_widths) ? sh.col_widths : [];
      const colHeads = cols.map((c, ci) => {
        const w = Number(colWidths[ci]);
        const minW = w >= 80 ? w : 180;
        return `<th class="sh-col-hdr" style="min-width:${minW}px;">${escapeHtml(c)}</th>`;
      }).join('');

      let bodyRows = '';
      if (sh.native) {
        sh.rows.forEach((r, ri) => {
          const joined = r.cells.join(' ').toLowerCase();
          if (q && !joined.includes(q)) return;
          const rowNum = r.sheet_row || (ri + 1);
          const metaArr = Array.isArray(r.meta) ? r.meta : [];
          let tds = '';
          r.cells.forEach((cVal, ci) => {
            const m = metaArr[ci] || {};
            if (!q && m.skip) return;
            const rsAttr = (!q && m.rs && m.rs > 1) ? ` rowspan="${m.rs}"` : '';
            const csAttr = (!q && m.cs && m.cs > 1) ? ` colspan="${m.cs}"` : '';
            const styles = [];
            if (m.bg) {
              styles.push(`background:${m.bg}`);
              styles.push('color:#0c1718');
            }
            if (m.b) styles.push('font-weight:700');
            if (m.al) styles.push(`text-align:${m.al}`);
            if (m.rs && m.rs > 1) styles.push('vertical-align:middle');
            const stAttr = styles.length ? ` style="${styles.join(';')}"` : '';
            const colLbl = cols[ci] || String.fromCharCode(65 + ci);
            const rawAttr = escapeHtml(cVal || '');
            const cellHtml = cVal ? highlightTermsHtml(escapeHtml(cVal).replace(/\n/g, '<br>')) : '';
            tds += `<td class="sh-cell sh-native-cell"${rsAttr}${csAttr}${stAttr} data-ref="${colLbl}${rowNum}" data-raw="${rawAttr}">${cellHtml}</td>`;
          });
          bodyRows += `<tr class="${r.empty ? 'sh-row-empty' : ''}"><th class="sh-row-hdr">${rowNum}</th>${tds}</tr>`;
        });
      } else {
        sh.rows.forEach((r, ri) => {
          const joined = r.cells.join(' ').toLowerCase();
          if (q && r.type !== 'banner' && r.type !== 'header' && !joined.includes(q)) return;
          const rowNum = ri + 1;
        if (r.type === 'banner' || r.type === 'section' || r.type === 'subsection') {
          const cls = `sh-row-${r.type}`;
          const textVal = r.cells.find(v => String(v || '').trim() !== '') || '';
          const cellHtml = r.type === 'banner' ? escapeHtml(textVal) : highlightTermsHtml(escapeHtml(textVal));
          bodyRows += `<tr class="${cls}">
            <th class="sh-row-hdr">${rowNum}</th>
            <td colspan="${cols.length}" class="sh-merged-cell" data-ref="A${rowNum}">${cellHtml}</td>
          </tr>`;
        } else {
          const rCls = r.type === 'header' ? 'sh-row-header' : '';
          const tds = r.cells.map((val, ci) => {
            const ref = `${cols[ci] || String.fromCharCode(65 + ci)}${rowNum}`;
            const rawHtml = escapeHtml(val).replace(/\n/g, '<br>');
            const content = r.type === 'header' ? rawHtml : highlightTermsHtml(rawHtml);
            return `<td data-ref="${ref}" class="sh-cell">${content}</td>`;
          }).join('');
          bodyRows += `<tr class="${rCls}"><th class="sh-row-hdr">${rowNum}</th>${tds}</tr>`;
        }
      });
      }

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
  const GH_RELEASE_BASE = 'https://github.com/hagiangtran/ua-insider-learning/releases/download/v1.0-videos';
  function getLectureVideoSrc(lessonId, lv) {
    if (location.protocol === 'file:') return lv.src;
    return `${GH_RELEASE_BASE}/lesson-${lessonId}-lecture.mp4`;
  }

  function renderLectureVideoHtml(lesson) {
    const lv = LECTURE_VIDEOS[lesson.id];
    if (!lv) return '';
    const videoSrc = getLectureVideoSrc(lesson.id, lv);
    const useYt = !!(lv.youtubeId && location.protocol !== 'file:');
    const cues = (window.UA_LECTURE_CUES && window.UA_LECTURE_CUES[lesson.id]) || [];
    const totalSec = Math.max(1, (lv.duration || '0:00').split(':').reduce((a, b) => a * 60 + Number(b || 0), 0));
    const chapHtml = lv.chapters.map((ch, i) => `
      <button type="button" class="lv-chap-btn ${i === 0 ? 'active' : ''}" data-lv-seek="${ch.time}" data-lv-idx="${i}">
        <span class="lv-chap-time">${fmtVideoTime(ch.time)}</span>
        <span class="lv-chap-lbl">${escapeHtml(ch.label)}</span>
      </button>
    `).join('');
    const ticksHtml = lv.chapters.slice(1).map(ch => {
      const pct = Math.min(99.5, Math.max(0.5, (ch.time / totalSec) * 100));
      return `<span class="lv-seek-tick" style="left:${pct.toFixed(2)}%"></span>`;
    }).join('');
    const cuesHtml = cues.map((c, i) => `
      <button type="button" class="lv-sub-row ${i === 0 ? 'active' : ''}" data-sub-seek="${c.start}" data-sub-end="${c.end}" data-sub-idx="${i}">
        <span class="lv-sub-time">${fmtVideoTime(c.start)}</span>
        <span class="lv-sub-text">${escapeHtml(c.text)}</span>
      </button>
    `).join('');
    const playerInnerHtml = useYt ? `
          <div class="lv-player-wrap" id="lvPlayerWrap">
            <div class="lv-stage lv-stage-yt" id="lvStage">
              <iframe id="lectureYtEl" class="lv-yt-iframe" src="https://www.youtube-nocookie.com/embed/${escapeHtml(lv.youtubeId)}?rel=0&modestbranding=1&enablejsapi=1&vq=hd1080" title="Video bài giảng ${escapeHtml(lesson.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>
            </div>
          </div>` : `
          <div class="lv-player-wrap" id="lvPlayerWrap">
            <div class="lv-stage" id="lvStage">
              <video id="lectureVideoEl" preload="metadata" playsinline poster="${escapeHtml(lv.poster)}">
                <source src="${escapeHtml(videoSrc)}" type="video/mp4">
                <track kind="subtitles" srclang="vi" label="Tiếng Việt" src="${escapeHtml(lv.vtt)}">
                Trình duyệt không hỗ trợ phát video HTML5.
              </video>
              <div class="lv-seek-toast" id="lvSeekToast" aria-live="polite"></div>
            </div>
            <div class="lv-controls" id="lvControls" role="group" aria-label="Điều khiển phát video">
              <div class="lv-seek-bar" id="lvSeekBar" role="slider" aria-label="Thanh tua video" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" tabindex="0">
                <div class="lv-seek-track">
                  <div class="lv-seek-buf" id="lvSeekBuf"></div>
                  <div class="lv-seek-fill" id="lvSeekFill"></div>
                  ${ticksHtml}
                  <div class="lv-seek-thumb" id="lvSeekThumb"></div>
                </div>
                <div class="lv-seek-tip" id="lvSeekTip">00:00</div>
              </div>
              <div class="lv-ctrl-row">
                <div class="lv-ctrl-left">
                  <button type="button" class="lv-btn lv-btn-play" id="lvPlayBtn" title="Phát / Tạm dừng (Space)" aria-label="Phát video">
                    <svg id="lvPlayIcon" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5.5v13l11-6.5z"/></svg>
                  </button>
                  <button type="button" class="lv-btn lv-btn-skip" id="lvBack5Btn" title="Lùi 5 giây (Phím ←)" aria-label="Lùi 5 giây">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 17l-5-5 5-5"/><path d="M18 17l-5-5 5-5"/></svg>
                    <span>-5s</span>
                  </button>
                  <button type="button" class="lv-btn lv-btn-skip" id="lvFwd5Btn" title="Tới 5 giây (Phím →)" aria-label="Tới 5 giây">
                    <span>+5s</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 17l5-5-5-5"/><path d="M6 17l5-5-5-5"/></svg>
                  </button>
                  <span class="lv-time" id="lvTimeReadout">00:00<span class="lv-time-sep">/</span>${escapeHtml(lv.duration)}</span>
                  <span class="lv-kbd-hint">← → ±5s · Space</span>
                </div>
                <div class="lv-ctrl-right">
                  <button type="button" class="lv-btn lv-btn-speed" id="lvSpeedBtn" title="Đổi tốc độ phát">1×</button>
                  <div class="lv-vol-wrap">
                    <button type="button" class="lv-btn" id="lvMuteBtn" title="Tắt / Bật tiếng (M)" aria-label="Tắt tiếng">
                      <svg id="lvVolIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>
                    </button>
                    <input type="range" class="lv-vol-slider" id="lvVolSlider" min="0" max="1" step="0.05" value="1" aria-label="Âm lượng">
                  </div>
                  ${cues.length ? `<button type="button" class="lv-btn lv-btn-cc" id="lvCcBtn" title="Mở / Ẩn phụ đề" aria-label="Phụ đề">CC</button>` : ''}
                  <button type="button" class="lv-btn" id="lvFsBtn" title="Toàn màn hình (F)" aria-label="Toàn màn hình">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>
                  </button>
                </div>
              </div>
            </div>
          </div>`;
    return `
      <section class="lecture-video-card ${lesson.is_bonus ? 'is-bonus' : ''}" id="sec-video" aria-label="Video bài giảng đầy đủ">
        <div class="lv-header">
          <div class="lv-title-group">
            <span class="mx-icon-badge mx-icon-badge-sm">${ICONS.video}</span>
            <div>
              <div class="lv-title">Video bài giảng đầy đủ <span class="lv-pct-tag">100% nội dung</span></div>
              <div class="lv-meta">${escapeHtml(lv.duration)} · ${escapeHtml(lv.resolution)} · ${escapeHtml(lv.voice)}${useYt ? ' · YouTube Unlisted' : ' · Phụ đề đầy đủ'}</div>
            </div>
          </div>
          <div class="lv-head-actions">
            ${cues.length ? `<button type="button" class="lv-action-btn lv-sub-toggle" id="lvSubToggleBtn" aria-expanded="false" aria-controls="lvSubPanel">${ICONS.captions}<span>Mở sub</span></button>` : ''}
            ${useYt ? `<a class="lv-action-btn" href="https://youtu.be/${escapeHtml(lv.youtubeId)}" target="_blank" rel="noopener">${ICONS.arrowUpRight}<span>YouTube</span></a>` : `<a class="lv-action-btn" href="${escapeHtml(videoSrc)}" download="UA-Insider-${lesson.id}-lecture.mp4">${ICONS.download}<span>MP4</span></a>`}
            <a class="lv-action-btn" href="${escapeHtml(lv.srt)}" download="UA-Insider-${lesson.id}.srt">${ICONS.fileText}<span>SRT</span></a>
            <button type="button" class="lv-action-btn" id="lvToggleBtn" aria-expanded="true" aria-controls="lvBody">Thu gọn</button>
          </div>
        </div>
        <div class="lv-body" id="lvBody">
          ${playerInnerHtml}
          <div class="lv-chapters" id="lvChapters" aria-label="Mốc chương video">
            ${chapHtml}
          </div>
          ${cues.length ? `
          <div class="lv-sub-panel" id="lvSubPanel" hidden>
            <div class="lv-sub-head">
              <span class="lv-sub-title">${ICONS.captions}<span>Phụ đề đầy đủ (<span id="lvSubCount">${cues.length}</span> câu · bấm để tua tới câu)</span></span>
              <input type="text" class="lv-sub-search" id="lvSubSearch" placeholder="Tìm trong phụ đề..." aria-label="Tìm trong phụ đề">
            </div>
            <div class="lv-sub-list" id="lvSubList">${cuesHtml}</div>
          </div>` : ''}
        </div>
      </section>
    `;
  }

  let lvToastTimer = null;
  let lvKeyBound = false;

  function bindLectureVideo(lesson) {
    const lv = LECTURE_VIDEOS[lesson.id];
    if (!lv) return;
    const video = document.getElementById('lectureVideoEl');
    const wrap = document.getElementById('lvPlayerWrap');
    const stage = document.getElementById('lvStage');
    const toast = document.getElementById('lvSeekToast');
    const playBtn = document.getElementById('lvPlayBtn');
    const playIcon = document.getElementById('lvPlayIcon');
    const back5Btn = document.getElementById('lvBack5Btn');
    const fwd5Btn = document.getElementById('lvFwd5Btn');
    const speedBtn = document.getElementById('lvSpeedBtn');
    const muteBtn = document.getElementById('lvMuteBtn');
    const volIcon = document.getElementById('lvVolIcon');
    const volSlider = document.getElementById('lvVolSlider');
    const ccBtn = document.getElementById('lvCcBtn');
    const fsBtn = document.getElementById('lvFsBtn');
    const seekBar = document.getElementById('lvSeekBar');
    const seekFill = document.getElementById('lvSeekFill');
    const seekBuf = document.getElementById('lvSeekBuf');
    const seekThumb = document.getElementById('lvSeekThumb');
    const seekTip = document.getElementById('lvSeekTip');
    const timeReadout = document.getElementById('lvTimeReadout');
    const toggleBtn = document.getElementById('lvToggleBtn');
    const body = document.getElementById('lvBody');
    const chaps = Array.from(document.querySelectorAll('#lvChapters .lv-chap-btn'));
    const subToggleBtn = document.getElementById('lvSubToggleBtn');
    const subPanel = document.getElementById('lvSubPanel');
    const subSearch = document.getElementById('lvSubSearch');
    const subCount = document.getElementById('lvSubCount');
    const subRows = Array.from(document.querySelectorAll('#lvSubList .lv-sub-row'));
    const cues = (window.UA_LECTURE_CUES && window.UA_LECTURE_CUES[lesson.id]) || [];
    const ytFrame = document.getElementById('lectureYtEl');
    if (!video && !ytFrame) return;

    const seekYt = (sec) => {
      if (!ytFrame || !lv.youtubeId) return;
      try {
        ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'seekTo', args: [sec, true] }), '*');
        ytFrame.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'playVideo', args: [] }), '*');
      } catch {
        ytFrame.src = `https://www.youtube-nocookie.com/embed/${lv.youtubeId}?rel=0&modestbranding=1&enablejsapi=1&vq=hd1080&autoplay=1&start=${Math.max(0, Math.floor(sec))}`;
      }
    };

    if (!video && ytFrame) {
      if (toggleBtn && body) {
        toggleBtn.addEventListener('click', () => {
          const hidden = body.classList.toggle('collapsed');
          toggleBtn.textContent = hidden ? 'Mở video' : 'Thu gọn';
          toggleBtn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
        });
      }
      if (subToggleBtn && subPanel) {
        subToggleBtn.addEventListener('click', () => {
          const open = subPanel.hasAttribute('hidden');
          if (open) { subPanel.removeAttribute('hidden'); subToggleBtn.classList.add('active'); subToggleBtn.setAttribute('aria-expanded', 'true'); subToggleBtn.querySelector('span').textContent = 'Ẩn sub'; }
          else { subPanel.setAttribute('hidden', ''); subToggleBtn.classList.remove('active'); subToggleBtn.setAttribute('aria-expanded', 'false'); subToggleBtn.querySelector('span').textContent = 'Mở sub'; }
        });
      }
      if (subSearch && subRows.length) {
        subSearch.addEventListener('input', () => {
          const q = subSearch.value.trim().toLowerCase(); let shown = 0;
          subRows.forEach(r => { const hit = !q || r.textContent.toLowerCase().includes(q); r.style.display = hit ? '' : 'none'; if (hit) shown++; });
          if (subCount) subCount.textContent = q ? `${shown}/${cues.length}` : String(cues.length);
        });
      }
      subRows.forEach(r => r.addEventListener('click', () => { seekYt(Number(r.dataset.subSeek)); subRows.forEach(x => x.classList.toggle('active', x === r)); }));
      chaps.forEach(b => b.addEventListener('click', () => { seekYt(Number(b.dataset.lvSeek)); chaps.forEach(x => x.classList.toggle('active', x === b)); }));
      return;
    }

    const showToast = (label) => {
      if (!toast) return;
      toast.textContent = label;
      toast.classList.add('show');
      clearTimeout(lvToastTimer);
      lvToastTimer = setTimeout(() => toast.classList.remove('show'), 650);
    };

    const togglePlay = (withToast = false) => {
      if (video.paused || video.ended) {
        const p = video.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
        if (withToast) showToast('▶ Phát');
      } else {
        video.pause();
        if (withToast) showToast('❚❚ Tạm dừng');
      }
    };

    const skipBy = (delta) => {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : Infinity;
      video.currentTime = Math.max(0, Math.min(dur, (video.currentTime || 0) + delta));
      showToast(delta < 0 ? `${delta}s` : `+${delta}s`);
    };

    const updatePlayIcon = () => {
      if (!playIcon || !playBtn) return;
      if (video.paused || video.ended) {
        playIcon.innerHTML = '<path d="M7 5.5v13l11-6.5z"/>';
        playBtn.setAttribute('aria-label', 'Phát video');
      } else {
        playIcon.innerHTML = '<rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/>';
        playBtn.setAttribute('aria-label', 'Tạm dừng video');
      }
    };

    const updateVolIcon = () => {
      if (!volIcon) return;
      if (video.muted || video.volume === 0) {
        volIcon.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/>';
      } else if (video.volume < 0.5) {
        volIcon.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>';
      } else {
        volIcon.innerHTML = '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/>';
      }
    };

    const updateProgress = () => {
      const dur = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      const cur = video.currentTime || 0;
      const pct = dur > 0 ? Math.min(100, Math.max(0, (cur / dur) * 100)) : 0;
      if (seekFill) seekFill.style.width = `${pct}%`;
      if (seekThumb) seekThumb.style.left = `${pct}%`;
      if (seekBar) seekBar.setAttribute('aria-valuenow', String(Math.round(pct)));
      if (timeReadout) {
        timeReadout.innerHTML = `${fmtVideoTime(cur)}<span class="lv-time-sep">/</span>${dur > 0 ? fmtVideoTime(dur) : escapeHtml(lv.duration)}`;
      }
      if (seekBuf && video.buffered && video.buffered.length && dur > 0) {
        const end = video.buffered.end(video.buffered.length - 1);
        seekBuf.style.width = `${Math.min(100, (end / dur) * 100)}%`;
      }
    };

    if (playBtn) playBtn.addEventListener('click', () => togglePlay(false));
    if (stage) stage.addEventListener('click', () => togglePlay(true));
    if (back5Btn) back5Btn.addEventListener('click', () => skipBy(-5));
    if (fwd5Btn) fwd5Btn.addEventListener('click', () => skipBy(5));

    video.addEventListener('play', updatePlayIcon);
    video.addEventListener('pause', updatePlayIcon);
    video.addEventListener('ended', updatePlayIcon);
    video.addEventListener('loadedmetadata', updateProgress);
    video.addEventListener('progress', updateProgress);

    const speeds = [0.75, 1, 1.25, 1.5, 2];
    if (speedBtn) {
      speedBtn.addEventListener('click', () => {
        const curIdx = speeds.indexOf(video.playbackRate);
        const next = speeds[(curIdx + 1) % speeds.length];
        video.playbackRate = next;
        speedBtn.textContent = `${next}×`;
        showToast(`${next}×`);
      });
    }

    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        video.muted = !video.muted;
        if (volSlider) volSlider.value = video.muted ? '0' : String(video.volume || 1);
        updateVolIcon();
      });
    }
    if (volSlider) {
      volSlider.addEventListener('input', () => {
        const v = Number(volSlider.value);
        video.volume = v;
        video.muted = v === 0;
        updateVolIcon();
      });
    }

    if (fsBtn && wrap) {
      fsBtn.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        else wrap.requestFullscreen?.().catch(() => {});
      });
    }

    // Scrubber drag & hover preview
    if (seekBar) {
      let dragging = false;
      const pctFromEv = (ev) => {
        const rect = seekBar.getBoundingClientRect();
        return Math.min(1, Math.max(0, (ev.clientX - rect.left) / Math.max(1, rect.width)));
      };
      const seekToPct = (p) => {
        if (Number.isFinite(video.duration) && video.duration > 0) {
          video.currentTime = p * video.duration;
          updateProgress();
        }
      };
      seekBar.addEventListener('pointerdown', (ev) => {
        dragging = true;
        seekBar.classList.add('dragging');
        seekBar.setPointerCapture?.(ev.pointerId);
        seekToPct(pctFromEv(ev));
      });
      seekBar.addEventListener('pointermove', (ev) => {
        const p = pctFromEv(ev);
        if (seekTip && Number.isFinite(video.duration) && video.duration > 0) {
          seekTip.style.left = `${(p * 100).toFixed(2)}%`;
          seekTip.textContent = fmtVideoTime(p * video.duration);
        }
        if (dragging) seekToPct(p);
      });
      const stopDrag = () => {
        if (!dragging) return;
        dragging = false;
        seekBar.classList.remove('dragging');
      };
      seekBar.addEventListener('pointerup', stopDrag);
      seekBar.addEventListener('pointercancel', stopDrag);
    }

    if (toggleBtn && body) {
      toggleBtn.addEventListener('click', () => {
        const hidden = body.classList.toggle('collapsed');
        toggleBtn.textContent = hidden ? 'Mở video' : 'Thu gọn';
        toggleBtn.setAttribute('aria-expanded', hidden ? 'false' : 'true');
        if (hidden && !video.paused) video.pause();
      });
    }

    const syncSubToggle = (isOpen) => {
      if (subToggleBtn) {
        subToggleBtn.classList.toggle('active', isOpen);
        subToggleBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        subToggleBtn.querySelector('span').textContent = isOpen ? 'Ẩn sub' : 'Mở sub';
      }
      if (ccBtn) ccBtn.classList.toggle('active', isOpen);
    };

    const toggleSubPanel = () => {
      if (!subPanel) return;
      const open = subPanel.hasAttribute('hidden');
      if (open) {
        subPanel.removeAttribute('hidden');
        if (body && body.classList.contains('collapsed')) {
          body.classList.remove('collapsed');
          if (toggleBtn) { toggleBtn.textContent = 'Thu gọn'; toggleBtn.setAttribute('aria-expanded', 'true'); }
        }
        syncSubToggle(true);
        const act = subPanel.querySelector('.lv-sub-row.active');
        if (act) act.scrollIntoView({ block: 'nearest' });
      } else {
        subPanel.setAttribute('hidden', '');
        syncSubToggle(false);
      }
    };

    if (subToggleBtn && subPanel) subToggleBtn.addEventListener('click', toggleSubPanel);
    if (ccBtn && subPanel) ccBtn.addEventListener('click', toggleSubPanel);

    if (subSearch && subRows.length) {
      subSearch.addEventListener('input', () => {
        const q = subSearch.value.trim().toLowerCase();
        let shown = 0;
        subRows.forEach(row => {
          const hit = !q || row.textContent.toLowerCase().includes(q);
          row.style.display = hit ? '' : 'none';
          if (hit) shown++;
        });
        if (subCount) subCount.textContent = q ? `${shown}/${cues.length}` : String(cues.length);
      });
    }

    subRows.forEach(row => {
      row.addEventListener('click', () => {
        video.currentTime = Number(row.dataset.subSeek);
        const p = video.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
        subRows.forEach(r => r.classList.toggle('active', r === row));
      });
    });

    chaps.forEach(btn => {
      btn.addEventListener('click', () => {
        const sec = Number(btn.dataset.lvSeek);
        video.currentTime = sec;
        const p = video.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
        chaps.forEach(b => b.classList.toggle('active', b === btn));
      });
    });

    let lastSubIdx = 0;
    video.addEventListener('timeupdate', () => {
      updateProgress();
      const t = video.currentTime;
      let activeIdx = 0;
      for (let i = 0; i < lv.chapters.length; i++) {
        if (t >= lv.chapters[i].time) activeIdx = i;
      }
      chaps.forEach((b, i) => b.classList.toggle('active', i === activeIdx));

      if (subRows.length && subPanel && !subPanel.hasAttribute('hidden')) {
        let sIdx = -1;
        for (let i = 0; i < cues.length; i++) {
          if (t >= cues[i].start && t <= cues[i].end) { sIdx = i; break; }
          if (t >= cues[i].start) sIdx = i;
        }
        if (sIdx >= 0 && sIdx !== lastSubIdx) {
          lastSubIdx = sIdx;
          subRows.forEach((r, i) => r.classList.toggle('active', i === sIdx));
          subRows[sIdx].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }
    });

    // Global keyboard shortcuts (← → ±5s, Space play/pause, M mute, F fullscreen)
    window.__lvActiveActions = { togglePlay, skipBy, toggleMute: () => muteBtn?.click(), toggleFs: () => fsBtn?.click() };
    if (!lvKeyBound) {
      lvKeyBound = true;
      document.addEventListener('keydown', (e) => {
        const tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : '';
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;
        const vid = document.getElementById('lectureVideoEl');
        const act = window.__lvActiveActions;
        if (!vid || !act) return;
        if (e.key === 'ArrowLeft') { e.preventDefault(); act.skipBy(-5); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); act.skipBy(5); }
        else if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); act.togglePlay(true); }
        else if (e.key === 'm' || e.key === 'M') { act.toggleMute(); }
        else if (e.key === 'f' || e.key === 'F') { act.toggleFs(); }
      });
    }
  }

  function renderLesson(lesson) {
    const mod = MODULES.find(m => m.id === lesson.module_id);
    const g = lesson.guide;
    const done = isDone(lesson.id);
    const saved = isSaved(lesson.id);
    const prevLesson = isLessonVisible(lesson.id - 1) ? LESSON_MAP.get(lesson.id - 1) : null;
    const nextLesson = isLessonVisible(lesson.id + 1) ? LESSON_MAP.get(lesson.id + 1) : null;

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
        <button type="button" id="bcHome">Trang chủ</button>
        <span aria-hidden="true">›</span>
        <span>${escapeHtml(mod ? mod.short_title : 'Lộ trình')}</span>
        <span aria-hidden="true">›</span>
        <strong style="color:var(--text);">${lesson.is_bonus ? 'Tài liệu ' + lessonCode(lesson) : 'Bài ' + lessonCode(lesson)}</strong>
      </div>

      <header class="lesson-header">
        <div class="lesson-badges">
          <span class="badge badge-num">${lesson.is_bonus ? 'Bổ sung · ' + lessonCode(lesson) : 'UA Insider ' + lessonCode(lesson)}</span>
          <span class="badge ${diffBadgeClass(g.difficulty)}">${escapeHtml(g.difficulty)}</span>
          ${LECTURE_VIDEOS[lesson.id] ? `<a href="#sec-video" class="badge badge-video" id="badgeJumpVideo">${ICONS.video}<span>Video ${LECTURE_VIDEOS[lesson.id].duration}</span></a>` : ''}
          <span class="lesson-stat-dot">${ICONS.clock}<span>~${g.read_minutes} phút đọc</span></span>
          <span class="lesson-stat-dot">${ICONS.fileText}<span>${lesson.wordcount_extracted.toLocaleString('vi-VN')} từ</span></span>
          <span class="lesson-stat-dot stat-ok">${ICONS.shield}<span>${lesson.is_bonus ? 'Bổ sung thực chiến' : 'Nguyên văn 100%'}</span></span>
        </div>
        <h1 class="lesson-title">${escapeHtml(shortTitle(lesson.title))}</h1>
        ${lesson.subtitle ? `<p class="lesson-subtitle">${escapeHtml(lesson.subtitle)}</p>` : ''}
        <div class="lesson-meta-bar">
          <div class="lesson-meta-left">
            <span>Nguồn: <strong>${escapeHtml(lesson.author)}</strong></span>
            <span aria-hidden="true">·</span>
            <span>Cập nhật ${escapeHtml(lesson.date)}</span>
            ${lesson.url ? `<span aria-hidden="true">·</span><a href="${escapeHtml(lesson.url)}" target="_blank" rel="noopener" class="meta-ext-link">${lesson.is_bonus ? 'Tài liệu gốc' : 'Bài gốc Substack'} ${ICONS.arrowUpRight}</a>` : ''}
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
          <span class="before-box-note">Lớp hướng dẫn · Không phải lời tác giả</span>
        </div>
        <p>${escapeHtml(g.before_reading.overview)}</p>
        <div class="before-terms">
          <span class="before-terms-label">Thuật ngữ mới:</span>
          ${beforeTermsHtml}
        </div>
      </section>

      ${renderLectureVideoHtml(lesson)}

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
                        <span class="quiz-letter" aria-hidden="true">${String.fromCharCode(65 + oi)}</span>
                        <span class="quiz-opt-text">${escapeHtml(opt)}</span>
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
        <textarea class="notes-textarea" id="noteInput" placeholder="Ghi lại ý tưởng test campaign, cách đọc chỉ số, câu hỏi phỏng vấn UA hoặc ý brief creative từ bài ${lessonCode(lesson)}...">${escapeHtml(state.notes[lesson.id] || '')}</textarea>
      </section>

      <div style="display:flex;justify-content:center;margin:18px 0 8px;">
        <button type="button" class="btn ${done ? 'btn-success' : 'btn-primary'}" id="doneBtnBottom">
          ${done ? ICONS.checkCircle : ICONS.square}<span>${done ? 'Đã hoàn thành bài ' + lessonCode(lesson) : 'Đánh dấu đã học xong bài ' + lessonCode(lesson)}</span>
        </button>
      </div>

      <nav class="lesson-pager" aria-label="Điều hướng bài trước/sau">
        <button type="button" class="pager-btn" ${prevLesson ? '' : 'disabled'} id="prevBtn">
          <span class="pager-kicker">← Bài trước</span>
          <span class="pager-title">${prevLesson ? lessonCode(prevLesson) + ' · ' + escapeHtml(shortTitle(prevLesson.title)) : 'Đang ở bài đầu tiên'}</span>
        </button>
        <button type="button" class="pager-btn next" ${nextLesson ? '' : 'disabled'} id="nextBtn">
          <span class="pager-kicker">Bài tiếp theo →</span>
          <span class="pager-title">${nextLesson ? lessonCode(nextLesson) + ' · ' + escapeHtml(shortTitle(nextLesson.title)) : 'Đã tới bài cuối cùng (' + lessonCode(lesson) + ')'}</span>
        </button>
      </nav>
    `;

    els.mainContent.innerHTML = html;

    // Bind native-like Slides Viewer (BS2) or Sheets Workbook (BS3)
    bindLectureVideo(lesson);
    const jumpVidBadge = document.getElementById('badgeJumpVideo');
    if (jumpVidBadge) {
      jumpVidBadge.addEventListener('click', e => {
        e.preventDefault();
        document.getElementById('sec-video')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    if (lesson.slides) bindSlidesViewer(lesson, `<article class="orig-content">${enrichedBody}</article>`);
    if (lesson.sheets) bindSheetsViewer(lesson);

    // Build Table of Contents
    const fullToc = [
      ...(LECTURE_VIDEOS[lesson.id] ? [{ id: 'sec-video', text: `Video bài giảng (${LECTURE_VIDEOS[lesson.id].duration})`, level: 2 }] : []),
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

  const getVisibleGlossary = () => {
    if (canViewBonus()) return GLOSSARY;
    return GLOSSARY.filter(g => !(g.lessons || []).length || g.lessons.some(id => !LESSON_MAP.get(id)?.is_bonus));
  };

  function renderGlossary() {
    const visibleGlossary = getVisibleGlossary();
    const cats = ['Tất cả', ...Array.from(new Set(visibleGlossary.map(g => g.category)))];
    const renderCards = () => {
      const q = glossaryQuery.trim().toLowerCase();
      const filtered = visibleGlossary.filter(g => {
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
      countEl.textContent = `${filtered.length} / ${visibleGlossary.length} thuật ngữ`;
      if (!filtered.length) {
        grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--text-3);padding:32px;">Không tìm thấy thuật ngữ phù hợp.</div>`;
        return;
      }
      grid.innerHTML = filtered.map(g => {
        const visLinks = (g.lessons || []).filter(id => isLessonVisible(id));
        return `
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
          ${visLinks.length ? `
            <div class="gl-card-lessons">
              <span style="font-size:11px;color:var(--text-3);align-self:center;margin-right:2px;">Xem trong bài:</span>
              ${visLinks.map(id => `<button type="button" class="gl-lesson-link" data-jump="${id}">${lessonCodeById(id)}</button>`).join('')}
            </div>
          ` : ''}
        </article>
      `;
      }).join('');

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
          Tổng hợp <strong>${visibleGlossary.length} thuật ngữ</strong> cốt lõi xuất hiện xuyên suốt 33 bài UA Insider —
          giải thích bằng ẩn dụ YouTube/Video quen thuộc, kèm cách dùng thực tế của một <strong>UA Marketer</strong>.
        </p>
      </div>

      <div class="glossary-controls">
        <div class="glossary-search-wrap">
          <span class="search-icon" aria-hidden="true">
            <svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          </span>
          <input class="glossary-search" id="glossarySearch" type="text" placeholder="Tra cứu nhanh thuật ngữ (VD: CPI, Hook Rate, ROAS, SKAN...)" value="${escapeHtml(glossaryQuery)}" aria-label="Tra cứu thuật ngữ UA">
        </div>
        <span class="glossary-count-pill" id="glossaryCount"></span>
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
  function renderAdminSummary() {
    const coreMods = MODULES.filter(m => m.id !== 8);
    const totalWords = CORE_LESSONS.reduce((a, l) => a + (l.wordcount_extracted || 0), 0);
    const totalSummaryPts = CORE_LESSONS.reduce((a, l) => a + ((l.guide && l.guide.summary_3) || []).length, 0);
    const totalActions = CORE_LESSONS.reduce((a, l) => a + ((l.guide && l.guide.ua_marketer_actions) || []).length, 0);
    const totalFormulas = CORE_LESSONS.reduce((a, l) => a + ((l.guide && l.guide.inline_callouts) || []).filter(c => c.formula && c.formula.expression).length, 0);

    let activeMod = 'all';
    let activeMode = 'all';
    let query = '';

    const buildMarkdown = () => {
      const lines = [
        '# Tổng hợp kiến thức UA Insider #1–#33',
        '',
        `> Chỉ dành cho tài khoản Quản trị viên · Tổng cộng ${CORE_LESSONS.length} bài gốc (${totalWords.toLocaleString('vi-VN')} từ · ${totalSummaryPts} ý cốt lõi · ${totalFormulas} công thức · ${totalActions} việc cần làm).`,
        '',
      ];
      coreMods.forEach(m => {
        lines.push(`## ${m.title}`);
        lines.push('');
        CORE_LESSONS.filter(l => l.module_id === m.id).forEach(l => {
          const g = l.guide || {};
          lines.push(`### ${lessonCode(l)} · ${shortTitle(l.title)}`);
          lines.push(`- Nguồn: ${l.author || 'Long Phan'} (${l.date || ''}) · ${l.url || ''}`);
          if ((g.summary_3 || []).length) {
            lines.push('- **Tóm tắt 3 ý cốt lõi:**');
            g.summary_3.forEach((s, i) => lines.push(`  ${i + 1}. ${s}`));
          }
          const forms = (g.inline_callouts || []).filter(c => c.formula && c.formula.expression);
          if (forms.length) {
            lines.push('- **Công thức & Benchmark:**');
            forms.forEach(c => {
              const f = c.formula;
              lines.push(`  - \`${f.expression}\` — ${f.meaning || ''}${f.example ? ` (VD: ${f.example})` : ''}${f.benchmark ? ` · Benchmark: ${f.benchmark}` : ''}`);
            });
          }
          if ((g.ua_marketer_actions || []).length) {
            lines.push('- **Hành động UA Marketer:**');
            g.ua_marketer_actions.forEach(a => lines.push(`  - [ ] ${a}`));
          }
          lines.push('');
        });
      });
      return lines.join('\n');
    };

    els.mainContent.innerHTML = `
      <div class="asum-page">
        <div class="asum-hero">
          <div class="asum-badge-row">
            <span class="asum-lock-badge">${ICONS.shield}<span>Chỉ dành cho Admin</span></span>
            <span class="asum-meta-pill">${CORE_LESSONS.length} bài gốc · 7 chặng</span>
          </div>
          <h1 class="asum-title">Tổng hợp kiến thức <em>33 bài viết</em> UA Insider</h1>
          <p class="asum-sub">Bản tổng hợp hệ thống toàn bộ <strong>ý cốt lõi</strong>, <strong>công thức &amp; benchmark</strong> và <strong>checklist hành động UA Marketer</strong> từ bài #01 đến #33 của tác giả Long Phan — lọc nhanh theo chặng hoặc từ khóa.</p>
          <div class="asum-stats">
            <div class="asum-stat"><span class="asum-stat-num">${CORE_LESSONS.length}</span><span class="asum-stat-lbl">Bài gốc</span></div>
            <div class="asum-stat"><span class="asum-stat-num">${totalWords.toLocaleString('vi-VN')}</span><span class="asum-stat-lbl">Từ nội dung</span></div>
            <div class="asum-stat"><span class="asum-stat-num">${totalSummaryPts}</span><span class="asum-stat-lbl">Ý cốt lõi</span></div>
            <div class="asum-stat"><span class="asum-stat-num">${totalFormulas}</span><span class="asum-stat-lbl">Công thức</span></div>
            <div class="asum-stat"><span class="asum-stat-num">${totalActions}</span><span class="asum-stat-lbl">Checklist UA</span></div>
          </div>
          <div class="asum-toolbar">
            <input type="text" class="asum-search" id="asumSearch" placeholder="Tìm kiến thức, công thức, KPI trong 33 bài..." aria-label="Tìm trong tổng hợp 33 bài">
            <div class="asum-mode-group" id="asumModeGroup" role="group" aria-label="Chế độ xem">
              <button type="button" class="asum-chip active" data-mode="all">Tất cả</button>
              <button type="button" class="asum-chip" data-mode="sum">3 ý cốt lõi</button>
              <button type="button" class="asum-chip" data-mode="form">Công thức</button>
              <button type="button" class="asum-chip" data-mode="act">Checklist</button>
            </div>
            <button type="button" class="btn btn-primary asum-export-btn" id="asumGoExamBtn">${ICONS.target}<span>Bộ đề khó (330 câu)</span></button>
            <button type="button" class="btn btn-primary asum-export-btn" id="asumExportBtn">${ICONS.download}<span>Xuất .md</span></button>
          </div>
          <div class="asum-mod-chips" id="asumModChips">
            <button type="button" class="asum-chip active" data-mod="all">Tất cả (7 chặng)</button>
            ${coreMods.map(m => `<button type="button" class="asum-chip" data-mod="${m.id}">${escapeHtml(m.short_title || m.title)}</button>`).join('')}
          </div>
        </div>
        ${renderLectureVideoHtml({ id: 99, is_bonus: false, title: 'Tổng hợp kiến thức 33 bài UA Insider' })}
        <div class="asum-count-bar" id="asumCountBar"></div>
        <div class="asum-list" id="asumList"></div>
      </div>
    `;

    const listEl = document.getElementById('asumList');
    const countEl = document.getElementById('asumCountBar');
    const searchEl = document.getElementById('asumSearch');

    const renderList = () => {
      const q = query.trim().toLowerCase();
      let shownLessons = 0;
      const html = coreMods
        .filter(m => activeMod === 'all' || String(m.id) === activeMod)
        .map(m => {
          const cards = CORE_LESSONS.filter(l => l.module_id === m.id).filter(l => {
            const g = l.guide || {};
            const forms = (g.inline_callouts || []).filter(c => c.formula && c.formula.expression);
            if (activeMode === 'form' && !forms.length) return false;
            if (!q) return true;
            const hay = [
              lessonCode(l), l.title,
              ...(g.summary_3 || []),
              ...(g.ua_marketer_actions || []),
              ...forms.map(c => `${c.formula.expression} ${c.formula.meaning || ''} ${c.formula.example || ''} ${c.formula.benchmark || ''}`),
            ].join(' ').toLowerCase();
            return hay.includes(q);
          });
          if (!cards.length) return '';
          shownLessons += cards.length;
          const cardsHtml = cards.map(l => {
            const g = l.guide || {};
            const lv = LECTURE_VIDEOS[l.id];
            const forms = (g.inline_callouts || []).filter(c => c.formula && c.formula.expression);
            const showSum = activeMode === 'all' || activeMode === 'sum';
            const showForm = (activeMode === 'all' || activeMode === 'form') && forms.length > 0;
            const showAct = activeMode === 'all' || activeMode === 'act';
            return `
              <article class="asum-card">
                <div class="asum-card-head">
                  <div class="asum-card-title-row">
                    <span class="badge badge-num">${lessonCode(l)}</span>
                    <button type="button" class="asum-card-title" data-open-lesson="${l.id}">${escapeHtml(shortTitle(l.title))}</button>
                  </div>
                  <div class="asum-card-meta">
                    <span>${(l.wordcount_extracted || 0).toLocaleString('vi-VN')} từ</span>
                    ${lv ? `<span>· Video ${escapeHtml(lv.duration)}</span>` : ''}
                    <span class="badge ${diffBadgeClass(g.difficulty || '')}">${escapeHtml(g.difficulty || '')}</span>
                  </div>
                </div>
                ${showSum && (g.summary_3 || []).length ? `
                  <div class="asum-sec">
                    <div class="asum-sec-lbl">Tóm tắt 3 ý cốt lõi</div>
                    <ol class="asum-sum-list">${g.summary_3.map(s => `<li>${highlightTermsHtml(escapeHtml(s))}</li>`).join('')}</ol>
                  </div>` : ''}
                ${showForm ? `
                  <div class="asum-sec">
                    <div class="asum-sec-lbl">Công thức &amp; Benchmark</div>
                    <div class="asum-formulas">
                      ${forms.map(c => {
                        const f = c.formula;
                        return `<div class="asum-formula">
                          <code class="asum-eq">${escapeHtml(f.expression)}</code>
                          <div class="asum-f-meta">
                            ${f.meaning ? `<div><strong>Ý nghĩa:</strong> ${escapeHtml(f.meaning)}</div>` : ''}
                            ${f.example ? `<div><strong>Ví dụ:</strong> ${escapeHtml(f.example)}</div>` : ''}
                            ${f.benchmark ? `<div><strong>Benchmark:</strong> ${escapeHtml(f.benchmark)}</div>` : ''}
                          </div>
                        </div>`;
                      }).join('')}
                    </div>
                  </div>` : ''}
                ${showAct && (g.ua_marketer_actions || []).length ? `
                  <div class="asum-sec">
                    <div class="asum-sec-lbl">Checklist hành động UA Marketer</div>
                    <ul class="asum-act-list">${g.ua_marketer_actions.map(a => `<li>${highlightTermsHtml(escapeHtml(a))}</li>`).join('')}</ul>
                  </div>` : ''}
              </article>
            `;
          }).join('');
          return `
            <section class="asum-mod-group">
              <div class="asum-mod-head">
                <h2>${escapeHtml(m.title)}</h2>
                <span>${cards.length} bài</span>
              </div>
              <div class="asum-cards-grid">${cardsHtml}</div>
            </section>
          `;
        }).join('');
      countEl.textContent = q || activeMod !== 'all' || activeMode !== 'all'
        ? `Đang hiển thị ${shownLessons} / ${CORE_LESSONS.length} bài gốc`
        : `Hiển thị đầy đủ ${CORE_LESSONS.length} / ${CORE_LESSONS.length} bài gốc UA Insider`;
      listEl.innerHTML = html || `<div class="asum-empty">Không tìm thấy nội dung phù hợp với bộ lọc hiện tại.</div>`;
      listEl.querySelectorAll('[data-open-lesson]').forEach(btn => {
        btn.addEventListener('click', () => navigate('lesson-' + btn.dataset.openLesson));
      });
      bindGlossaryTermsIn(listEl);
    };

    searchEl.addEventListener('input', () => { query = searchEl.value; renderList(); });
    document.querySelectorAll('#asumModeGroup .asum-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMode = btn.dataset.mode;
        document.querySelectorAll('#asumModeGroup .asum-chip').forEach(b => b.classList.toggle('active', b === btn));
        renderList();
      });
    });
    document.querySelectorAll('#asumModChips .asum-chip').forEach(btn => {
      btn.addEventListener('click', () => {
        activeMod = btn.dataset.mod;
        document.querySelectorAll('#asumModChips .asum-chip').forEach(b => b.classList.toggle('active', b === btn));
        renderList();
      });
    });
    const goExamBtn = document.getElementById('asumGoExamBtn');
    if (goExamBtn) goExamBtn.addEventListener('click', () => navigate('exam'));
    document.getElementById('asumExportBtn').addEventListener('click', () => {
      const md = buildMarkdown();
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'UA-Insider-33-bai-tong-hop.md';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    });

    bindLectureVideo({ id: 99, is_bonus: false, title: 'Tổng hợp kiến thức 33 bài UA Insider' });
    renderList();
  }

  let examTimerHandle = null;
  function renderAdminExam() {
    if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
    const BANK = Array.isArray(window.UA_EXAM_BANK) ? window.UA_EXAM_BANK : [];
    if (!BANK.length) {
      els.mainContent.innerHTML = `<div class="asum-empty">Không tìm thấy dữ liệu ngân hàng đề thi (<code>data/exam-bank.js</code>).</div>`;
      return;
    }
    const EXAM_KEY = 'ua_insider_admin_exam_v1';
    let examAns = {};
    try { examAns = JSON.parse(localStorage.getItem(EXAM_KEY) || '{}') || {}; } catch (_) { examAns = {}; }
    const saveExam = () => { try { localStorage.setItem(EXAM_KEY, JSON.stringify(examAns)); } catch (_) {} };
    const coreMods = MODULES.filter(m => m.id !== 8);
    const modOfLesson = new Map(CORE_LESSONS.map(l => [l.id, l.module_id]));

    let mode = 'practice'; // 'practice' | 'mock'
    let activeMod = 'all';
    let activeLesson = 'all';
    let statusFilter = 'all'; // 'all' | 'unanswered' | 'wrong' | 'right'
    let query = '';

    // Mock state (30 shuffled questions, 20 min)
    let mockItems = [];
    let mockAns = {};
    let mockSubmitted = false;
    let mockRemSec = 20 * 60;

    const shuffle = (arr) => {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    };

    const startMock = () => {
      if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
      const picked = [];
      // Pick 4 from each of 7 modules + 2 extra random = 30
      coreMods.forEach(m => {
        const pool = shuffle(BANK.filter(q => modOfLesson.get(q.lesson_id) === m.id));
        picked.push(...pool.slice(0, 4));
      });
      const used = new Set(picked.map(q => q.id));
      picked.push(...shuffle(BANK.filter(q => !used.has(q.id))).slice(0, 30 - picked.length));
      mockItems = shuffle(picked).map(q => {
        const order = shuffle([0, 1, 2, 3]);
        return {
          ...q,
          shuffledOpts: order.map(oi => q.options[oi]),
          shuffledAns: order.indexOf(q.answer_index),
        };
      });
      mockAns = {};
      mockSubmitted = false;
      mockRemSec = 20 * 60;
      examTimerHandle = setInterval(() => {
        if (mode !== 'mock' || mockSubmitted || currentView !== 'exam') {
          clearInterval(examTimerHandle); examTimerHandle = null; return;
        }
        mockRemSec = Math.max(0, mockRemSec - 1);
        const tEl = document.getElementById('examMockTimer');
        if (tEl) tEl.textContent = fmtVideoTime(mockRemSec);
        if (mockRemSec === 0) {
          mockSubmitted = true;
          clearInterval(examTimerHandle); examTimerHandle = null;
          renderBody();
        }
      }, 1000);
    };

    const getPracticeStats = () => {
      let answered = 0, right = 0, wrong = 0;
      BANK.forEach(q => {
        const a = examAns[q.id];
        if (a !== undefined) {
          answered++;
          if (a === q.answer_index) right++;
          else wrong++;
        }
      });
      return { answered, right, wrong, acc: answered ? Math.round((right / answered) * 100) : 0 };
    };

    const renderShell = () => {
      const st = getPracticeStats();
      els.mainContent.innerHTML = `
        <div class="asum-page exam-page">
          <div class="asum-hero">
            <div class="asum-badge-row">
              <span class="asum-lock-badge">${ICONS.target}<span>Luyện thi tổng hợp · 33 bài</span></span>
              <span class="asum-meta-pill">Mức độ: Khó · Chống đoán đáp án</span>
            </div>
            <h1 class="asum-title">Ngân hàng câu hỏi khó <em>330 câu</em> (33 bài)</h1>
            <p class="asum-sub">10 câu tình huống thực chiến / bài — hoàn toàn mới, khác quiz trong bài. 4 đáp án A/B/C/D cân bằng độ dài, nhiều bẫy thuật ngữ và phép tính buộc phải hiểu bản chất mới chọn đúng.</p>
            <div class="asum-stats" id="examStatsRow">
              <div class="asum-stat"><span class="asum-stat-num">${BANK.length}</span><span class="asum-stat-lbl">Tổng câu hỏi</span></div>
              <div class="asum-stat"><span class="asum-stat-num" id="exStatAns">${st.answered}</span><span class="asum-stat-lbl">Đã làm</span></div>
              <div class="asum-stat"><span class="asum-stat-num" id="exStatRight" style="color:var(--mint-text);">${st.right}</span><span class="asum-stat-lbl">Trả lời đúng</span></div>
              <div class="asum-stat"><span class="asum-stat-num" id="exStatWrong" style="color:#d81b43;">${st.wrong}</span><span class="asum-stat-lbl">Trả lời sai</span></div>
              <div class="asum-stat"><span class="asum-stat-num" id="exStatAcc">${st.acc}%</span><span class="asum-stat-lbl">Độ chính xác</span></div>
            </div>
            <div class="exam-mode-bar">
              <button type="button" class="btn ${mode === 'practice' ? 'btn-mint' : 'btn-outline'}" id="exModePractice">Luyện theo bài (${BANK.length})</button>
              <button type="button" class="btn ${mode === 'mock' ? 'btn-mint' : 'btn-outline'}" id="exModeMock">Thi thử 30 câu · 20 phút</button>
              ${(window.UA_AUTH && window.UA_AUTH.isAdmin && window.UA_AUTH.isAdmin()) ? `<button type="button" class="btn btn-outline" id="exBackSummary">${ICONS.sparkles}<span>Về Tổng hợp 33 bài</span></button>` : ''}
              <button type="button" class="btn btn-outline" id="exResetBtn">Đặt lại điểm</button>
            </div>
          </div>
          <div id="examBody"></div>
        </div>
      `;
      document.getElementById('exModePractice').addEventListener('click', () => {
        mode = 'practice';
        if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
        renderShell();
      });
      document.getElementById('exModeMock').addEventListener('click', () => {
        mode = 'mock';
        startMock();
        renderShell();
      });
      const backSumBtn = document.getElementById('exBackSummary');
      if (backSumBtn) backSumBtn.addEventListener('click', () => navigate('summary'));
      document.getElementById('exResetBtn').addEventListener('click', () => {
        examAns = {}; saveExam(); renderShell();
      });
      renderBody();
    };

    const updateTopStats = () => {
      const st = getPracticeStats();
      const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
      set('exStatAns', st.answered); set('exStatRight', st.right); set('exStatWrong', st.wrong); set('exStatAcc', st.acc + '%');
    };

    const renderBody = () => {
      const body = document.getElementById('examBody');
      if (!body) return;

      if (mode === 'mock') {
        const answeredCnt = Object.keys(mockAns).length;
        const score = mockSubmitted ? mockItems.filter(q => mockAns[q.id] === q.shuffledAns).length : 0;
        const letters = ['A', 'B', 'C', 'D'];
        body.innerHTML = `
          <div class="exam-mock-bar">
            <div class="exam-mock-info">
              <span><strong>${answeredCnt} / ${mockItems.length}</strong> câu đã chọn</span>
              <span class="exam-timer" id="examMockTimer">${fmtVideoTime(mockRemSec)}</span>
              ${mockSubmitted ? `<span class="exam-score-pill">Điểm: ${score}/${mockItems.length} (${Math.round(score / mockItems.length * 100)}%)</span>` : ''}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              ${!mockSubmitted ? `<button type="button" class="btn btn-mint" id="exMockSubmit">Nộp bài &amp; chấm điểm</button>` : ''}
              <button type="button" class="btn btn-outline" id="exMockNew">Đề ngẫu nhiên mới</button>
            </div>
          </div>
          <div class="exam-q-list">
            ${mockItems.map((q, qi) => {
              const picked = mockAns[q.id];
              return `
                <article class="exam-q-card">
                  <div class="exam-q-head">
                    <span class="badge badge-num">Câu ${qi + 1}</span>
                    <span class="asum-meta-pill">#${String(q.lesson_id).padStart(2, '0')}</span>
                    <span class="asum-meta-pill">Khó</span>
                  </div>
                  <div class="exam-q-text">${escapeHtml(q.question)}</div>
                  <div class="exam-opts">
                    ${q.shuffledOpts.map((opt, oi) => {
                      let cls = '';
                      if (mockSubmitted) {
                        if (oi === q.shuffledAns) cls = 'correct';
                        else if (oi === picked && picked !== q.shuffledAns) cls = 'wrong';
                      } else if (oi === picked) cls = 'selected';
                      return `<button type="button" class="exam-opt ${cls}" data-mock-qid="${q.id}" data-mock-oi="${oi}" ${mockSubmitted ? 'disabled' : ''}>
                        <span class="exam-opt-l">${letters[oi]}</span>
                        <span class="exam-opt-t">${escapeHtml(opt)}</span>
                      </button>`;
                    }).join('')}
                  </div>
                  ${mockSubmitted ? `<div class="exam-exp ${picked === q.shuffledAns ? 'ok' : 'bad'}"><strong>${picked === q.shuffledAns ? 'Chính xác!' : `Đáp án đúng: ${letters[q.shuffledAns]}.`}</strong> ${escapeHtml(q.explanation)}</div>` : ''}
                </article>
              `;
            }).join('')}
          </div>
        `;
        const sub = document.getElementById('exMockSubmit');
        if (sub) sub.addEventListener('click', () => {
          mockSubmitted = true;
          if (examTimerHandle) { clearInterval(examTimerHandle); examTimerHandle = null; }
          renderBody();
          body.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
        document.getElementById('exMockNew').addEventListener('click', () => { startMock(); renderBody(); });
        body.querySelectorAll('[data-mock-qid]').forEach(btn => {
          btn.addEventListener('click', () => {
            mockAns[Number(btn.dataset.mockQid)] = Number(btn.dataset.mockOi);
            renderBody();
          });
        });
        return;
      }

      // Practice mode
      const lessonsInMod = CORE_LESSONS.filter(l => activeMod === 'all' || String(l.module_id) === activeMod);
      const filtered = BANK.filter(q => {
        if (activeMod !== 'all' && String(modOfLesson.get(q.lesson_id)) !== activeMod) return false;
        if (activeLesson !== 'all' && String(q.lesson_id) !== activeLesson) return false;
        const a = examAns[q.id];
        if (statusFilter === 'unanswered' && a !== undefined) return false;
        if (statusFilter === 'wrong' && (a === undefined || a === q.answer_index)) return false;
        if (statusFilter === 'right' && a !== q.answer_index) return false;
        if (query.trim()) {
          const qq = query.trim().toLowerCase();
          if (!`${q.question} ${q.options.join(' ')} ${q.explanation}`.toLowerCase().includes(qq)) return false;
        }
        return true;
      });
      const letters = ['A', 'B', 'C', 'D'];
      body.innerHTML = `
        <div class="exam-filters">
          <input type="text" class="asum-search" id="exSearch" value="${escapeHtml(query)}" placeholder="Tìm câu hỏi, thuật ngữ (ROAS, CPI, SKAN, Fraud...)">
          <select class="exam-select" id="exLessonSel" aria-label="Lọc theo bài">
            <option value="all">Tất cả bài (${lessonsInMod.length})</option>
            ${lessonsInMod.map(l => `<option value="${l.id}" ${String(l.id) === activeLesson ? 'selected' : ''}>${lessonCode(l)} · ${escapeHtml(shortTitle(l.title).slice(0, 42))}</option>`).join('')}
          </select>
          <div class="asum-mode-group" id="exStatusGroup">
            <button type="button" class="asum-chip ${statusFilter === 'all' ? 'active' : ''}" data-st="all">Tất cả</button>
            <button type="button" class="asum-chip ${statusFilter === 'unanswered' ? 'active' : ''}" data-st="unanswered">Chưa làm</button>
            <button type="button" class="asum-chip ${statusFilter === 'wrong' ? 'active' : ''}" data-st="wrong">Làm sai</button>
            <button type="button" class="asum-chip ${statusFilter === 'right' ? 'active' : ''}" data-st="right">Đã đúng</button>
          </div>
          <div class="asum-mod-chips" id="exModGroup">
            <button type="button" class="asum-chip ${activeMod === 'all' ? 'active' : ''}" data-m="all">7 chặng</button>
            ${coreMods.map(m => `<button type="button" class="asum-chip ${activeMod === String(m.id) ? 'active' : ''}" data-m="${m.id}">${escapeHtml(m.short_title || m.title)}</button>`).join('')}
          </div>
        </div>
        <div class="asum-count-bar" style="margin:10px 0 12px;">Đang hiển thị ${filtered.length} / ${BANK.length} câu hỏi khó</div>
        <div class="exam-q-list">
          ${filtered.map(q => {
            const picked = examAns[q.id];
            const answered = picked !== undefined;
            return `
              <article class="exam-q-card" data-qid="${q.id}">
                <div class="exam-q-head">
                  <span class="badge badge-num">Q${String(q.id).padStart(3, '0')}</span>
                  <button type="button" class="asum-meta-pill exam-link-pill" data-open-l="${q.lesson_id}">Bài #${String(q.lesson_id).padStart(2, '0')} ↗</button>
                  <span class="asum-meta-pill">Khó</span>
                </div>
                <div class="exam-q-text">${escapeHtml(q.question)}</div>
                <div class="exam-opts">
                  ${q.options.map((opt, oi) => {
                    let cls = '';
                    if (answered) {
                      if (oi === q.answer_index) cls = 'correct';
                      else if (oi === picked && picked !== q.answer_index) cls = 'wrong';
                    }
                    return `<button type="button" class="exam-opt ${cls}" data-ans-qid="${q.id}" data-ans-oi="${oi}">
                      <span class="exam-opt-l">${letters[oi]}</span>
                      <span class="exam-opt-t">${escapeHtml(opt)}</span>
                    </button>`;
                  }).join('')}
                </div>
                ${answered ? `<div class="exam-exp ${picked === q.answer_index ? 'ok' : 'bad'}"><strong>${picked === q.answer_index ? 'Chính xác!' : `Chưa đúng — Đáp án đúng: ${letters[q.answer_index]}.`}</strong> ${escapeHtml(q.explanation)}</div>` : ''}
              </article>
            `;
          }).join('') || `<div class="asum-empty">Không có câu hỏi nào khớp bộ lọc.</div>`}
        </div>
      `;

      const sEl = document.getElementById('exSearch');
      sEl.addEventListener('input', () => { query = sEl.value; renderBody(); const ns = document.getElementById('exSearch'); if (ns) { ns.focus(); ns.setSelectionRange(query.length, query.length); } });
      document.getElementById('exLessonSel').addEventListener('change', e => { activeLesson = e.target.value; renderBody(); });
      body.querySelectorAll('#exStatusGroup .asum-chip').forEach(b => b.addEventListener('click', () => { statusFilter = b.dataset.st; renderBody(); }));
      body.querySelectorAll('#exModGroup .asum-chip').forEach(b => b.addEventListener('click', () => { activeMod = b.dataset.m; activeLesson = 'all'; renderBody(); }));
      body.querySelectorAll('[data-open-l]').forEach(b => b.addEventListener('click', () => navigate('lesson-' + b.dataset.openL)));
      body.querySelectorAll('[data-ans-qid]').forEach(btn => {
        btn.addEventListener('click', () => {
          examAns[Number(btn.dataset.ansQid)] = Number(btn.dataset.ansOi);
          saveExam();
          updateTopStats();
          renderBody();
        });
      });
    };

    renderShell();
  }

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
    getVisibleGlossary().forEach(g => {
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
    getVisibleLessons().forEach(l => {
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
    const isOpen = els.sidebar.classList.toggle('open');
    els.sidebarOverlay.classList.toggle('open', isOpen);
    els.menuBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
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
    const kbdEl = document.getElementById('searchKbd');
    if (kbdEl) kbdEl.classList.toggle('hidden', e.target.value.trim().length > 0);
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => runSearch(e.target.value), 120);
  });
  els.searchInput.addEventListener('focus', () => {
    const kbdEl = document.getElementById('searchKbd');
    if (kbdEl) kbdEl.classList.add('hidden');
    if (els.searchInput.value.trim().length >= 2) runSearch(els.searchInput.value);
  });
  els.searchInput.addEventListener('blur', () => {
    const kbdEl = document.getElementById('searchKbd');
    if (kbdEl && !els.searchInput.value.trim()) kbdEl.classList.remove('hidden');
  });
  els.searchClear.addEventListener('click', () => {
    els.searchInput.value = '';
    els.searchClear.classList.remove('show');
    const kbdEl = document.getElementById('searchKbd');
    if (kbdEl) kbdEl.classList.remove('hidden');
    closeSearch();
    els.searchInput.focus();
  });

  document.addEventListener('click', e => {
    if (!els.searchResults.contains(e.target) && !els.searchInput.contains(e.target)) {
      closeSearch();
    }
    if (!els.glTooltip.contains(e.target) && !e.target.closest?.('.gl-term') && !e.target.closest?.('.term-pill')) {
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
  window.addEventListener('ua-auth-changed', () => {
    hideTooltip(true);
    closeSearch();
    handleRoute();
  });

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
