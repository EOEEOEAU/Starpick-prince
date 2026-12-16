// =========================================================================
// AUTHENTICATION, HUMAN VERIFICATION & VISITOR COUNTER MODULE
// Features:
//  - Persistent Visitor Counter backed by /api/visitors (with local fallback)
//  - Interactive Human Verification (Star-to-Moon Slider + Math fallback)
//  - Google Login (GIS-ready + instant local Google account chooser)
//  - Email Sign Up & Sign In with local session persistence & Sign Out
// =========================================================================

window.StarWishAuth = (() => {
  const USERS_KEY = "starwish_users_v1";
  const SESSION_KEY = "starwish_auth_session_v1";
  const VISIT_SESSION_FLAG = "starwish_visit_counted_v1";

  let currentUser = JSON.parse(localStorage.getItem(SESSION_KEY) || "null");
  let authMode = "signin"; // "signin" | "signup"
  let humanVerified = false;
  let mathA = 3, mathB = 4;
  let visitorStats = { totalVisitors: 128, todayVisitors: 14 };

  function isEn() {
    const sel = document.getElementById("langSelect");
    return sel && sel.value === "en-US";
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
      // Fallback if opened offline via file://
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
  // 2. HUMAN VERIFICATION (STAR SLIDER + ACCESSIBLE MATH CHECK)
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
  // 3. AUTHENTICATION (GOOGLE LOGIN + EMAIL SIGN UP / SIGN IN)
  // =======================================================================
  function loadUsers() {
    return JSON.parse(localStorage.getItem(USERS_KEY) || "[]");
  }

  function saveUsers(users) {
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
  }

  function setSession(user) {
    currentUser = user;
    if (user) {
      localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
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
      googleBtn.innerHTML = `<span class="google-g">G</span> ${en ? "Continue with Google" : "使用 Google 帳戶登入 / 註冊"}`;
    }

    const submitBtn = document.getElementById("authSubmitBtn");
    if (submitBtn) {
      submitBtn.textContent = authMode === "signup"
        ? (en ? "✨ Create Account" : "✨ 建立新帳戶")
        : (en ? "🚀 Sign In" : "🚀 立即登入");
    }

    const signOutBtn = document.getElementById("authSignOutBtn");
    if (signOutBtn) signOutBtn.textContent = en ? "🚪 Sign Out" : "🚪 登出帳戶";

    const nameRow = document.getElementById("authNameField");
    if (nameRow) nameRow.classList.toggle("hidden", authMode !== "signup");

    const signedInPanel = document.getElementById("authSignedInPanel");
    const formPanel = document.getElementById("authFormPanel");
    if (signedInPanel && formPanel) {
      signedInPanel.classList.toggle("hidden", !currentUser);
      formPanel.classList.toggle("hidden", !!currentUser);
    }

    if (currentUser) {
      const infoEl = document.getElementById("authSignedInInfo");
      if (infoEl) {
        const badge = currentUser.provider === "google" ? "Google Account" : "Email Account";
        infoEl.innerHTML = `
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
    document.getElementById("googleChooserPanel").classList.add("hidden");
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
    document.getElementById("authNameField").classList.toggle("hidden", mode !== "signup");
    renderAuthModalTexts();
  }

  function handleEmailAuthSubmit(e) {
    e.preventDefault();
    if (!ensureHumanVerified()) return;

    const email = (document.getElementById("authEmailInput").value || "").trim().toLowerCase();
    const password = (document.getElementById("authPasswordInput").value || "").trim();
    const nickname = (document.getElementById("authNameInput").value || "").trim();

    if (!email || !email.includes("@")) {
      showAuthMessage(isEn() ? "Please enter a valid email address." : "請輸入有效的電郵地址。", true);
      return;
    }
    if (password.length < 4) {
      showAuthMessage(isEn() ? "Password must be at least 4 characters." : "密碼至少需要 4 個字元。", true);
      return;
    }

    const users = loadUsers();
    if (authMode === "signup") {
      if (!nickname) {
        showAuthMessage(isEn() ? "Please enter a display nickname." : "請輸入你的暱稱。", true);
        return;
      }
      if (users.some(u => u.email === email)) {
        showAuthMessage(isEn() ? "This email is already registered. Please Sign In." : "此電郵已註冊，請直接登入。", true);
        return;
      }
      const newUser = { name: nickname, email, password, provider: "email", createdAt: new Date().toISOString() };
      users.push(newUser);
      saveUsers(users);
      setSession({ name: newUser.name, email: newUser.email, provider: "email" });
      showAuthMessage(isEn() ? "🎉 Account created & signed in!" : "🎉 註冊成功並已自動登入！", false);
      setTimeout(() => document.getElementById("authModal").classList.add("hidden"), 700);
    } else {
      const found = users.find(u => u.email === email && u.password === password);
      if (!found) {
        showAuthMessage(isEn() ? "Invalid email or password (or sign up first)." : "電郵或密碼錯誤（如未有帳戶請先點「註冊新帳戶」）。", true);
        return;
      }
      setSession({ name: found.name, email: found.email, provider: "email" });
      showAuthMessage(isEn() ? "🎉 Welcome back!" : "🎉 歡迎回來！", false);
      setTimeout(() => document.getElementById("authModal").classList.add("hidden"), 600);
    }
  }

  function completeGoogleSignIn(name, email) {
    if (!ensureHumanVerified()) return;
    setSession({ name, email, provider: "google" });
    document.getElementById("googleChooserPanel").classList.add("hidden");
    showAuthMessage(isEn() ? `✅ Signed in with Google as ${name}!` : `✅ 已使用 Google 帳戶「${name}」登入！`, false);
    setTimeout(() => document.getElementById("authModal").classList.add("hidden"), 650);
  }

  function escapeHtml(s) {
    return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  // =======================================================================
  // 4. WIRE DOM EVENTS ON LOAD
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

    // Human Verification Slider
    const slider = document.getElementById("humanSlider");
    slider.addEventListener("input", () => {
      if (Number(slider.value) >= 92) markHumanVerified();
    });

    // Human Verification Accessible Math Fallback
    const mathInput = document.getElementById("humanMathInput");
    mathInput.addEventListener("input", () => {
      if (Number(mathInput.value.trim()) === mathA + mathB) markHumanVerified();
    });

    // Google Login Button
    document.getElementById("googleLoginBtn").addEventListener("click", () => {
      if (!ensureHumanVerified()) return;
      document.getElementById("googleChooserPanel").classList.toggle("hidden");
    });

    document.querySelectorAll("[data-google-acct]").forEach(btn => {
      btn.addEventListener("click", () => {
        completeGoogleSignIn(btn.dataset.googleName, btn.dataset.googleEmail);
      });
    });

    document.getElementById("googleCustomBtn").addEventListener("click", () => {
      const email = (document.getElementById("googleCustomEmail").value || "").trim();
      if (!email || !email.includes("@")) {
        showAuthMessage(isEn() ? "Please enter a valid Google email." : "請輸入有效的 Google 電郵。", true);
        return;
      }
      const name = email.split("@")[0];
      completeGoogleSignIn(name, email);
    });

    const performLogOff = () => {
      setSession(null);
      resetHumanVerification();
      renderAuthModalTexts();
    };
    document.getElementById("authSignOutBtn").addEventListener("click", performLogOff);
    const hdrLogOff = document.getElementById("headerLogOffBtn");
    if (hdrLogOff) hdrLogOff.addEventListener("click", performLogOff);

    // Keep text in sync when language changes
    const langSel = document.getElementById("langSelect");
    if (langSel) {
      langSel.addEventListener("change", () => refreshAuthUi());
    }
  }

  window.addEventListener("DOMContentLoaded", init);

  return {
    getCurrentUser: () => currentUser,
    openAuthModal,
    refreshAuthUi
  };
})();
