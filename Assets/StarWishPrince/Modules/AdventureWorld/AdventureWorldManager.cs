using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using StarWishPrince.Core;
using UnityEngine;

namespace StarWishPrince.AdventureWorld
{
    /// <summary>
    /// Manages the 5-island Star Wish Kingdom overworld progression, Star Coins,
    /// Relic Collection (星願寶物圖鑑), and atomic local save persistence.
    /// </summary>
    public sealed class AdventureWorldManager
    {
        private readonly string _saveFilePath;
        private readonly List<IslandDefinition> _islands;
        private AdventureSaveData _saveData;

        /// <summary>All 5 configured adventure islands.</summary>
        public IReadOnlyList<IslandDefinition> Islands => _islands.AsReadOnly();

        /// <summary>Current Star Coins balance.</summary>
        public int StarCoins => _saveData.starCoins;

        /// <summary>Total stars earned across all islands.</summary>
        public int TotalStars => _saveData.islandRecords.Sum(r => r.bestStars);

        /// <summary>Island where the Little Prince is currently standing.</summary>
        public AdventureIslandId CurrentIsland => _saveData.currentIsland;

        /// <summary>True once the Starry Crown has been reclaimed from the Shadow Cloud King.</summary>
        public bool IsStarryReunionComplete => HasRelic(RelicId.StarryCrown);

        /// <summary>Raised whenever stars, coins, or relics change.</summary>
        public event Action ProgressChanged;

        /// <summary>Raised when a new relic is unlocked for the first time.</summary>
        public event Action<RelicId> RelicUnlocked;

        /// <summary>
        /// Creates a new <see cref="AdventureWorldManager"/> with the default 5 Star Wish Kingdom islands.
        /// </summary>
        public AdventureWorldManager(string saveFilePath = null, IEnumerable<IslandDefinition> customIslands = null)
        {
            _saveFilePath = string.IsNullOrEmpty(saveFilePath)
                ? Path.Combine(Application.persistentDataPath, "starwish_adventure_v1.json")
                : saveFilePath;

            _islands = customIslands != null ? customIslands.ToList() : CreateDefaultIslands();
            _saveData = LoadFromDisk() ?? new AdventureSaveData();
            EnsureAllIslandRecordsExist();
        }

        /// <summary>
        /// Moves the Little Prince hero to <paramref name="islandId"/> on the overworld map.
        /// </summary>
        public IslandDefinition TravelToIsland(AdventureIslandId islandId)
        {
            _saveData.currentIsland = islandId;
            SaveToDisk();
            ProgressChanged?.Invoke();
            return GetIsland(islandId);
        }

        /// <summary>
        /// Records a completed mini-game result for <paramref name="islandId"/>, updating best stars,
        /// awarding Star Coins, and unlocking the island's relic on pass.
        /// </summary>
        public bool RecordIslandCompletion(AdventureIslandId islandId, MiniGameResult result)
        {
            if (result == null || !result.Passed)
            {
                return false;
            }

            IslandDefinition def = GetIsland(islandId);
            IslandProgressRecord record = GetOrCreateRecord(islandId);

            bool newlyUnlockedRelic = false;
            if (result.StarsEarned > record.bestStars)
            {
                record.bestStars = Math.Min(3, result.StarsEarned);
            }

            if (!record.relicUnlocked)
            {
                record.relicUnlocked = true;
                newlyUnlockedRelic = true;
            }

            _saveData.starCoins += def != null ? def.rewardCoins : 50;
            _saveData.currentIsland = islandId;
            SaveToDisk();

            if (newlyUnlockedRelic && def != null)
            {
                RelicUnlocked?.Invoke(def.rewardRelic);
            }

            ProgressChanged?.Invoke();
            return newlyUnlockedRelic;
        }

        /// <summary>Returns the best star rating (0-3) earned on <paramref name="islandId"/>.</summary>
        public int GetBestStars(AdventureIslandId islandId)
        {
            return GetOrCreateRecord(islandId).bestStars;
        }

        /// <summary>Returns true if <paramref name="relic"/> has been unlocked.</summary>
        public bool HasRelic(RelicId relic)
        {
            IslandDefinition def = _islands.Find(i => i.rewardRelic == relic);
            if (def == null) return false;
            return GetOrCreateRecord(def.islandId).relicUnlocked;
        }

        /// <summary>Returns the <see cref="IslandDefinition"/> for <paramref name="islandId"/>.</summary>
        public IslandDefinition GetIsland(AdventureIslandId islandId)
        {
            return _islands.Find(i => i.islandId == islandId);
        }

        /// <summary>Resets all adventure progress (for testing or new game).</summary>
        public void ResetProgress()
        {
            _saveData = new AdventureSaveData();
            EnsureAllIslandRecordsExist();
            SaveToDisk();
            ProgressChanged?.Invoke();
        }

        private IslandProgressRecord GetOrCreateRecord(AdventureIslandId islandId)
        {
            IslandProgressRecord rec = _saveData.islandRecords.Find(r => r.islandId == islandId);
            if (rec == null)
            {
                rec = new IslandProgressRecord { islandId = islandId };
                _saveData.islandRecords.Add(rec);
            }

            return rec;
        }

        private void EnsureAllIslandRecordsExist()
        {
            for (int i = 0; i < _islands.Count; i++)
            {
                GetOrCreateRecord(_islands[i].islandId);
            }
        }

        private void SaveToDisk()
        {
            string dir = Path.GetDirectoryName(_saveFilePath);
            if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
            {
                Directory.CreateDirectory(dir);
            }

            string json = JsonUtility.ToJson(_saveData, true);
            string tmp = _saveFilePath + ".tmp";
            File.WriteAllText(tmp, json, Encoding.UTF8);
            if (File.Exists(_saveFilePath)) File.Delete(_saveFilePath);
            File.Move(tmp, _saveFilePath);
        }

        private AdventureSaveData LoadFromDisk()
        {
            if (!File.Exists(_saveFilePath)) return null;
            try
            {
                string json = File.ReadAllText(_saveFilePath, Encoding.UTF8);
                return JsonUtility.FromJson<AdventureSaveData>(json);
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[AdventureWorld] Failed to load save data: {ex.Message}");
                return null;
            }
        }

        private static List<IslandDefinition> CreateDefaultIslands()
        {
            return new List<IslandDefinition>
            {
                new IslandDefinition
                {
                    islandId = AdventureIslandId.SilverMoonLake,
                    displayName = "1. 銀月湖畔",
                    subtitle = "部首拼字解謎",
                    miniGameId = "radical_matching",
                    rewardRelic = RelicId.ClearWaterDrop,
                    rewardCoins = 50,
                    isBossStage = false,
                    normalizedMapPosition = new Vector2(0.15f, 0.73f),
                    introDialogue = "抵達銀月湖畔！修補月光部首石碑，喚醒清澈水珠吧！"
                },
                new IslandDefinition
                {
                    islandId = AdventureIslandId.LanternStarBridge,
                    displayName = "2. 燈籠星橋",
                    subtitle = "流星詞語捕手 (動作)",
                    miniGameId = "starfall_word_catcher",
                    rewardRelic = RelicId.WisdomLantern,
                    rewardCoins = 60,
                    isBossStage = false,
                    normalizedMapPosition = new Vector2(0.33f, 0.32f),
                    introDialogue = "登上燈籠星橋！駕駛星願小船接住正確字詞流星！"
                },
                new IslandDefinition
                {
                    islandId = AdventureIslandId.AncientStarTower,
                    displayName = "3. 古老星塔",
                    subtitle = "魔法筆順封印",
                    miniGameId = "handwriting_stroke_order",
                    rewardRelic = RelicId.StarlightBrush,
                    rewardCoins = 60,
                    isBossStage = false,
                    normalizedMapPosition = new Vector2(0.52f, 0.65f),
                    introDialogue = "進入古老星塔！用魔法筆順畫出漢字，解開封印！"
                },
                new IslandDefinition
                {
                    islandId = AdventureIslandId.MistyWordForest,
                    displayName = "4. 迷霧字林",
                    subtitle = "點亮語文星燈",
                    miniGameId = "forest_lantern_riddles",
                    rewardRelic = RelicId.ForestLeafFlute,
                    rewardCoins = 60,
                    isBossStage = false,
                    normalizedMapPosition = new Vector2(0.70f, 0.30f),
                    introDialogue = "踏入迷霧字林！答對貓頭鷹長老的謎題，點亮星燈！"
                },
                new IslandDefinition
                {
                    islandId = AdventureIslandId.StarlightCastle,
                    displayName = "5. 星夜城堡",
                    subtitle = "烏雲大魔王決戰！",
                    miniGameId = "shadow_cloud_boss",
                    rewardRelic = RelicId.StarryCrown,
                    rewardCoins = 120,
                    isBossStage = true,
                    normalizedMapPosition = new Vector2(0.86f, 0.66f),
                    introDialogue = "烏雲大魔王就在星夜城堡！準備發射星願光束決戰！"
                }
            };
        }
    }
}
