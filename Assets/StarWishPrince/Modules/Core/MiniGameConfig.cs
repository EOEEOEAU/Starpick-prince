using System;
using System.Collections.Generic;
using UnityEngine;

namespace StarWishPrince.Core
{
    /// <summary>
    /// Parameters for one difficulty tier inside a <see cref="MiniGameConfig"/>.
    /// </summary>
    [Serializable]
    public class DifficultyTierSettings
    {
        /// <summary>Tier identifier.</summary>
        public DifficultyTier tier = DifficultyTier.Easy;

        /// <summary>Number of questions presented in a session.</summary>
        [Min(1)] public int questionCount = 5;

        /// <summary>Maximum number of selectable options displayed per question.</summary>
        [Range(2, 6)] public int optionCount = 3;

        /// <summary>Target response time in milliseconds used for scoring and adaptive evaluation.</summary>
        [Min(1000)] public int targetResponseTimeMs = 12000;

        /// <summary>Maximum hints allowed per session (0 = disabled, -1 = unlimited).</summary>
        public int maxHintsPerSession = 3;

        /// <summary>Minimum accuracy (0-1) required to pass the mini-game.</summary>
        [Range(0f, 1f)] public float passAccuracyThreshold = 0.6f;

        /// <summary>Base points awarded per correct answer.</summary>
        [Min(10)] public int basePointsPerCorrect = 100;

        /// <summary>Points deducted when a hint is used before answering.</summary>
        [Min(0)] public int hintPenaltyPoints = 20;

        /// <summary>Maximum mistakes allowed before early session fail (0 = no fail-out, child-friendly).</summary>
        [Min(0)] public int maxMistakesBeforeFail = 0;
    }

    /// <summary>
    /// ScriptableObject defining a mini-game's metadata, target skill tags, and 3 difficulty tiers.
    /// </summary>
    [CreateAssetMenu(
        fileName = "MiniGameConfig",
        menuName = "StarWishPrince/MiniGame Config",
        order = 1)]
    public class MiniGameConfig : ScriptableObject
    {
        /// <summary>Unique identifier for the mini-game (e.g. "radical_matching").</summary>
        public string miniGameId = "radical_matching";

        /// <summary>Display name in Traditional Chinese (e.g. "部首拼字").</summary>
        public string displayName = "部首拼字";

        /// <summary>Skill codes used to query the question bank.</summary>
        public List<string> targetSkillCodes = new List<string> { "RADICAL_MATCH" };

        /// <summary>Optional tags used to filter questions.</summary>
        public List<string> requiredTags = new List<string>();

        /// <summary>Settings for Easy, Medium, and Hard tiers.</summary>
        public List<DifficultyTierSettings> tiers = new List<DifficultyTierSettings>
        {
            new DifficultyTierSettings
            {
                tier = DifficultyTier.Easy,
                questionCount = 5,
                optionCount = 3,
                targetResponseTimeMs = 15000,
                maxHintsPerSession = 3,
                passAccuracyThreshold = 0.6f,
                basePointsPerCorrect = 100,
                hintPenaltyPoints = 15,
                maxMistakesBeforeFail = 0
            },
            new DifficultyTierSettings
            {
                tier = DifficultyTier.Medium,
                questionCount = 7,
                optionCount = 4,
                targetResponseTimeMs = 12000,
                maxHintsPerSession = 2,
                passAccuracyThreshold = 0.7f,
                basePointsPerCorrect = 150,
                hintPenaltyPoints = 25,
                maxMistakesBeforeFail = 0
            },
            new DifficultyTierSettings
            {
                tier = DifficultyTier.Hard,
                questionCount = 10,
                optionCount = 4,
                targetResponseTimeMs = 9000,
                maxHintsPerSession = 1,
                passAccuracyThreshold = 0.75f,
                basePointsPerCorrect = 200,
                hintPenaltyPoints = 35,
                maxMistakesBeforeFail = 3
            }
        };

        /// <summary>
        /// Retrieves the settings matching <paramref name="tier"/>, falling back to the first defined tier.
        /// </summary>
        public DifficultyTierSettings GetTierSettings(DifficultyTier tier)
        {
            if (tiers != null)
            {
                for (int i = 0; i < tiers.Count; i++)
                {
                    if (tiers[i] != null && tiers[i].tier == tier)
                    {
                        return tiers[i];
                    }
                }

                if (tiers.Count > 0 && tiers[0] != null)
                {
                    return tiers[0];
                }
            }

            return new DifficultyTierSettings { tier = tier };
        }

        /// <summary>
        /// Creates a runtime in-memory config instance with default 3-tier values (useful for tests).
        /// </summary>
        public static MiniGameConfig CreateDefaultRuntime(string id = "radical_matching", string name = "部首拼字")
        {
            var config = CreateInstance<MiniGameConfig>();
            config.miniGameId = id;
            config.displayName = name;
            return config;
        }
    }
}
