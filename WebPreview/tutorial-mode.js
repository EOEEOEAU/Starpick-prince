// =========================================================================
// ZERO-KNOWLEDGE BEGINNER TUTORIAL MODE (DUOLINGO-STYLE 1-STEP-AT-A-TIME)
// Designed for absolute beginners who have NEVER written code before:
//  - Everyday real-life analogies (labeled boxes, Excel tables, magic recipes)
//  - 5 tiny, friendly lessons per language (C#, SQL, Python)
//  - Tiny 1-2 line code example + simple 2-choice warm-up check!
//  - Full Chinese (Cantonese), Full English, or Bilingual + Voice Read-Aloud
// =========================================================================

window.StarWishTutorial = (() => {
  const DONE_KEY = "starwish_zero_tut_v2";
  let tutStory = "csharp";
  let lessonIdx = 0; // 0..4
  let completed = JSON.parse(localStorage.getItem(DONE_KEY) || "{}");
  let helpers = { playSfx: () => {}, showView: () => {} };

  const LESSONS = {
    csharp: [
      {
        icon: "📦",
        titleZh: "第 1 課：什麼是「變數」？（就像貼了標籤的盒子！）",
        titleEn: "Lesson 1: What is a Variable? (A Labeled Box!)",
        storyZh: "想像你有兩個盒子：一個貼上「分數」，裡面放數字 10；另一個貼上「名字」，裡面放文字 \"Leo\"。在 C# 裡，數字盒子叫 int，文字盒子叫 string！",
        storyEn: "Imagine two boxes: one labeled 'score' holds the number 10, and one labeled 'name' holds the word \"Leo\". In C#, a number box is called int, and a text box is called string!",
        code: 'int score = 10;        // Number box\nstring name = "Leo";   // Text box',
        qZh: "如果我想放一個「整數 100」進盒子，應該用哪個？",
        qEn: "Which box holds the whole number 100?",
        opts: ["int", "string"],
        ans: "int",
        okZh: "太棒了！int 就是裝整數的盒子！",
        okEn: "Awesome! int is the box for whole numbers!"
      },
      {
        icon: "💬",
        titleZh: "第 2 課：讓電腦開口說話！",
        titleEn: "Lesson 2: Make the Computer Talk!",
        storyZh: "想讓電腦在螢幕印出一句話，只要呼叫 Console.WriteLine(...)，把你想說的話用雙引號包起來放進去就行！",
        storyEn: "To print a message on the screen, just call Console.WriteLine(...) and put your words inside double quotes!",
        code: 'Console.WriteLine("Hello World!");',
        qZh: "下面哪一行能讓電腦印出 \"Hi!\"？",
        qEn: "Which line prints \"Hi!\" on the screen?",
        opts: ['Console.WriteLine("Hi!");', 'int "Hi!";'],
        ans: 'Console.WriteLine("Hi!");',
        okZh: "答對了！你已經會讓 C# 電腦說話了！",
        okEn: "Correct! You just made C# speak!"
      },
      {
        icon: "🚦",
        titleZh: "第 3 課：做個簡單決定（if 如果）",
        titleEn: "Lesson 3: Make a Simple Choice (if)",
        storyZh: "就像過馬路看紅綠燈：「如果 (if) 是綠燈，就往前走」。程式裡只要寫 if (條件) 就能做決定！",
        storyEn: "Just like a traffic light: 'if the light is green, walk!' In code, we write if (condition) to make decisions!",
        code: 'if (coins >= 10)\n{\n    Console.WriteLine("You Win!");\n}',
        qZh: "要讓程式判斷「如果分數大於 50」，開頭要寫哪個字？",
        qEn: "Which word starts a decision ('if score > 50')?",
        opts: ["if", "string"],
        ans: "if",
        okZh: "聰明！if 就是「如果」的意思！",
        okEn: "Smart! 'if' checks a condition before running code!"
      },
      {
        icon: "🔁",
        titleZh: "第 4 課：不用打十次！用迴圈自動重複",
        titleEn: "Lesson 4: Repeat Automatically (foreach)",
        storyZh: "如果你有 3 個好朋友在清單裡，不用寫 3 次打招呼！用 foreach 可以幫你自動對每個人說一次哈囉！",
        storyEn: "If you have 3 friends in a list, don't write 'Hi' 3 times! Use foreach to greet every friend automatically!",
        code: 'foreach (string friend in friends)\n{\n    Console.WriteLine("Hi " + friend);\n}',
        qZh: "想對清單裡的每一個朋友重複打招呼，應該用哪個字？",
        qEn: "Which keyword repeats an action for every item in a list?",
        opts: ["foreach", "int"],
        ans: "foreach",
        okZh: "滿分！foreach 幫你省下好多重複打字的時間！",
        okEn: "Perfect! foreach visits every item one by one!"
      },
      {
        icon: "🚀",
        titleZh: "第 5 課：建立你的第一個小英雄 (new)",
        titleEn: "Lesson 5: Create Your First Hero (new)",
        storyZh: "在遊戲裡，要變出一個全新的英雄角色，只要說「new Hero()」，就像施魔法變出一個新玩具一樣簡單！",
        storyEn: "In a game, to bring a brand-new Hero character to life, just write new Hero()—like magic!",
        code: "Hero myHero = new Hero();",
        qZh: "要變出一個全新的 Hero 物件，空格要填哪個字？ Hero h = ___ Hero();",
        qEn: "Which word creates a brand-new Hero? Hero h = ___ Hero();",
        opts: ["new", "if"],
        ans: "new",
        okZh: "🎉 恭喜完成 C# 零基礎入門！你現在已經準備好去挑戰 3D 冒險 Level 1 了！",
        okEn: "🎉 Congrats! You finished C# Beginner Basics and are ready for Level 1!"
      }
    ],

    sql: [
      {
        icon: "📊",
        titleZh: "第 1 課：什麼是資料庫表格？",
        titleEn: "Lesson 1: What is a Database Table?",
        storyZh: "資料庫表格就像一張「Excel 成績表」：每一橫列 (Row) 是一位同學，每一直欄 (Column) 是他的名字或分數！",
        storyEn: "A database table is just like a spreadsheet: each row is one player, and each column holds a detail like Name or Score!",
        code: "+----------+-------+\n| Name     | Score |\n+----------+-------+\n| Leo      | 95    |\n| Mia      | 80    |\n+----------+-------+",
        qZh: "在資料庫表格裡，存放「每位玩家資料」的橫向一整排叫做？",
        qEn: "In a table, what holds one player's info horizontally?",
        opts: ["Row (資料列)", "Password"],
        ans: "Row (資料列)",
        okZh: "沒錯！每一列 (Row) 就是一筆完整的資料！",
        okEn: "Spot on! Each row is one record!"
      },
      {
        icon: "🔍",
        titleZh: "第 2 課：向表格要資料（SELECT ... FROM）",
        titleEn: "Lesson 2: Ask for Data (SELECT ... FROM)",
        storyZh: "SQL 就像說英文一樣自然！「請選出 (SELECT) 名字，從 (FROM) Players 表格裡」就是 SELECT Name FROM Players;",
        storyEn: "SQL reads like plain English! 'SELECT Name FROM Players;' literally means: show me the Name column from the Players table!",
        code: "SELECT Name FROM Players;",
        qZh: "想要從表格「選出」資料來看，開頭要寫哪個字？",
        qEn: "Which word asks SQL to pick columns to show?",
        opts: ["SELECT", "DELETE"],
        ans: "SELECT",
        okZh: "太簡單了吧！SELECT 就是「選出」的意思！",
        okEn: "Easy! SELECT picks the columns you want to see!"
      },
      {
        icon: "🎯",
        titleZh: "第 3 課：只看高分同學（WHERE 條件）",
        titleEn: "Lesson 3: Filter What You Want (WHERE)",
        storyZh: "如果表格有 100 人，你只想找分數超過 80 分的人，就在後面加上 WHERE Score > 80！",
        storyEn: "If a table has 100 players and you only want scores above 80, just add WHERE Score > 80!",
        code: "SELECT Name FROM Players\nWHERE Score > 80;",
        qZh: "要在 SQL 查詢中加上「篩選條件」，應該用哪個字？",
        qEn: "Which SQL word filters rows by a condition?",
        opts: ["WHERE", "PRINT"],
        ans: "WHERE",
        okZh: "答對了！WHERE 就像一個過濾網！",
        okEn: "Correct! WHERE acts like a filter!"
      },
      {
        icon: "🏆",
        titleZh: "第 4 課：排出第一名！（ORDER BY）",
        titleEn: "Lesson 4: Sort the Winners (ORDER BY)",
        storyZh: "想做排行榜？只要加上 ORDER BY Score DESC，分數最高的第一名就會自動排到最上面！",
        storyEn: "Want a leaderboard? Add ORDER BY Score DESC to put the highest score right at the top!",
        code: "SELECT Name, Score FROM Players\nORDER BY Score DESC;",
        qZh: "要把查詢結果「排序」，應該用哪個子句？",
        qEn: "Which clause sorts the query results?",
        opts: ["ORDER BY", "SELECT"],
        ans: "ORDER BY",
        okZh: "超棒！你已經會寫排行榜查詢了！",
        okEn: "Awesome! You just learned how leaderboards sort scores!"
      },
      {
        icon: "➕",
        titleZh: "第 5 課：加入一位新玩家（INSERT）",
        titleEn: "Lesson 5: Add a New Player (INSERT)",
        storyZh: "有新同學加入遊戲！只要寫 INSERT INTO Players ...，就能把新的一列資料存進表格裡！",
        storyEn: "A new friend joined the game! Use INSERT INTO Players to add a brand-new row to the table!",
        code: "INSERT INTO Players (Name, Score)\nVALUES ('Alex', 100);",
        qZh: "想「新增」一筆新資料到表格裡，要用哪個字？",
        qEn: "Which keyword adds a brand-new row into a table?",
        opts: ["INSERT", "WHERE"],
        ans: "INSERT",
        okZh: "🎉 恭喜完成 SQL 零基礎入門！快去 3D 世界挑戰 SQL Level 1 吧！",
        okEn: "🎉 Congrats! You mastered SQL Basics—go try SQL Level 1!"
      }
    ],

    python: [
      {
        icon: "🗣️",
        titleZh: "第 1 課：一行就讓 Python 說話！（print）",
        titleEn: "Lesson 1: Make Python Talk in One Line! (print)",
        storyZh: "Python 是世界上對新手最友善的語言！只要寫 print(\"Hello!\")，電腦馬上就會印出 Hello!，連分號都不用打！",
        storyEn: "Python is the friendliest language for beginners! Just write print(\"Hello!\")—no semicolons needed!",
        code: 'print("Hello Python!")',
        qZh: "在 Python 裡，哪個指令可以把文字印在螢幕上？",
        qEn: "Which Python command prints text on the screen?",
        opts: ["print", "SELECT"],
        ans: "print",
        okZh: "沒錯！print() 就是你的第一個 Python 魔法！",
        okEn: "Yes! print() is your very first Python spell!"
      },
      {
        icon: "🏷️",
        titleZh: "第 2 課：記住名字和數字（超簡單變數！）",
        titleEn: "Lesson 2: Remember Names & Numbers!",
        storyZh: "在 Python 裡連型別都不用寫！直接寫 age = 8 或 name = \"Mia\"，Python 會自己聰明地記住！",
        storyEn: "In Python you don't even need to type int or string! Just write age = 8 or name = \"Mia\"!",
        code: 'age = 8\nname = "Mia"\nprint(name)',
        qZh: "哪一行是正確的 Python 變數寫法？",
        qEn: "Which line is valid Python to store score = 50?",
        opts: ["score = 50", "SELECT score = 50;"],
        ans: "score = 50",
        okZh: "太棒了！Python 變數就是這麼簡潔！",
        okEn: "Awesome! Python variables are that clean!"
      },
      {
        icon: "☀️",
        titleZh: "第 3 課：做個小判斷（if 與縮排）",
        titleEn: "Lesson 3: Make a Simple Decision (if)",
        storyZh: "在 Python 裡寫 if 條件後要加冒號 :，下一行往右空 4 格（縮排），就像寫清單一樣整齊！",
        storyEn: "In Python, put a colon : after if, and indent the next line with spaces—neat and tidy!",
        code: 'if score >= 60:\n    print("Pass!")',
        qZh: "在 Python 寫 if score >= 60 後面要加上什麼符號？",
        qEn: "What symbol goes at the end of 'if score >= 60' in Python?",
        opts: [": (冒號 / Colon)", "; (分號)"],
        ans: ": (冒號 / Colon)",
        okZh: "答對了！冒號加上縮排就是 Python 的特色！",
        okEn: "Right! A colon plus indentation is Python's signature style!"
      },
      {
        icon: "🔢",
        titleZh: "第 4 課：自動數 1, 2, 3（for + range）",
        titleEn: "Lesson 4: Count Automatically (for + range)",
        storyZh: "想讓電腦重複做 3 次動作？只要寫 for i in range(3):，它就會自動跑 3 遍！",
        storyEn: "Want to repeat something 3 times? Just write for i in range(3): and Python runs it 3 times!",
        code: 'for i in range(3):\n    print("Star!")',
        qZh: "在 Python 裡，要重複執行 5 次，括號裡應該用哪個字？",
        qEn: "Which Python word creates a sequence to loop 5 times?",
        opts: ["range(5)", "foreach(5)"],
        ans: "range(5)",
        okZh: "滿分！for i in range(5): 超好用！",
        okEn: "Great! for i in range(5): is super handy!"
      },
      {
        icon: "🪄",
        titleZh: "第 5 課：把魔法包成小函式（def）",
        titleEn: "Lesson 5: Create a Reusable Spell (def)",
        storyZh: "用 def 幫一段程式碼取個名字（例如 def say_hi():），以後只要喊 say_hi() 就能隨時重複使用！",
        storyEn: "Use def to give a mini-program a name (like def say_hi():), so you can run it anytime by calling say_hi()!",
        code: 'def say_hi():\n    print("Hi Friend!")\n\nsay_hi()',
        qZh: "在 Python 中，用來「定義函式」的關鍵字是？",
        qEn: "Which keyword defines a function in Python?",
        opts: ["def", "new"],
        ans: "def",
        okZh: "🎉 恭喜完成 Python 零基礎入門！快去 3D 森林挑戰 Level 1 吧！",
        okEn: "🎉 Congrats! You finished Python Basics—go play Python Level 1!"
      }
    ]
  };

  function isEn() {
    const sel = document.getElementById("langSelect");
    return sel && sel.value === "en-US";
  }

  function langMode() {
    const sel = document.getElementById("langSelect");
    return sel ? sel.value : "zh-HK";
  }

  function speak(text, lang) {
    if (!("speechSynthesis" in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang || (isEn() ? "en-US" : "zh-HK");
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  }

  function getDoneCount(story) {
    let c = 0;
    for (let i = 0; i < 5; i++) {
      if (completed[`${story}-${i}`]) c++;
    }
    return c;
  }

  function render() {
    const en = isEn();
    const mode = langMode();
    const list = LESSONS[tutStory];
    const item = list[lessonIdx];

    document.getElementById("tutBackBtn").textContent = en ? "⬅️ Back to 3D World" : "⬅️ 返回 3D 世界";
    document.getElementById("tutHeaderBadge").textContent = en
      ? "🌱 Zero-to-Hero Beginner Tutorial"
      : "🌱 零基礎入門教學（完全唔識都學得識！）";
    document.getElementById("tutMasteryChip").textContent = en
      ? `Lesson ${lessonIdx + 1} / 5 (Done: ${getDoneCount(tutStory)}/5)`
      : `第 ${lessonIdx + 1} / 5 課（已完成 ${getDoneCount(tutStory)}/5）`;

    ["csharp", "sql", "python"].forEach(k => {
      document.getElementById(`tutStory-${k}`).classList.toggle("btn-gold", tutStory === k);
    });

    // Progress dots (1 to 5)
    const dotsWrap = document.getElementById("tutStepDots");
    dotsWrap.innerHTML = "";
    for (let i = 0; i < 5; i++) {
      const done = !!completed[`${tutStory}-${i}`];
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "guide-step-dot" + (i === lessonIdx ? " active" : "");
      dot.style.border = "none";
      dot.style.cursor = "pointer";
      dot.textContent = `${done ? "✅ " : ""}${en ? "Step" : "第"} ${i + 1}`;
      dot.addEventListener("click", () => { helpers.playSfx("step"); lessonIdx = i; render(); });
      dotsWrap.appendChild(dot);
    }

    // Visual Icon + Simple Title + Everyday Story Analogy
    document.getElementById("tutBigIcon").textContent = item.icon;
    document.getElementById("tutLessonTitle").textContent = en ? item.titleEn : item.titleZh;

    let bodyHtml = "";
    if (mode === "bilingual" || mode === "zh-HK") {
      bodyHtml += `<div style="margin-bottom:8px; font-size:1.02rem;">${item.storyZh}</div>`;
    }
    if (mode === "bilingual" || mode === "en-US") {
      bodyHtml += `<div style="font-size:1.02rem; color:#d8e8ff;">${item.storyEn}</div>`;
    }
    document.getElementById("tutConceptBody").innerHTML = bodyHtml;
    document.getElementById("tutExampleCode").textContent = item.code;

    // Simple 2-Choice Friendly Warm-Up
    document.getElementById("tutPracticeHeading").textContent = en
      ? "✨ Quick 1-Click Check (Pick 1 of 2!)"
      : "✨ 輕鬆小測驗（2 選 1，唔使驚！）";
    document.getElementById("tutPracticePrompt").textContent = en ? item.qEn : item.qZh;
    const fb = document.getElementById("tutPracticeFeedback");
    fb.className = "";
    fb.textContent = en ? "Tap the answer you think is right!" : "點一下你覺得啱嘅答案！";

    const optsWrap = document.getElementById("tutPracticeOptions");
    optsWrap.innerHTML = "";
    item.opts.forEach(opt => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "btn btn-gold";
      b.style.fontFamily = "Consolas, monospace";
      b.style.fontSize = "1.02rem";
      b.style.padding = "10px 22px";
      b.textContent = opt;
      b.addEventListener("click", () => {
        if (opt === item.ans) {
          helpers.playSfx("correct");
          completed[`${tutStory}-${lessonIdx}`] = true;
          localStorage.setItem(DONE_KEY, JSON.stringify(completed));
          fb.className = "feedback-ok";
          fb.textContent = en ? item.okEn : item.okZh;
          document.getElementById("tutMasteryChip").textContent = en
            ? `Lesson ${lessonIdx + 1} / 5 (Done: ${getDoneCount(tutStory)}/5)`
            : `第 ${lessonIdx + 1} / 5 課（已完成 ${getDoneCount(tutStory)}/5）`;
        } else {
          helpers.playSfx("wrong");
          fb.className = "feedback-err";
          fb.textContent = en
            ? "Almost! Try the other button — you've got this! 💪"
            : "差少少！試下撳另一個掣，你一定得！💪";
        }
      });
      optsWrap.appendChild(b);
    });

    // Prev / Next / Start Playing buttons
    document.getElementById("tutSpeakBtn").textContent = en ? "🔊 Read Aloud" : "🔊 語音朗讀";
    document.getElementById("tutPrevBtn").textContent = en ? "⬅️ Back" : "⬅️ 上一課";
    document.getElementById("tutPrevBtn").disabled = lessonIdx === 0;
    document.getElementById("tutNextBtn").classList.toggle("hidden", lessonIdx === 4);
    document.getElementById("tutNextBtn").textContent = en ? "Next Lesson ➡️" : "下一課 ➡️";
    document.getElementById("tutPlayNowBtn").classList.toggle("hidden", lessonIdx !== 4);
    document.getElementById("tutPlayNowBtn").textContent = en ? "🚀 Ready! Go Play Level 1!" : "🚀 學識晒！去玩 Level 1！";
  }

  function openTutorial(storyKey = "csharp") {
    tutStory = storyKey || "csharp";
    lessonIdx = 0;
    helpers.showView("tutorialView");
    render();
  }

  function init() {
    document.getElementById("tutorialModeBtn").addEventListener("click", () => {
      helpers.playSfx("switch");
      openTutorial(tutStory);
    });
    document.getElementById("tutBackBtn").addEventListener("click", () => helpers.showView("mapView"));
    document.getElementById("tutPlayNowBtn").addEventListener("click", () => {
      helpers.playSfx("fanfare");
      helpers.showView("mapView");
    });

    ["csharp", "sql", "python"].forEach(k => {
      document.getElementById(`tutStory-${k}`).addEventListener("click", () => {
        helpers.playSfx("step");
        tutStory = k;
        lessonIdx = 0;
        render();
      });
    });

    document.getElementById("tutPrevBtn").addEventListener("click", () => {
      if (lessonIdx > 0) { helpers.playSfx("step"); lessonIdx--; render(); }
    });
    document.getElementById("tutNextBtn").addEventListener("click", () => {
      if (lessonIdx < 4) { helpers.playSfx("step"); lessonIdx++; render(); }
    });

    document.getElementById("tutSpeakBtn").addEventListener("click", () => {
      const item = LESSONS[tutStory][lessonIdx];
      speak(isEn() ? item.storyEn : item.storyZh, isEn() ? "en-US" : "zh-HK");
    });

    const langSel = document.getElementById("langSelect");
    if (langSel) {
      langSel.addEventListener("change", () => {
        const btn = document.getElementById("tutorialModeBtn");
        if (btn) btn.textContent = isEn() ? "🎓 Tutorial Mode" : "🎓 教學模式";
        if (!document.getElementById("tutorialView").classList.contains("hidden")) render();
      });
    }
  }

  window.addEventListener("DOMContentLoaded", init);

  return {
    bindHelpers(h) { helpers = { ...helpers, ...h }; },
    openTutorial
  };
})();
