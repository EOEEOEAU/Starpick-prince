(() => {
  const STORIES = window.STARWISH_STORIES;

  // =========================================================================
  // 1. PROCEDURAL WEB AUDIO BGM (4 THEMES: C#, SQL, PYTHON, BOSS) & SFX
  // =========================================================================
  let bgmEnabled = true;
  let sfxEnabled = true;
  let audioCtx = null;
  let bgmTimer = null;
  let bgmStep = 0;
  let currentBgmTheme = "csharp";
  let audioBooted = false;

  function ensureAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume();
  }

  function playNote(freq, duration, type = "sine", vol = 0.08, delay = 0, attack = 0.014) {
    if (!audioCtx || freq <= 0) return;
    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  const N = {
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, B3: 246.94,
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50, D6: 1174.66
  };

  const BGM_THEMES = {
    csharp: {
      intervalMs: 320,
      lead: [N.E5, N.G5, N.C6, N.B5, N.G5, N.E5, N.A5, N.G5, N.F5, N.A5, N.G5, N.E5, N.D5, N.G5, N.E5, 0],
      bass: [N.C3, 0, N.G3, 0, N.A3, 0, N.E3, 0, N.F3, 0, N.C3, 0, N.G3, 0, N.G3, 0],
      leadType: "triangle", bassType: "sine", leadVol: 0.055, bassVol: 0.045
    },
    sql: {
      intervalMs: 290,
      lead: [N.D5, N.F5, N.A5, N.G5, N.F5, N.D5, N.C5, N.D5, N.A5, N.G5, N.F5, N.E5, N.D5, N.A4, N.C5, 0],
      bass: [N.D3, 0, N.A3, 0, N.C3, 0, N.G3, 0, N.F3, 0, N.C3, 0, N.G3, 0, N.A3, 0],
      leadType: "sine", bassType: "triangle", leadVol: 0.06, bassVol: 0.045
    },
    // Playful enchanted forest flute/harp melody for Python Academy
    python: {
      intervalMs: 265,
      lead: [N.G5, N.A5, N.B5, N.D6, N.B5, N.A5, N.G5, N.E5, N.D5, N.E5, N.G5, N.B5, N.A5, N.G5, N.E5, 0],
      bass: [N.G3, 0, N.D3, 0, N.E3, 0, N.B3, 0, N.C3, 0, N.G3, 0, N.D3, 0, N.G3, 0],
      leadType: "sine", bassType: "sine", leadVol: 0.06, bassVol: 0.045
    },
    boss: {
      intervalMs: 195,
      lead: [N.A4, N.C5, N.E5, N.A5, N.G5, N.E5, N.F5, N.D5, N.E5, N.E5, N.G5, N.A5, N.B5, N.A5, N.G5, N.E5],
      bass: [N.A3, N.A3, N.E3, N.A3, N.F3, N.F3, N.C3, N.F3, N.G3, N.G3, N.D3, N.G3, N.E3, N.E3, N.G3, N.E3],
      leadType: "square", bassType: "triangle", leadVol: 0.032, bassVol: 0.055
    }
  };

  function startBgm(themeName) {
    currentBgmTheme = themeName || currentBgmTheme;
    stopBgm();
    if (!bgmEnabled) return;
    ensureAudio();
    if (!audioCtx) return;

    const theme = BGM_THEMES[currentBgmTheme] || BGM_THEMES.csharp;
    bgmTimer = setInterval(() => {
      if (!bgmEnabled || !audioCtx || audioCtx.state !== "running") return;
      const idx = bgmStep % theme.lead.length;
      if (theme.lead[idx]) playNote(theme.lead[idx], theme.intervalMs / 1000 * 1.45, theme.leadType, theme.leadVol);
      if (theme.bass[idx]) playNote(theme.bass[idx], theme.intervalMs / 1000 * 1.8, theme.bassType, theme.bassVol);
      bgmStep++;
    }, theme.intervalMs);
  }

  function stopBgm() {
    if (bgmTimer) { clearInterval(bgmTimer); bgmTimer = null; }
  }

  function unlockAudio() {
    if (audioBooted) return;
    audioBooted = true;
    ensureAudio();
    if (bgmEnabled) startBgm(currentBgmTheme);
  }
  window.addEventListener("pointerdown", unlockAudio, { once: true });
  window.addEventListener("keydown", unlockAudio, { once: true });

  function playSfx(kind) {
    if (!sfxEnabled) return;
    ensureAudio();
    if (!audioCtx) return;
    if (kind === "correct") {
      // Iconic Mario 2-note Coin Bling! (B5 -> E6)
      playNote(987.77, 0.09, "square", 0.085, 0, 0.005);
      playNote(1318.51, 0.34, "square", 0.085, 0.075, 0.005);
    } else if (kind === "wrong") {
      playNote(240, 0.14, "sawtooth", 0.07, 0);
      playNote(175, 0.24, "sawtooth", 0.07, 0.11);
    } else if (kind === "beam") {
      // Fireball / Star Power sweep!
      playNote(523, 0.10, "square", 0.08, 0);
      playNote(784, 0.14, "triangle", 0.14, 0.05);
      playNote(1318, 0.26, "sine", 0.14, 0.11);
    } else if (kind === "fanfare") {
      // Mario Flagpole Clear Fanfare!
      [N.G4, N.C5, N.E5, N.G5, N.E5, N.G5].forEach((f, i) => playNote(f, i === 5 ? 0.45 : 0.14, "triangle", 0.14, i * 0.105));
    } else if (kind === "switch") {
      // Mario Pipe / Power-Up chime
      playNote(N.G4, 0.08, "triangle", 0.10, 0);
      playNote(N.B4, 0.08, "triangle", 0.10, 0.06);
      playNote(N.D5, 0.14, "triangle", 0.11, 0.12);
    } else if (kind === "step") {
      // Playful Mario Jump Boing!
      playNote(330, 0.06, "square", 0.055, 0, 0.004);
      playNote(523, 0.09, "square", 0.055, 0.045, 0.004);
    }
  }

  function speak(text) {
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const mode = document.getElementById("langSelect").value;
    u.lang = mode === "en-US" ? "en-US" : "zh-HK";
    u.rate = 0.95;
    window.speechSynthesis.speak(u);
  }

  // =========================================================================
  // 2. DREAMY MAGICAL STARFIELD (AURORA + CRESCENT MOON + SHOOTING STARS + BOKEH)
  // =========================================================================
  const bgCanvas = document.getElementById("starfieldBg");
  const bgCtx = bgCanvas.getContext("2d");
  let bgStars = [];
  let bokehOrbs = [];
  let shootingStars = [];
  let auroraPhase = 0;
  let activeStory = "csharp";
  let activeLevelNum = 1;

  function resizeBg() {
    bgCanvas.width = window.innerWidth;
    bgCanvas.height = window.innerHeight;
    bgStars = Array.from({ length: 130 }, () => ({
      x: Math.random() * bgCanvas.width,
      y: Math.random() * bgCanvas.height,
      r: Math.random() * 2.0 + 0.4,
      a: Math.random() * Math.PI * 2,
      s: Math.random() * 0.028 + 0.008
    }));
    bokehOrbs = Array.from({ length: 22 }, () => ({
      x: Math.random() * bgCanvas.width,
      y: Math.random() * bgCanvas.height,
      r: Math.random() * 18 + 8,
      vy: -(Math.random() * 0.28 + 0.08),
      vx: (Math.random() - 0.5) * 0.16,
      hue: Math.random() > 0.5 ? "255, 220, 150" : "180, 140, 255",
      alpha: Math.random() * 0.12 + 0.04
    }));
  }
  window.addEventListener("resize", resizeBg);
  resizeBg();

  function spawnShootingStar() {
    shootingStars.push({
      x: Math.random() * bgCanvas.width * 0.75 + bgCanvas.width * 0.1,
      y: Math.random() * bgCanvas.height * 0.35,
      vx: 7 + Math.random() * 5,
      vy: 3.2 + Math.random() * 2.5,
      life: 1.0,
      len: 65 + Math.random() * 55
    });
  }

  function tickBg() {
    const w = bgCanvas.width, h = bgCanvas.height;
    bgCtx.clearRect(0, 0, w, h);
    auroraPhase += 0.006;

    // 1. Soft Drifting Aurora / Nebula Clouds
    const auroraColors = activeStory === "python"
      ? ["rgba(68, 228, 175, 0.14)", "rgba(130, 110, 255, 0.12)"]
      : (activeStory === "sql"
        ? ["rgba(255, 195, 95, 0.13)", "rgba(175, 105, 255, 0.12)"]
        : ["rgba(105, 185, 255, 0.15)", "rgba(195, 115, 255, 0.13)"]);

    const g1 = bgCtx.createRadialGradient(
      w * (0.28 + 0.08 * Math.sin(auroraPhase)), h * 0.22, 30,
      w * 0.3, h * 0.25, w * 0.55
    );
    g1.addColorStop(0, auroraColors[0]);
    g1.addColorStop(1, "rgba(0,0,0,0)");
    bgCtx.fillStyle = g1;
    bgCtx.fillRect(0, 0, w, h);

    const g2 = bgCtx.createRadialGradient(
      w * (0.74 + 0.07 * Math.cos(auroraPhase * 0.8)), h * 0.32, 20,
      w * 0.72, h * 0.35, w * 0.5
    );
    g2.addColorStop(0, auroraColors[1]);
    g2.addColorStop(1, "rgba(0,0,0,0)");
    bgCtx.fillStyle = g2;
    bgCtx.fillRect(0, 0, w, h);

    // 2. Dreamy Glowing Crescent Moon in Upper-Right Sky
    const mx = w - 95, my = 88;
    const moonGlow = bgCtx.createRadialGradient(mx, my, 12, mx, my, 92);
    moonGlow.addColorStop(0, "rgba(255, 238, 175, 0.38)");
    moonGlow.addColorStop(0.5, "rgba(255, 216, 130, 0.10)");
    moonGlow.addColorStop(1, "rgba(0,0,0,0)");
    bgCtx.fillStyle = moonGlow;
    bgCtx.beginPath();
    bgCtx.arc(mx, my, 92, 0, Math.PI * 2);
    bgCtx.fill();

    bgCtx.save();
    bgCtx.fillStyle = "#fff1c1";
    bgCtx.shadowColor = "#ffd86b";
    bgCtx.shadowBlur = 18;
    bgCtx.beginPath();
    bgCtx.arc(mx, my, 24, 0, Math.PI * 2);
    bgCtx.fill();
    bgCtx.globalCompositeOperation = "destination-out";
    bgCtx.beginPath();
    bgCtx.arc(mx + 10, my - 7, 21, 0, Math.PI * 2);
    bgCtx.fill();
    bgCtx.restore();

    // 3. Floating Fairy Stardust Bokeh Orbs
    for (const orb of bokehOrbs) {
      orb.y += orb.vy;
      orb.x += orb.vx;
      if (orb.y < -orb.r) { orb.y = h + orb.r; orb.x = Math.random() * w; }
      const og = bgCtx.createRadialGradient(orb.x, orb.y, 1, orb.x, orb.y, orb.r);
      og.addColorStop(0, `rgba(${orb.hue}, ${orb.alpha * 1.8})`);
      og.addColorStop(1, "rgba(0,0,0,0)");
      bgCtx.fillStyle = og;
      bgCtx.beginPath();
      bgCtx.arc(orb.x, orb.y, orb.r, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // 4. Twinkling Stars
    const rgb = STORIES[activeStory].starRgb;
    for (const st of bgStars) {
      st.a += st.s;
      const alpha = 0.25 + 0.72 * (0.5 + 0.5 * Math.sin(st.a));
      bgCtx.fillStyle = `rgba(${rgb}, ${alpha})`;
      bgCtx.beginPath();
      bgCtx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      bgCtx.fill();
    }

    // 5. Occasional Shooting Stars with Glowing Tails
    if (Math.random() < 0.012 && shootingStars.length < 3) spawnShootingStar();
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const s = shootingStars[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life -= 0.018;
      if (s.life <= 0) { shootingStars.splice(i, 1); continue; }
      const tailX = s.x - s.vx * (s.len / 10);
      const tailY = s.y - s.vy * (s.len / 10);
      const sg = bgCtx.createLinearGradient(s.x, s.y, tailX, tailY);
      sg.addColorStop(0, `rgba(255, 250, 220, ${s.life})`);
      sg.addColorStop(1, "rgba(255, 220, 140, 0)");
      bgCtx.strokeStyle = sg;
      bgCtx.lineWidth = 2.4;
      bgCtx.beginPath();
      bgCtx.moveTo(s.x, s.y);
      bgCtx.lineTo(tailX, tailY);
      bgCtx.stroke();
    }

    requestAnimationFrame(tickBg);
  }

  // =========================================================================
  // 3. SAVE STATE & ANALYTICS (3 STORIES x 10 LEVELS)
  // =========================================================================
  const SAVE_KEY = "starwish_tri_story_10lvl_v1";
  const ANALYTICS_KEY = "starwish_tri_story_analytics_v1";

  function makeEmpty10(val) {
    const o = {};
    for (let i = 1; i <= 10; i++) o[i] = val;
    return o;
  }

  let save = JSON.parse(localStorage.getItem(SAVE_KEY) || "null") || {
    coins: 0,
    stars: { csharp: makeEmpty10(0), sql: makeEmpty10(0), python: makeEmpty10(0) },
    relics: { csharp: makeEmpty10(false), sql: makeEmpty10(false), python: makeEmpty10(false) }
  };
  let attempts = JSON.parse(localStorage.getItem(ANALYTICS_KEY) || "[]");
  const CLASS_PROFILES = ["Dev-01", "CS-101 🦊", "SQL-202 🐰", "Py-303 🐍"];
  let classIdx = 0;

  function getStory() { return STORIES[activeStory]; }
  function getLevelDef(lvl = activeLevelNum) { return getStory().levels[lvl]; }

  function persistSave() {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    refreshMapUi();
  }

  function logAttempt(itemId, skill, correct, timeMs, hintsUsed = 0) {
    attempts.push({ story: activeStory, level: activeLevelNum, itemId, skill, correct, timeMs, hintsUsed, timestampUtc: new Date().toISOString() });
    localStorage.setItem(ANALYTICS_KEY, JSON.stringify(attempts));
  }

  function isEnMode() {
    return document.getElementById("langSelect").value === "en-US";
  }

  function locQ(q) {
    if (!isEnMode() || !q || !window.STARWISH_EN_CONTENT) return q;
    const ov = window.STARWISH_EN_CONTENT.items[q.id];
    if (!ov) return q;
    return {
      ...q,
      prompt: ov.prompt || q.prompt,
      options: ov.options || q.options,
      answer: ov.answer || q.answer,
      explanation: ov.explanation || q.explanation,
      audio: ov.prompt || q.audio
    };
  }

  function locLevelTitle(storyKey, lvl) {
    const def = STORIES[storyKey].levels[lvl];
    if (!isEnMode()) return def.title;
    const enMeta = window.STARWISH_I18N.en.levelTitles[storyKey];
    return (enMeta && enMeta[lvl]) ? enMeta[lvl].title : def.title;
  }

  function locBossName(def) {
    if (!isEnMode() || !window.STARWISH_EN_CONTENT) return def.bossName;
    return window.STARWISH_EN_CONTENT.bossNames[def.bossName] || def.bossName;
  }

  function locRelicName(def) {
    if (!isEnMode() || !window.STARWISH_EN_CONTENT) return def.relicName;
    return window.STARWISH_EN_CONTENT.relicNames[def.relicName] || def.relicName;
  }

  function getLangPack() {
    return isEnMode() ? window.STARWISH_I18N.en : window.STARWISH_I18N.zh;
  }

  function applyLanguageToUi() {
    const t = getLangPack();
    const isEn = document.getElementById("langSelect").value === "en-US";
    document.title = t.appTitle;
    document.getElementById("appTitle").textContent = t.appTitle;
    document.getElementById("appSubtitle").textContent = t.appSubtitle;

    document.getElementById("guideToggleBtn").textContent =
      (window.StarWishEdTech && window.StarWishEdTech.isGuideEnabled()) ? t.guideOn : t.guideOff;
    document.getElementById("bgmToggleBtn").textContent = bgmEnabled ? t.bgmOn : t.bgmOff;
    document.getElementById("sfxToggleBtn").textContent = sfxEnabled ? t.sfxOn : t.sfxOff;
    document.getElementById("hostBattleBtn").textContent = t.hostBattle;
    document.getElementById("leaderboardBtn").textContent = t.leaderboard;
    document.getElementById("reportBtn").textContent = t.report;
    document.getElementById("mapSpeakerLabel").textContent = t.mapSpeaker;

    document.getElementById("storyTitleCsharp").textContent = t.stories.csharp.title;
    document.getElementById("storyDescCsharp").textContent = t.stories.csharp.desc;
    document.getElementById("storyTitleSql").textContent = t.stories.sql.title;
    document.getElementById("storyDescSql").textContent = t.stories.sql.desc;
    document.getElementById("storyTitlePython").textContent = t.stories.python.title;
    document.getElementById("storyDescPython").textContent = t.stories.python.desc;

    document.querySelectorAll("[data-back='map']").forEach(btn => {
      btn.textContent = btn.closest("#bossView") ? t.retreatMap : t.backMap;
    });
    const revBtn = document.getElementById("bReviewGuideBtn");
    if (revBtn) revBtn.textContent = t.reviewGuide;
    ["bSpeakBtn", "sfSpeakBtn", "foSpeakBtn"].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = t.speakBtn;
    });
    document.getElementById("bHintBtn").textContent = t.hintBtn;
    document.getElementById("sfRestartBtn").textContent = t.restartBtn;
    document.getElementById("fgClearBtn").textContent = t.clearBtn;
    document.getElementById("fgRunBtn").textContent = t.runBtn;
    document.getElementById("victoryCloseBtn").textContent = t.victoryBack;

    // Leaderboard & 2P Battle labels
    document.getElementById("lbModalTitle").textContent = t.lbTitle;
    document.getElementById("lbTabToday").textContent = t.lbToday;
    document.getElementById("lbTabWeekly").textContent = t.lbWeekly;
    document.getElementById("lbTabMonthly").textContent = t.lbMonthly;
    document.getElementById("lbColPlayer").textContent = t.lbColPlayer;
    document.getElementById("lbColStory").textContent = t.lbColStory;
    document.getElementById("lbColScore").textContent = t.lbColScore;

    document.getElementById("mpTitleChip").textContent = t.mpTitle;
    document.getElementById("mpBackBtn").textContent = t.mpBack;
    document.getElementById("mpSetupDesc").textContent = t.mpDesc;
    document.getElementById("mpStoryLbl").textContent = t.mpStoryLbl;
    document.getElementById("mpLevelLbl").textContent = t.mpLevelLbl;
    document.getElementById("mpP1Lbl").textContent = t.mpP1Lbl;
    document.getElementById("mpP2Lbl").textContent = t.mpP2Lbl;
    document.getElementById("mpStartMatchBtn").textContent = t.mpStartBtn;
    document.getElementById("mpPauseBtn").textContent = t.mpPause;
    document.getElementById("mpEndNowBtn").textContent = t.mpEndNow;

    // Update Map Dialogue in selected language
    if (isEn && t.stories[activeStory].intro) {
      document.getElementById("mapDialogue").textContent = t.stories[activeStory].intro;
    } else {
      document.getElementById("mapDialogue").textContent = getStory().intro;
    }

    refreshMapUi();
  }

  document.getElementById("langSelect").addEventListener("change", () => {
    playSfx("step");
    applyLanguageToUi();
  });

  // 10-Step Winding S-Curve Island Pathway Coordinates (% of 1000x430 map)
  const ISLAND_PATH_POS = {
    1: { x: 10, y: 26 },
    2: { x: 30, y: 20 },
    3: { x: 50, y: 28 },
    4: { x: 70, y: 20 },
    5: { x: 89, y: 29 },
    6: { x: 89, y: 73 },
    7: { x: 70, y: 80 },
    8: { x: 50, y: 72 },
    9: { x: 30, y: 80 },
    10: { x: 10, y: 73 }
  };

  let heroCurrentLevel = { csharp: 1, sql: 1, python: 1 };
  let pendingVictoryWalk = null;
  let walkInProgress = false;
  let is3DWorldMode = true;

  function setWorldViewMode(use3D) {
    is3DWorldMode = use3D;
    document.getElementById("world3dCanvas").classList.toggle("hidden", !use3D);
    document.getElementById("cam3dControls").classList.toggle("hidden", !use3D);
    document.getElementById("hint3dBanner").classList.toggle("hidden", !use3D);
    document.getElementById("map2dLayer").classList.toggle("hidden", use3D);
    document.getElementById("toggle3dBtn").classList.toggle("btn-gold", use3D);
    document.getElementById("toggle2dBtn").classList.toggle("btn-gold", !use3D);
    if (window.StarWish3DWorld) {
      window.StarWish3DWorld.setActive(use3D && !document.getElementById("mapView").classList.contains("hidden"));
    }
  }

  function buildPathSvgD() {
    const pts = [];
    for (let i = 1; i <= 10; i++) {
      pts.push({ x: ISLAND_PATH_POS[i].x * 10, y: ISLAND_PATH_POS[i].y * 4.3 });
    }
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1], cur = pts[i];
      const cx = (prev.x + cur.x) / 2;
      const cy = i === 5 ? (prev.y + cur.y) / 2 : (prev.y + cur.y) / 2 - 14;
      d += ` Q ${i === 5 ? 965 : cx} ${cy}, ${cur.x} ${cur.y}`;
    }
    return d;
  }

  function updatePathwayProgressSvg(highestClearedLvl) {
    const baseEl = document.getElementById("pathwayBase");
    const glowEl = document.getElementById("pathwayGlow");
    if (!baseEl || !glowEl) return;

    const d = buildPathSvgD();
    baseEl.setAttribute("d", d);
    glowEl.setAttribute("d", d);

    const story = getStory();
    glowEl.setAttribute("stroke", story.id === "python" ? "#57e6a8" : (story.id === "sql" ? "#ffd86b" : "#6bc8ff"));

    const totalLen = glowEl.getTotalLength ? glowEl.getTotalLength() : 2200;
    const progressRatio = Math.max(0, Math.min(1, highestClearedLvl / 9));
    glowEl.style.strokeDasharray = `${totalLen}`;
    glowEl.style.strokeDashoffset = `${totalLen * (1 - progressRatio)}`;
  }

  function placeHeroInstant(lvl) {
    const walker = document.getElementById("heroMapWalker");
    const pos = ISLAND_PATH_POS[lvl] || ISLAND_PATH_POS[1];
    if (!walker) return;
    walker.classList.remove("walking");
    walker.style.left = `${pos.x}%`;
    walker.style.top = `${pos.y}%`;
    heroCurrentLevel[activeStory] = lvl;
  }

  function dropWalkSparkle(xPct, yPct) {
    const mapEl = document.getElementById("islandMapCanvas");
    if (!mapEl) return;
    const sp = document.createElement("div");
    sp.className = "walk-sparkle";
    sp.textContent = "✨";
    sp.style.left = `${xPct}%`;
    sp.style.top = `${yPct}%`;
    mapEl.appendChild(sp);
    setTimeout(() => sp.remove(), 860);
  }

  function animateHeroWalk(fromLvl, toLvl, onComplete) {
    const walker = document.getElementById("heroMapWalker");
    if (!walker || fromLvl === toLvl) {
      placeHeroInstant(toLvl);
      if (onComplete) onComplete();
      return;
    }

    walkInProgress = true;
    walker.classList.add("walking");
    const stepDir = toLvl > fromLvl ? 1 : -1;
    const waypoints = [];
    for (let l = fromLvl; l !== toLvl; l += stepDir) {
      const a = ISLAND_PATH_POS[l];
      const b = ISLAND_PATH_POS[l + stepDir];
      // 3 smooth sub-steps per island segment
      for (let t = 1; t <= 3; t++) {
        const frac = t / 3;
        waypoints.push({
          x: a.x + (b.x - a.x) * frac,
          y: a.y + (b.y - a.y) * frac,
          isNode: t === 3,
          lvl: l + stepDir
        });
      }
    }

    let stepIdx = 0;
    function nextStep() {
      if (stepIdx >= waypoints.length) {
        walker.classList.remove("walking");
        heroCurrentLevel[activeStory] = toLvl;
        walkInProgress = false;
        if (onComplete) onComplete();
        return;
      }
      const wp = waypoints[stepIdx++];
      walker.style.left = `${wp.x}%`;
      walker.style.top = `${wp.y}%`;
      dropWalkSparkle(wp.x, wp.y);
      if (wp.isNode) playSfx("step");
      setTimeout(nextStep, 220);
    }
    nextStep();
  }

  function isLevelUnlocked(storyKey, lvl) {
    if (lvl <= 1) return true;
    return (save.stars[storyKey][lvl - 1] || 0) > 0;
  }

  function showLockedLevelNotice(lvl) {
    playSfx("wrong");
    const prevTitle = locLevelTitle(activeStory, lvl - 1);
    document.getElementById("mapDialogue").textContent = isEnMode()
      ? `🔒 Stage Locked! Clear Level ${lvl - 1} (${prevTitle}) first to unlock Level ${lvl}!`
      : `🔒 關卡尚未解鎖！請先通關 Level ${lvl - 1}（${prevTitle}）才能前往 Level ${lvl}！`;
  }

  function refreshMapUi() {
    let totalStars = 0;
    ["csharp", "sql", "python"].forEach(k => {
      totalStars += Object.values(save.stars[k] || {}).reduce((a, b) => a + b, 0);
    });
    document.getElementById("hudStars").textContent = `⭐ ${totalStars} / 90`;
    document.getElementById("hudCoins").textContent = `🪙 ${save.coins}`;

    document.getElementById("selectStoryCsharp").className = "story-card-btn" + (activeStory === "csharp" ? " active-csharp" : "");
    document.getElementById("selectStorySql").className = "story-card-btn" + (activeStory === "sql" ? " active-sql" : "");
    document.getElementById("selectStoryPython").className = "story-card-btn" + (activeStory === "python" ? " active-python" : "");

    const story = getStory();
    const t = getLangPack();
    const isEn = isEnMode();
    document.getElementById("campaignMapTitle").textContent = t.stories[activeStory].mapTitle;
    document.getElementById("campaignMapSub").textContent = isEn ? t.stories[activeStory].subtitle : story.subtitle;

    // Render 10 relic slots
    const shelf = document.getElementById("relicShelf");
    shelf.innerHTML = `<span style="font-size:0.78rem; color:var(--muted);">${t.relicLabel}</span>`;
    let highestCleared = 0;
    for (let lvl = 1; lvl <= 10; lvl++) {
      const def = story.levels[lvl];
      const cleared = (save.stars[activeStory][lvl] || 0) > 0;
      if (cleared) highestCleared = lvl;
      const slot = document.createElement("div");
      slot.className = "relic-slot-sm" + (save.relics[activeStory][lvl] ? " unlocked" : "");
      slot.textContent = def.relic;
      slot.title = `Level ${lvl}: ${locRelicName(def)}`;
      shelf.appendChild(slot);
    }

    const frontierLvl = Math.min(10, highestCleared + 1);
    updatePathwayProgressSvg(highestCleared);

    // Sync 3D World Floating Islands Data
    if (window.StarWish3DWorld) {
      const nodes3D = [];
      for (let lvl = 1; lvl <= 10; lvl++) {
        const def = story.levels[lvl];
        const enMeta = isEn && t.levelTitles && t.levelTitles[activeStory] ? t.levelTitles[activeStory][lvl] : null;
        const st = save.stars[activeStory][lvl] || 0;
        const locked = !isLevelUnlocked(activeStory, lvl);
        nodes3D.push({
          lvl,
          icon: def.icon,
          title: enMeta ? enMeta.title : def.title,
          type: enMeta ? enMeta.type : def.type,
          stars: st,
          cleared: st > 0,
          locked,
          isFrontier: !locked && lvl === frontierLvl,
          isBoss: !!def.isBoss
        });
      }
      window.StarWish3DWorld.updateData({
        story: activeStory,
        nodes: nodes3D,
        highestClearedLvl: highestCleared,
        currentHeroLvl: heroCurrentLevel[activeStory] || frontierLvl
      });
    }

    // Render 10 winding island stepping stones along the pathway
    const grid = document.getElementById("levelsGrid");
    grid.innerHTML = "";
    for (let lvl = 1; lvl <= 10; lvl++) {
      const def = story.levels[lvl];
      const pos = ISLAND_PATH_POS[lvl];
      const enMeta = isEn && t.levelTitles && t.levelTitles[activeStory] ? t.levelTitles[activeStory][lvl] : null;
      const lvlTitle = enMeta ? enMeta.title : def.title;
      const lvlType = enMeta ? enMeta.type : def.type;
      const st = save.stars[activeStory][lvl] || 0;
      const locked = !isLevelUnlocked(activeStory, lvl);

      const tile = document.createElement("div");
      tile.className = "island-step"
        + (def.isBoss ? " boss-tile" : "")
        + (st > 0 ? " cleared" : "")
        + (locked ? " locked" : "")
        + (!locked && lvl === frontierLvl ? " current-frontier" : "");
      tile.style.left = `${pos.x}%`;
      tile.style.top = `${pos.y}%`;
      tile.dataset.level = lvl;

      const worldNum = activeStory === "csharp" ? 1 : (activeStory === "sql" ? 2 : 3);
      const badgeLabel = locked
        ? `🔒 STAGE ${worldNum}-${lvl}`
        : (lvl === 5 ? `WORLD ${worldNum}-5 🏰` : (lvl === 10 ? `WORLD ${worldNum}-10 👑` : `STAGE ${worldNum}-${lvl}`));
      tile.innerHTML = `
        <div class="lvl-badge">${badgeLabel}</div>
        <div class="level-icon">${locked ? "🔒" : def.icon}</div>
        <div class="level-title">${lvlTitle}</div>
        <div class="level-type">${lvlType}</div>
        <div class="level-stars">${locked ? (isEn ? "Locked" : "尚未解鎖") : ("★".repeat(st) + "☆".repeat(3 - st))}</div>
      `;
      tile.addEventListener("click", () => {
        if (walkInProgress) return;
        if (!isLevelUnlocked(activeStory, lvl)) {
          showLockedLevelNotice(lvl);
          return;
        }
        const from = heroCurrentLevel[activeStory] || 1;
        if (from !== lvl) {
          document.getElementById("mapDialogue").textContent = isEn
            ? `Walking along the starry pathway to Level ${lvl}: ${lvlTitle}…`
            : `小王子正沿著星光小徑走向 Level ${lvl}：${lvlTitle}…`;
          animateHeroWalk(from, lvl, () => launchLevel(lvl));
        } else {
          launchLevel(lvl);
        }
      });
      grid.appendChild(tile);
    }

    if (!walkInProgress && !pendingVictoryWalk) {
      placeHeroInstant(heroCurrentLevel[activeStory] || frontierLvl);
    }
  }

  function applyStoryPageAtmosphere(key) {
    if (key === "sql") {
      document.body.style.background = "radial-gradient(circle at 75% 15%, #6e3152 0%, #3d1d42 42%, #1a0e29 75%, #0c0714 100%)";
    } else if (key === "python") {
      document.body.style.background = "radial-gradient(circle at 25% 12%, #0e524a 0%, #0b2e3b 42%, #071924 75%, #030d14 100%)";
    } else {
      document.body.style.background = "radial-gradient(circle at 20% 10%, #2d1e6b 0%, #16245c 38%, #0a1030 72%, #05081a 100%)";
    }
  }

  function switchStory(key) {
    if (activeStory === key) return;
    activeStory = key;
    playSfx("switch");
    applyStoryPageAtmosphere(key);
    if (bgmEnabled && audioBooted) startBgm(getStory().bgm);
    document.getElementById("mapDialogue").textContent = isEnMode()
      ? window.STARWISH_I18N.en.stories[key].intro
      : getStory().intro;
    refreshMapUi();
  }

  document.getElementById("selectStoryCsharp").addEventListener("click", () => { showView("mapView"); switchStory("csharp"); });
  document.getElementById("selectStorySql").addEventListener("click", () => { showView("mapView"); switchStory("sql"); });
  document.getElementById("selectStoryPython").addEventListener("click", () => { showView("mapView"); switchStory("python"); });

  function showView(viewId) {
    stopStarfallLoop();
    const onMap = viewId === "mapView";
    document.getElementById("storySwitcherBar").classList.toggle("hidden", !onMap);
    ["mapView", "builderView", "starfallView", "forgeView", "forestView", "bossView", "multiplayerView", "tutorialView"].forEach(v => {
      document.getElementById(v).classList.toggle("hidden", v !== viewId);
    });
    if (onMap) {
      if (bgmEnabled && audioBooted) startBgm(getStory().bgm);
      refreshMapUi();
      if (window.StarWish3DWorld) window.StarWish3DWorld.setActive(is3DWorldMode);
    } else if (window.StarWish3DWorld) {
      window.StarWish3DWorld.setActive(false);
    }
  }

  function startActualLevel(lvl) {
    activeLevelNum = lvl;
    const def = getLevelDef(lvl);
    if (def.mode === "builder") startBuilderLevel();
    else if (def.mode === "starfall") startStarfallLevel();
    else if (def.mode === "forge") startForgeLevel();
    else if (def.mode === "forest") startForestLevel();
    else if (def.mode === "boss") startBossLevel();
  }

  function launchLevel(lvl) {
    if (!isLevelUnlocked(activeStory, lvl)) {
      showLockedLevelNotice(lvl);
      return;
    }
    activeLevelNum = lvl;
    const def = getLevelDef(lvl);
    playSfx("step");
    document.getElementById("mapDialogue").textContent = isEnMode()
      ? `Entering Level ${lvl}: ${locLevelTitle(activeStory, lvl)}!`
      : def.intro;

    if (window.StarWishEdTech && window.StarWishEdTech.isGuideEnabled()) {
      window.StarWishEdTech.openGuideForLevel(activeStory, lvl, () => startActualLevel(lvl));
    } else {
      startActualLevel(lvl);
    }
  }

  function showVictory(stars) {
    const def = getLevelDef();
    playSfx("fanfare");
    save.stars[activeStory][activeLevelNum] = Math.max(save.stars[activeStory][activeLevelNum] || 0, stars);
    save.relics[activeStory][activeLevelNum] = true;
    save.coins += def.coins;
    persistSave();

    const earnedPoints = stars * 150 + activeLevelNum * 40;
    if (window.StarWishEdTech) {
      window.StarWishEdTech.recordScore(CLASS_PROFILES[classIdx], `${getStory().shortName} Lv.${activeLevelNum}`, earnedPoints);
    }

    if (activeLevelNum < 10) {
      pendingVictoryWalk = { story: activeStory, from: activeLevelNum, to: activeLevelNum + 1 };
    }

    document.getElementById("victoryIcon").textContent = def.relic;
    document.getElementById("victoryTitle").textContent = isEnMode()
      ? `LEVEL ${activeLevelNum} · ${locLevelTitle(activeStory, activeLevelNum)} Cleared!`
      : `LEVEL ${activeLevelNum} · ${def.title} 通關！`;
    document.getElementById("victoryBody").textContent = isEnMode()
      ? `Awesome! You cleared Level ${activeLevelNum} and unlocked [${locRelicName(def)}], +${def.coins} Coins & +${earnedPoints} Leaderboard pts!`
      : `恭喜你在【${getStory().name}】完成 Level ${activeLevelNum}，獲得寶物【${def.relicName}】、${def.coins} 星願幣與 ${earnedPoints} 排行榜積分！`;
    document.getElementById("victoryStars").textContent = "⭐".repeat(stars) + "☆".repeat(3 - stars);
    document.getElementById("victoryModal").classList.remove("hidden");
  }

  document.getElementById("victoryCloseBtn").addEventListener("click", () => {
    document.getElementById("victoryModal").classList.add("hidden");
    showView("mapView");
    if (pendingVictoryWalk && pendingVictoryWalk.story === activeStory) {
      const walk = pendingVictoryWalk;
      pendingVictoryWalk = null;
      placeHeroInstant(walk.from);
      const nextTitle = locLevelTitle(activeStory, walk.to);
      document.getElementById("mapDialogue").textContent = isEnMode()
        ? `🎉 Stage Cleared! Watch the Little Prince walk along the starry pathway to Level ${walk.to}: ${nextTitle}!`
        : `🎉 過關成功！小王子正沿著星光島嶼路徑走進下一關 Level ${walk.to}：${nextTitle}！`;
      setTimeout(() => {
        const finishArrival = () => {
          playSfx("switch");
          document.getElementById("mapDialogue").textContent = isEnMode()
            ? `✨ Arrived at Level ${walk.to}: ${nextTitle}! Click the glowing island to continue your adventure!`
            : `✨ 抵達 Level ${walk.to}：${nextTitle}！點擊發光的星島繼續冒險吧！`;
        };
        if (is3DWorldMode && window.StarWish3DWorld) {
          heroCurrentLevel[activeStory] = walk.to;
          window.StarWish3DWorld.walkHero(walk.from, walk.to, finishArrival);
        } else {
          animateHeroWalk(walk.from, walk.to, finishArrival);
        }
      }, 320);
    }
  });
  document.querySelectorAll("[data-back='map']").forEach(btn => btn.addEventListener("click", () => showView("mapView")));

  // =========================================================================
  // 4. MODE: BUILDER (Lv.1 & Lv.6)
  // =========================================================================
  let bIdx = 0, bCorrect = 0, bHints = 3, bHintsQ = 0, bAnswered = false, bStartMs = 0;

  function startBuilderLevel() {
    bIdx = 0; bCorrect = 0; bHints = 3;
    document.getElementById("bBadge").textContent = `LEVEL ${activeLevelNum} · ${locLevelTitle(activeStory, activeLevelNum)}`;
    showView("builderView");
    renderBuilder();
  }

  function renderBuilder() {
    const list = getLevelDef().questions;
    const q = locQ(list[bIdx]);
    bAnswered = false; bHintsQ = 0; bStartMs = Date.now();
    document.getElementById("bProgress").textContent = isEnMode() ? `Q ${bIdx + 1} / ${list.length}` : `第 ${bIdx + 1} / ${list.length} 題`;
    document.getElementById("bHints").textContent = isEnMode() ? `💡 Hints: ${bHints}` : `💡 提示：${bHints}`;
    document.getElementById("bPrompt").textContent = q.prompt;
    document.getElementById("bCodeBox").innerHTML =
      `${escapeHtml(q.before)}<span class="code-slot-inline" id="bSlot">___</span>${escapeHtml(q.after)}`;

    const slot = document.getElementById("bSlot");
    slot.addEventListener("dragover", e => e.preventDefault());
    slot.addEventListener("drop", e => { e.preventDefault(); const v = e.dataTransfer.getData("text/plain"); if (v) submitBuilder(v); });

    document.getElementById("bFeedback").className = "";
    document.getElementById("bFeedback").textContent = isEnMode()
      ? "Drag or click the right keyword tile into the code slot!"
      : "拖放或點擊正確的關鍵字填入程式空格！";
    document.getElementById("bNextBtn").classList.add("hidden");

    const tray = document.getElementById("bTray");
    tray.innerHTML = "";
    [...q.options].sort(() => Math.random() - 0.5).forEach(opt => {
      const tile = document.createElement("div");
      tile.className = "choice-tile code-tile";
      tile.textContent = opt;
      tile.draggable = true;
      tile.dataset.val = opt;
      tile.addEventListener("dragstart", e => e.dataTransfer.setData("text/plain", opt));
      tile.addEventListener("click", () => submitBuilder(opt));
      tray.appendChild(tile);
    });
  }

  function submitBuilder(val) {
    if (bAnswered) return;
    bAnswered = true;
    const list = getLevelDef().questions;
    const q = locQ(list[bIdx]);
    const ok = val === q.answer;
    document.getElementById("bSlot").textContent = val;
    logAttempt(q.id, q.skill, ok, Date.now() - bStartMs, bHintsQ);

    const fb = document.getElementById("bFeedback");
    if (ok) {
      bCorrect++; playSfx("correct"); fb.className = "feedback-ok";
      fb.textContent = isEnMode() ? `Correct! ${q.explanation}` : `答對了！${q.explanation}`;
    } else {
      playSfx("wrong"); fb.className = "feedback-err";
      fb.textContent = isEnMode() ? `Answer: "${q.answer}" — ${q.explanation}` : `正確答案是「${q.answer}」— ${q.explanation}`;
    }

    const nextBtn = document.getElementById("bNextBtn");
    nextBtn.classList.remove("hidden");
    nextBtn.textContent = bIdx + 1 < list.length
      ? (isEnMode() ? "Next Question ➜" : "下一題 ➜")
      : (isEnMode() ? `Complete Level ${activeLevelNum} ✨` : `完成 Level ${activeLevelNum} ✨`);
  }

  document.getElementById("bHintBtn").addEventListener("click", () => {
    if (bAnswered || bHints <= 0) return;
    const q = getLevelDef().questions[bIdx];
    const wrong = [...document.querySelectorAll("#bTray .choice-tile:not(.eliminated)")].find(t => t.dataset.val !== q.answer);
    if (wrong) { wrong.classList.add("eliminated"); bHints--; bHintsQ++; document.getElementById("bHints").textContent = `💡 提示：${bHints}`; playSfx("step"); }
  });
  document.getElementById("bSpeakBtn").addEventListener("click", () => {
    const q = getLevelDef().questions[bIdx];
    speak(q.audio || q.prompt);
  });
  document.getElementById("bNextBtn").addEventListener("click", () => {
    bIdx++;
    if (bIdx < getLevelDef().questions.length) renderBuilder();
    else showVictory(bCorrect === 4 ? 3 : bCorrect === 3 ? 2 : 1);
  });

  // =========================================================================
  // 5. MODE: STARFALL ACTION CATCHER (Lv.2 & Lv.7)
  // =========================================================================
  const sfCanvas = document.getElementById("starfallCanvas");
  const sfCtx = sfCanvas.getContext("2d");
  let sfAnimId = null, sfQIdx = 0, sfHp = 3, sfBoatX = 360, sfStars = [], sfKeys = {}, sfQStartMs = 0;

  function stopStarfallLoop() { if (sfAnimId) { cancelAnimationFrame(sfAnimId); sfAnimId = null; } }

  function startStarfallLevel() {
    sfQIdx = 0; sfHp = 3; sfBoatX = 360; sfStars = []; sfQStartMs = Date.now();
    document.getElementById("sfBadge").textContent = `LEVEL ${activeLevelNum} · ${getLevelDef().title}`;
    showView("starfallView");
    updateSfHud();
    spawnStarWave();
    stopStarfallLoop();
    sfAnimId = requestAnimationFrame(loopStarfall);
  }

  function updateSfHud() {
    const list = getLevelDef().questions;
    const q = list[Math.min(sfQIdx, list.length - 1)];
    document.getElementById("sfPrompt").textContent = q.prompt;
    document.getElementById("sfHp").textContent = "❤️".repeat(sfHp) + "🖤".repeat(Math.max(0, 3 - sfHp));
    document.getElementById("sfProgress").textContent = `進度：${sfQIdx} / ${list.length}`;
  }

  function spawnStarWave() {
    const def = getLevelDef();
    const q = def.questions[sfQIdx];
    const lanes = [130, 360, 590];
    const shuffled = [...q.options].sort(() => Math.random() - 0.5);
    sfStars = shuffled.map((word, idx) => ({
      x: lanes[idx] + (Math.random() * 40 - 20),
      y: -30 - idx * 58,
      vy: def.speed || 1.65,
      word,
      isAnswer: word === q.answer,
      w: Math.max(88, word.length * 13 + 26),
      h: 44
    }));
  }

  function loopStarfall() {
    if (sfKeys["ArrowLeft"] || sfKeys["a"]) sfBoatX -= 6.8;
    if (sfKeys["ArrowRight"] || sfKeys["d"]) sfBoatX += 6.8;
    sfBoatX = Math.max(54, Math.min(sfCanvas.width - 54, sfBoatX));

    sfCtx.clearRect(0, 0, sfCanvas.width, sfCanvas.height);

    // Mario Adventure Ground Bricks & Green Warp Pipes!
    sfCtx.fillStyle = "#38b04a";
    sfCtx.fillRect(0, 316, sfCanvas.width, 10);
    sfCtx.fillStyle = "#b85c28";
    sfCtx.fillRect(0, 326, sfCanvas.width, 34);
    sfCtx.strokeStyle = "#6e320e";
    sfCtx.lineWidth = 2;
    for (let bx = 0; bx < sfCanvas.width; bx += 36) {
      sfCtx.strokeRect(bx, 326, 36, 17);
      sfCtx.strokeRect(bx + 18, 343, 36, 17);
    }
    // Left & Right decorative Mario Green Warp Pipes
    [24, sfCanvas.width - 66].forEach(px => {
      sfCtx.fillStyle = "#22b14c";
      sfCtx.fillRect(px + 4, 286, 34, 30);
      sfCtx.fillStyle = "#39d353";
      sfCtx.fillRect(px, 276, 42, 12);
      sfCtx.strokeStyle = "#105c26";
      sfCtx.strokeRect(px, 276, 42, 12);
    });

    const list = getLevelDef().questions;
    let missedAll = true;

    for (let i = sfStars.length - 1; i >= 0; i--) {
      const st = sfStars[i];
      st.y += st.vy;

      // Draw Falling Mario '?' Question Block!
      sfCtx.save();
      sfCtx.fillStyle = "#ffb830";
      sfCtx.strokeStyle = "#7a4105";
      sfCtx.lineWidth = 3;
      sfCtx.shadowColor = "#ffd86b";
      sfCtx.shadowBlur = 12;
      sfCtx.beginPath();
      sfCtx.roundRect(st.x - st.w / 2, st.y - st.h / 2, st.w, st.h, 10);
      sfCtx.fill();
      sfCtx.stroke();
      sfCtx.restore();

      sfCtx.fillStyle = "#261404";
      sfCtx.font = "bold 17px Consolas, monospace";
      sfCtx.textAlign = "center";
      sfCtx.textBaseline = "middle";
      sfCtx.fillText(st.word, st.x, st.y + 1);

      if (st.y + st.h / 2 >= 292 && st.y - st.h / 2 <= 332 && Math.abs(st.x - sfBoatX) < st.w / 2 + 44) {
        const q = list[sfQIdx];
        logAttempt(q.id, q.skill, st.isAnswer, Date.now() - sfQStartMs, 0);
        if (st.isAnswer) {
          playSfx("correct");
          sfQIdx++;
          sfQStartMs = Date.now();
          document.getElementById("sfFeedback").className = "feedback-ok";
          document.getElementById("sfFeedback").textContent = `接住了正確關鍵字「${st.word}」！`;
          if (sfQIdx >= list.length) {
            stopStarfallLoop();
            showVictory(sfHp === 3 ? 3 : sfHp === 2 ? 2 : 1);
            return;
          }
          updateSfHud();
          spawnStarWave();
          break;
        } else {
          playSfx("wrong");
          sfHp--;
          sfStars.splice(i, 1);
          document.getElementById("sfFeedback").className = "feedback-err";
          document.getElementById("sfFeedback").textContent = `「${st.word}」不適合這條語句！`;
          updateSfHud();
          if (sfHp <= 0) {
            stopStarfallLoop();
            document.getElementById("sfFeedback").textContent = "星船能量耗盡！按「重新挑戰」再試一次！";
            return;
          }
          continue;
        }
      }
      if (st.y < sfCanvas.height + 40) missedAll = false;
    }

    if (missedAll) spawnStarWave();

    // Draw Mario-style Star Platform & Jumping Hero
    sfCtx.fillStyle = "#ff4d4d";
    sfCtx.strokeStyle = "#ffffff";
    sfCtx.lineWidth = 2;
    sfCtx.beginPath();
    sfCtx.roundRect(sfBoatX - 48, 294, 96, 22, 10);
    sfCtx.fill();
    sfCtx.stroke();
    sfCtx.font = "30px sans-serif";
    sfCtx.textAlign = "center";
    sfCtx.fillText("🧑‍💻", sfBoatX, 282);

    sfAnimId = requestAnimationFrame(loopStarfall);
  }

  window.addEventListener("keydown", e => { sfKeys[e.key] = true; });
  window.addEventListener("keyup", e => { sfKeys[e.key] = false; });
  function moveBoatFromClientX(clientX) {
    const rect = sfCanvas.getBoundingClientRect();
    sfBoatX = ((clientX - rect.left) / rect.width) * sfCanvas.width;
  }
  sfCanvas.addEventListener("mousemove", e => moveBoatFromClientX(e.clientX));
  sfCanvas.addEventListener("touchmove", e => { e.preventDefault(); moveBoatFromClientX(e.touches[0].clientX); }, { passive: false });
  document.getElementById("sfSpeakBtn").addEventListener("click", () => {
    const list = getLevelDef().questions;
    const q = list[Math.min(sfQIdx, list.length - 1)];
    speak(q.audio || q.prompt);
  });
  document.getElementById("sfRestartBtn").addEventListener("click", startStarfallLevel);

  // =========================================================================
  // 6. MODE: SCRIPT FORGE (Lv.3 & Lv.8)
  // =========================================================================
  let fgIdx = 0, fgChosen = [], fgMistakes = 0, fgStartMs = 0, fgSolved = false;

  function startForgeLevel() {
    fgIdx = 0; fgMistakes = 0;
    document.getElementById("fgBadge").textContent = `LEVEL ${activeLevelNum} · ${getLevelDef().title}`;
    showView("forgeView");
    renderForge();
  }

  function renderForge() {
    const list = getLevelDef().levels;
    const lvl = locQ(list[fgIdx]);
    fgChosen = []; fgSolved = false; fgStartMs = Date.now();
    document.getElementById("fgProgress").textContent = isEnMode() ? `Script: ${fgIdx + 1} / ${list.length}` : `腳本：${fgIdx + 1} / ${list.length}`;
    document.getElementById("fgPrompt").textContent = lvl.prompt;
    document.getElementById("fgCodeDisplay").textContent = isEnMode() ? "// Click code blocks below to assemble…" : "// 點擊下方積木組裝腳本…";
    document.getElementById("fgOutput").classList.add("hidden");
    document.getElementById("fgNextBtn").classList.add("hidden");
    document.getElementById("fgFeedback").className = "";
    document.getElementById("fgFeedback").textContent = isEnMode()
      ? "Click blocks in the right order, then press ▶ Run Script!"
      : "按正確順序點擊程式碼積木，再按「▶ 執行腳本 (Run)」！";

    const pool = [...lvl.tokens, ...lvl.distractors].sort(() => Math.random() - 0.5);
    const wrap = document.getElementById("fgTokens");
    wrap.innerHTML = "";
    pool.forEach(tok => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "token-pill";
      btn.textContent = tok;
      btn.addEventListener("click", () => {
        if (fgSolved) return;
        playSfx("step");
        fgChosen.push(tok);
        btn.classList.add("used");
        document.getElementById("fgCodeDisplay").textContent = fgChosen.join(" ");
      });
      wrap.appendChild(btn);
    });
  }

  document.getElementById("fgClearBtn").addEventListener("click", () => { if (!fgSolved) renderForge(); });
  document.getElementById("fgRunBtn").addEventListener("click", () => {
    if (fgSolved) return;
    const list = getLevelDef().levels;
    const lvl = list[fgIdx];
    const ok = fgChosen.join(" ").trim() === lvl.expected;
    logAttempt(lvl.id, lvl.skill, ok, Date.now() - fgStartMs, 0);

    const fb = document.getElementById("fgFeedback");
    const out = document.getElementById("fgOutput");
    if (ok) {
      fgSolved = true;
      playSfx("correct");
      out.textContent = lvl.output;
      out.classList.remove("hidden");
      fb.className = "feedback-ok";
      fb.textContent = "腳本執行成功！看看上方的即時輸出結果吧！";
      const nextBtn = document.getElementById("fgNextBtn");
      nextBtn.classList.remove("hidden");
      nextBtn.textContent = fgIdx + 1 < list.length ? "下一個腳本 ➜" : `完成 Level ${activeLevelNum} ✨`;
    } else {
      fgMistakes++;
      playSfx("wrong");
      fb.className = "feedback-err";
      fb.textContent = `執行失敗！提示開頭是「${lvl.tokens[0]}」，按「清空重組」再試一次！`;
    }
  });
  document.getElementById("fgNextBtn").addEventListener("click", () => {
    fgIdx++;
    if (fgIdx < getLevelDef().levels.length) renderForge();
    else showVictory(fgMistakes === 0 ? 3 : fgMistakes <= 2 ? 2 : 1);
  });

  // =========================================================================
  // 7. MODE: FOREST RIDDLES (Lv.4 & Lv.9)
  // =========================================================================
  let foIdx = 0, foCorrect = 0, foAnswered = false, foStartMs = 0;

  function startForestLevel() {
    foIdx = 0; foCorrect = 0;
    document.getElementById("foBadge").textContent = `LEVEL ${activeLevelNum} · ${getLevelDef().title}`;
    showView("forestView");
    renderForest();
  }

  function renderForest() {
    const list = getLevelDef().questions;
    const q = locQ(list[foIdx]);
    foAnswered = false; foStartMs = Date.now();
    document.getElementById("foProgress").textContent = isEnMode() ? `Lanterns: ${foIdx} / ${list.length}` : `星燈：${foIdx} / ${list.length}`;
    document.getElementById("foPrompt").textContent = q.prompt;
    document.getElementById("foCodeBox").textContent = q.code;
    document.getElementById("foFeedback").className = "";
    document.getElementById("foFeedback").textContent = isEnMode() ? "Choose the right answer to light the lantern!" : "選出正確答案，點亮迷霧星燈！";
    document.getElementById("foNextBtn").classList.add("hidden");

    document.querySelectorAll("#foLanterns .lantern").forEach((el, i) => el.classList.toggle("lit", i < foIdx));
    const tray = document.getElementById("foTray");
    tray.innerHTML = "";
    [...q.options].sort(() => Math.random() - 0.5).forEach(opt => {
      const btn = document.createElement("div");
      btn.className = "choice-tile code-tile";
      btn.textContent = opt;
      btn.addEventListener("click", () => submitForest(opt));
      tray.appendChild(btn);
    });
  }

  function submitForest(val) {
    if (foAnswered) return;
    foAnswered = true;
    const list = getLevelDef().questions;
    const q = locQ(list[foIdx]);
    const ok = val === q.answer;
    logAttempt(q.id, q.skill, ok, Date.now() - foStartMs, 0);

    const fb = document.getElementById("foFeedback");
    if (ok) {
      foCorrect++;
      playSfx("correct");
      document.querySelectorAll("#foLanterns .lantern")[foIdx].classList.add("lit");
      fb.className = "feedback-ok";
      fb.textContent = isEnMode() ? `Lantern lit! ${q.explanation}` : `星燈亮了！${q.explanation}`;
    } else {
      playSfx("wrong");
      fb.className = "feedback-err";
      fb.textContent = isEnMode() ? `Answer: "${q.answer}" — ${q.explanation}` : `正確答案是「${q.answer}」— ${q.explanation}`;
    }
    const nextBtn = document.getElementById("foNextBtn");
    nextBtn.classList.remove("hidden");
    nextBtn.textContent = foIdx + 1 < list.length
      ? (isEnMode() ? "Next Lantern ➜" : "下一盞星燈 ➜")
      : (isEnMode() ? `Complete Level ${activeLevelNum} ✨` : `完成 Level ${activeLevelNum} ✨`);
  }

  document.getElementById("foSpeakBtn").addEventListener("click", () => {
    const q = getLevelDef().questions[foIdx];
    speak(q.audio || q.prompt);
  });
  document.getElementById("foNextBtn").addEventListener("click", () => {
    foIdx++;
    if (foIdx < getLevelDef().questions.length) renderForest();
    else showVictory(foCorrect === 4 ? 3 : foCorrect === 3 ? 2 : 1);
  });

  // =========================================================================
  // 8. MODE: BOSS BATTLE (Lv.5 Mid-Boss & Lv.10 Final Boss)
  // =========================================================================
  let heroHp = 100, bossHp = 120, bossMaxHp = 120, bossIdx = 0, bossCombo = 0, bossStartMs = 0, bossBusy = false;

  function startBossLevel() {
    const def = getLevelDef();
    heroHp = 100;
    bossMaxHp = def.bossHp || 120;
    bossHp = bossMaxHp;
    bossIdx = 0; bossCombo = 0; bossBusy = false;

    const bName = locBossName(def);
    document.getElementById("bsBadge").textContent = `LEVEL ${activeLevelNum} · ${bName}`;
    document.getElementById("bossNameLabel").textContent = bName;
    document.getElementById("bossSprite").textContent = def.bossSprite;
    showView("bossView");
    if (bgmEnabled && audioBooted) startBgm("boss");
    updateBossBars();
    renderBossQ();
  }

  function updateBossBars() {
    document.getElementById("heroHpBar").style.width = `${Math.max(0, heroHp)}%`;
    document.getElementById("heroHpText").textContent = `HP ${Math.max(0, heroHp)} / 100`;
    document.getElementById("bossHpBar").style.width = `${Math.max(0, (bossHp / bossMaxHp) * 100)}%`;
    document.getElementById("bossHpText").textContent = `HP ${Math.max(0, bossHp)} / ${bossMaxHp}`;
    document.getElementById("bossCombo").textContent = isEnMode() ? `⚡ Combo: ${bossCombo}` : `⚡ 連擊：${bossCombo}`;
  }

  function renderBossQ() {
    const list = getLevelDef().questions;
    const q = locQ(list[bossIdx % list.length]);
    bossStartMs = Date.now();
    document.getElementById("bossPrompt").textContent = q.prompt;
    document.getElementById("bossCodeBox").textContent = q.code;
    const tray = document.getElementById("bossTray");
    tray.innerHTML = "";
    [...q.options].sort(() => Math.random() - 0.5).forEach(opt => {
      const tile = document.createElement("div");
      tile.className = "choice-tile code-tile";
      tile.style.fontSize = "0.94rem";
      tile.textContent = opt;
      tile.addEventListener("click", () => submitBoss(opt));
      tray.appendChild(tile);
    });
  }

  function submitBoss(val) {
    if (bossBusy) return;
    bossBusy = true;
    const list = getLevelDef().questions;
    const q = locQ(list[bossIdx % list.length]);
    const ok = val === q.answer;
    logAttempt(q.id, q.skill, ok, Date.now() - bossStartMs, 0);

    const fb = document.getElementById("bossFeedback");
    const beam = document.getElementById("beamFx");
    const heroSp = document.getElementById("heroSprite");
    const bossSp = document.getElementById("bossSprite");

    if (ok) {
      bossCombo++;
      const dmg = 35 + (bossCombo >= 2 ? 10 : 0);
      bossHp -= dmg;
      playSfx("beam");
      beam.classList.add("active");
      bossSp.classList.add("hit");
      fb.className = "feedback-ok";
      fb.textContent = isEnMode()
        ? `⚡ Golden Beam Hit! Dealt ${dmg} DMG! ${q.explanation}`
        : `⚡ 黃金光束命中！造成 ${dmg} 點傷害！${q.explanation}`;
    } else {
      bossCombo = 0;
      heroHp -= 25;
      playSfx("wrong");
      heroSp.classList.add("hit");
      fb.className = "feedback-err";
      fb.textContent = isEnMode()
        ? `Boss Counter-Attack (-25 HP)! Fix: "${q.answer}" — ${q.explanation}`
        : `魔王反擊 (-25 HP)！正確解法：「${q.answer}」— ${q.explanation}`;
    }

    updateBossBars();

    setTimeout(() => {
      beam.classList.remove("active");
      bossSp.classList.remove("hit");
      heroSp.classList.remove("hit");
      bossBusy = false;

      if (bossHp <= 0) {
        showVictory(heroHp === 100 ? 3 : heroHp >= 50 ? 2 : 1);
      } else if (heroHp <= 0) {
        fb.textContent = "能量歸零！正在重新啟動魔王挑戰…";
        setTimeout(startBossLevel, 1400);
      } else {
        bossIdx++;
        renderBossQ();
      }
    }, 880);
  }

  // =========================================================================
  // 9. AUDIO CONTROLS, CLASSROOM & REPORT MODAL
  // =========================================================================
  function escapeHtml(s) {
    return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  document.getElementById("bgmToggleBtn").addEventListener("click", () => {
    bgmEnabled = !bgmEnabled;
    const t = getLangPack();
    const btn = document.getElementById("bgmToggleBtn");
    btn.textContent = bgmEnabled ? t.bgmOn : t.bgmOff;
    btn.classList.toggle("btn-gold", bgmEnabled);
    if (bgmEnabled) startBgm(currentBgmTheme);
    else stopBgm();
  });

  document.getElementById("sfxToggleBtn").addEventListener("click", () => {
    sfxEnabled = !sfxEnabled;
    const t = getLangPack();
    document.getElementById("sfxToggleBtn").textContent = sfxEnabled ? t.sfxOn : t.sfxOff;
  });

  document.getElementById("classroomBtn").addEventListener("click", () => {
    classIdx = (classIdx + 1) % CLASS_PROFILES.length;
    document.getElementById("activeStudentBadge").textContent = CLASS_PROFILES[classIdx];
    document.getElementById("reportProfileName").textContent = CLASS_PROFILES[classIdx];
    playSfx("step");
  });

  function refreshReport() {
    const total = attempts.length;
    const correct = attempts.filter(a => a.correct).length;
    const avgSec = total ? (attempts.reduce((s, a) => s + a.timeMs, 0) / total / 1000).toFixed(1) : "0";
    const weak = [...new Set(attempts.filter(a => !a.correct).map(a => a.itemId))];
    document.getElementById("statTotal").textContent = total;
    document.getElementById("statAcc").textContent = total ? `${Math.round((correct / total) * 100)}%` : "0%";
    document.getElementById("statTime").textContent = `${avgSec}s`;
    document.getElementById("statWeak").textContent = weak.length ? weak.join("、") : "暫無（表現出色！）";
  }

  function downloadFile(name, content, mime) {
    if (!document.getElementById("consentCheck").checked) {
      alert("請先勾選「同意匯出匿名學習摘要」。");
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([content], { type: mime }));
    a.download = name;
    a.click();
  }

  document.getElementById("reportBtn").addEventListener("click", () => {
    refreshReport();
    document.getElementById("reportModal").classList.remove("hidden");
  });
  document.getElementById("closeModalBtn").addEventListener("click", () => document.getElementById("reportModal").classList.add("hidden"));
  document.getElementById("exportJsonBtn").addEventListener("click", () => downloadFile("starwish_3stories_analytics.json", JSON.stringify({ schemaVersion: 1, profile: CLASS_PROFILES[classIdx], attempts }, null, 2), "application/json"));
  document.getElementById("exportCsvBtn").addEventListener("click", () => {
    const rows = ["story,level,itemId,skill,correct,timeMs,hintsUsed,timestampUtc", ...attempts.map(a => `${a.story},${a.level},${a.itemId},${a.skill},${a.correct},${a.timeMs},${a.hintsUsed},${a.timestampUtc}`)];
    downloadFile("starwish_3stories_analytics.csv", rows.join("\n"), "text/csv;charset=utf-8");
  });
  document.getElementById("clearDataBtn").addEventListener("click", () => {
    attempts = [];
    localStorage.removeItem(ANALYTICS_KEY);
    refreshReport();
  });

  // Wire EdTech Module (Guide, Leaderboard, 2P Split-Screen Battle) & Tutorial Academy
  if (window.StarWishTutorial) {
    window.StarWishTutorial.bindHelpers({ playSfx, showView });
  }
  if (window.StarWishEdTech) {
    window.StarWishEdTech.bindHelpers({
      playSfx,
      getPlayerName: () => CLASS_PROFILES[classIdx],
      getLangMode: () => document.getElementById("langSelect").value,
      showView,
      startBossBgm: () => { if (bgmEnabled && audioBooted) startBgm("boss"); }
    });
  }

  const reviewBtn = document.getElementById("bReviewGuideBtn");
  if (reviewBtn) {
    reviewBtn.addEventListener("click", () => {
      if (window.StarWishEdTech) {
        window.StarWishEdTech.openGuideForLevel(activeStory, activeLevelNum, null);
      }
    });
  }

  // Initialize 3D Floating Island World & Controls
  if (window.StarWish3DWorld) {
    window.StarWish3DWorld.init(document.getElementById("world3dCanvas"), lvl => {
      if (walkInProgress) return;
      if (!isLevelUnlocked(activeStory, lvl)) {
        showLockedLevelNotice(lvl);
        return;
      }
      const from = heroCurrentLevel[activeStory] || 1;
      if (from !== lvl) {
        document.getElementById("mapDialogue").textContent = isEnMode()
          ? `Walking across the 3D starlight bridge to Level ${lvl}: ${locLevelTitle(activeStory, lvl)}…`
          : `小王子正沿著 3D 星光橋走向 Level ${lvl}：${locLevelTitle(activeStory, lvl)}…`;
        walkInProgress = true;
        window.StarWish3DWorld.walkHero(from, lvl, () => {
          walkInProgress = false;
          heroCurrentLevel[activeStory] = lvl;
          launchLevel(lvl);
        });
      } else {
        launchLevel(lvl);
      }
    });

    document.getElementById("toggle3dBtn").addEventListener("click", () => { playSfx("step"); setWorldViewMode(true); });
    document.getElementById("toggle2dBtn").addEventListener("click", () => { playSfx("step"); setWorldViewMode(false); });
    document.getElementById("camZoomInBtn").addEventListener("click", () => window.StarWish3DWorld.zoom(-80));
    document.getElementById("camZoomOutBtn").addEventListener("click", () => window.StarWish3DWorld.zoom(80));
    document.getElementById("camOrbitBtn").addEventListener("click", () => window.StarWish3DWorld.toggleAutoOrbit());
    document.getElementById("camResetBtn").addEventListener("click", () => window.StarWish3DWorld.resetCamera());
  }

  // Boot!
  tickBg();
  applyLanguageToUi();
  showView("mapView");
  setWorldViewMode(true);
})();
