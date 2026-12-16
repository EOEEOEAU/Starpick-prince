using System;
using System.Collections.Generic;
using System.Linq;
using StarWishPrince.Core;

namespace StarWishPrince.AdaptiveDifficulty
{
    /// <summary>
    /// Tuning parameters for <see cref="AdaptiveDifficultyEngine"/>.
    /// </summary>
    [Serializable]
    public class AdaptiveDifficultySettings
    {
        /// <summary>Minimum difficulty level.</summary>
        public int minDifficulty = 1;

        /// <summary>Maximum difficulty level.</summary>
        public int maxDifficulty = 5;

        /// <summary>Rolling window size of recent attempts evaluated before stepping difficulty.</summary>
        public int rollingWindowSize = 5;

        /// <summary>Target response time in milliseconds considered fluent.</summary>
        public long targetResponseTimeMs = 10000;

        /// <summary>Composite mastery score threshold [0, 1] required to step difficulty up.</summary>
        public float stepUpThreshold = 0.82f;

        /// <summary>Composite mastery score threshold [0, 1] below which difficulty steps down.</summary>
        public float stepDownThreshold = 0.48f;

        /// <summary>Maximum fraction of a question batch reserved for spaced review items.</summary>
        public float maxReviewRatio = 0.4f;

        /// <summary>Initial re-queue delay in minutes after a missed character.</summary>
        public double missedReviewDelayMinutes = 10.0;
    }

    /// <summary>
    /// Adaptive difficulty and spaced-review engine for 星願小王子.
    /// Evaluates accuracy, response time, and hints used to keep children in an encouraging flow zone,
    /// while scheduling missed characters for spaced review.
    /// </summary>
    public sealed class AdaptiveDifficultyEngine : IAdaptiveDifficultyEngine
    {
        private readonly AdaptiveDifficultySettings _settings;
        private readonly Queue<float> _recentScores = new Queue<float>();
        private readonly Dictionary<string, CharacterReviewState> _reviewStates =
            new Dictionary<string, CharacterReviewState>(StringComparer.Ordinal);

        private int _currentDifficulty;

        /// <inheritdoc />
        public int CurrentDifficulty => _currentDifficulty;

        /// <inheritdoc />
        public DifficultyTier CurrentTier
        {
            get
            {
                if (_currentDifficulty <= 2) return DifficultyTier.Easy;
                if (_currentDifficulty == 3) return DifficultyTier.Medium;
                return DifficultyTier.Hard;
            }
        }

        /// <summary>
        /// Creates a new <see cref="AdaptiveDifficultyEngine"/>.
        /// </summary>
        public AdaptiveDifficultyEngine(int initialDifficulty = 2, AdaptiveDifficultySettings settings = null)
        {
            _settings = settings ?? new AdaptiveDifficultySettings();
            _currentDifficulty = ClampDifficulty(initialDifficulty);
        }

        /// <inheritdoc />
        public void RecordAttempt(
            string itemId,
            string skillCode,
            bool correct,
            long responseTimeMs,
            int hintsUsed,
            DateTime utcNow)
        {
            float performanceScore = ComputeAttemptScore(correct, responseTimeMs, hintsUsed);
            _recentScores.Enqueue(performanceScore);

            while (_recentScores.Count > _settings.rollingWindowSize)
            {
                _recentScores.Dequeue();
            }

            if (!string.IsNullOrEmpty(itemId))
            {
                UpdateSpacedReviewState(itemId, correct, hintsUsed, utcNow);
            }

            if (_recentScores.Count >= _settings.rollingWindowSize)
            {
                float avg = _recentScores.Average();
                if (avg >= _settings.stepUpThreshold && _currentDifficulty < _settings.maxDifficulty)
                {
                    _currentDifficulty = ClampDifficulty(_currentDifficulty + 1);
                    _recentScores.Clear();
                }
                else if (avg <= _settings.stepDownThreshold && _currentDifficulty > _settings.minDifficulty)
                {
                    _currentDifficulty = ClampDifficulty(_currentDifficulty - 1);
                    _recentScores.Clear();
                }
            }
        }

        /// <inheritdoc />
        public IReadOnlyList<QuestionItem> SelectNextQuestions(
            IReadOnlyList<QuestionItem> candidatePool,
            int count,
            DateTime utcNow)
        {
            if (candidatePool == null || candidatePool.Count == 0 || count <= 0)
            {
                return Array.Empty<QuestionItem>();
            }

            var selected = new List<QuestionItem>(count);
            var selectedIds = new HashSet<string>(StringComparer.Ordinal);

            // 1. Prioritise due spaced-review items (capped by maxReviewRatio, at least 1 if due).
            int maxReviewSlots = Math.Max(1, (int)Math.Floor(count * _settings.maxReviewRatio));
            var dueIds = GetDueReviewItemIds(utcNow);
            var poolById = new Dictionary<string, QuestionItem>(StringComparer.Ordinal);
            for (int i = 0; i < candidatePool.Count; i++)
            {
                QuestionItem q = candidatePool[i];
                if (q != null && !string.IsNullOrEmpty(q.id) && !poolById.ContainsKey(q.id))
                {
                    poolById[q.id] = q;
                }
            }

            for (int i = 0; i < dueIds.Count && selected.Count < maxReviewSlots && selected.Count < count; i++)
            {
                if (poolById.TryGetValue(dueIds[i], out QuestionItem dueItem))
                {
                    selected.Add(dueItem);
                    selectedIds.Add(dueItem.id);
                }
            }

            // 2. Fill remaining slots with items closest to CurrentDifficulty.
            var remaining = candidatePool
                .Where(q => q != null && !selectedIds.Contains(q.id))
                .OrderBy(q => Math.Abs(q.difficulty - _currentDifficulty))
                .ThenBy(q => q.id, StringComparer.Ordinal);

            foreach (QuestionItem item in remaining)
            {
                if (selected.Count >= count)
                {
                    break;
                }

                selected.Add(item);
                selectedIds.Add(item.id);
            }

            return selected;
        }

        /// <inheritdoc />
        public IReadOnlyList<string> GetDueReviewItemIds(DateTime utcNow)
        {
            return _reviewStates.Values
                .Where(s => s.IsDue(utcNow))
                .OrderBy(s => s.nextReviewUtcTicks)
                .ThenByDescending(s => s.totalMisses)
                .Select(s => s.itemId)
                .ToList();
        }

        /// <inheritdoc />
        public IReadOnlyList<CharacterReviewState> ExportReviewStates()
        {
            return _reviewStates.Values.ToList();
        }

        /// <inheritdoc />
        public void ImportReviewStates(IEnumerable<CharacterReviewState> states)
        {
            _reviewStates.Clear();
            if (states == null) return;

            foreach (CharacterReviewState state in states)
            {
                if (state != null && !string.IsNullOrEmpty(state.itemId))
                {
                    _reviewStates[state.itemId] = state;
                }
            }
        }

        private float ComputeAttemptScore(bool correct, long responseTimeMs, int hintsUsed)
        {
            if (!correct)
            {
                return 0f;
            }

            float score = 1.0f;

            // Penalise heavy hint reliance.
            if (hintsUsed > 0)
            {
                score -= Math.Min(0.45f, hintsUsed * 0.2f);
            }

            // Gently factor response time relative to target fluency time.
            if (_settings.targetResponseTimeMs > 0 && responseTimeMs > _settings.targetResponseTimeMs)
            {
                float overtimeRatio = (float)(responseTimeMs - _settings.targetResponseTimeMs) / _settings.targetResponseTimeMs;
                score -= Math.Min(0.25f, overtimeRatio * 0.15f);
            }

            return Math.Max(0f, Math.Min(1f, score));
        }

        private void UpdateSpacedReviewState(string itemId, bool correct, int hintsUsed, DateTime utcNow)
        {
            if (!_reviewStates.TryGetValue(itemId, out CharacterReviewState state))
            {
                state = new CharacterReviewState
                {
                    itemId = itemId,
                    easeFactor = 2.0f
                };
                _reviewStates[itemId] = state;
            }

            if (!correct)
            {
                state.consecutiveCorrect = 0;
                state.totalMisses++;
                state.easeFactor = Math.Max(1.3f, state.easeFactor - 0.2f);
                state.intervalHours = _settings.missedReviewDelayMinutes / 60.0;
                state.nextReviewUtcTicks = utcNow.AddMinutes(_settings.missedReviewDelayMinutes).Ticks;
            }
            else if (hintsUsed > 0)
            {
                // Correct with hint: schedule a moderate reinforcement review.
                state.consecutiveCorrect = Math.Max(1, state.consecutiveCorrect);
                state.intervalHours = 6.0;
                state.nextReviewUtcTicks = utcNow.AddHours(6.0).Ticks;
            }
            else
            {
                state.consecutiveCorrect++;
                state.easeFactor = Math.Min(2.5f, state.easeFactor + 0.1f);

                if (state.consecutiveCorrect == 1)
                {
                    state.intervalHours = 24.0;
                }
                else if (state.consecutiveCorrect == 2)
                {
                    state.intervalHours = 72.0;
                }
                else
                {
                    state.intervalHours = Math.Min(24.0 * 30.0, state.intervalHours * state.easeFactor);
                }

                state.nextReviewUtcTicks = utcNow.AddHours(state.intervalHours).Ticks;
            }
        }

        private int ClampDifficulty(int value)
        {
            return Math.Max(_settings.minDifficulty, Math.Min(_settings.maxDifficulty, value));
        }
    }
}
