// =========================================================================
// EDTECH FEATURES:
// 1. Bilingual Step-by-Step Concept Instruction Mode (Cantonese + English)
// 2. Top 10 Leaderboard (Today / Weekly / Monthly)
// 3. Educator-Hosted 2-Player Split-Screen Battle Mode
// =========================================================================

window.StarWishEdTech = (() => {
  const STORIES = window.STARWISH_STORIES;
  const LB_KEY = "starwish_leaderboard_v1";

  let guideEnabled = true;
  let guideStep = 1;
  let guidePayload = null;
  let guideProceedCb = null;
  let currentLbPeriod = "today";

  // Helpers wired from adventure.js
  let helpers = {
    playSfx: () => {},
    speakLang: (text, lang) => {
      if (!("speechSynthesis" in window) || !text) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = lang || "zh-HK";
      u.rate = 0.94;
      window.speechSynthesis.speak(u);
    },
    getPlayerName: () => "Dev-01",
    getLangMode: () => "bilingual",
    showView: () => {},
    startBossBgm: () => {}
  };

  function bindHelpers(h) {
    helpers = { ...helpers, ...h };
  }

  // =======================================================================
  // 1. BILINGUAL STEP-BY-STEP CONCEPT INSTRUCTION GUIDE
  // =======================================================================
  function buildGuideSteps(storyKey, levelNum) {
    const story = STORIES[storyKey];
    const def = story.levels[levelNum];

    const CONCEPT_MAP = {
      csharp: {
        1: { yue: "喺 C# 入面，每個變數都要有清晰嘅型別（Type），例如 int 裝整數、string 裝文字、bool 裝真假值（true/false），建立新物件就用 new！", en: "In C#, every variable has a strict type: use int for whole numbers, string for text, bool for true/false, and new to create an object instance.", code: 'int score = 100;\nstring name = "StarPrince";\nbool isReady = true;\nHero hero = new Hero();' },
        2: { yue: "控制流程（Control Flow）決定程式點樣行：if 做條件判斷、foreach 逐個讀取清單元素、break 即刻跳出迴圈、return 回傳結果。", en: "Control flow guides execution: use if for branching, foreach to iterate collections safely, break to exit loops early, and return to send values back.", code: 'foreach (string star in stars)\n{\n    if (star == "Vega") break;\n}' },
        3: { yue: "方法（Method）將重複做嘅動作封裝起身；List<T> 可以動態加入資料，再用 Console.WriteLine 印出結果。", en: "Methods package reusable logic. List<T> stores dynamic collections, and Console.WriteLine prints output.", code: 'int Sum(int a, int b) { return a + b; }\nConsole.WriteLine(Sum(15, 25)); // 40' },
        4: { yue: "物件導向（OOP）三大法寶：private 保護內部資料、interface 訂立共通合約、override 覆寫父類方法實現多型。", en: "OOP essentials: private hides internal state, interface defines a shared contract, and override customizes virtual parent methods.", code: 'public interface IMiniGame { void Play(); }\nprivate int _hp = 100;' },
        5: { yue: "中魔王戰前準備：記得用 int.TryParse 安全轉數字、用 using 自動釋放資源，同埋用 $\"\" 做字串插值！", en: "Mid-Boss Prep: use int.TryParse for crash-free parsing, using for automatic Dispose(), and $\"\" for clean string interpolation.", code: 'if (int.TryParse(input, out int n))\n    Console.WriteLine($"Value: {n}");' },
        6: { yue: "泛型集合令程式又快又安全：Dictionary<K,V> 用 Key 即時查表，HashSet<T> 自動去重，record 宣告不可變資料模型。", en: "Generics boost speed and safety: Dictionary<K,V> gives O(1) lookup, HashSet<T> keeps items unique, and record creates concise immutable models.", code: 'var map = new Dictionary<string, int>();\nmap.TryGetValue("P1", out int val);' },
        7: { yue: "LINQ 幫你用優雅語法查詢資料：Where 篩選、Select 抽取欄位、FirstOrDefault 安全搵第一筆、Any 檢查有無符合。", en: "LINQ queries collections cleanly: Where filters, Select projects fields, FirstOrDefault safely finds an item, and Any checks existence.", code: 'var top = players.Where(p => p.Score >= 80)\n                 .Select(p => p.Name);' },
        8: { yue: "非同步編程（async / await）令遊戲同 App 載入資料時依然保持 60 FPS 流暢，唔會卡住畫面！", en: "Async/await lets your app wait for I/O or network calls without freezing the UI thread!", code: 'public async Task LoadAsync()\n{\n    await FetchStarsAsync();\n}' },
        9: { yue: "進階架構心法：Task.WhenAll 平行等待多個任務、StringBuilder 減少迴圈 GC 垃圾、依賴注入（DI）令程式容易測試。", en: "Architecture tips: Task.WhenAll awaits tasks in parallel, StringBuilder avoids loop allocations, and Dependency Injection decouples modules.", code: 'await Task.WhenAll(t1, t2, t3);\nvar sb = new StringBuilder();' },
        10: { yue: "最終決戰準備！記住 ?. 防 NullReferenceException、catch 內用 throw; 保留 StackTrace、OnDestroy 記得 -= 退訂事件！", en: "Final Boss Prep: use ?. to guard nulls, throw; to preserve stack traces, and -= in OnDestroy to prevent memory leaks!", code: 'string g = player?.Guild?.Name ?? "None";' }
      },
      sql: {
        1: { yue: "SQL 查詢最核心四個字：SELECT 揀欄位、FROM 揀資料表、WHERE 設篩選條件、ORDER BY 排次序，DISTINCT 可以去除重複！", en: "Core SQL querying: SELECT picks columns, FROM chooses the table, WHERE filters rows, ORDER BY sorts results, and DISTINCT removes duplicates.", code: 'SELECT DISTINCT Name, Score\nFROM Players\nWHERE Score >= 80\nORDER BY Score DESC;' },
        2: { yue: "DML 負責修改資料：INSERT INTO 新增資料、UPDATE ... SET 修改資料、DELETE FROM 刪除資料——記住加 WHERE！", en: "DML modifies data: INSERT INTO adds rows, UPDATE ... SET edits rows, and DELETE FROM removes rows—always include a WHERE clause!", code: "UPDATE Players\nSET Coins = Coins + 50\nWHERE Id = 1;" },
        3: { yue: "寫完整 SQL 腳本時要留意順序：SELECT → FROM → WHERE → GROUP BY；用 COUNT(*) 可以統計每組有幾多筆資料！", en: "SQL clause order matters: SELECT → FROM → WHERE → GROUP BY. COUNT(*) tallies rows per group.", code: "SELECT ClassId, COUNT(*)\nFROM Students\nGROUP BY ClassId;" },
        4: { yue: "GROUP BY 分組後要用 HAVING 篩選聚合值；判斷空值必須寫 IS NULL，主鍵用 PRIMARY KEY 保證唯一！", en: "Filter grouped aggregates with HAVING (not WHERE), check nulls using IS NULL, and enforce uniqueness with PRIMARY KEY.", code: "SELECT ClassId, COUNT(*)\nFROM Students\nGROUP BY ClassId\nHAVING COUNT(*) > 5;" },
        5: { yue: "中魔王戰前準備：建立 INDEX 加速搜尋、永遠唔好漏寫 DELETE 嘅 WHERE、減少唔必要嘅 SELECT *！", en: "Mid-Boss Prep: create an INDEX for fast lookups, never forget WHERE on DELETE, and select only needed columns instead of SELECT *.", code: "CREATE INDEX IX_Users_Email\nON Users(Email);" },
        6: { yue: "多表關聯（JOIN）：INNER JOIN 只留兩邊都配到嘅資料；LEFT JOIN 會保留左表全部資料，右表無配對顯示 NULL。", en: "Joining tables: INNER JOIN returns only matching rows; LEFT JOIN keeps every left-table row even if the right side is NULL.", code: "SELECT p.Name, g.Title\nFROM Players p\nLEFT JOIN Guilds g ON p.GuildId = g.Id;" },
        7: { yue: "進階條件工具：IN 比對多個值、BETWEEN 查範圍、COALESCE 幫 NULL 補預設值、EXISTS 檢查子查詢有無結果。", en: "Advanced clauses: IN matches lists, BETWEEN checks ranges, COALESCE replaces NULLs, and EXISTS tests subquery matches.", code: "SELECT COALESCE(Nickname, 'Star')\nFROM Players\nWHERE Score BETWEEN 80 AND 100;" },
        8: { yue: "交易（Transaction）確保轉帳或扣金幣全有或全無：BEGIN TRANSACTION 開啟、成功就 COMMIT、出錯就 ROLLBACK！", en: "Transactions enforce all-or-nothing ACID safety: start with BEGIN TRANSACTION, finalize with COMMIT, or undo with ROLLBACK.", code: "BEGIN TRANSACTION;\nUPDATE Players SET Coins = Coins - 10 WHERE Id = 1;\nCOMMIT;" },
        9: { yue: "進階 DBA 武器：ROW_NUMBER() OVER() 做分組排名、EXPLAIN 檢查查詢計畫有冇用 Index、VIEW 封裝常用查詢。", en: "Advanced DBA tools: ROW_NUMBER() OVER() ranks within groups, EXPLAIN reveals index usage, and VIEW saves reusable virtual tables.", code: "SELECT Name,\n  ROW_NUMBER() OVER(PARTITION BY ClassId ORDER BY Score DESC)\nFROM Students;" },
        10: { yue: "最終決戰準備！永遠用參數化查詢（@param）防 SQL Injection、遵守最小權限原則，同埋避免對索引欄位套用函數！", en: "Final Boss Prep: always use parameterized queries (@param) to block SQL Injection, follow Least Privilege, and keep WHERE predicates SARGable!", code: 'cmd.CommandText = "SELECT * FROM Users WHERE Name = @name";\ncmd.Parameters.Add("@name", SqlDbType.NVarChar).Value = input;' }
      },
      python: {
        1: { yue: "Python 語法簡潔自然：用 print() 輸出、def 定義函式、len() 計長度，空值寫成首字大寫嘅 None！", en: "Python is clean and readable: print() displays output, def defines functions, len() measures size, and None represents an empty value.", code: 'def greet(name):\n    print(f"Hi {name}!")\nwinner = None' },
        2: { yue: "Python 用縮排（Indentation）代表程式區塊：for ... in 巡覽元素、elif 接續條件、import 匯入模組、range(5) 產生 0 到 4！", en: "Python uses indentation for blocks: for...in loops over items, elif chains conditions, import loads modules, and range(5) yields 0–4.", code: "import math\nfor i in range(5):\n    print(i)" },
        3: { yue: "善用 f-string（f\"Score: {score}\"）組合文字，同埋內建函式 sum() 快速加總數字清單！", en: "Use f-strings for effortless string formatting and built-in sum() to total numeric lists.", code: 'nums = [10, 20, 30]\nprint(f"Total: {sum(nums)}")' },
        4: { yue: "Python 資料結構：[::-1] 反轉切片、dict.get(k, 預設值) 安全取值、tuple 不可變、with open() 自動關閉檔案！", en: "Core Python containers: [::-1] reverses slices, dict.get() avoids KeyError, tuples are immutable, and with open() auto-closes files.", code: 'pts = scores.get("Luna", 0)\nwith open("stars.txt") as f:\n    text = f.read()' },
        5: { yue: "中魔王戰前準備：記住 a, b = b, a 一行交換變數、set() 一行去除重複元素，同埋 dict.get() 防 KeyError！", en: "Mid-Boss Prep: swap variables in one line with a, b = b, a, deduplicate with set(), and guard lookups with dict.get().", code: "a, b = b, a\nunique_tags = list(set(tags))" },
        6: { yue: "寫出地道 Pythonic 程式碼：enumerate() 同時攞索引同值、zip() 配對兩個清單、lambda 寫簡短排序鍵、__init__ 初始化類別！", en: "Write Pythonic code: enumerate() gives index+value, zip() pairs lists, lambda creates inline keys, and __init__ initializes classes.", code: "for i, val in enumerate(stars):\n    print(i, val)" },
        7: { yue: "Python 強大標準庫：json 解析資料、pathlib.Path 跨平台處理路徑、yield 建立省記憶體產生器、try/except 捕捉錯誤！", en: "Python standard library: json parses data, pathlib.Path handles paths cleanly, yield builds lazy generators, and try/except catches errors.", code: "import json\nfrom pathlib import Path" },
        8: { yue: "資料科學實戰：用串列推導式 [s for s in scores if s > 80] 精簡篩選，並用 Pandas df[df['score'] >= 90] 過濾表格！", en: "Data Science essentials: filter lists concisely with list comprehensions and filter Pandas DataFrames with boolean masks!", code: "top = [s for s in scores if s > 80]\nhigh = df[df['score'] >= 90]" },
        9: { yue: "專業 Python 架構：@decorator 包裝函式、venv 隔離專案環境、asyncio 寫非同步協程、Generator 惰性省 RAM！", en: "Pro Python architecture: @decorators wrap functions, venv isolates dependencies, asyncio runs async I/O, and generators save RAM.", code: "python -m venv .venv\nimport asyncio" },
        10: { yue: "最終決戰準備！避開可變預設參數（def f(lst=[]):）、用 is None 檢查空值、用 set 做 O(1) 查詢、用 copy.deepcopy() 深拷貝！", en: "Final Boss Prep: avoid mutable default args (use None), check with is None, use set for O(1) lookups, and copy.deepcopy() for nested lists!", code: 'if __name__ == "__main__":\n    main()' }
      }
    };

    const info = (CONCEPT_MAP[storyKey] && CONCEPT_MAP[storyKey][levelNum]) || CONCEPT_MAP.csharp[1];
    const modeTips = {
      builder: { yue: "本關玩法：將正確嘅關鍵字積木拖入空格，或者直接點擊積木即可編譯！唔記得可以按「💡 提示」。", en: "How to Play: Drag or click the correct keyword tile into the code slot. Use 💡 Hint anytime if you get stuck!" },
      starfall: { yue: "本關玩法：用鍵盤左右箭咀（← →）、滑鼠或者觸控移動星願小船，接住寫著正確答案嘅流星！", en: "How to Play: Steer the star-boat using ← → arrow keys, mouse, or touch to catch falling stars with the right keyword!" },
      forge: { yue: "本關玩法：按正確語法順序點擊積木組裝腳本，再按「▶ 執行腳本 (Run)」睇即時輸出結果！小心避開危險語句！", en: "How to Play: Click code blocks in the right order to build the script, avoid dangerous distractors, and click ▶ Run!" },
      forest: { yue: "本關玩法：細心閱讀程式碼，揀出正確答案點亮全部 4 盞迷霧星燈即可過關！", en: "How to Play: Read each code snippet carefully and pick the right answer to light all 4 enchanted lanterns!" },
      boss: { yue: "本關玩法：魔王決戰！每次答對都會發射黃金編譯光束扣魔王血量，連對仲有暴擊加成！答錯會被反擊喔！", en: "How to Play: Boss Battle! Every right answer fires a Golden Beam at the Boss (with combo crits!), while mistakes cost Hero HP!" }
    };
    const tip = modeTips[def.mode] || modeTips.builder;

    const isEn = helpers.getLangMode() === "en-US";
    const enMeta = isEn && window.STARWISH_I18N && window.STARWISH_I18N.en.levelTitles[storyKey]
      ? window.STARWISH_I18N.en.levelTitles[storyKey][levelNum] : null;
    const displayTitle = enMeta ? enMeta.title : def.title;

    return {
      title: isEn
        ? `📖 Level ${levelNum} · ${displayTitle} — Step-by-Step Guide`
        : `📖 Level ${levelNum} · ${def.title} — 步驟概念教學`,
      steps: [
        { yue: info.yue, en: info.en, code: "" },
        { yue: "睇下呢段真實範例程式碼，留意關鍵字放喺咩位置同埋點樣運作：", en: "Study this live code example—notice where each keyword sits and how it works:", code: info.code },
        { yue: tip.yue, en: tip.en, code: "" }
      ]
    };
  }

  function renderGuideStep() {
    if (!guidePayload) return;
    const s = guidePayload.steps[guideStep - 1];
    const langMode = helpers.getLangMode();
    const isEn = langMode === "en-US";

    document.getElementById("guideTitle").textContent = guidePayload.title;
    document.getElementById("gDot1").textContent = isEn ? "Step 1 · Core Concept" : "Step 1 · 核心概念";
    document.getElementById("gDot2").textContent = isEn ? "Step 2 · Code Example" : "Step 2 · 程式範例";
    document.getElementById("gDot3").textContent = isEn ? "Step 3 · Level Tips" : "Step 3 · 闖關秘笈";
    document.getElementById("guidePrevBtn").textContent = isEn ? "⬅️ Previous" : "⬅️ 上一步";
    document.getElementById("guideNextBtn").textContent = isEn ? "Next ➡️" : "下一步 ➡️";
    document.getElementById("guideStartLevelBtn").textContent = isEn ? "🚀 Start Level!" : "🚀 開始挑戰關卡！";
    document.getElementById("guideSpeakCantoneseBtn").classList.toggle("hidden", isEn);
    document.getElementById("guideSpeakEnglishBtn").classList.toggle("hidden", langMode === "zh-HK");

    for (let i = 1; i <= 3; i++) {
      document.getElementById(`gDot${i}`).classList.toggle("active", i === guideStep);
    }

    let html = "";
    if (langMode === "bilingual" || langMode === "zh-HK") {
      html += `<div style="margin-bottom:8px;"><span class="lang-tag">粵語 Cantonese</span>${s.yue}</div>`;
    }
    if (langMode === "bilingual" || langMode === "en-US") {
      html += `<div><span class="lang-tag" style="background:rgba(107,200,255,0.22); color:var(--sky);">English</span>${s.en}</div>`;
    }
    document.getElementById("guideContentBox").innerHTML = html;

    const codeBox = document.getElementById("guideCodeBox");
    if (s.code) {
      codeBox.textContent = s.code;
      codeBox.classList.remove("hidden");
    } else {
      codeBox.classList.add("hidden");
    }

    document.getElementById("guidePrevBtn").disabled = guideStep === 1;
    document.getElementById("guideNextBtn").classList.toggle("hidden", guideStep === 3);
    document.getElementById("guideStartLevelBtn").classList.toggle("hidden", guideStep !== 3);
  }

  function openGuideForLevel(storyKey, levelNum, onProceed) {
    guidePayload = buildGuideSteps(storyKey, levelNum);
    guideStep = 1;
    guideProceedCb = onProceed;
    renderGuideStep();
    document.getElementById("guideModal").classList.remove("hidden");
  }

  document.getElementById("guidePrevBtn").addEventListener("click", () => {
    if (guideStep > 1) { guideStep--; helpers.playSfx("step"); renderGuideStep(); }
  });
  document.getElementById("guideNextBtn").addEventListener("click", () => {
    if (guideStep < 3) { guideStep++; helpers.playSfx("step"); renderGuideStep(); }
  });
  document.getElementById("guideCloseBtn").addEventListener("click", () => {
    document.getElementById("guideModal").classList.add("hidden");
  });
  document.getElementById("guideStartLevelBtn").addEventListener("click", () => {
    document.getElementById("guideModal").classList.add("hidden");
    helpers.playSfx("switch");
    if (typeof guideProceedCb === "function") guideProceedCb();
  });
  document.getElementById("guideSpeakCantoneseBtn").addEventListener("click", () => {
    if (guidePayload) helpers.speakLang(guidePayload.steps[guideStep - 1].yue, "zh-HK");
  });
  document.getElementById("guideSpeakEnglishBtn").addEventListener("click", () => {
    if (guidePayload) helpers.speakLang(guidePayload.steps[guideStep - 1].en, "en-US");
  });

  document.getElementById("guideToggleBtn").addEventListener("click", () => {
    guideEnabled = !guideEnabled;
    const isEn = helpers.getLangMode() === "en-US";
    document.getElementById("guideToggleBtn").textContent = guideEnabled
      ? (isEn ? "📖 Guide: ON" : "📖 教學：開")
      : (isEn ? "📖 Guide: OFF" : "📖 教學：關");
    helpers.playSfx("step");
  });

  // =======================================================================
  // 2. TOP 10 LEADERBOARD (TODAY / WEEKLY / MONTHLY)
  // =======================================================================
  function loadLeaderboardEntries() {
    let entries = JSON.parse(localStorage.getItem(LB_KEY) || "null");
    if (!entries) {
      const now = Date.now();
      const day = 86400000;
      entries = [
        { name: "LunaPy 🐍", story: "Python", score: 980, ts: now - 1000 * 60 * 15 },
        { name: "NovaSQL 🗄️", story: "SQL", score: 920, ts: now - 1000 * 60 * 40 },
        { name: "AlexCS 🔷", story: "C#", score: 870, ts: now - 1000 * 60 * 90 },
        { name: "Chloe 2A ⭐", story: "C#", score: 810, ts: now - 1000 * 60 * 120 },
        { name: "Jason 3B 🦊", story: "SQL", score: 760, ts: now - 2 * day },
        { name: "Mia 2B 🐰", story: "Python", score: 720, ts: now - 3 * day },
        { name: "Ethan 4A 🚀", story: "C#", score: 690, ts: now - 4 * day },
        { name: "Sophie 3A ✨", story: "SQL", score: 640, ts: now - 9 * day },
        { name: "Lucas 4B 💻", story: "Python", score: 610, ts: now - 14 * day },
        { name: "Hannah 5A 👑", story: "C#", score: 580, ts: now - 20 * day }
      ];
      localStorage.setItem(LB_KEY, JSON.stringify(entries));
    }
    return entries;
  }

  function recordScore(playerName, storyLabel, points) {
    if (!points || points <= 0) return;
    const entries = loadLeaderboardEntries();
    entries.push({ name: playerName || "Dev-01", story: storyLabel, score: points, ts: Date.now(), isLocalUser: true });
    localStorage.setItem(LB_KEY, JSON.stringify(entries));
  }

  function renderLeaderboard(period) {
    currentLbPeriod = period || currentLbPeriod;
    document.querySelectorAll(".lb-tab").forEach(t => t.classList.toggle("active", t.dataset.lb === currentLbPeriod));

    const now = Date.now();
    const cutoff = currentLbPeriod === "today" ? now - 86400000
      : (currentLbPeriod === "weekly" ? now - 7 * 86400000 : now - 30 * 86400000);

    const all = loadLeaderboardEntries().filter(e => e.ts >= cutoff);
    all.sort((a, b) => b.score - a.score);
    const top10 = all.slice(0, 10);

    const tbody = document.getElementById("lbTableBody");
    tbody.innerHTML = "";
    if (top10.length === 0) {
      tbody.innerHTML = '<tr><td colspan="4" style="text-align:center; color:var(--muted);">暫無紀錄，快去闖關上榜吧！</td></tr>';
      return;
    }

    const medals = ["🥇", "🥈", "🥉"];
    top10.forEach((row, idx) => {
      const tr = document.createElement("tr");
      if (row.isLocalUser) tr.className = "lb-row-me";
      tr.innerHTML = `
        <td>${medals[idx] || (idx + 1)}</td>
        <td>${escapeHtml(row.name)}</td>
        <td>${escapeHtml(row.story)}</td>
        <td style="color:var(--gold); font-weight:800;">${row.score} pts</td>
      `;
      tbody.appendChild(tr);
    });
  }

  document.getElementById("leaderboardBtn").addEventListener("click", () => {
    helpers.playSfx("step");
    renderLeaderboard("today");
    document.getElementById("leaderboardModal").classList.remove("hidden");
  });
  document.getElementById("lbCloseBtn").addEventListener("click", () => {
    document.getElementById("leaderboardModal").classList.add("hidden");
  });
  document.querySelectorAll(".lb-tab").forEach(btn => {
    btn.addEventListener("click", () => { helpers.playSfx("step"); renderLeaderboard(btn.dataset.lb); });
  });

  // =======================================================================
  // 3. EDUCATOR-HOSTED 2-PLAYER SPLIT-SCREEN BATTLE MODE
  // =======================================================================
  let mpActive = false;
  let mpPaused = false;
  let mpTimerId = null;
  let mpTimeLeft = 60;
  let mpPool = [];
  let mpStoryLabel = "C#";
  let p1 = { name: "星辰隊 (P1)", score: 0, streak: 0, idx: 0, opts: [] };
  let p2 = { name: "明月隊 (P2)", score: 0, streak: 0, idx: 0, opts: [] };

  function buildBattlePool(storyKey, levelNum) {
    const story = STORIES[storyKey];
    const def = story.levels[levelNum];
    const raw = [];
    if (def && def.questions) raw.push(...def.questions);
    // Pad from neighboring levels in the same story so a 60s match has plenty of questions!
    for (let l = 1; l <= 10; l++) {
      if (l === levelNum) continue;
      const d = story.levels[l];
      if (d && d.questions) raw.push(...d.questions);
    }
    const isEn = helpers.getLangMode() === "en-US";
    const enItems = (window.STARWISH_EN_CONTENT && window.STARWISH_EN_CONTENT.items) || {};
    return raw.map(q => {
      const ov = isEn && enItems[q.id] ? enItems[q.id] : null;
      return {
        prompt: ov && ov.prompt ? ov.prompt : q.prompt,
        code: q.code || ((q.before || "") + " ___ " + (q.after || "")),
        options: ov && ov.options ? ov.options : (q.options || []),
        answer: ov && ov.answer ? ov.answer : q.answer
      };
    });
  }

  function openMultiplayerHost() {
    stopMpTimer();
    mpActive = false;
    const isEn = helpers.getLangMode() === "en-US";
    document.getElementById("mpSetupPanel").classList.remove("hidden");
    document.getElementById("mpArenaPanel").classList.add("hidden");
    document.getElementById("mpStageBadge").textContent = isEn ? "Host Setup" : "教師設定中";
    helpers.showView("multiplayerView");
  }

  function stopMpTimer() {
    if (mpTimerId) { clearInterval(mpTimerId); mpTimerId = null; }
  }

  function startMpMatch() {
    const storyKey = document.getElementById("mpStorySelect").value;
    const levelNum = Number(document.getElementById("mpLevelSelect").value);
    mpStoryLabel = STORIES[storyKey].shortName;
    mpPool = buildBattlePool(storyKey, levelNum);

    p1 = { name: document.getElementById("mpP1Name").value.trim() || "Player 1", score: 0, streak: 0, idx: 0, opts: [] };
    p2 = { name: document.getElementById("mpP2Name").value.trim() || "Player 2", score: 0, streak: 0, idx: 0, opts: [] };

    mpActive = true;
    mpPaused = false;
    mpTimeLeft = 60;

    document.getElementById("mpSetupPanel").classList.add("hidden");
    document.getElementById("mpArenaPanel").classList.remove("hidden");
    document.getElementById("mpStageBadge").textContent = `${STORIES[storyKey].shortName} · Level ${levelNum}`;
    document.getElementById("p1HeaderName").textContent = `⭐ ${p1.name}`;
    document.getElementById("p2HeaderName").textContent = `🌙 ${p2.name}`;
    document.getElementById("mpPauseBtn").textContent = "⏸️ 暫停";

    helpers.playSfx("switch");
    helpers.startBossBgm();
    updateMpHud();
    renderPlayerPane(1);
    renderPlayerPane(2);

    stopMpTimer();
    mpTimerId = setInterval(() => {
      if (!mpActive || mpPaused) return;
      mpTimeLeft--;
      document.getElementById("mpTimerChip").textContent = `⏱️ 剩餘：${mpTimeLeft}s`;
      if (mpTimeLeft <= 0) finishMpMatch();
    }, 1000);
  }

  function updateMpHud() {
    const isEn = helpers.getLangMode() === "en-US";
    document.getElementById("p1ScoreChip").textContent = isEn ? `Score: ${p1.score} · 🔥${p1.streak}` : `分數：${p1.score} · 🔥${p1.streak}`;
    document.getElementById("p2ScoreChip").textContent = isEn ? `Score: ${p2.score} · 🔥${p2.streak}` : `分數：${p2.score} · 🔥${p2.streak}`;
    document.getElementById("mpRoundInfo").textContent = isEn
      ? `Progress: P1 Q${p1.idx + 1} | P2 Q${p2.idx + 1}`
      : `進度：P1 第 ${p1.idx + 1} 題 | P2 第 ${p2.idx + 1} 題`;
    document.getElementById("mpTimerChip").textContent = isEn ? `⏱️ Left: ${mpTimeLeft}s` : `⏱️ 剩餘：${mpTimeLeft}s`;

    const total = p1.score + p2.score;
    const p1Pct = total > 0 ? Math.max(12, Math.min(88, Math.round((p1.score / total) * 100))) : 50;
    document.getElementById("mpTugP1").style.width = `${p1Pct}%`;
    document.getElementById("mpTugP2").style.width = `${100 - p1Pct}%`;
  }

  function renderPlayerPane(playerNum) {
    const p = playerNum === 1 ? p1 : p2;
    const prefix = playerNum === 1 ? "p1" : "p2";
    const keys = playerNum === 1 ? ["1", "2", "3", "4"] : ["U", "I", "O", "P"];
    const q = mpPool[p.idx % mpPool.length];

    document.getElementById(`${prefix}Prompt`).textContent = q.prompt;
    document.getElementById(`${prefix}Code`).textContent = q.code;

    const opts = [...q.options].sort(() => Math.random() - 0.5);
    p.opts = opts;

    const container = document.getElementById(`${prefix}Options`);
    container.innerHTML = "";
    opts.forEach((opt, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pane-opt-btn";
      btn.innerHTML = `${escapeHtml(opt)}<span class="key-hint">[${keys[i] || ""}]</span>`;
      btn.addEventListener("click", () => handleMpAnswer(playerNum, i));
      container.appendChild(btn);
    });
  }

  function handleMpAnswer(playerNum, optIndex) {
    if (!mpActive || mpPaused) return;
    const p = playerNum === 1 ? p1 : p2;
    const prefix = playerNum === 1 ? "p1" : "p2";
    if (optIndex < 0 || optIndex >= p.opts.length) return;

    const q = mpPool[p.idx % mpPool.length];
    const chosen = p.opts[optIndex];
    const statusEl = document.getElementById(`${prefix}Status`);

    const isEn = helpers.getLangMode() === "en-US";
    if (chosen === q.answer) {
      p.streak++;
      const gain = 100 + Math.min(50, (p.streak - 1) * 15);
      p.score += gain;
      helpers.playSfx("correct");
      statusEl.innerHTML = isEn
        ? `<span class="feedback-ok">✅ Correct! +${gain} pts (Streak ${p.streak})</span>`
        : `<span class="feedback-ok">✅ 答對！+${gain} 分 (連擊 ${p.streak})</span>`;
    } else {
      p.streak = 0;
      p.score = Math.max(0, p.score - 20);
      helpers.playSfx("wrong");
      statusEl.innerHTML = isEn
        ? `<span class="feedback-err">❌ Oops! Answer: ${escapeHtml(q.answer)} (-20)</span>`
        : `<span class="feedback-err">❌ 錯咗！正確答案：${escapeHtml(q.answer)} (-20)</span>`;
    }

    p.idx++;
    updateMpHud();
    renderPlayerPane(playerNum);
  }

  function finishMpMatch() {
    stopMpTimer();
    mpActive = false;
    helpers.playSfx("fanfare");

    if (p1.score > 0) recordScore(p1.name, `${mpStoryLabel} (2P)`, p1.score);
    if (p2.score > 0) recordScore(p2.name, `${mpStoryLabel} (2P)`, p2.score);

    const winnerText = p1.score > p2.score
      ? `🏆 冠軍：${p1.name} (${p1.score} 分 vs ${p2.score} 分)！`
      : (p2.score > p1.score
        ? `🏆 冠軍：${p2.name} (${p2.score} 分 vs ${p1.score} 分)！`
        : `🤝 精彩平手！雙方同得 ${p1.score} 分！`);

    document.getElementById("victoryIcon").textContent = "⚔️🏆";
    document.getElementById("victoryTitle").textContent = "雙人分割對戰結束！(Match Complete)";
    document.getElementById("victoryBody").textContent = `${winnerText} 雙方成績已自動登錄至 Top 10 排行榜！`;
    document.getElementById("victoryStars").textContent = "⭐⭐⭐";
    document.getElementById("victoryModal").classList.remove("hidden");
  }

  // Simultaneous dual-keyboard controls for 2P split-screen!
  window.addEventListener("keydown", e => {
    if (!mpActive || mpPaused) return;
    const k = e.key.toLowerCase();
    if (k === "1") handleMpAnswer(1, 0);
    else if (k === "2") handleMpAnswer(1, 1);
    else if (k === "3") handleMpAnswer(1, 2);
    else if (k === "4") handleMpAnswer(1, 3);
    else if (k === "u") handleMpAnswer(2, 0);
    else if (k === "i") handleMpAnswer(2, 1);
    else if (k === "o") handleMpAnswer(2, 2);
    else if (k === "p") handleMpAnswer(2, 3);
  });

  document.getElementById("hostBattleBtn").addEventListener("click", openMultiplayerHost);
  document.getElementById("mpStartMatchBtn").addEventListener("click", startMpMatch);
  document.getElementById("mpPauseBtn").addEventListener("click", () => {
    if (!mpActive) return;
    mpPaused = !mpPaused;
    document.getElementById("mpPauseBtn").textContent = mpPaused ? "▶️ 繼續" : "⏸️ 暫停";
  });
  document.getElementById("mpEndNowBtn").addEventListener("click", finishMpMatch);
  document.getElementById("mpBackBtn").addEventListener("click", () => {
    stopMpTimer();
    mpActive = false;
    helpers.showView("mapView");
  });

  function escapeHtml(s) {
    return (s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  return {
    bindHelpers,
    isGuideEnabled: () => guideEnabled,
    openGuideForLevel,
    recordScore,
    openMultiplayerHost
  };
})();
