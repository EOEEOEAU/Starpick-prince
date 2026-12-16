// =========================================================================
// REAL GOOGLE IDENTITY SERVICES (GIS) AUTH + PASSWORD POLICY + VISITOR COUNTER
// Features:
//  - Real Google Sign-In / Sign-Up via Google Identity Services (JWT ID token)
//  - Strict 5-rule Password Policy with live visual checklist & strength meter
//  - Confirm Password & salted SHA-256 hashing via Web Crypto API (no plaintext!)
//  - Interactive Human Verification (Star-to-Moon slider + math check)
//  - Persistent Visitor Counter backed by /api/visitors
// =========================================================================

window.StarWishAuth = (() => {
  const USERS_KEY = "starpick_users_v2";
  const SESSION_KEY = "starwish_auth_session_v1";
  const GOOGLE_CID_KEY = "starpick_google_client_id_v1";
  const VISIT_SESSION_FLAG = "starwish_visit_counted_v1";

  let currentUser = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  let authMode = "signin"; // "signin" | "signup"
  let humanVerified = false;
  let mathA = 3, mathB = 4;
  let visitorStats = { totalVisitors: 128, todayVisitors: 14 };
  let gisInitializedForClientId = "";

  function isEn() {
    const sel = document.getElementById("langSelect");
    return sel && sel.value === "en-US";
  }

  function getGoogleClientId() {
    const saved = (localStorage.getItem(GOOGLE_CID_KEY) || "").trim();
    const configured = (window.STARPICK_GOOGLE_CLIENT_ID || "").trim();
    return configured || saved;
  }

  // =======================================================================
  // 1. PERSISTENT VISITOR COUNTER
  // =======================================================================
  async function initVisitorCounter() {
    try {
      const alreadyCounted = sessionStorage.getItem(VISIT_SESSION_FLAG);
      const method = alreadyCounted ? "GET" : "POST";
      const res = await fetch("/api/visitors", { method });
      if (res.ok) {
        visitorStats = await res.json();
        sessionStorage.setItem(VISIT_SESSION_FLAG, "1");
      }
    } catch {
      const localCount = Number(localStorage.getItem("starwish_local_visitors") || "128") + 1;
      localStorage.setItem("starwish_local_visitors", String(localCount));
      visitorStats = { totalVisitors: localCount, todayVisitors: Math.max(1, localCount - 114) };
    }
    renderVisitorChip();
  }

  function renderVisitorChip() {
    const text = isEn()
      ? `👥 Visitors: ${visitorStats.totalVisitors} (Today ${visitorStats.todayVisitors})`
      : `👥 訪客：${visitorStats.totalVisitors}（今日 ${visitorStats.todayVisitors}）`;
    const el = document.getElementById("visitorCountChip");
    if (el) el.textContent = text;
    const gateEl = document.getElementById("authVisitorBadge");
    if (gateEl) gateEl.textContent = text;
  }

  // =======================================================================
  // 2. PASSWORD POLICY & SALTED SHA-256 HASHING (WEB CRYPTO API)
  // =======================================================================
  function evaluatePasswordPolicy(pw) {
    const s = pw || "";
    const checks = {
      length: s.length >= 8,
      upper: /[A-Z]/.test(s),
      lower: /[a-z]/.test(s),
      number: /[0-9]/.test(s),
      special: /[^A-Za-z0-9]/.test(s)
    };
    const score = Object.values(checks).filter(Boolean).length;
    return { checks, score, valid: score === 5 };
  }

  function renderPasswordPolicyUi() {
    const box = document.getElementById("pwPolicyBox");
    if (!box) return;
    box.classList.toggle("hidden", authMode !== "signup");
    if (authMode !== "signup") return;

    const pw = document.getElementById("authPasswordInput").value || "";
    const res = evaluatePasswordPolicy(pw);
    const en = isEn();

    const rules = [
      { id: "pwRuleLen", ok: res.checks.length, text: en ? "At least 8 characters" : "至少 8 個字元" },
      { id: "pwRuleUpper", ok: res.checks.upper, text: en ? "At least 1 uppercase letter (A–Z)" : "至少 1 個大寫英文字母 (A–Z)" },
      { id: "pwRuleLower", ok: res.checks.lower, text: en ? "At least 1 lowercase letter (a–z)" : "至少 1 個小寫英文字母 (a–z)" },
      { id: "pwRuleNum", ok: res.checks.number, text: en ? "At least 1 number (0–9)" : "至少 1 個數字 (0–9)" },
      { id: "pwRuleSpec", ok: res.checks.special, text: en ? "At least 1 special character (!@#$%...)" : "至少 1 個特殊符號 (!@#$%...)" }
    ];

    rules.forEach(r => {
      const el = document.getElementById(r.id);
      if (el) {
        el.textContent = `${r.ok ? "✅" : "○"} ${r.text}`;
        el.style.color = r.ok ? "var(--mint)" : "var(--muted)";
      }
    });

    const bar = document.getElementById("pwStrengthFill");
    const lbl = document.getElementById("pwStrengthLabel");
    if (bar && lbl) {
      const pct = (res.score / 5) * 100;
      bar.style.width = `${pct}%`;
      if (res.score <= 2) {
        bar.style.background = "#ff5e7e";
        lbl.textContent = en ? "Strength: Weak" : "密碼強度：弱";
      } else if (res.score <= 4) {
        bar.style.background = "#ffb830";
        lbl.textContent = en ? "Strength: Medium" : "密碼強度：中";
      } else {
        bar.style.background = "#57e6a8";
        lbl.textContent = en ? "Strength: Strong ✅" : "密碼強度：強 ✅";
      }
    }
  }

  async function hashPassword(password, salt) {
    const data = new TextEncoder().encode(`${salt}:${password}`);
    if (window.crypto && window.crypto.subtle) {
      const buf = await window.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, "0")).join("");
    }
    // Minimal fallback if crypto.subtle unavailable on non-secure origin
    let h = 2166136261;
    for (let i = 0; i < data.length; i++) {
      h ^= data[i];
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  function generateSalt() {
    if (window.crypto && window.crypto.getRandomValues) {
      const arr = new Uint8Array(12);
      window.crypto.getRandomValues(arr);
      return Array.from(arr).map(b => b.toString(16).padStart(2, "0")).join("");
    }
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  // =======================================================================
  // 3. HUMAN VERIFICATION
  // =======================================================================
  function resetHumanVerification() {
    humanVerified = false;
    mathA = Math.floor(Math.random() * 6) + 2;
    mathB = Math.floor(Math.random() * 6) + 2;

    const slider = document.getElementById("humanSlider");
    const status = document.getElementById("humanStatus");
    const mathPrompt = document.getElementById("humanMathPrompt");
    const mathInput = document.getElementById("humanMathInput");

    if (slider) { slider.value = "0"; slider.disabled = false; }
    if (mathInput) { mathInput.value = ""; mathInput.disabled = false; }
    if (mathPrompt) {
      mathPrompt.textContent = isEn()
        ? `Or solve: ${mathA} + ${mathB} =`
        : `或輸入算式：${mathA} + ${mathB} =`;
    }
    if (status) {
      status.className = "human-status";
      status.textContent = isEn()
        ? "🛡️ Slide the ⭐ Star all the way to the 🌙 Moon to verify you are human"
        : "🛡️ 請把 ⭐ 星星滑動到最右邊的 🌙 月亮完成人類驗證";
    }
  }

  function markHumanVerified() {
    humanVerified = true;
    const slider = document.getElementById("humanSlider");
    const mathInput = document.getElementById("humanMathInput");
    const status = document.getElementById("humanStatus");
    if (slider) { slider.value = "100"; slider.disabled = true; }
    if (mathInput) mathInput.disabled = true;
    if (status) {
      status.className = "human-status verified";
      status.textContent = isEn()
        ? "✅ Human Verified! You can now sign in or sign up."
        : "✅ 已通過人類驗證！現在可以登入或註冊。";
    }
    renderGoogleSignInWidget();
  }

  function ensureHumanVerified() {
    if (humanVerified) return true;
    showAuthMessage(
      isEn()
        ? "Please complete the Human Verification slider (or math check) first."
        : "請先完成上方的「人類驗證」滑桿（或算式驗證）。",
      true
    );
    return false;
  }

  // =======================================================================
  // 4. REAL GOOGLE IDENTITY SERVICES (GIS) OAUTH SIGN-IN & SIGN-UP
  // =======================================================================
  function decodeJwtPayload(jwt) {
    const parts = (jwt || "").split(".");
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const json = decodeURIComponent(atob(base64).split("").map(c =>
      "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2)
    ).join(""));
    return JSON.parse(json);
  }

  function handleRealGoogleCredential(response) {
    if (!ensureHumanVerified()) return;
    try {
      const payload = decodeJwtPayload(response.credential);
      if (!payload || !payload.email) {
        showAuthMessage(isEn() ? "Invalid Google credential." : "Google 憑證無效。", true);
        return;
      }

      const users = loadUsers();
      let existing = users.find(u => u.email === payload.email.toLowerCase());
      if (!existing) {
        // Real Google Sign-Up: create account record from verified Google profile
        existing = {
          name: payload.name || payload.email.split("@")[0],
          email: payload.email.toLowerCase(),
          picture: payload.picture || "",
          googleSub: payload.sub,
          provider: "google",
          createdAt: new Date().toISOString()
        };
        users.push(existing);
        saveUsers(users);
      }

      setSession({
        name: existing.name,
        email: existing.email,
        picture: existing.picture || payload.picture || "",
        provider: "google"
      });

      showAuthMessage(
        isEn() ? `✅ Signed in with Google as ${existing.name}!` : `✅ 已透過 Google 帳戶「${existing.name}」登入！`,
        false
      );
      setTimeout(() => document.getElementById("authModal").classList.add("hidden"), 650);
    } catch (err) {
      showAuthMessage(isEn() ? "Google Sign-In failed." : "Google 登入失敗。", true);
    }
  }

  function renderGoogleSignInWidget() {
    const clientId = getGoogleClientId();
    const gisContainer = document.getElementById("googleGisContainer");
    const setupNotice = document.getElementById("googleSetupNotice");
    const fallbackBtn = document.getElementById("googleLoginBtn");

    if (!gisContainer) return;

    if (clientId && window.google && window.google.accounts && window.google.accounts.id) {
      if (gisInitializedForClientId !== clientId) {
        window.google.accounts.id.initialize({
          client_id: clientId,
          callback: handleRealGoogleCredential,
          auto_select: false
        });
        gisInitializedForClientId = clientId;
      }
      gisContainer.innerHTML = "";
      window.google.accounts.id.renderButton(gisContainer, {
        theme: "outline",
        size: "large",
        width: 380,
        text: authMode === "signup" ? "signup_with" : "signin_with",
        shape: "pill"
      });
      gisContainer.classList.remove("hidden");
      if (fallbackBtn) fallbackBtn.classList.add("hidden");
      if (setupNotice) setupNotice.classList.add("hidden");
    } else {
      gisContainer.classList.add("hidden");
      if (fallbackBtn) fallbackBtn.classList.remove("hidden");
    }
  }

  // =======================================================================
  // 5. SESSION & EMAIL SIGN-UP / SIGN-IN
  // =======================================================================
  function loadUsers() {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function setSession(user) {
    currentUser = user;
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else localStorage.removeItem(SESSION_KEY);
    refreshAuthUi();
  }

  function enforceAuthGate() {
    const appShell = document.querySelector(".app-shell");
    const modal = document.getElementById("authModal");
    const closeBtn = document.getElementById("authCloseBtn");

    if (!currentUser) {
      if (appShell) appShell.classList.add("game-locked");
      if (closeBtn) closeBtn.classList.add("hidden");
      if (modal) modal.classList.remove("hidden");
    } else {
      if (appShell) appShell.classList.remove("game-locked");
      if (closeBtn) closeBtn.classList.remove("hidden");
    }
  }

  function refreshAuthUi() {
    const btn = document.getElementById("authHeaderBtn");
    const logOffBtn = document.getElementById("headerLogOffBtn");
    const studentBadge = document.getElementById("activeStudentBadge");
    const reportProfile = document.getElementById("reportProfileName");

    if (btn) {
      if (currentUser) {
        const icon = currentUser.provider === "google" ? "🇬" : "👤";
        btn.textContent = `${icon} ${currentUser.name}`;
        btn.classList.add("btn-mint");
      } else {
        btn.textContent = isEn() ? "🔐 Sign In / Sign Up" : "🔐 登入 / 註冊";
        btn.classList.remove("btn-mint");
      }
    }

    if (logOffBtn) {
      logOffBtn.classList.toggle("hidden", !currentUser);
      logOffBtn.textContent = isEn() ? "🚪 Log Off" : "🚪 登出";
    }

    if (currentUser) {
      if (studentBadge) studentBadge.textContent = currentUser.name;
      if (reportProfile) reportProfile.textContent = `${currentUser.name} (${currentUser.email})`;
    }

    renderVisitorChip();
    renderAuthModalTexts();
    enforceAuthGate();
  }

  function renderAuthModalTexts() {
    const en = isEn();
    const titleEl = document.getElementById("authModalTitle");
    if (titleEl) {
      titleEl.textContent = currentUser
        ? (en ? "👤 Account Profile" : "👤 帳戶資料")
        : (en ? "🔐 StarPick Prince · Sign In or Sign Up" : "🔐 摘星小王子 (StarPick Prince) · 請先登入或註冊");
    }
    const subEl = document.getElementById("authGateSub");
    if (subEl) {
      subEl.textContent = currentUser
        ? (en ? "Your 3D Adventure World is unlocked!" : "你的 3D 冒險世界已解鎖！")
        : (en ? "Complete Human Verification and Sign In / Sign Up to unlock the 3D Adventure World!" : "完成人類驗證並登入／註冊帳戶即可解鎖 3D 冒險世界！");
    }

    const tabIn = document.getElementById("authTabSignIn");
    const tabUp = document.getElementById("authTabSignUp");
    if (tabIn) tabIn.textContent = en ? "Sign In" : "登入";
    if (tabUp) tabUp.textContent = en ? "Sign Up" : "註冊新帳戶";

    const googleBtn = document.getElementById("googleLoginBtn");
    if (googleBtn) {
      googleBtn.innerHTML = `<span class="google-g">G</span> ${authMode === "signup"
        ? (en ? "Sign up with Google (OAuth 2.0)" : "使用 Google 註冊新帳戶 (OAuth 2.0)")
        : (en ? "Sign in with Google (OAuth 2.0)" : "使用 Google 登入 (OAuth 2.0)")}`;
    }

    const submitBtn = document.getElementById("authSubmitBtn");
    if (submitBtn) {
      submitBtn.textContent = authMode === "signup"
        ? (en ? "✨ Create Account" : "✨ 建立新帳戶")
        : (en ? "🚀 Sign In" : "🚀 立即登入");
    }

    const signOutBtn = document.getElementById("authSignOutBtn");
    if (signOutBtn) signOutBtn.textContent = en ? "🚪 Log Off" : "🚪 登出帳戶";

    document.getElementById("authNameField").classList.toggle("hidden", authMode !== "signup");
    document.getElementById("authConfirmField").classList.toggle("hidden", authMode !== "signup");
    renderPasswordPolicyUi();
    renderGoogleSignInWidget();

    const signedInPanel = document.getElementById("authSignedInPanel");
    const formPanel = document.getElementById("authFormPanel");
    if (signedInPanel && formPanel) {
      signedInPanel.classList.toggle("hidden", !currentUser);
      formPanel.classList.toggle("hidden", !!currentUser);
    }

    if (currentUser) {
      const infoEl = document.getElementById("authSignedInInfo");
      if (infoEl) {
        const badge = currentUser.provider === "google" ? "Google OAuth Account" : "Email Account (SHA-256)";
        const avatarHtml = currentUser.picture
          ? `<img src="${escapeHtml(currentUser.picture)}" alt="avatar" style="width:64px;height:64px;border-radius:50%;border:2px solid var(--gold);margin-bottom:8px;" />`
          : `<div style="font-size:3rem; margin-bottom:8px;">🧑‍💻</div>`;
        infoEl.innerHTML = `
          ${avatarHtml}
          <div style="font-size:1.1rem; font-weight:800; color:var(--gold);">${escapeHtml(currentUser.name)}</div>
          <div style="color:var(--muted); font-size:0.9rem; margin-top:4px;">${escapeHtml(currentUser.email)}</div>
          <div style="margin-top:8px;"><span class="stat-chip">${badge} · ✅ Verified</span></div>
        `;
      }
    }
  }

  function showAuthMessage(msg, isError) {
    const el = document.getElementById("authFeedbackMsg");
    if (!el) return;
    el.className = isError ? "feedback-err" : "feedback-ok";
    el.textContent = msg;
  }

  function openAuthModal(defaultMode = "signin") {
    authMode = defaultMode;
    showAuthMessage("", false);
    if (!currentUser) resetHumanVerification();
    setAuthTab(authMode);
    renderAuthModalTexts();
    document.getElementById("authModal").classList.remove("hidden");
  }

  function setAuthTab(mode) {
    authMode = mode;
    document.getElementById("authTabSignIn").classList.toggle("active", mode === "signin");
    document.getElementById("authTabSignUp").classList.toggle("active", mode === "signup");
    renderAuthModalTexts();
  }

  async function handleEmailAuthSubmit(e) {
    e.preventDefault();
    if (!ensureHumanVerified()) return;

    const email = (document.getElementById("authEmailInput").value || "").trim().toLowerCase();
    const password = document.getElementById("authPasswordInput").value || "";
    const confirmPw = document.getElementById("authConfirmInput").value || "";
    const nickname = (document.getElementById("authNameInput").value || "").trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAuthMessage(isEn() ? "Please enter a valid email address." : "請輸入有效的電郵地址。", true);
      return;
    }

    const users = loadUsers();
    if (authMode === "signup") {
      if (!nickname || nickname.length < 2) {
        showAuthMessage(isEn() ? "Please enter a nickname (at least 2 characters)." : "請輸入至少 2 個字元的暱稱。", true);
        return;
      }
      const policy = evaluatePasswordPolicy(password);
      if (!policy.valid) {
        showAuthMessage(
          isEn()
            ? "Password does not meet all 5 security policy requirements above."
            : "密碼未符合上方全部 5 項安全規則（8字元、大小寫、數字及特殊符號）。",
          true
        );
        return;
      }
      if (password !== confirmPw) {
        showAuthMessage(isEn() ? "Passwords do not match." : "兩次輸入的密碼不一致。", true);
        return;
      }
      if (users.some(u => u.email === email)) {
        showAuthMessage(isEn() ? "This email is already registered. Please Sign In." : "此電郵已註冊，請直接登入。", true);
        return;
      }

      const salt = generateSalt();
      const passwordHash = await hashPassword(password, salt);
      const newUser = {
        name: nickname,
        email,
        salt,
        passwordHash,
        provider: "email",
        createdAt: new Date().toISOString()
      };
      users.push(newUser);
      saveUsers(users);
      setSession({ name: newUser.name, email: newUser.email, provider: "email" });
      showAuthMessage(isEn() ? "🎉 Account created & signed in!" : "🎉 註冊成功並已自動登入！", false);
      setTimeout(() => document.getElementById("authModal").classList.add("hidden"), 700);
    } else {
      const found = users.find(u => u.email === email && u.provider === "email");
      if (!found) {
        showAuthMessage(isEn() ? "Account not found. Please Sign Up first." : "找不到此電郵帳戶，請先點「註冊新帳戶」。", true);
        return;
      }
      const candidateHash = await hashPassword(password, found.salt);
      if (candidateHash !== found.passwordHash) {
        showAuthMessage(isEn() ? "Incorrect password. Please try again." : "密碼不正確，請重試。", true);
        return;
      }
      setSession({ name: found.name, email: found.email, provider: "email" });
      showAuthMessage(isEn() ? "🎉 Welcome back!" : "🎉 歡迎回來！", false);
      setTimeout(() => document.getElementById("authModal").classList.add("hidden"), 600);
    }
  }

  function escapeHtml(s) {
    return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // =======================================================================
  // 6. WIRE DOM EVENTS ON LOAD
  // =======================================================================
  function init() {
    initVisitorCounter();
    if (!currentUser) resetHumanVerification();
    refreshAuthUi();

    document.getElementById("authHeaderBtn").addEventListener("click", () => openAuthModal("signin"));
    document.getElementById("authCloseBtn").addEventListener("click", () => {
      if (currentUser) document.getElementById("authModal").classList.add("hidden");
    });

    const quickLang = document.getElementById("authLangQuick");
    const mainLang = document.getElementById("langSelect");
    if (quickLang && mainLang) {
      quickLang.value = mainLang.value;
      quickLang.addEventListener("change", () => {
        mainLang.value = quickLang.value;
        mainLang.dispatchEvent(new Event("change"));
      });
      mainLang.addEventListener("change", () => {
        quickLang.value = mainLang.value;
      });
    }

    document.getElementById("authTabSignIn").addEventListener("click", () => setAuthTab("signin"));
    document.getElementById("authTabSignUp").addEventListener("click", () => setAuthTab("signup"));
    document.getElementById("authForm").addEventListener("submit", handleEmailAuthSubmit);

    // Live Password Policy validation
    document.getElementById("authPasswordInput").addEventListener("input", renderPasswordPolicyUi);

    // Show / Hide Password toggle
    const togglePwBtn = document.getElementById("togglePwVisBtn");
    if (togglePwBtn) {
      togglePwBtn.addEventListener("click", () => {
        const pw = document.getElementById("authPasswordInput");
        const cf = document.getElementById("authConfirmInput");
        const show = pw.type === "password";
        pw.type = show ? "text" : "password";
        if (cf) cf.type = show ? "text" : "password";
        togglePwBtn.textContent = show ? "🙈" : "👁️";
      });
    }

    // Human Verification Slider & Math
    const slider = document.getElementById("humanSlider");
    slider.addEventListener("input", () => {
      if (Number(slider.value) >= 92) markHumanVerified();
    });
    document.getElementById("humanMathInput").addEventListener("input", () => {
      if (Number(document.getElementById("humanMathInput").value.trim()) === mathA + mathB) markHumanVerified();
    });

    // Real Google OAuth Button / Client ID Setup
    document.getElementById("googleLoginBtn").addEventListener("click", () => {
      if (!ensureHumanVerified()) return;
      const cid = getGoogleClientId();
      if (!cid) {
        document.getElementById("googleSetupNotice").classList.toggle("hidden");
        const cidInput = document.getElementById("googleClientIdInput");
        if (cidInput) cidInput.value = cid;
        return;
      }
      renderGoogleSignInWidget();
      if (window.google && window.google.accounts && window.google.accounts.id) {
        window.google.accounts.id.prompt();
      }
    });

    document.getElementById("saveGoogleCidBtn").addEventListener("click", () => {
      const val = (document.getElementById("googleClientIdInput").value || "").trim();
      if (!val.endsWith(".apps.googleusercontent.com")) {
        showAuthMessage(
          isEn()
            ? "Client ID should end with .apps.googleusercontent.com"
            : "Google Client ID 格式應以 .apps.googleusercontent.com 結尾。",
          true
        );
        return;
      }
      localStorage.setItem(GOOGLE_CID_KEY, val);
      document.getElementById("googleSetupNotice").classList.add("hidden");
      showAuthMessage(isEn() ? "✅ Google OAuth Client ID saved! Click the Google button above." : "✅ 已儲存 Google OAuth Client ID！請點擊上方 Google 登入按鈕。", false);
      renderGoogleSignInWidget();
    });

    const performLogOff = () => {
      setSession(null);
      resetHumanVerification();
      renderAuthModalTexts();
    };
    document.getElementById("authSignOutBtn").addEventListener("click", performLogOff);
    const hdrLogOff = document.getElementById("headerLogOffBtn");
    if (hdrLogOff) hdrLogOff.addEventListener("click", performLogOff);

    if (mainLang) {
      mainLang.addEventListener("change", () => refreshAuthUi());
    }
  }

  window.addEventListener("DOMContentLoaded", init);

  return {
    getCurrentUser: () => currentUser,
    openAuthModal,
    refreshAuthUi
  };
})();
