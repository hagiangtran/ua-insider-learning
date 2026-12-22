/* ============================================================================
   UA INSIDER — LOGIN SECURITY GATE (ZERO-DEPENDENCY)
   Salted SHA-256 verification via Web Crypto API with pure-JS fallback.
   Works seamlessly over both file:// and http://.
   NO plaintext passwords are stored in this file.
   To add or rotate accounts, run: python scripts/hash_password.py
   ============================================================================ */

(function () {
  'use strict';

  const SESSION_KEY = 'ua_insider_auth_session_v1';
  const THROTTLE_KEY = 'ua_insider_auth_throttle_v1';
  const MAX_ATTEMPTS = 5;
  const LOCK_DURATION_MS = 30 * 1000;

  // Salted SHA-256 digest format: SHA-256(salt + ":" + password) in lowercase hex.
  const USERS = [
    {
      username: 'admin',
      displayName: 'Quản trị viên',
      role: 'Quản trị viên',
      canViewBonus: true,
      salt: '76a691a95d4a3e2a2b9de0ffca9d6580',
      hash: '1a3f600f5b9110c6baa1132d092baa8b4b60f997b4ecba1e5369405326cfb4d7',
    },
    {
      username: 'hocvien',
      displayName: 'Học viên UA',
      role: 'Học viên',
      canViewBonus: false,
      salt: 'a1b859ddd770b6a86612d8318e6dd402',
      hash: 'b11fffa2a4728965858ced43dd893faf5fb1517e2df3b6e7f45646ab0057d9c6',
    },
  ];

  // Compact pure-JS SHA-256 fallback (UTF-8 aware) for environments without crypto.subtle.
  function sha256FallbackHex(input) {
    function utf8Bytes(str) {
      if (typeof TextEncoder !== 'undefined') {
        return Array.from(new TextEncoder().encode(str));
      }
      const bytes = [];
      for (let i = 0; i < str.length; i++) {
        let code = str.charCodeAt(i);
        if (code < 0x80) {
          bytes.push(code);
        } else if (code < 0x800) {
          bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
        } else if (code >= 0xd800 && code <= 0xdbff) {
          i++;
          code = 0x10000 + (((code & 0x3ff) << 10) | (str.charCodeAt(i) & 0x3ff));
          bytes.push(
            0xf0 | (code >> 18),
            0x80 | ((code >> 12) & 0x3f),
            0x80 | ((code >> 6) & 0x3f),
            0x80 | (code & 0x3f)
          );
        } else {
          bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
        }
      }
      return bytes;
    }

    function rotr(x, n) {
      return (x >>> n) | (x << (32 - n));
    }

    const K = [
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];

    const bytes = utf8Bytes(input);
    const bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);

    const hiLen = Math.floor(bitLen / 0x100000000);
    const loLen = bitLen >>> 0;
    bytes.push(
      (hiLen >>> 24) & 0xff, (hiLen >>> 16) & 0xff, (hiLen >>> 8) & 0xff, hiLen & 0xff,
      (loLen >>> 24) & 0xff, (loLen >>> 16) & 0xff, (loLen >>> 8) & 0xff, loLen & 0xff
    );

    let h0 = 0x6a09e667;
    let h1 = 0xbb67ae85;
    let h2 = 0x3c6ef372;
    let h3 = 0xa54ff53a;
    let h4 = 0x510e527f;
    let h5 = 0x9b05688c;
    let h6 = 0x1f83d9ab;
    let h7 = 0x5be0cd19;

    const w = new Array(64);
    for (let i = 0; i < bytes.length; i += 64) {
      for (let t = 0; t < 16; t++) {
        const j = i + t * 4;
        w[t] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
      }
      for (let t = 16; t < 64; t++) {
        const s0 = (rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3)) >>> 0;
        const s1 = (rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10)) >>> 0;
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) >>> 0;
      }

      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let t = 0; t < 64; t++) {
        const S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        const ch = ((e & f) ^ ((~e) & g)) >>> 0;
        const temp1 = (h + S1 + ch + K[t] + w[t]) >>> 0;
        const S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        const maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        const temp2 = (S0 + maj) >>> 0;

        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }

      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map(n => n.toString(16).padStart(8, '0'))
      .join('');
  }

  async function sha256Hex(input) {
    try {
      if (window.crypto && window.crypto.subtle && typeof TextEncoder !== 'undefined') {
        const data = new TextEncoder().encode(input);
        const buf = await window.crypto.subtle.digest('SHA-256', data);
        return Array.from(new Uint8Array(buf))
          .map(b => b.toString(16).padStart(2, '0'))
          .join('');
      }
    } catch (_) {
      // Fallback below when crypto.subtle is blocked in this origin/context.
    }
    return sha256FallbackHex(input);
  }

  function timingSafeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
  }

  function safeStorageGet(storage, key) {
    try {
      return storage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function safeStorageSet(storage, key, val) {
    try {
      storage.setItem(key, val);
    } catch (_) {}
  }

  function safeStorageRemove(storage, key) {
    try {
      storage.removeItem(key);
    } catch (_) {}
  }

  function findUser(username) {
    const normalized = String(username || '').trim().toLowerCase();
    return USERS.find(u => u.username.toLowerCase() === normalized) || null;
  }

  function readSession() {
    const sources = [
      { store: window.localStorage, remembered: true },
      { store: window.sessionStorage, remembered: false },
    ];
    for (const s of sources) {
      const raw = safeStorageGet(s.store, SESSION_KEY);
      if (!raw) continue;
      try {
        const parsed = JSON.parse(raw);
        const user = parsed && findUser(parsed.username);
        if (user) {
          return {
            username: user.username,
            displayName: user.displayName,
            role: user.role,
            canViewBonus: user.canViewBonus === true,
            loginAt: parsed.loginAt || Date.now(),
            remembered: s.remembered,
          };
        }
      } catch (_) {}
    }
    return null;
  }

  function writeSession(user, remember) {
    const payload = JSON.stringify({
      username: user.username,
      loginAt: Date.now(),
    });
    if (remember) {
      safeStorageSet(window.localStorage, SESSION_KEY, payload);
      safeStorageRemove(window.sessionStorage, SESSION_KEY);
    } else {
      safeStorageSet(window.sessionStorage, SESSION_KEY, payload);
      safeStorageRemove(window.localStorage, SESSION_KEY);
    }
  }

  function clearSession() {
    safeStorageRemove(window.localStorage, SESSION_KEY);
    safeStorageRemove(window.sessionStorage, SESSION_KEY);
  }

  function readThrottle() {
    const raw = safeStorageGet(window.localStorage, THROTTLE_KEY);
    if (!raw) return { fails: 0, lockUntil: 0 };
    try {
      const parsed = JSON.parse(raw);
      return {
        fails: Number(parsed.fails) || 0,
        lockUntil: Number(parsed.lockUntil) || 0,
      };
    } catch (_) {
      return { fails: 0, lockUntil: 0 };
    }
  }

  function writeThrottle(state) {
    safeStorageSet(window.localStorage, THROTTLE_KEY, JSON.stringify(state));
  }

  function resetThrottle() {
    safeStorageRemove(window.localStorage, THROTTLE_KEY);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getInitials(user) {
    const name = (user && user.displayName) || (user && user.username) || 'UA';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return name.slice(0, 2).toUpperCase();
  }

  let currentSession = readSession();
  let lockTimer = null;
  let footerObserver = null;
  let isInjectingBar = false;

  const ICONS = {
    lock: '<svg class="auth-lock-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/><circle cx="12" cy="15.5" r="1.25" fill="currentColor" stroke="none"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.75"/></svg>',
    eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 10.6a2 2 0 0 0 2.8 2.8"/><path d="M9.9 5.6A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17.6 17.6 0 0 1-3.2 4.1"/><path d="M6.4 6.4A17.7 17.7 0 0 0 2.5 12s3.5 6.5 9.5 6.5c1.5 0 2.9-.4 4.1-1"/></svg>',
    arrowRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4.5M12 16h.01"/></svg>',
    logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5.5a1.5 1.5 0 0 1-1.5-1.5v-15A1.5 1.5 0 0 1 5.5 3H9"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>',
  };

  function getAppShell() {
    return document.getElementById('appShell') || document.querySelector('.app');
  }

  function getGateEl() {
    let el = document.getElementById('authGate');
    if (!el) {
      el = document.createElement('div');
      el.id = 'authGate';
      document.body.prepend(el);
    }
    return el;
  }

  function setAppLocked(locked) {
    const shell = getAppShell();
    document.documentElement.classList.toggle('auth-locked', locked);
    if (!shell) return;
    if (locked) {
      shell.style.display = 'none';
      shell.setAttribute('inert', '');
      shell.setAttribute('aria-hidden', 'true');
    } else {
      shell.style.display = '';
      shell.removeAttribute('inert');
      shell.removeAttribute('aria-hidden');
    }
  }

  function buildGateMarkup() {
    return `
      <div class="auth-backdrop" aria-hidden="true"></div>
      <div class="auth-card" role="dialog" aria-modal="true" aria-labelledby="authTitle">
        <div class="auth-card-top">
          <div class="auth-brand">
            <div class="auth-brand-logo" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <path d="M5 7v5.5a4 4 0 0 0 8 0V7" stroke="#f2f7f5" stroke-width="2.2" stroke-linecap="round"/>
                <path d="M15.5 7.5 19.8 12l-4.3 4.5" stroke="#00f7a9" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>
              </svg>
            </div>
            <div>
              <div class="auth-brand-name">UA Insider <span class="auth-brand-accent">#1–#33</span></div>
              <div class="auth-brand-sub">Cổng học tập nội bộ · UA Marketing</div>
            </div>
          </div>
          <div class="auth-lock-badge" aria-hidden="true">${ICONS.lock}</div>
        </div>

        <div class="auth-heading">
          <h1 id="authTitle">Đăng nhập để tiếp tục</h1>
          <p>Xác thực tài khoản để truy cập toàn bộ bài giảng, video thuyết minh, từ điển UA và lộ trình học.</p>
        </div>

        <form class="auth-form" id="authForm" novalidate autocomplete="on">
          <div class="auth-field">
            <label for="authUsername">Tên đăng nhập</label>
            <input
              type="text"
              id="authUsername"
              name="username"
              placeholder="Nhập tên đăng nhập"
              autocomplete="username"
              autocapitalize="none"
              spellcheck="false"
              required
            >
          </div>

          <div class="auth-field">
            <label for="authPassword">Mật khẩu</label>
            <div class="auth-password-wrap">
              <input
                type="password"
                id="authPassword"
                name="password"
                placeholder="Nhập mật khẩu"
                autocomplete="current-password"
                required
              >
              <button
                type="button"
                class="auth-eye-btn"
                id="authTogglePwd"
                aria-label="Hiện mật khẩu"
                aria-pressed="false"
                title="Hiện/ẩn mật khẩu"
              >${ICONS.eye}</button>
            </div>
          </div>

          <div class="auth-row">
            <label class="auth-remember" for="authRemember">
              <input type="checkbox" id="authRemember" name="remember">
              <span class="auth-checkbox-ui" aria-hidden="true"></span>
              <span>Ghi nhớ đăng nhập</span>
            </label>
          </div>

          <div class="auth-error" id="authError" role="alert" aria-live="polite" hidden>
            ${ICONS.alert}
            <span id="authErrorText"></span>
          </div>

          <button type="submit" class="auth-submit" id="authSubmit">
            <span id="authSubmitLabel">Đăng nhập</span>
            ${ICONS.arrowRight}
          </button>
        </form>

        <div class="auth-footer-note">
          Môi trường nội bộ · Vui lòng liên hệ quản trị viên nếu quên mật khẩu.
        </div>
      </div>
    `;
  }

  function showError(msg) {
    const box = document.getElementById('authError');
    const text = document.getElementById('authErrorText');
    if (!box || !text) return;
    text.textContent = msg;
    box.hidden = !msg;
  }

  function clearLockTimer() {
    if (lockTimer) {
      window.clearInterval(lockTimer);
      lockTimer = null;
    }
  }

  function syncThrottleUI() {
    const submitBtn = document.getElementById('authSubmit');
    const submitLabel = document.getElementById('authSubmitLabel');
    const throttle = readThrottle();
    const remainingMs = throttle.lockUntil - Date.now();

    if (remainingMs > 0) {
      const secs = Math.ceil(remainingMs / 1000);
      if (submitBtn) submitBtn.disabled = true;
      if (submitLabel) submitLabel.textContent = `Đã khóa (${secs}s)`;
      showError(`Quá nhiều lần thử sai. Vui lòng thử lại sau ${secs}s.`);
      if (!lockTimer) {
        lockTimer = window.setInterval(syncThrottleUI, 500);
      }
      return true;
    }

    clearLockTimer();
    if (throttle.lockUntil && throttle.lockUntil <= Date.now()) {
      resetThrottle();
      showError('');
    }
    if (submitBtn) submitBtn.disabled = false;
    if (submitLabel) submitLabel.textContent = 'Đăng nhập';
    return false;
  }

  function shakeCard() {
    const card = document.querySelector('#authGate .auth-card');
    if (!card) return;
    card.classList.remove('is-shaking');
    void card.offsetWidth;
    card.classList.add('is-shaking');
  }

  function mountUserBar() {
    const footer = document.getElementById('sidebarFooter');
    if (!footer || isInjectingBar) return;

    const existing = footer.querySelector('.sidebar-user-bar');
    if (!currentSession) {
      if (existing) existing.remove();
      return;
    }

    if (existing && existing.dataset.user === currentSession.username) return;

    isInjectingBar = true;
    try {
      if (existing) existing.remove();
      const bar = document.createElement('div');
      bar.className = 'sidebar-user-bar';
      bar.dataset.user = currentSession.username;
      bar.innerHTML = `
        <div class="sidebar-user-meta" title="${escapeHtml(currentSession.displayName)} · ${escapeHtml(currentSession.role)}">
          <div class="sidebar-user-avatar" aria-hidden="true">${escapeHtml(getInitials(currentSession))}</div>
          <div class="sidebar-user-info">
            <div class="sidebar-user-name">${escapeHtml(currentSession.username)}</div>
            <div class="sidebar-user-role">${escapeHtml(currentSession.role)}</div>
          </div>
        </div>
        <button type="button" class="sidebar-logout-btn" id="authLogoutBtn" title="Đăng xuất">
          ${ICONS.logout}
          <span>Đăng xuất</span>
        </button>
      `;
      footer.appendChild(bar);
      const logoutBtn = bar.querySelector('#authLogoutBtn');
      if (logoutBtn) logoutBtn.addEventListener('click', logout);
    } finally {
      isInjectingBar = false;
    }
  }

  function observeSidebarFooter() {
    const footer = document.getElementById('sidebarFooter');
    if (!footer || footerObserver || typeof MutationObserver === 'undefined') return;
    footerObserver = new MutationObserver(() => {
      if (currentSession && !footer.querySelector('.sidebar-user-bar')) {
        mountUserBar();
      }
    });
    footerObserver.observe(footer, { childList: true });
  }

  function bindGateEvents(gate) {
    const form = gate.querySelector('#authForm');
    const userInput = gate.querySelector('#authUsername');
    const pwdInput = gate.querySelector('#authPassword');
    const rememberInput = gate.querySelector('#authRemember');
    const togglePwdBtn = gate.querySelector('#authTogglePwd');
    const submitBtn = gate.querySelector('#authSubmit');
    const submitLabel = gate.querySelector('#authSubmitLabel');

    if (togglePwdBtn && pwdInput) {
      togglePwdBtn.addEventListener('click', () => {
        const isHidden = pwdInput.type === 'password';
        pwdInput.type = isHidden ? 'text' : 'password';
        togglePwdBtn.setAttribute('aria-pressed', String(isHidden));
        togglePwdBtn.setAttribute('aria-label', isHidden ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
        togglePwdBtn.innerHTML = isHidden ? ICONS.eyeOff : ICONS.eye;
        pwdInput.focus();
      });
    }

    if (form) {
      form.addEventListener('submit', async e => {
        e.preventDefault();
        if (syncThrottleUI()) return;

        const username = (userInput ? userInput.value : '').trim();
        const password = pwdInput ? pwdInput.value : '';
        const remember = Boolean(rememberInput && rememberInput.checked);

        if (!username || !password) {
          showError('Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.');
          shakeCard();
          if (!username && userInput) userInput.focus();
          else if (pwdInput) pwdInput.focus();
          return;
        }

        if (submitBtn) submitBtn.disabled = true;
        if (submitLabel) submitLabel.textContent = 'Đang xác thực...';

        const matchedUser = findUser(username);
        // Always compute a SHA-256 digest even for unknown usernames to minimize timing differences.
        const salt = matchedUser ? matchedUser.salt : '00000000000000000000000000000000';
        const expectedHash = matchedUser ? matchedUser.hash : '0'.repeat(64);
        const computedHash = await sha256Hex(`${salt}:${password}`);
        const isValid = Boolean(matchedUser && timingSafeEqual(computedHash, expectedHash));

        if (!isValid) {
          const prev = readThrottle();
          const fails = prev.fails + 1;
          if (fails >= MAX_ATTEMPTS) {
            writeThrottle({ fails, lockUntil: Date.now() + LOCK_DURATION_MS });
            syncThrottleUI();
          } else {
            writeThrottle({ fails, lockUntil: 0 });
            const left = MAX_ATTEMPTS - fails;
            showError(`Tên đăng nhập hoặc mật khẩu không đúng. (Còn ${left} lần thử)`);
            if (submitBtn) submitBtn.disabled = false;
            if (submitLabel) submitLabel.textContent = 'Đăng nhập';
          }
          shakeCard();
          if (pwdInput) {
            pwdInput.value = '';
            pwdInput.focus();
          }
          return;
        }

        resetThrottle();
        clearLockTimer();
        showError('');
        writeSession(matchedUser, remember);
        currentSession = readSession();

        // Smooth fade-out unlock transition.
        setAppLocked(false);
        mountUserBar();
        window.dispatchEvent(new CustomEvent('ua-auth-changed', {
          detail: { user: currentSession ? Object.assign({}, currentSession) : null },
        }));
        gate.classList.add('is-unlocking');
        if (pwdInput) pwdInput.value = '';
        window.setTimeout(() => {
          gate.hidden = true;
          gate.classList.remove('is-unlocking');
        }, 380);
      });
    }
  }

  function showGate() {
    const gate = getGateEl();
    if (!gate.dataset.mounted) {
      gate.className = 'auth-gate';
      gate.innerHTML = buildGateMarkup();
      gate.dataset.mounted = '1';
      bindGateEvents(gate);
    }
    gate.hidden = false;
    gate.classList.remove('is-unlocking');
    setAppLocked(true);
    syncThrottleUI();
    window.setTimeout(() => {
      const userInput = gate.querySelector('#authUsername');
      if (userInput && !gate.hidden) userInput.focus();
    }, 60);
  }

  function logout() {
    clearSession();
    currentSession = null;
    mountUserBar();
    window.dispatchEvent(new CustomEvent('ua-auth-changed', {
      detail: { user: null },
    }));
    showGate();
    const pwdInput = document.getElementById('authPassword');
    if (pwdInput) pwdInput.value = '';
    showError('');
  }

  function init() {
    observeSidebarFooter();
    if (currentSession) {
      const gate = document.getElementById('authGate');
      if (gate) gate.hidden = true;
      setAppLocked(false);
      mountUserBar();
    } else {
      showGate();
    }
  }

  // Expose minimal read/logout API for integration & console inspection.
  window.UA_AUTH = {
    isAuthenticated: () => Boolean(currentSession),
    isAdmin: () => Boolean(currentSession && currentSession.username === 'admin' && currentSession.canViewBonus === true),
    canViewBonus: () => Boolean(currentSession && currentSession.canViewBonus === true),
    getUser: () => (currentSession ? Object.assign({}, currentSession) : null),
    logout,
    mountUserBar,
  };

  if (document.readyState === 'loading') {
    // Immediately lock appShell before first paint to prevent content flash.
    setAppLocked(!currentSession);
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
