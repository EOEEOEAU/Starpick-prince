using System;
using System.Collections.Generic;
using StarWishPrince.Core;

namespace StarWishPrince.AdaptiveDifficulty
{
    /// <summary>
    /// Serialisable spaced-repetition state for a single character/question item.
    /// Designed to be safely embedded in existing player save files.
    /// </summary>
    [Serializable]
    public class CharacterReviewState
    {
        /// <summary>Question/character item identifier.</summary>
        public string itemId;

        /// <summary>Consecutive successful recalls.</summary>
        public int consecutiveCorrect;

        /// <summary>Total historical misses.</summary>
        public int totalMisses;

        /// <summary>Current review interval in hours.</summary>
        public double intervalHours;

        /// <summary>SM-2 ease factor (clamped to [1.3, 2.5]).</summary>
        public float easeFactor = 2.0f;

        /// <summary>Next scheduled review time in UTC ticks.</summary>
        public long nextReviewUtcTicks;

        /// <summary>Returns true if this item is due for review at <paramref name="utcNow"/>.</summary>
        public bool IsDue(DateTime utcNow)
        {
            return nextReviewUtcTicks > 0 && utcNow.Ticks >= nextReviewUtcTicks;
        }
    }

    /// <summary>
    /// Contract for adaptive difficulty adjustment and spaced review scheduling.
    /// </summary>
    public interface IAdaptiveDifficultyEngine
    {
        /// <summary>Current target difficulty level (1 = easiest, 5 = hardest).</summary>
        int CurrentDifficulty { get; }

        /// <summary>Current coarse difficulty tier derived from <see cref="CurrentDifficulty"/>.</summary>
        DifficultyTier CurrentTier { get; }

        /// <summary>
        /// Updates difficulty and spaced-repetition state based on an answered attempt.
        /// </summary>
        void RecordAttempt(
            string itemId,
            string skillCode,
            bool correct,
            long responseTimeMs,
            int hintsUsed,
            DateTime utcNow);

        /// <summary>
        /// Selects up to <paramref name="count"/> questions from <paramref name="candidatePool"/>,
        /// blending due spaced-review items with fresh items near <see cref="CurrentDifficulty"/>.
        /// </summary>
        IReadOnlyList<QuestionItem> SelectNextQuestions(
            IReadOnlyList<QuestionItem> candidatePool,
            int count,
            DateTime utcNow);

        /// <summary>
        /// Returns all item IDs currently due for spaced review, ordered most-urgent first.
        /// </summary>
        IReadOnlyList<string> GetDueReviewItemIds(DateTime utcNow);

        /// <summary>
        /// Exports review states for save-file persistence.
        /// </summary>
        IReadOnlyList<CharacterReviewState> ExportReviewStates();

        /// <summary>
        /// Restores persisted review states from a save file.
        /// </summary>
        void ImportReviewStates(IEnumerable<CharacterReviewState> states);
    }
}
