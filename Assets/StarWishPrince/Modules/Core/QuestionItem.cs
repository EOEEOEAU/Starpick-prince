using System;
using System.Collections.Generic;

namespace StarWishPrince.Core
{
    /// <summary>
    /// Difficulty tier presets used by mini-games and adaptive selection.
    /// </summary>
    public enum DifficultyTier
    {
        /// <summary>Easy tier (maps to question difficulty 1-2).</summary>
        Easy = 0,
        /// <summary>Medium tier (maps to question difficulty 3).</summary>
        Medium = 1,
        /// <summary>Hard tier (maps to question difficulty 4-5).</summary>
        Hard = 2
    }

    /// <summary>
    /// Supported voice and localisation language codes for Hong Kong / Chinese literacy.
    /// </summary>
    public enum LanguageCode
    {
        /// <summary>Cantonese (Traditional Chinese, Hong Kong).</summary>
        CantoneseHK = 0,
        /// <summary>Mandarin (Traditional Chinese).</summary>
        MandarinTC = 1
    }

    /// <summary>
    /// Represents a single Chinese-literacy question item matching the project JSON schema.
    /// Fields are public for Unity JsonUtility compatibility without third-party packages.
    /// </summary>
    [Serializable]
    public class QuestionItem
    {
        /// <summary>Unique identifier (e.g. "RAD-P1-001").</summary>
        public string id;

        /// <summary>Curriculum skill code (e.g. "RADICAL_MATCH", "PHONETIC_COMPOUND").</summary>
        public string skillCode;

        /// <summary>Hong Kong primary grade level (e.g. "P1", "P2", "P3").</summary>
        public string gradeLevel;

        /// <summary>Granular difficulty rating from 1 (easiest) to 5 (hardest).</summary>
        public int difficulty;

        /// <summary>Question type (e.g. "radical_match", "multiple_choice").</summary>
        public string type;

        /// <summary>Child-friendly prompt text shown in Traditional Chinese.</summary>
        public string prompt;

        /// <summary>Selectable options (radicals, components, or characters).</summary>
        public List<string> options = new List<string>();

        /// <summary>Exact correct answer string (must match one entry in <see cref="options"/>).</summary>
        public string answer;

        /// <summary>Short, child-friendly explanation displayed after answering.</summary>
        public string explanation;

        /// <summary>Spoken text used for voice-over playback or TTS fallback.</summary>
        public string audioText;

        /// <summary>Optional sprite/image key used as a visual hint.</summary>
        public string imageHint;

        /// <summary>Searchable tags (e.g. "水部", "形聲字", "部首拼字").</summary>
        public List<string> tags = new List<string>();

        /// <summary>
        /// Maps the 1-5 numeric difficulty into a coarse <see cref="DifficultyTier"/>.
        /// </summary>
        public DifficultyTier GetTier()
        {
            if (difficulty <= 2) return DifficultyTier.Easy;
            if (difficulty == 3) return DifficultyTier.Medium;
            return DifficultyTier.Hard;
        }
    }

    /// <summary>
    /// Wrapper class enabling Unity <see cref="UnityEngine.JsonUtility"/> to serialise/deserialise question arrays.
    /// </summary>
    [Serializable]
    public class QuestionBankWrapper
    {
        /// <summary>Schema version for future migration safety.</summary>
        public int schemaVersion = 1;

        /// <summary>Collection of question items.</summary>
        public List<QuestionItem> items = new List<QuestionItem>();
    }
}
