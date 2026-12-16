// =========================================================================
// 3 SEPARATE STORY CAMPAIGNS x 10 LEVELS EACH (30 PLAYABLE LEVELS!)
// Modes per level:
//   "builder"  (Lv.1, Lv.6)  -> Drag-and-Drop / Click Code Builder
//   "starfall" (Lv.2, Lv.7)  -> Real-Time Starfall Catcher Action
//   "forge"    (Lv.3, Lv.8)  -> Interactive Script Forge (Build & Run)
//   "forest"   (Lv.4, Lv.9)  -> 4-Lantern Riddle Forest
//   "boss"     (Lv.5, Lv.10) -> RPG Star Beam Boss Battle (Mid-Boss & Final Boss)
// =========================================================================

window.STARWISH_STORIES = {
  // =======================================================================
  // STORY 1: C# STARLIGHT COMPILER KINGDOM (LEVEL 1 - LEVEL 10)
  // =======================================================================
  csharp: {
    id: "csharp",
    name: "🔷 故事一：C# 星光編譯王國",
    shortName: "C# 冒險",
    bgm: "csharp",
    starRgb: "168, 230, 255",
    pathStroke: "rgba(107, 200, 255, 0.52)",
    subtitle: "通過 Level 1 至 Level 10，從變數基礎一路修煉到 LINQ、非同步與架構除錯！",
    intro: "序章：NullRef 冰霜魔王凍結了十座星光編譯塔！從 Level 1【變數水晶湖】出發，逐級突破 Level 5 中魔王與 Level 10 終極魔王吧！",
    levels: {
      1: {
        mode: "builder", icon: "🔷", title: "變數水晶湖", type: "型別與宣告", relic: "💧", relicName: "變數水晶", coins: 40,
        intro: "Level 1 變數水晶湖：填寫正確的 C# 基礎型別，讓星光程式順利編譯！",
        questions: [
          { id: "CS1-1", skill: "CS_TYPES", prompt: "宣告儲存整數分數的變數：", before: "", after: " score = 100;", options: ["int", "string", "bool", "char"], answer: "int", explanation: "int 儲存 32 位元整數。", audio: "宣告整數分數應該用哪個型別？" },
          { id: "CS1-2", skill: "CS_TYPES", prompt: "宣告儲存玩家名字的字串：", before: "", after: ' name = "Prince";', options: ["string", "int", "bool", "double"], answer: "string", explanation: "雙引號文字在 C# 中為 string。", audio: "雙引號文字是什麼型別？" },
          { id: "CS1-3", skill: "CS_TYPES", prompt: "宣告真假值開關：", before: "", after: " isReady = true;", options: ["bool", "int", "string", "float"], answer: "bool", explanation: "bool 只儲存 true 或 false。", audio: "儲存 true 或 false 用什麼型別？" },
          { id: "CS1-4", skill: "CS_TYPES", prompt: "建立新的 Hero 物件實例：", before: "Hero h = ", after: " Hero();", options: ["new", "class", "void", "null"], answer: "new", explanation: "new 配置記憶體並呼叫建構函式。", audio: "建立新物件要用哪個關鍵字？" }
        ]
      },
      2: {
        mode: "starfall", icon: "🌠", title: "迴圈流星橋", type: "控制流程捕手", relic: "⚡", relicName: "迴圈閃電", coins: 50, speed: 1.55,
        intro: "Level 2 迴圈流星橋：接住正確的 C# 條件與迴圈關鍵字流星！",
        questions: [
          { id: "CS2-1", skill: "CS_FLOW", prompt: "___ (string s in stars) { Log(s); }", options: ["foreach", "switch", "return"], answer: "foreach", audio: "巡覽清單每個元素用哪個關鍵字？" },
          { id: "CS2-2", skill: "CS_FLOW", prompt: "___ (hp <= 0) { GameOver(); }", options: ["if", "for", "new"], answer: "if", audio: "條件判斷用哪個關鍵字？" },
          { id: "CS2-3", skill: "CS_FLOW", prompt: "while (ok) { if (done) ___; }", options: ["break", "void", "class"], answer: "break", audio: "立刻跳出迴圈用哪個關鍵字？" },
          { id: "CS2-4", skill: "CS_FLOW", prompt: "int Add(int a, int b) { ___ a + b; }", options: ["return", "using", "catch"], answer: "return", audio: "回傳結果給呼叫者用哪個關鍵字？" }
        ]
      },
      3: {
        mode: "forge", icon: "⌨️", title: "方法鍛造塔", type: "組裝 C# 程式", relic: "⌨️", relicName: "星光鍵盤", coins: 60,
        intro: "Level 3 方法鍛造塔：組裝基礎 C# 方法與條件判斷並立即執行！",
        levels: [
          { id: "CS3-1", skill: "CS_METHOD", prompt: "組裝一個輸出星願訊息的 Console.WriteLine 語句：", tokens: ["Console.WriteLine(", '"Hello StarPrince!"', ");"], distractors: ["print("], expected: 'Console.WriteLine( "Hello StarPrince!" );', output: "Build OK\nConsole: Hello StarPrince!" },
          { id: "CS3-2", skill: "CS_METHOD", prompt: "組裝一個建立字串清單並加入元素的語句：", tokens: ["var list = new List<string>();", 'list.Add("Star");'], distractors: ["list.DeleteAll();"], expected: 'var list = new List<string>(); list.Add("Star");', output: "Build OK\nConsole: list.Count = 1 [\"Star\"]" },
          { id: "CS3-3", skill: "CS_METHOD", prompt: "組裝一個計算總和的 C# 方法：", tokens: ["int Sum(int a, int b)", "{", "return a + b;", "}"], distractors: ["void a + b;"], expected: "int Sum(int a, int b) { return a + b; }", output: "Build OK\nTest: Sum(15, 25) => 40" }
        ]
      },
      4: {
        mode: "forest", icon: "🌲", title: "物件導向林", type: "OOP 星燈謎題", relic: "🛡️", relicName: "封裝之盾", coins: 70,
        intro: "Level 4 物件導向林：解答封裝、繼承與介面謎題，點亮 4 盞星燈！",
        questions: [
          { id: "CS4-1", skill: "CS_OOP", prompt: "只允許類別內部存取欄位，應使用哪個存取修飾詞？", code: "___ int _secretHp = 100;", options: ["private", "public", "static", "async"], answer: "private", explanation: "private 隱藏內部實作細節，是封裝的核心。", audio: "只允許類別內部存取的修飾詞是什麼？" },
          { id: "CS4-2", skill: "CS_OOP", prompt: "定義所有迷你遊戲共同遵守的行為契約，應使用？", code: "public ___ IMiniGame { void Play(); }", options: ["interface", "enum", "const", "var"], answer: "interface", explanation: "interface 定義契約，讓不同模組低耦合協作。", audio: "定義行為契約應用 interface 還是 enum？" },
          { id: "CS4-3", skill: "CS_OOP", prompt: "子類別覆寫父類別的 virtual 方法時，需加上？", code: "public ___ void Attack() { ... }", options: ["override", "sealed", "struct", "out"], answer: "override", explanation: "override 搭配父類的 virtual 實現多型 (Polymorphism)。", audio: "子類別覆寫 virtual 方法要用哪個關鍵字？" },
          { id: "CS4-4", skill: "CS_OOP", prompt: "在屬性上唯讀初始化（僅能於建構或物件初始化設值），應用？", code: "public string Id { get; ___; }", options: ["init", "delete", "goto", "ref"], answer: "init", explanation: "init 存取子讓物件建立後保持不可變性，更安全！", audio: "讓屬性僅於初始化時設值的關鍵字是什麼？" }
        ]
      },
      5: {
        mode: "boss", isBoss: true, bossHp: 100, bossName: "Syntax 暗影騎士 (中魔王)", bossSprite: "⚔️👾",
        icon: "⚔️", title: "編譯前哨堡", type: "Lv.5 中魔王戰", relic: "🏅", relicName: "編譯勳章", coins: 90,
        intro: "Level 5 中魔王戰！擊敗 Syntax 暗影騎士，解鎖進階 C# 後半段世界！",
        questions: [
          { id: "CS5-1", skill: "CS_DEBUG", prompt: "⚔️ 騎士攻擊！安全解析字串為整數而不拋出例外，應用？", code: "if (int.___(input, out int n)) { Use(n); }", options: ["TryParse", "Parse", "Convert.ToInt32", "(int)input"], answer: "TryParse", explanation: "int.TryParse 失敗只回傳 false，不會讓程式崩潰！" },
          { id: "CS5-2", skill: "CS_OOP", prompt: "⚔️ 騎士鎖住檔案！離開區塊自動 Dispose 資源應使用？", code: "___ (var sr = new StreamReader(path)) { ... }", options: ["using", "lock", "fixed", "yield"], answer: "using", explanation: "using 確保離開作用域時自動呼叫 Dispose()。" },
          { id: "CS5-3", skill: "CS_TYPES", prompt: "⚔️ 騎士混淆了字串插值！C# 字串插值的前綴符號是？", code: 'string msg = ___"Score: {score}";', options: ["$", "@", "#", "&"], answer: "$", explanation: "$\"...\" 允許在字串內直接嵌入 {變數} 或運算式。" }
        ]
      },
      6: {
        mode: "builder", icon: "💎", title: "泛型寶石洞", type: "集合與泛型拼圖", relic: "💎", relicName: "泛型鑽石", coins: 80,
        intro: "Level 6 泛型寶石洞：掌握 Dictionary、HashSet 與泛型語法！",
        questions: [
          { id: "CS6-1", skill: "CS_GEN", prompt: "用鍵值對快速 O(1) 查詢玩家資料，應使用哪個集合？", before: "var map = new ", after: "<string, int>();", options: ["Dictionary", "Queue", "Stack", "Array"], answer: "Dictionary", explanation: "Dictionary<TKey, TValue> 提供近乎 O(1) 的鍵值查找。" },
          { id: "CS6-2", skill: "CS_GEN", prompt: "儲存不重複的題目 ID 集合，最適合使用？", before: "var ids = new ", after: "<string>();", options: ["HashSet", "List", "StringBuilder", "Tuple"], answer: "HashSet", explanation: "HashSet<T> 自動去重且 Contains() 為 O(1)。" },
          { id: "CS6-3", skill: "CS_GEN", prompt: "安全從 Dictionary 取值（避免 KeyNotFoundException）：", before: "if (map.", after: '("P1", out int val)) { ... }', options: ["TryGetValue", "GetOrCrash", "RemoveAt", "Clear"], answer: "TryGetValue", explanation: "TryGetValue 一次查表且不會因鍵不存在而拋出例外。" },
          { id: "CS6-4", skill: "CS_GEN", prompt: "C# 9+ 宣告不可變資料模型最簡潔的型別關鍵字是？", before: "public ", after: " PlayerDto(string Name, int Score);", options: ["record", "enum", "delegate", "event"], answer: "record", explanation: "record 自動產生值相等性比較與簡潔的不可變語法。" }
        ]
      },
      7: {
        mode: "starfall", icon: "☄️", title: "LINQ 流星峽", type: "高速 LINQ 捕手", relic: "🌟", relicName: "查詢流星", coins: 90, speed: 1.95,
        intro: "Level 7 LINQ 流星峽：流星加速了！精準接住正確的 LINQ 方法！",
        questions: [
          { id: "CS7-1", skill: "CS_LINQ", prompt: "players.___(p => p.Score >= 80)  // 篩選條件", options: ["Where", "Select", "Count"], answer: "Where", audio: "依條件過濾集合要用哪個 LINQ 方法？" },
          { id: "CS7-2", skill: "CS_LINQ", prompt: "players.___(p => p.Name)  // 轉換投影欄位", options: ["Select", "Where", "Any"], answer: "Select", audio: "轉換投影欄位要用哪個 LINQ 方法？" },
          { id: "CS7-3", skill: "CS_LINQ", prompt: "users.___(u => u.Id == 9)  // 找不到回傳 null", options: ["FirstOrDefault", "First", "Sum"], answer: "FirstOrDefault", audio: "找不到回傳預設值要用哪個方法？" },
          { id: "CS7-4", skill: "CS_LINQ", prompt: "items.___(x => x.IsPassed)  // 是否至少一筆符合", options: ["Any", "Take", "Skip"], answer: "Any", audio: "檢查是否至少有一筆符合條件用什麼？" }
        ]
      },
      8: {
        mode: "forge", icon: "🛠️", title: "非同步工坊", type: "LINQ & Async 鍛造", relic: "⚙️", relicName: "非同步齒輪", coins: 100,
        intro: "Level 8 非同步工坊：組裝進階 LINQ 管線與 async/await 程式碼！",
        levels: [
          { id: "CS8-1", skill: "CS_LINQ", prompt: "組裝 LINQ 查詢：篩選分數 >= 80 並轉成 List。", tokens: ["var top =", "players.Where(p => p.Score >= 80)", ".ToList();"], distractors: [".Clear();"], expected: "var top = players.Where(p => p.Score >= 80).ToList();", output: "Build OK\nOutput: top.Count = 2 [StarPrince, Luna]" },
          { id: "CS8-2", skill: "CS_ASYNC", prompt: "組裝非同步載入函式：使用 async / await 等待 API。", tokens: ["public async Task LoadAsync()", "{", "await FetchAsync();", "}"], distractors: ["Thread.Sleep(5000);"], expected: "public async Task LoadAsync() { await FetchAsync(); }", output: "Build OK\nUI Thread: 60 FPS Smooth (Non-blocking!)" },
          { id: "CS8-3", skill: "CS_LINQ", prompt: "組裝 LINQ：依分數降冪排序並取出前 3 名 (Take)。", tokens: ["var top3 =", "players.OrderByDescending(p => p.Score)", ".Take(3).ToList();"], distractors: [".Drop(3);"], expected: "var top3 = players.OrderByDescending(p => p.Score).Take(3).ToList();", output: "Build OK\nTop 3: [#1 StarPrince, #2 Luna, #3 Nova]" }
        ]
      },
      9: {
        mode: "forest", icon: "🌌", title: "架構師迷林", type: "效能與非同步謎題", relic: "🔮", relicName: "非同步寶珠", coins: 110,
        intro: "Level 9 架構師迷林：點亮最後 4 盞高級 C# 工程師星燈！",
        questions: [
          { id: "CS9-1", skill: "CS_ASYNC", prompt: "平行等待 3 個獨立 Task 全部完成，最有效率的方法是？", code: "await Task.___(t1, t2, t3);", options: ["WhenAll", "Delay", "FromResult", "Yield"], answer: "WhenAll", explanation: "Task.WhenAll 讓多個非同步任務同時進行，縮短總耗時！" },
          { id: "CS9-2", skill: "CS_PERF", prompt: "在迴圈中拼接 10,000 次字串避免大量 GC 垃圾，應使用？", code: "var sb = new ___();", options: ["StringBuilder", "string", "ArrayList", "object"], answer: "StringBuilder", explanation: "StringBuilder 原地擴充緩衝區，大幅降低 GC 壓力。" },
          { id: "CS9-3", skill: "CS_OOP", prompt: "透過建構函式傳入 IAnalytics 介面而非直接 new，此設計稱為？", code: "public Runner(IAnalytics analytics) { ... }", options: ["依賴注入 (DI)", "全域靜態變數", "硬編碼", "遞迴"], answer: "依賴注入 (DI)", explanation: "Dependency Injection 讓程式易於替換實作與撰寫單元測試！" },
          { id: "CS9-4", skill: "CS_ASYNC", prompt: "支援取消長時間執行的非同步操作，應傳入哪個參數？", code: "Task LoadAsync(___ ct);", options: ["CancellationToken", "StopFlag", "ThreadId", "Timer"], answer: "CancellationToken", explanation: "CancellationToken 是 .NET 標準的協作式取消機制。" }
        ]
      },
      10: {
        mode: "boss", isBoss: true, bossHp: 150, bossName: "NullRef 冰霜大魔王 (最終 Boss)", bossSprite: "❄️👑",
        icon: "👑", title: "冰霜編譯城堡", type: "Lv.10 最終魔王戰", relic: "👑", relicName: "C# 傳奇王冠", coins: 180,
        intro: "Level 10 最終決戰！擊敗 NullRef 冰霜大魔王，讓 C# 星光編譯王國重獲光明！",
        questions: [
          { id: "CS10-1", skill: "CS_DEBUG", prompt: "❄️ 終極咒語【NullReferenceException】！安全讀取巢狀屬性：", code: 'string g = player___Guild___Name ?? "無";', options: ["?. (空值條件運算子)", "!. (強制忽略)", "::", "->"], answer: "?. (空值條件運算子)", explanation: "?. 搭配 ?? 徹底消滅巢狀空值崩潰！" },
          { id: "CS10-2", skill: "CS_PERF", prompt: "❄️ 魔王發動【裝箱風暴】！為何 List<int> 比 ArrayList 快得多？", code: "List<int> nums = new List<int>();", options: ["泛型避免 Boxing/Unboxing 與型別安全", "List 不使用記憶體", "ArrayList 不能存數字", "List 只能存 10 筆"], answer: "泛型避免 Boxing/Unboxing 與型別安全", explanation: "泛型集合直接儲存值型別 int，免去裝箱配置與 GC 負擔！" },
          { id: "CS10-3", skill: "CS_ASYNC", prompt: "❄️ 魔王引發【Deadlock 死鎖】！為什麼應避免在 UI 執行緒寫 task.Result？", code: "// 不要寫 var x = LoadAsync().Result;", options: ["會阻塞同步內容造成死鎖，應改用 await", "Result 會刪除資料", "Result 無法編譯", "只能用在 int"], answer: "會阻塞同步內容造成死鎖，應改用 await", explanation: "async all the way 使用 await 才能避免 UI 死鎖與卡頓！" },
          { id: "CS10-4", skill: "CS_DEBUG", prompt: "❄️ 魔王攔截例外！在 catch 區塊想保留原始 StackTrace 重新拋出，應寫？", code: "catch (Exception ex) { Log(ex); ___; }", options: ["throw;", "throw ex;", "return;", "break;"], answer: "throw;", explanation: "單獨寫 throw; 會保留完整原始呼叫堆疊；throw ex; 會重置堆疊！" },
          { id: "CS10-5", skill: "CS_OOP", prompt: "❄️ 最後一擊！在 Unity 中用事件解耦模組通訊時，應在 OnDestroy 做什麼？", code: "private void OnDestroy() { runner.Completed ___ Handle; }", options: ["-= (取消訂閱防止記憶體洩漏)", "+= (再次訂閱)", "== null", "delete"], answer: "-= (取消訂閱防止記憶體洩漏)", explanation: "物件銷毀時務必 -= 退訂事件，避免已銷毀物件被持續引用導致 Memory Leak！" }
        ]
      }
    }
  },

  // =======================================================================
  // STORY 2: SQL GALAXY DATABASE LEGEND (LEVEL 1 - LEVEL 10)
  // =======================================================================
  sql: {
    id: "sql",
    name: "🗄️ 故事二：SQL 銀河資料庫傳說",
    shortName: "SQL 冒險",
    bgm: "sql",
    starRgb: "255, 224, 140",
    pathStroke: "rgba(255, 216, 107, 0.55)",
    subtitle: "通過 Level 1 至 Level 10，掌握 SELECT、DML、JOIN、視窗函數、交易與資安！",
    intro: "序章：SQL Injection 暗影王打亂了十座銀河資料星站！從 Level 1【SELECT 查詢港】出發，修復查詢、索引與交易保護吧！",
    levels: {
      1: {
        mode: "builder", icon: "🔍", title: "SELECT 查詢港", type: "SQL 基礎查詢", relic: "🔍", relicName: "查詢透鏡", coins: 40,
        intro: "Level 1 SELECT 查詢港：填寫正確的基礎 SQL 查詢關鍵字！",
        questions: [
          { id: "SQL1-1", skill: "SQL_SELECT", prompt: "從 Players 表讀取 Name 與 Score 欄位：", before: "", after: " Name, Score FROM Players;", options: ["SELECT", "DELETE", "DROP", "INSERT"], answer: "SELECT", explanation: "SELECT 指定要查詢的欄位。" },
          { id: "SQL1-2", skill: "SQL_SELECT", prompt: "篩選分數大於等於 80 的玩家：", before: "SELECT * FROM Players ", after: " Score >= 80;", options: ["WHERE", "INTO", "VALUES", "SET"], answer: "WHERE", explanation: "WHERE 用於篩選符合條件的資料列。" },
          { id: "SQL1-3", skill: "SQL_SELECT", prompt: "去除查詢結果中重複的城市：", before: "SELECT ", after: " City FROM Schools;", options: ["DISTINCT", "UNIQUE", "ONLY", "TOP"], answer: "DISTINCT", explanation: "SELECT DISTINCT 去除重複值。" },
          { id: "SQL1-4", skill: "SQL_SELECT", prompt: "依分數由高到低排序：", before: "SELECT Name FROM Players ", after: " Score DESC;", options: ["ORDER BY", "GROUP BY", "HAVING", "JOIN"], answer: "ORDER BY", explanation: "ORDER BY 搭配 DESC 由大到小排序。" }
        ]
      },
      2: {
        mode: "starfall", icon: "🌠", title: "DML 流星橋", type: "增刪改關鍵字捕手", relic: "🏮", relicName: "資料星燈", coins: 50, speed: 1.55,
        intro: "Level 2 DML 流星橋：接住 INSERT、UPDATE、DELETE 關鍵字流星！",
        questions: [
          { id: "SQL2-1", skill: "SQL_DML", prompt: "___ INTO Stars (Name, Power) VALUES ('Vega', 95);", options: ["INSERT", "SELECT", "ALTER"], answer: "INSERT" },
          { id: "SQL2-2", skill: "SQL_DML", prompt: "___ Players SET Coins = Coins + 50 WHERE Id = 1;", options: ["UPDATE", "CREATE", "DROP"], answer: "UPDATE" },
          { id: "SQL2-3", skill: "SQL_DML", prompt: "___ FROM TempLogs WHERE Year < 2025;", options: ["DELETE", "INSERT", "SELECT"], answer: "DELETE" },
          { id: "SQL2-4", skill: "SQL_DML", prompt: "UPDATE Players ___ Level = 5 WHERE Id = 7;", options: ["SET", "FROM", "INTO"], answer: "SET" }
        ]
      },
      3: {
        mode: "forge", icon: "📜", title: "SQL 腳本塔", type: "組裝並執行 SQL", relic: "📜", relicName: "查詢卷軸", coins: 60,
        intro: "Level 3 SQL 腳本塔：組裝真實 SQL 查詢並立即執行看結果！",
        levels: [
          { id: "SQL3-1", skill: "SQL_SCRIPT", prompt: "組裝 SQL：選出分數大於 90 的玩家名稱。", tokens: ["SELECT Name", "FROM Players", "WHERE Score > 90;"], distractors: ["DROP TABLE Players;"], expected: "SELECT Name FROM Players WHERE Score > 90;", output: "Query OK (2 rows)\n+------------+\n| Name       |\n+------------+\n| StarPrince |\n| LunaDBA    |\n+------------+" },
          { id: "SQL3-2", skill: "SQL_SCRIPT", prompt: "組裝 SQL：統計每個班級 (ClassId) 的學生人數。", tokens: ["SELECT ClassId, COUNT(*)", "FROM Students", "GROUP BY ClassId;"], distractors: ["DELETE FROM Students;"], expected: "SELECT ClassId, COUNT(*) FROM Students GROUP BY ClassId;", output: "Query OK (2 rows)\n+---------+----------+\n| ClassId | COUNT(*) |\n+---------+----------+\n| 2A      | 28       |\n| 2B      | 30       |\n+---------+----------+" },
          { id: "SQL3-3", skill: "SQL_SCRIPT", prompt: "組裝 SQL：查詢名字以 'S' 開頭的玩家 (LIKE)。", tokens: ["SELECT Name", "FROM Players", "WHERE Name LIKE 'S%';"], distractors: ["TRUNCATE Players;"], expected: "SELECT Name FROM Players WHERE Name LIKE 'S%';", output: "Query OK (1 row)\n+------------+\n| Name       |\n+------------+\n| StarPrince |\n+------------+" }
        ]
      },
      4: {
        mode: "forest", icon: "🌲", title: "聚合與鍵值林", type: "GROUP BY 與主鍵", relic: "🗝️", relicName: "主鍵之鑰", coins: 70,
        intro: "Level 4 聚合與鍵值林：點亮 4 盞聚合函數與資料表鍵值星燈！",
        questions: [
          { id: "SQL4-1", skill: "SQL_GROUP", prompt: "篩選 GROUP BY 之後的聚合結果 (COUNT(*) > 5)，應使用？", code: "SELECT ClassId, COUNT(*) FROM Students\nGROUP BY ClassId\n___ COUNT(*) > 5;", options: ["HAVING", "WHERE", "ORDER BY", "LIMIT"], answer: "HAVING", explanation: "HAVING 專用於篩選分組後的聚合結果。" },
          { id: "SQL4-2", skill: "SQL_DDL", prompt: "確保每筆資料的 Id 唯一且不可為 NULL，應設為？", code: "CREATE TABLE Players ( Id INT ___ );", options: ["PRIMARY KEY", "DEFAULT", "NULL", "CHECK"], answer: "PRIMARY KEY", explanation: "PRIMARY KEY 保證唯一性與非空。" },
          { id: "SQL4-3", skill: "SQL_SELECT", prompt: "在 SQL 中判斷欄位是否為空值，必須寫成？", code: "SELECT * FROM Players WHERE Email ___;", options: ["IS NULL", "== NULL", "= 'NULL'", "EMPTY"], answer: "IS NULL", explanation: "NULL 不能用 = 比較，必須使用 IS NULL 或 IS NOT NULL。" },
          { id: "SQL4-4", skill: "SQL_GROUP", prompt: "計算所有玩家的平均分數，應使用哪個聚合函數？", code: "SELECT ___(Score) FROM Players;", options: ["AVG", "MEAN", "MID", "PLUS"], answer: "AVG", explanation: "SQL 標準平均聚合函數為 AVG()。" }
        ]
      },
      5: {
        mode: "boss", isBoss: true, bossHp: 100, bossName: "慢查詢巨怪 (中魔王)", bossSprite: "🐌👾",
        icon: "⚔️", title: "索引前哨站", type: "Lv.5 中魔王戰", relic: "🏅", relicName: "優化勳章", coins: 90,
        intro: "Level 5 中魔王戰！擊敗慢查詢巨怪，解鎖 JOIN、子查詢與視窗函數！",
        questions: [
          { id: "SQL5-1", skill: "SQL_PERF", prompt: "🐌 巨怪讓搜尋變慢了！加速 WHERE Email = @e 應建立？", code: "CREATE ___ IX_Users_Email ON Users(Email);", options: ["INDEX", "VIEW", "TRIGGER", "BACKUP"], answer: "INDEX", explanation: "INDEX 透過 B-Tree 快速定位資料列，避免全表掃描！" },
          { id: "SQL5-2", skill: "SQL_DML", prompt: "🐌 巨怪拔掉了 WHERE！執行 DELETE FROM Orders; 會怎樣？", code: "DELETE FROM Orders;", options: ["刪除整張 Orders 表的所有資料列", "只刪第一筆", "自動報錯", "只刪重複列"], answer: "刪除整張 Orders 表的所有資料列", explanation: "忘記加 WHERE 會清空整張表，務必格外小心！" },
          { id: "SQL5-3", skill: "SQL_SELECT", prompt: "🐌 巨怪塞爆了頻寬！為何實務上避免濫用 SELECT * ？", code: "SELECT Id, Name FROM Players;", options: ["減少不必要 I/O 與網路傳輸並命中覆蓋索引", "SELECT * 不能配 WHERE", "SELECT * 會刪表", "語法無效"], answer: "減少不必要 I/O 與網路傳輸並命中覆蓋索引", explanation: "只查需要欄位效能更佳且更穩健！" }
        ]
      },
      6: {
        mode: "builder", icon: "🔗", title: "多表關聯灣", type: "JOIN 關聯拼圖", relic: "🔗", relicName: "關聯星鍊", coins: 80,
        intro: "Level 6 多表關聯灣：熟練 INNER JOIN、LEFT JOIN 與外鍵關聯！",
        questions: [
          { id: "SQL6-1", skill: "SQL_JOINS", prompt: "只回傳左右兩表都有配對成功的資料列：", before: "SELECT * FROM Players p ", after: " Guilds g ON p.GuildId = g.Id;", options: ["INNER JOIN", "LEFT JOIN", "CROSS JOIN", "UNION"], answer: "INNER JOIN", explanation: "INNER JOIN 只保留兩表交集配對成功的資料。" },
          { id: "SQL6-2", skill: "SQL_JOINS", prompt: "保留左表所有玩家，即使尚未加入公會也顯示：", before: "SELECT * FROM Players p ", after: " Guilds g ON p.GuildId = g.Id;", options: ["LEFT JOIN", "INNER JOIN", "RIGHT JOIN", "INTERSECT"], answer: "LEFT JOIN", explanation: "LEFT JOIN 保留左表全部資料，右表無配對為 NULL。" },
          { id: "SQL6-3", skill: "SQL_DDL", prompt: "約束 GuildId 必須對應到 Guilds(Id) 的鍵值稱為？", before: "GuildId INT ", after: " REFERENCES Guilds(Id)", options: ["FOREIGN KEY", "PRIMARY KEY", "INDEX", "TRIGGER"], answer: "FOREIGN KEY", explanation: "FOREIGN KEY 確保跨表參照完整性。" },
          { id: "SQL6-4", skill: "SQL_SELECT", prompt: "合併兩個結構相同的查詢結果並自動去除重複列：", before: "SELECT Name FROM ClassA ", after: " SELECT Name FROM ClassB;", options: ["UNION", "JOIN", "GROUP BY", "MERGE"], answer: "UNION", explanation: "UNION 合併並去重；UNION ALL 則保留重複且更快。" }
        ]
      },
      7: {
        mode: "starfall", icon: "☄️", title: "子查詢流星峽", type: "進階子句捕手", relic: "🌟", relicName: "星雲查詢鏡", coins: 90, speed: 1.95,
        intro: "Level 7 子查詢流星峽：高速接住 IN、EXISTS、COALESCE 與 CASE！",
        questions: [
          { id: "SQL7-1", skill: "SQL_ADV", prompt: "WHERE Grade ___ ('P1', 'P2', 'P3')", options: ["IN", "BETWEEN", "LIKE"], answer: "IN" },
          { id: "SQL7-2", skill: "SQL_ADV", prompt: "SELECT ___(Nickname, '小星星') FROM Players;", options: ["COALESCE", "COUNT", "SUM"], answer: "COALESCE" },
          { id: "SQL7-3", skill: "SQL_ADV", prompt: "WHERE Score ___ 80 AND 100", options: ["BETWEEN", "IN", "EXISTS"], answer: "BETWEEN" },
          { id: "SQL7-4", skill: "SQL_ADV", prompt: "WHERE ___ (SELECT 1 FROM Badges b WHERE b.Pid = p.Id)", options: ["EXISTS", "HAVING", "INTO"], answer: "EXISTS" }
        ]
      },
      8: {
        mode: "forge", icon: "🛠️", title: "交易鍛造塔", type: "JOIN & 交易腳本", relic: "⚙️", relicName: "ACID 齒輪", coins: 100,
        intro: "Level 8 交易鍛造塔：組裝 INNER JOIN、CTE 與安全交易腳本！",
        levels: [
          { id: "SQL8-1", skill: "SQL_JOINS", prompt: "組裝 INNER JOIN：查詢玩家名稱與所屬公會名稱。", tokens: ["SELECT p.Name, g.Title", "FROM Players p", "INNER JOIN Guilds g", "ON p.GuildId = g.Id;"], distractors: ["WHERE 1 = 0;"], expected: "SELECT p.Name, g.Title FROM Players p INNER JOIN Guilds g ON p.GuildId = g.Id;", output: "Query OK (2 rows)\n| StarPrince | Starlight Guild |\n| LunaDBA    | Galaxy Guardians|" },
          { id: "SQL8-2", skill: "SQL_TXN", prompt: "組裝安全交易：開啟交易、扣除金幣並提交 (COMMIT)。", tokens: ["BEGIN TRANSACTION;", "UPDATE Players SET Coins = Coins - 10 WHERE Id = 1;", "COMMIT;"], distractors: ["DROP DATABASE;"], expected: "BEGIN TRANSACTION; UPDATE Players SET Coins = Coins - 10 WHERE Id = 1; COMMIT;", output: "Transaction Committed (1 row affected, ACID safe!)" },
          { id: "SQL8-3", skill: "SQL_ADV", prompt: "組裝 CTE (WITH)：先篩選高分玩家再查詢。", tokens: ["WITH TopP AS (SELECT * FROM Players WHERE Score > 90)", "SELECT Name FROM TopP;"], distractors: ["DELETE TopP;"], expected: "WITH TopP AS (SELECT * FROM Players WHERE Score > 90) SELECT Name FROM TopP;", output: "Query OK (2 rows)\n| StarPrince | LunaDBA |" }
        ]
      },
      9: {
        mode: "forest", icon: "🌌", title: "視窗函數迷林", type: "CTE 與視窗函數", relic: "🍃", relicName: "索引葉笛", coins: 110,
        intro: "Level 9 視窗函數迷林：點亮進階 DBA 思維的 4 盞星燈！",
        questions: [
          { id: "SQL9-1", skill: "SQL_WIN", prompt: "幫每個班級內的學生依分數排名 (1, 2, 3...)，應使用哪個視窗函數？", code: "SELECT Name, ___() OVER(PARTITION BY ClassId ORDER BY Score DESC) AS Rnk\nFROM Students;", options: ["ROW_NUMBER", "COUNT_ALL", "MAX_ROW", "TOP_N"], answer: "ROW_NUMBER", explanation: "ROW_NUMBER() OVER(PARTITION BY ... ORDER BY ...) 是排行榜神器！" },
          { id: "SQL9-2", skill: "SQL_TXN", prompt: "交易中途發生錯誤時，哪個指令會還原所有未提交變更？", code: "BEGIN TRANSACTION;\n-- Error!\n___;", options: ["ROLLBACK", "COMMIT", "SAVE", "EXIT"], answer: "ROLLBACK", explanation: "ROLLBACK 確保資料不會停留在半完成的損毀狀態。" },
          { id: "SQL9-3", skill: "SQL_PERF", prompt: "想查看資料庫實際如何執行一條 SQL（有無走 Index），應加上？", code: "___ SELECT * FROM Players WHERE Email = 'a@b.com';", options: ["EXPLAIN", "SHOW", "PRINT", "DEBUG"], answer: "EXPLAIN", explanation: "EXPLAIN (或 Execution Plan) 能清楚揭露查詢是否發生全表掃描。" },
          { id: "SQL9-4", skill: "SQL_DDL", prompt: "建立一個可重複使用的虛擬查詢表格（不額外複製底層資料），應使用？", code: "CREATE ___ v_TopPlayers AS SELECT Name, Score FROM Players WHERE Score >= 90;", options: ["VIEW", "TABLE", "INDEX", "TRIGGER"], answer: "VIEW", explanation: "VIEW 可封裝複雜查詢並簡化權限管理。" }
        ]
      },
      10: {
        mode: "boss", isBoss: true, bossHp: 150, bossName: "SQL Injection 暗影大魔王 (最終 Boss)", bossSprite: "🕳️👑",
        icon: "👑", title: "暗影資料城堡", type: "Lv.10 最終魔王戰", relic: "👑", relicName: "DBA 銀河王冠", coins: 180,
        intro: "Level 10 最終決戰！全面防禦 SQL Injection 與交易災難，守護銀河資料庫！",
        questions: [
          { id: "SQL10-1", skill: "SQL_SEC", prompt: "🕳️ 魔王注入【' OR '1'='1】！哪種寫法能徹底防禦 SQL Injection？", code: 'cmd.CommandText = "SELECT * FROM Users WHERE Name = @name";\ncmd.Parameters.___("@name", SqlDbType.NVarChar).Value = input;', options: ["Add (參數化查詢)", "字串直接串接 (+ input)", "string.Format", "移除 WHERE"], answer: "Add (參數化查詢)", explanation: "參數化查詢把輸入當成純資料，徹底封鎖 SQL 注入！" },
          { id: "SQL10-2", skill: "SQL_TXN", prompt: "🕳️ 魔王切斷電源！ACID 中的 'A' (Atomicity) 代表什麼？", code: "-- 轉帳：扣款與入帳必須同時成功或同時失敗", options: ["原子性：全有或全無，不可只執行一半", "自動備份", "匿名存取", "非同步讀取"], answer: "原子性：全有或全無，不可只執行一半", explanation: "Atomicity 保證交易內操作要嘛全數成功，要嘛全數 Rollback。" },
          { id: "SQL10-3", skill: "SQL_PERF", prompt: "🕳️ 魔王寫了 WHERE YEAR(CreatedAt) = 2026 導致索引失效！如何改寫讓索引生效？", code: "WHERE CreatedAt >= '2026-01-01' AND CreatedAt < '2027-01-01'", options: ["避免對索引欄位套函數，改用範圍比較 (SARGable)", "刪掉所有索引", "改成 SELECT *", "加上 CROSS JOIN"], answer: "避免對索引欄位套函數，改用範圍比較 (SARGable)", explanation: "對欄位包函數會迫使全表掃描；改用範圍條件即可走 B-Tree 索引！" },
          { id: "SQL10-4", skill: "SQL_SEC", prompt: "🕳️ 魔王奪取了 App 帳號！為何應用程式連線資料庫不應使用 sa / root 最高權限？", code: "GRANT SELECT, INSERT, UPDATE ON AppDb.* TO 'app_user';", options: ["最小權限原則 (Least Privilege) 降低遭入侵時的破壞範圍", "root 無法執行 SELECT", "app_user 語法比較短", "資料庫不支援 root"], answer: "最小權限原則 (Least Privilege) 降低遭入侵時的破壞範圍", explanation: "最小權限原則能防止攻擊者輕易 DROP TABLE 或竊取其他資料庫！" },
          { id: "SQL10-5", skill: "SQL_DML", prompt: "🕳️ 最後一擊！TRUNCATE TABLE 與 DELETE FROM (無條件) 的主要差異是？", code: "TRUNCATE TABLE TempCache;", options: ["TRUNCATE 釋放資料頁極快且重設自增 ID，無法加 WHERE", "TRUNCATE 比較慢", "DELETE 會刪除資料表結構", "兩者完全相同"], answer: "TRUNCATE 釋放資料頁極快且重設自增 ID，無法加 WHERE", explanation: "TRUNCATE 為 DDL 級快速清空，無法加 WHERE；需要條件刪除時應用 DELETE。" }
        ]
      }
    }
  },

  // =======================================================================
  // STORY 3: PYTHON ENCHANTED FOREST ACADEMY (LEVEL 1 - LEVEL 10)
  // =======================================================================
  python: {
    id: "python",
    name: "🐍 故事三：Python 森林魔法學院",
    shortName: "Python 冒險",
    bgm: "python",
    starRgb: "130, 245, 185",
    pathStroke: "rgba(87, 230, 168, 0.55)",
    subtitle: "通過 Level 1 至 Level 10，從基礎語法、List/Dict 一路學到串列推導式、裝飾器與 AI 資料處理！",
    intro: "序章：IndentationError 迷霧魔女讓魔法學院的腳本全部縮排錯亂！從 Level 1【變數螢火池】開始，與星光巨蟒一起收復十座魔法站吧！",
    levels: {
      1: {
        mode: "builder", icon: "🐍", title: "變數螢火池", type: "Python 基礎語法", relic: "🧪", relicName: "螢火藥水", coins: 40,
        intro: "Level 1 變數螢火池：填寫最簡潔優雅的 Python 基礎關鍵字！",
        questions: [
          { id: "PY1-1", skill: "PY_BASICS", prompt: "在螢幕印出「Hello Python!」：", before: "", after: '("Hello Python!")', options: ["print", "echo", "Console.Write", "show"], answer: "print", explanation: "Python 使用內建的 print() 函式輸出內容。" },
          { id: "PY1-2", skill: "PY_BASICS", prompt: "宣告一個名為 greet 的 Python 函式：", before: "", after: " greet(name): return f'Hi {name}'", options: ["def", "function", "void", "func"], answer: "def", explanation: "Python 一律使用 def 定義函式。" },
          { id: "PY1-3", skill: "PY_BASICS", prompt: "取得清單 stars 的長度（元素個數）：", before: "count = ", after: "(stars)", options: ["len", "size", "length", "count"], answer: "len", explanation: "len() 可取得字串、清單、字典等容器的長度。" },
          { id: "PY1-4", skill: "PY_BASICS", prompt: "Python 中表示「空值 / 無」的保留字是？", before: "winner = ", after: "", options: ["None", "null", "nil", "void"], answer: "None", explanation: "Python 的空值是首字大寫的 None。" }
        ]
      },
      2: {
        mode: "starfall", icon: "🌠", title: "縮排流星橋", type: "流程控制捕手", relic: "🏮", relicName: "螢火星燈", coins: 50, speed: 1.55,
        intro: "Level 2 縮排流星橋：接住正確的 Python 條件與迴圈關鍵字！",
        questions: [
          { id: "PY2-1", skill: "PY_FLOW", prompt: "___ star in stars: print(star)", options: ["for", "foreach", "loop"], answer: "for" },
          { id: "PY2-2", skill: "PY_FLOW", prompt: "if score >= 90: ... ___ score >= 60: ...", options: ["elif", "elseif", "switch"], answer: "elif" },
          { id: "PY2-3", skill: "PY_FLOW", prompt: "___ math  # 匯入標準數學模組", options: ["import", "using", "include"], answer: "import" },
          { id: "PY2-4", skill: "PY_FLOW", prompt: "for i in ___(5): print(i)  # 0 到 4", options: ["range", "seq", "array"], answer: "range" }
        ]
      },
      3: {
        mode: "forge", icon: "⌨️", title: "魔法腳本塔", type: "組裝並執行 Python", relic: "⌨️", relicName: "翡翠魔杖", coins: 60,
        intro: "Level 3 魔法腳本塔：組裝 Python 函式、f-string 與清單操作並執行！",
        levels: [
          { id: "PY3-1", skill: "PY_SCRIPT", prompt: "組裝 Python 語句：用 f-string 印出小王子的分數。", tokens: ["score = 95;", 'print(f"Score: {score}")'], distractors: ["echo $score"], expected: 'score = 95; print(f"Score: {score}")', output: "Python 3.12 OK\nOutput: Score: 95" },
          { id: "PY3-2", skill: "PY_SCRIPT", prompt: "組裝 Python 函式：回傳數字的平方。", tokens: ["def square(x):", "return x * x"], distractors: ["void square(x)"], expected: "def square(x): return x * x", output: "Python 3.12 OK\nsquare(7) => 49" },
          { id: "PY3-3", skill: "PY_SCRIPT", prompt: "組裝 Python 迴圈：計算清單 [10, 20, 30] 的總和。", tokens: ["nums = [10, 20, 30];", "print(sum(nums))"], distractors: ["print(add_all(nums))"], expected: "nums = [10, 20, 30]; print(sum(nums))", output: "Python 3.12 OK\nOutput: 60" }
        ]
      },
      4: {
        mode: "forest", icon: "🌲", title: "字典與切片林", type: "List/Dict 謎題", relic: "🍃", relicName: "切片葉笛", coins: 70,
        intro: "Level 4 字典與切片林：掌握切片、Dict 與 Tuple，點亮 4 盞星燈！",
        questions: [
          { id: "PY4-1", skill: "PY_DATA", prompt: "用 Python 切片反轉字串 'STAR' 成 'RATS'，應寫成？", code: 'rev = "STAR"[___]', options: ["::-1", "-1:0", "reverse()", "0:-1"], answer: "::-1", explanation: "步長為 -1 的切片 [::-1] 是 Python 經典反轉技巧！" },
          { id: "PY4-2", skill: "PY_DATA", prompt: "安全從 dict 讀取鍵值，若不存在回傳預設值 0，應用？", code: 'pts = scores.___("Luna", 0)', options: ["get", "fetch", "find", "pop_all"], answer: "get", explanation: "dict.get(key, default) 不會拋出 KeyError！" },
          { id: "PY4-3", skill: "PY_DATA", prompt: "哪一種 Python 容器是「不可變 (Immutable)」的有序序列？", code: "coords = (15, 73)", options: ["tuple", "list", "dict", "set"], answer: "tuple", explanation: "tuple 用小括號 () 建立，建立後無法修改元素。" },
          { id: "PY4-4", skill: "PY_DATA", prompt: "讀取檔案並確保離開區塊後自動關閉，應使用？", code: '___ open("stars.txt", "r") as f:\n    data = f.read()', options: ["with", "using", "try", "auto"], answer: "with", explanation: "with 上下文管理器會自動關閉檔案句柄，避免資源洩漏！" }
        ]
      },
      5: {
        mode: "boss", isBoss: true, bossHp: 100, bossName: "KeyError 樹妖 (中魔王)", bossSprite: "🌿👾",
        icon: "⚔️", title: "森林前哨站", type: "Lv.5 中魔王戰", relic: "🏅", relicName: "翡翠勳章", coins: 90,
        intro: "Level 5 中魔王戰！擊退 KeyError 樹妖，解鎖 Pythonic 進階魔法！",
        questions: [
          { id: "PY5-1", skill: "PY_DATA", prompt: "🌿 樹妖丟出【KeyError】！安全取值並給預設值 'Guest'：", code: 'name = user.___("name", "Guest")', options: ["get", "index", "at", "read"], answer: "get", explanation: "dict.get() 在鍵不存在時安全回傳預設值！" },
          { id: "PY5-2", skill: "PY_BASICS", prompt: "🌿 樹妖偷換了變數！Python 單行交換 a 與 b 的優雅寫法是？", code: "a, b = ___", options: ["b, a", "swap(a, b)", "a + b", "None"], answer: "b, a", explanation: "Tuple unpacking 讓 a, b = b, a 一行完成交換！" },
          { id: "PY5-3", skill: "PY_DATA", prompt: "🌿 樹妖複製出重複元素！一行去除清單重複值應轉成？", code: "unique_tags = list(___(tags))", options: ["set", "int", "str", "range"], answer: "set", explanation: "set 集合會自動去除所有重複元素！" }
        ]
      },
      6: {
        mode: "builder", icon: "✨", title: "推導式秘境", type: "Pythonic 語法拼圖", relic: "💎", relicName: "語法寶石", coins: 80,
        intro: "Level 6 推導式秘境：學會 List Comprehension、lambda 與 enumerate！",
        questions: [
          { id: "PY6-1", skill: "PY_ADV", prompt: "同時取得清單的索引 (i) 與元素 (val)，應使用？", before: "for i, val in ", after: "(stars): print(i, val)", options: ["enumerate", "range", "zip", "len"], answer: "enumerate", explanation: "enumerate() 同時產出索引與元素，比手動維護 i 更 Pythonic！" },
          { id: "PY6-2", skill: "PY_ADV", prompt: "同時配對巡覽兩個清單 names 與 scores：", before: "for n, s in ", after: "(names, scores): ...", options: ["zip", "merge", "join", "concat"], answer: "zip", explanation: "zip() 可將多個可迭代物件逐一配對成 tuple。" },
          { id: "PY6-3", skill: "PY_ADV", prompt: "建立簡短匿名函式用來依分數排序：", before: "players.sort(key=", after: " p: p['score'])", options: ["lambda", "def", "func", "arrow"], answer: "lambda", explanation: "lambda 適合撰寫簡潔的單行匿名函式。" },
          { id: "PY6-4", skill: "PY_OOP", prompt: "Python 類別的建構函式（初始化方法）名稱為？", before: "class Hero:\n    def ", after: "(self, name): self.name = name", options: ["__init__", "__new__", "constructor", "Hero"], answer: "__init__", explanation: "__init__ 在物件建立後自動執行以初始化屬性。" }
        ]
      },
      7: {
        mode: "starfall", icon: "☄️", title: "標準庫流星峽", type: "模組關鍵字捕手", relic: "🌟", relicName: "星光模組", coins: 90, speed: 1.95,
        intro: "Level 7 標準庫流星峽：接住 json、pathlib、yield 與 try/except！",
        questions: [
          { id: "PY7-1", skill: "PY_STD", prompt: "import ___  # 解析與輸出 JSON 資料", options: ["json", "sql", "html"], answer: "json" },
          { id: "PY7-2", skill: "PY_ADV", prompt: "def gen(): ___ 1  # 惰性產生器 (Generator)", options: ["yield", "return", "pass"], answer: "yield" },
          { id: "PY7-3", skill: "PY_ERR", prompt: "try: run() ___ ValueError: handle()", options: ["except", "catch", "error"], answer: "except" },
          { id: "PY7-4", skill: "PY_STD", prompt: "from pathlib import ___  # 現代跨平台路徑處理", options: ["Path", "File", "Dir"], answer: "Path" }
        ]
      },
      8: {
        mode: "forge", icon: "🛠️", title: "資料科學工坊", type: "Comprehension & Pandas", relic: "⚙️", relicName: "數據齒輪", coins: 100,
        intro: "Level 8 資料科學工坊：組裝串列推導式、JSON 解析與 Pandas 篩選！",
        levels: [
          { id: "PY8-1", skill: "PY_ADV", prompt: "組裝 List Comprehension：篩選出大於 80 的分數。", tokens: ["top =", "[s for s in scores", "if s > 80]"], distractors: ["delete s"], expected: "top = [s for s in scores if s > 80]", output: "Python 3.12 OK\ntop => [95, 88, 92]" },
          { id: "PY8-2", skill: "PY_STD", prompt: "組裝 JSON 解析語句：把 JSON 字串轉成 Python dict。", tokens: ["import json;", "data =", "json.loads(raw_text)"], distractors: ["json.delete(raw_text)"], expected: "import json; data = json.loads(raw_text)", output: "Python 3.12 OK\ndata => {'hero': 'StarPrince', 'stars': 10}" },
          { id: "PY8-3", skill: "PY_DATA", prompt: "組裝 Pandas DataFrame 篩選：選出分數 >= 90 的列。", tokens: ["high =", "df[df['score'] >= 90]"], distractors: ["df.drop_all()"], expected: "high = df[df['score'] >= 90]", output: "Pandas OK (2 rows)\n  name        score\n0 StarPrince     95\n1 LunaPy         92" }
        ]
      },
      9: {
        mode: "forest", icon: "🌌", title: "魔法架構迷林", type: "裝飾器與非同步", relic: "🔮", relicName: "星蟒寶珠", coins: 110,
        intro: "Level 9 魔法架構迷林：點亮進階 Python 工程師的 4 盞星燈！",
        questions: [
          { id: "PY9-1", skill: "PY_ADV", prompt: "在不修改原函式程式碼下增加計時或日誌功能，Python 常用語法是？", code: "___timer\ndef solve(): ...", options: ["@ (Decorator 裝飾器)", "# (註解)", "$", "::"], answer: "@ (Decorator 裝飾器)", explanation: "@decorator 能優雅地包裝函式，廣泛用於快取、權限與日誌！" },
          { id: "PY9-2", skill: "PY_ADV", prompt: "為何產生器 (yield) 處理百萬行日誌比 list 更省記憶體？", code: "def read_lines(p):\n    for line in open(p): yield line", options: ["一次只產出一筆資料 (Lazy Evaluation)", "它會壓縮硬碟", "它跳過偶數行", "它不支援字串"], answer: "一次只產出一筆資料 (Lazy Evaluation)", explanation: "Generator 惰性求值不需把整個清單一次載入 RAM！" },
          { id: "PY9-3", skill: "PY_ENV", prompt: "為每個 Python 專案隔離獨立套件版本，避免依賴衝突，應建立？", code: "python -m ___ .venv", options: ["venv (虛擬環境)", "global", "sys", "root"], answer: "venv (虛擬環境)", explanation: "venv 隔離專案相依套件，是專業 Python 開發必備習慣！" },
          { id: "PY9-4", skill: "PY_ASYNC", prompt: "Python 標準庫中執行 async / await 協程事件迴圈的模組是？", code: "import ___\nasyncio.run(main())", options: ["asyncio", "threading_only", "sync", "loopio"], answer: "asyncio", explanation: "asyncio 讓 Python 高效處理大量並發 I/O 與網路請求！" }
        ]
      },
      10: {
        mode: "boss", isBoss: true, bossHp: 150, bossName: "IndentationError 迷霧魔女 (最終 Boss)", bossSprite: "🧙‍♀️🐍",
        icon: "👑", title: "迷霧魔法尖塔", type: "Lv.10 最終魔王戰", relic: "👑", relicName: "Python 宗師王冠", coins: 180,
        intro: "Level 10 最終決戰！識破 Python 經典陷阱與效能難題，擊退迷霧魔女！",
        questions: [
          { id: "PY10-1", skill: "PY_DEBUG", prompt: "🧙‍♀️ 魔女設下【可變預設參數陷阱】！為何 def add(x, lst=[]): 很危險？", code: "def add(x, lst=None):\n    if lst is None: lst = []", options: ["預設 list 只會建立一次並在多次呼叫間共用", "list 不能當參數", "會觸發語法錯誤", "預設參數只能是 int"], answer: "預設 list 只會建立一次並在多次呼叫間共用", explanation: "Python 預設參數在函式定義時求值，應改用 None 再於函式內建立 []！" },
          { id: "PY10-2", skill: "PY_DEBUG", prompt: "🧙‍♀️ 魔女混淆了 == 與 is！檢查變數是否為 None 的標準 PEP 8 寫法是？", code: "if result ___ None:", options: ["is", "==", "===", "equals"], answer: "is", explanation: "None 是單例物件，PEP 8 規範一律用 is None / is not None！" },
          { id: "PY10-3", skill: "PY_PERF", prompt: "🧙‍♀️ 魔女用 list 做 10 萬次成員檢查 (x in data) 拖慢速度！換成哪種容器可變 O(1)？", code: "fast_lookup = ___(data)", options: ["set", "tuple", "str", "list"], answer: "set", explanation: "set 底層為 Hash Table，in 查詢平均 O(1)，比 list 的 O(n) 快上千倍！" },
          { id: "PY10-4", skill: "PY_DATA", prompt: "🧙‍♀️ 魔女修改了淺拷貝的巢狀清單！需要完全獨立複製巢狀結構時應用？", code: "import copy\ncloned = copy.___(nested_data)", options: ["deepcopy", "copy", "slice", "assign"], answer: "deepcopy", explanation: "copy.deepcopy() 會遞迴複製所有內層物件，避免意外互相干擾！" },
          { id: "PY10-5", skill: "PY_ADV", prompt: "🧙‍♀️ 最後一擊！在模組被「直接執行」而非被 import 時才執行的標準寫法是？", code: 'if ___ == "__main__":\n    main()', options: ["__name__", "__file__", "__init__", "__main__"], answer: "__name__", explanation: "if __name__ == '__main__': 讓檔案既可當獨立腳本執行，也能安全被其他模組 import！" }
        ]
      }
    }
  }
};
