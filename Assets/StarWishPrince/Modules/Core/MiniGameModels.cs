using System;
using System.Collections.Generic;

namespace StarWishPrince.Core
{
    /// <summary>
    /// Runtime context passed into a mini-game during <c>Init</c>.
    /// </summary>
    public class MiniGameContext
    {
        /// <summary>Configuration asset defining tier rules, hints, and skill tags.</summary>
        public MiniGameConfig Config { get; }

        /// <summary>Ordered or pool list of questions selected for this session.</summary>
        public IReadOnlyList<QuestionItem> Questions { get; }

        /// <summary>Starting difficulty tier chosen by the adaptive engine or player.</summary>
        public DifficultyTier StartingTier { get; }

        /// <summary>Active voice language for audio cues.</summary>
        public LanguageCode Language { get; }

        /// <summary>Optional audio feedback hook.</summary>
        public IAudioFeedbackSink AudioSink { get; }

        /// <summary>Optional character dialogue feedback hook.</summary>
        public IDialogueFeedbackSink DialogueSink { get; }

        /// <summary>
        /// Creates a new <see cref="MiniGameContext"/>.
        /// </summary>
        public MiniGameContext(
            MiniGameConfig config,
            IReadOnlyList<QuestionItem> questions,
            DifficultyTier startingTier = DifficultyTier.Easy,
            LanguageCode language = LanguageCode.CantoneseHK,
            IAudioFeedbackSink audioSink = null,
            IDialogueFeedbackSink dialogueSink = null)
        {
            Config = config;
            Questions = questions ?? Array.Empty<QuestionItem>();
            StartingTier = startingTier;
            Language = language;
            AudioSink = audioSink;
            DialogueSink = dialogueSink;
        }
    }

    /// <summary>
    /// Payload describing a child's submitted answer for a single question.
    /// </summary>
    public class AnswerSubmission
    {
        /// <summary>Question identifier being answered.</summary>
        public string ItemId { get; }

        /// <summary>Skill code associated with the question.</summary>
        public string SkillCode { get; }

        /// <summary>Player's selected or dragged answer string.</summary>
        public string SelectedAnswer { get; }

        /// <summary>Elapsed response time in milliseconds.</summary>
        public long ResponseTimeMs { get; }

        /// <summary>Number of hints requested before submitting this answer.</summary>
        public int HintsUsed { get; }

        /// <summary>
        /// Creates a new <see cref="AnswerSubmission"/>.
        /// </summary>
        public AnswerSubmission(
            string itemId,
            string skillCode,
            string selectedAnswer,
            long responseTimeMs,
            int hintsUsed = 0)
        {
            ItemId = itemId;
            SkillCode = skillCode;
            SelectedAnswer = selectedAnswer;
            ResponseTimeMs = Math.Max(0, responseTimeMs);
            HintsUsed = Math.Max(0, hintsUsed);
        }
    }

    /// <summary>
    /// Immediate evaluation result returned by a mini-game after <c>OnAnswer</c>.
    /// </summary>
    public class AnswerFeedback
    {
        /// <summary>Whether the submitted answer was correct.</summary>
        public bool IsCorrect { get; }

        /// <summary>Expected correct answer string.</summary>
        public string ExpectedAnswer { get; }

        /// <summary>Child-friendly explanation text.</summary>
        public string Explanation { get; }

        /// <summary>Points awarded for this answer.</summary>
        public int PointsAwarded { get; }

        /// <summary>True when the session has no remaining questions or reached its end condition.</summary>
        public bool IsSessionFinished { get; }

        /// <summary>
        /// Creates a new <see cref="AnswerFeedback"/>.
        /// </summary>
        public AnswerFeedback(
            bool isCorrect,
            string expectedAnswer,
            string explanation,
            int pointsAwarded,
            bool isSessionFinished)
        {
            IsCorrect = isCorrect;
            ExpectedAnswer = expectedAnswer;
            Explanation = explanation;
            PointsAwarded = pointsAwarded;
            IsSessionFinished = isSessionFinished;
        }
    }

    /// <summary>
    /// Final summary produced when a mini-game completes.
    /// </summary>
    public class MiniGameResult
    {
        /// <summary>Identifier of the mini-game that ran.</summary>
        public string MiniGameId { get; }

        /// <summary>Whether the player met the pass/win threshold.</summary>
        public bool Passed { get; }

        /// <summary>Total questions answered.</summary>
        public int TotalAnswered { get; }

        /// <summary>Total correct answers.</summary>
        public int CorrectCount { get; }

        /// <summary>Total score earned.</summary>
        public int Score { get; }

        /// <summary>Star rating from 0 to 3.</summary>
        public int StarsEarned { get; }

        /// <summary>Total elapsed session duration in milliseconds.</summary>
        public long TotalDurationMs { get; }

        /// <summary>IDs of questions answered incorrectly for spaced review.</summary>
        public IReadOnlyList<string> MissedItemIds { get; }

        /// <summary>Accuracy ratio in [0, 1].</summary>
        public float Accuracy => TotalAnswered > 0 ? (float)CorrectCount / TotalAnswered : 0f;

        /// <summary>
        /// Creates a new <see cref="MiniGameResult"/>.
        /// </summary>
        public MiniGameResult(
            string miniGameId,
            bool passed,
            int totalAnswered,
            int correctCount,
            int score,
            int starsEarned,
            long totalDurationMs,
            IReadOnlyList<string> missedItemIds)
        {
            MiniGameId = miniGameId;
            Passed = passed;
            TotalAnswered = totalAnswered;
            CorrectCount = correctCount;
            Score = score;
            StarsEarned = Math.Max(0, Math.Min(3, starsEarned));
            TotalDurationMs = Math.Max(0, totalDurationMs);
            MissedItemIds = missedItemIds ?? Array.Empty<string>();
        }
    }
}
