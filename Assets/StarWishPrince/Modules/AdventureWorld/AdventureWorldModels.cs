using System;
using System.Collections.Generic;
using UnityEngine;

namespace StarWishPrince.AdventureWorld
{
    /// <summary>
    /// The 5 adventure islands across the Star Wish Kingdom (星願王國).
    /// </summary>
    public enum AdventureIslandId
    {
        /// <summary>1. 銀月湖畔 — Radical Matching (部首拼字解謎).</summary>
        SilverMoonLake = 0,
        /// <summary>2. 燈籠星橋 — Starfall Word Catcher (流星詞語捕手).</summary>
        LanternStarBridge = 1,
        /// <summary>3. 古老星塔 — Handwriting Stroke-Order Seal (魔法筆順封印).</summary>
        AncientStarTower = 2,
        /// <summary>4. 迷霧字林 — Misty Forest Lantern Riddles (點亮語文星燈).</summary>
        MistyWordForest = 3,
        /// <summary>5. 星夜城堡 — Shadow Cloud King Boss Battle (烏雲大魔王決戰).</summary>
        StarlightCastle = 4
    }

    /// <summary>
    /// Collectable magical relics earned by clearing each adventure island (星願寶物圖鑑).
    /// </summary>
    public enum RelicId
    {
        /// <summary>清澈水珠 (Silver Moon Lake).</summary>
        ClearWaterDrop = 0,
        /// <summary>智慧星燈 (Lantern Star Bridge).</summary>
        WisdomLantern = 1,
        /// <summary>星光毛筆 (Ancient Star Tower).</summary>
        StarlightBrush = 2,
        /// <summary>森林葉笛 (Misty Word Forest).</summary>
        ForestLeafFlute = 3,
        /// <summary>星夜王冠 (Starlight Castle Boss).</summary>
        StarryCrown = 4
    }

    /// <summary>
    /// Metadata describing one island node on the overworld constellation map.
    /// </summary>
    [Serializable]
    public class IslandDefinition
    {
        /// <summary>Island identifier.</summary>
        public AdventureIslandId islandId;

        /// <summary>Traditional Chinese island name.</summary>
        public string displayName;

        /// <summary>Short activity description.</summary>
        public string subtitle;

        /// <summary>Mini-game ID launched when entering this island.</summary>
        public string miniGameId;

        /// <summary>Relic awarded on first clear.</summary>
        public RelicId rewardRelic;

        /// <summary>Star Coins awarded on completion.</summary>
        public int rewardCoins;

        /// <summary>True for the final Shadow Cloud King boss stage.</summary>
        public bool isBossStage;

        /// <summary>Normalised (0-1) position on the overworld map canvas.</summary>
        public Vector2 normalizedMapPosition;

        /// <summary>Introductory companion line shown when walking to this island.</summary>
        public string introDialogue;
    }

    /// <summary>
    /// Serialisable star record for one island (Unity JsonUtility compatible).
    /// </summary>
    [Serializable]
    public class IslandProgressRecord
    {
        /// <summary>Island identifier.</summary>
        public AdventureIslandId islandId;

        /// <summary>Best stars earned (0-3).</summary>
        public int bestStars;

        /// <summary>Whether the island's relic has been collected.</summary>
        public bool relicUnlocked;
    }

    /// <summary>
    /// Persistent RPG adventure save state for 星願小王子 / 星夜重圓.
    /// </summary>
    [Serializable]
    public class AdventureSaveData
    {
        /// <summary>Schema version for future save migrations.</summary>
        public int schemaVersion = 1;

        /// <summary>Accumulated Star Coins (星願幣).</summary>
        public int starCoins;

        /// <summary>Last visited island where the Little Prince avatar stands.</summary>
        public AdventureIslandId currentIsland = AdventureIslandId.SilverMoonLake;

        /// <summary>Per-island star and relic records.</summary>
        public List<IslandProgressRecord> islandRecords = new List<IslandProgressRecord>();
    }
}
