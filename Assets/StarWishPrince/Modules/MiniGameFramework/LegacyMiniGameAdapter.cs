using System;
using System.Collections.Generic;
using StarWishPrince.Core;

namespace StarWishPrince.MiniGameFramework
{
    /// <summary>
    /// Minimal bridge interface representing an existing/legacy mini-game controller
    /// so it can be wrapped without rewriting its internal gameplay code.
    /// </summary>
    public interface ILegacyMiniGame
    {
        /// <summary>Legacy identifier or scene name.</summary>
        string LegacyName { get; }

        /// <summary>Starts the legacy mini-game with a difficulty index (0=Easy, 1=Medium, 2=Hard).</summary>
        void StartLegacyGame(int difficultyIndex);

        /// <summary>Submits a raw answer string to the legacy mini-game and returns whether it was correct.</summary>
        bool SubmitLegacyAnswer(string answerText);

        /// <summary>Returns the current legacy score.</summary>
        int GetLegacyScore();

        /// <summary>Stops and cleans up the legacy mini-game.</summary>
        void StopLegacyGame();
    }

    /// <summary>
    /// Adapter that allows existing/legacy mini-games implementing <see cref="ILegacyMiniGame"/>
    /// to run through <see cref="IMiniGame"/> and <see cref="MiniGameRunner"/> without modifying
    /// their core gameplay logic.
    /// </summary>
    public sealed class LegacyMiniGameAdapter : IMiniGame
    {
        private readonly ILegacyMiniGame _legacyGame;
        private MiniGameContext _context;
        private readonly List<string> _missedIds = new List<string>();
        private int _answeredCount;
        private int _correctCount;
        private long _totalDurationMs;
        private bool _isCompleted;

        /// <inheritdoc />
        public string MiniGameId => _legacyGame.LegacyName;

        /// <inheritdoc />
        public event Action<AnswerSubmission, AnswerFeedback> AnswerEvaluated;

        /// <inheritdoc />
        public event Action<MiniGameResult> Completed;

        /// <summary>
        /// Wraps a legacy mini-game instance.
        /// </summary>
        public LegacyMiniGameAdapter(ILegacyMiniGame legacyGame)
        {
            _legacyGame = legacyGame ?? throw new ArgumentNullException(nameof(legacyGame));
        }

        /// <inheritdoc />
        public void Init(MiniGameContext context)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
            _missedIds.Clear();
            _answeredCount = 0;
            _correctCount = 0;
            _totalDurationMs = 0;
            _isCompleted = false;
        }

        /// <inheritdoc />
        public void Play()
        {
            if (_context == null)
            {
                throw new InvalidOperationException("Init must be called before Play.");
            }

            _legacyGame.StartLegacyGame((int)_context.StartingTier);
        }

        /// <inheritdoc />
        public AnswerFeedback OnAnswer(AnswerSubmission submission)
        {
            if (submission == null)
            {
                throw new ArgumentNullException(nameof(submission));
            }

            bool isCorrect = _legacyGame.SubmitLegacyAnswer(submission.SelectedAnswer);
            _answeredCount++;
            _totalDurationMs += submission.ResponseTimeMs;

            if (isCorrect)
            {
                _correctCount++;
            }
            else if (!string.IsNullOrEmpty(submission.ItemId))
            {
                _missedIds.Add(submission.ItemId);
            }

            int expectedTotal = _context.Config != null
                ? _context.Config.GetTierSettings(_context.StartingTier).questionCount
                : Math.Max(1, _context.Questions.Count);

            bool finished = _answeredCount >= expectedTotal;
            var feedback = new AnswerFeedback(
                isCorrect: isCorrect,
                expectedAnswer: string.Empty,
                explanation: string.Empty,
                pointsAwarded: isCorrect ? 100 : 0,
                isSessionFinished: finished);

            AnswerEvaluated?.Invoke(submission, feedback);
            return feedback;
        }

        /// <inheritdoc />
        public MiniGameResult OnComplete()
        {
            if (!_isCompleted)
            {
                _isCompleted = true;
                _legacyGame.StopLegacyGame();
            }

            float passThreshold = _context?.Config != null
                ? _context.Config.GetTierSettings(_context.StartingTier).passAccuracyThreshold
                : 0.6f;

            float accuracy = _answeredCount > 0 ? (float)_correctCount / _answeredCount : 0f;
            bool passed = accuracy >= passThreshold;
            int stars = accuracy >= 0.9f ? 3 : (accuracy >= 0.75f ? 2 : (passed ? 1 : 0));

            var result = new MiniGameResult(
                miniGameId: MiniGameId,
                passed: passed,
                totalAnswered: _answeredCount,
                correctCount: _correctCount,
                score: _legacyGame.GetLegacyScore(),
                starsEarned: stars,
                totalDurationMs: _totalDurationMs,
                missedItemIds: _missedIds.AsReadOnly());

            Completed?.Invoke(result);
            return result;
        }
    }
}
