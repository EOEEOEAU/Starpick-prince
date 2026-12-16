using System;
using System.Collections.Generic;
using StarWishPrince.Core;
using StarWishPrince.MiniGameFramework;

namespace StarWishPrince.MiniGames.RadicalMatching
{
    /// <summary>
    /// Hint payload returned when a child requests help on the current question.
    /// </summary>
    public sealed class RadicalHintResult
    {
        /// <summary>Whether a hint was granted.</summary>
        public bool Granted { get; }

        /// <summary>A wrong option string that can be dimmed/eliminated, if available.</summary>
        public string EliminatedOption { get; }

        /// <summary>Optional image hint key from the question item.</summary>
        public string ImageHintKey { get; }

        /// <summary>Remaining hints in the session (-1 means unlimited).</summary>
        public int HintsRemaining { get; }

        /// <summary>Creates a new <see cref="RadicalHintResult"/>.</summary>
        public RadicalHintResult(bool granted, string eliminatedOption, string imageHintKey, int hintsRemaining)
        {
            Granted = granted;
            EliminatedOption = eliminatedOption ?? string.Empty;
            ImageHintKey = imageHintKey ?? string.Empty;
            HintsRemaining = hintsRemaining;
        }
    }

    /// <summary>
    /// "部首拼字" (Radical Matching) mini-game built on <see cref="IMiniGame"/>.
    /// Supports 3 difficulty tiers via <see cref="MiniGameConfig"/>, distractor-eliminating hints,
    /// child-friendly encouragement, and streak scoring.
    /// </summary>
    public sealed class RadicalMatchingMiniGame : IMiniGame
    {
        private readonly Random _rng;
        private MiniGameContext _context;
        private DifficultyTierSettings _tierSettings;
        private IAudioFeedbackSink _audio;
        private IDialogueFeedbackSink _dialogue;

        private readonly List<QuestionItem> _sessionQuestions = new List<QuestionItem>();
        private readonly List<string> _currentDisplayOptions = new List<string>();
        private readonly HashSet<string> _eliminatedOptions = new HashSet<string>(StringComparer.Ordinal);
        private readonly List<string> _missedItemIds = new List<string>();

        private int _currentIndex;
        private int _correctCount;
        private int _mistakeCount;
        private int _streak;
        private int _score;
        private int _hintsUsedInSession;
        private int _hintsUsedOnCurrentQuestion;
        private long _totalDurationMs;
        private bool _isPlaying;
        private bool _isCompleted;

        /// <inheritdoc />
        public string MiniGameId => _context?.Config != null ? _context.Config.miniGameId : "radical_matching";

        /// <summary>Current active question, or null if the session has not started or has ended.</summary>
        public QuestionItem CurrentQuestion =>
            _isPlaying && _currentIndex >= 0 && _currentIndex < _sessionQuestions.Count
                ? _sessionQuestions[_currentIndex]
                : null;

        /// <summary>Options currently shown for <see cref="CurrentQuestion"/>.</summary>
        public IReadOnlyList<string> CurrentOptions => _currentDisplayOptions.AsReadOnly();

        /// <summary>Current zero-based question index.</summary>
        public int CurrentQuestionIndex => _currentIndex;

        /// <summary>Total questions in this session.</summary>
        public int TotalQuestions => _sessionQuestions.Count;

        /// <summary>Current score.</summary>
        public int Score => _score;

        /// <summary>Current consecutive correct streak.</summary>
        public int Streak => _streak;

        /// <summary>Remaining hints in this session (-1 = unlimited).</summary>
        public int HintsRemaining =>
            _tierSettings == null || _tierSettings.maxHintsPerSession < 0
                ? -1
                : Math.Max(0, _tierSettings.maxHintsPerSession - _hintsUsedInSession);

        /// <summary>Raised when a new question is presented to the view.</summary>
        public event Action<QuestionItem, IReadOnlyList<string>, int, int> QuestionPresented;

        /// <inheritdoc />
        public event Action<AnswerSubmission, AnswerFeedback> AnswerEvaluated;

        /// <inheritdoc />
        public event Action<MiniGameResult> Completed;

        /// <summary>
        /// Creates a new <see cref="RadicalMatchingMiniGame"/>.
        /// </summary>
        /// <param name="randomSeed">Optional deterministic seed for reproducible tests.</param>
        public RadicalMatchingMiniGame(int? randomSeed = null)
        {
            _rng = randomSeed.HasValue ? new Random(randomSeed.Value) : new Random();
        }

        /// <inheritdoc />
        public void Init(MiniGameContext context)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
            _tierSettings = _context.Config != null
                ? _context.Config.GetTierSettings(_context.StartingTier)
                : new DifficultyTierSettings { tier = _context.StartingTier };

            _audio = _context.AudioSink ?? new NullAudioFeedbackSink();
            _dialogue = _context.DialogueSink ?? new NullDialogueFeedbackSink();

            _sessionQuestions.Clear();
            _missedItemIds.Clear();
            _currentDisplayOptions.Clear();
            _eliminatedOptions.Clear();

            int takeCount = Math.Min(_tierSettings.questionCount, _context.Questions.Count);
            for (int i = 0; i < takeCount; i++)
            {
                if (_context.Questions[i] != null)
                {
                    _sessionQuestions.Add(_context.Questions[i]);
                }
            }

            _currentIndex = 0;
            _correctCount = 0;
            _mistakeCount = 0;
            _streak = 0;
            _score = 0;
            _hintsUsedInSession = 0;
            _hintsUsedOnCurrentQuestion = 0;
            _totalDurationMs = 0;
            _isPlaying = false;
            _isCompleted = false;
        }

        /// <inheritdoc />
        public void Play()
        {
            if (_context == null)
            {
                throw new InvalidOperationException("Init must be called before Play.");
            }

            if (_sessionQuestions.Count == 0)
            {
                _isPlaying = false;
                OnComplete();
                return;
            }

            _isPlaying = true;
            PresentCurrentQuestion();
        }

        /// <summary>
        /// Requests a hint for the current question, eliminating one incorrect distractor if available.
        /// </summary>
        public RadicalHintResult RequestHint()
        {
            QuestionItem current = CurrentQuestion;
            if (!_isPlaying || current == null)
            {
                return new RadicalHintResult(false, string.Empty, string.Empty, HintsRemaining);
            }

            if (_tierSettings.maxHintsPerSession >= 0 && _hintsUsedInSession >= _tierSettings.maxHintsPerSession)
            {
                _dialogue.ShowCharacterLine("encourage", "提示已經用完啦，再仔細想想部首的意思吧！");
                return new RadicalHintResult(false, string.Empty, current.imageHint, 0);
            }

            string toEliminate = string.Empty;
            for (int i = 0; i < _currentDisplayOptions.Count; i++)
            {
                string opt = _currentDisplayOptions[i];
                if (!string.Equals(opt, current.answer, StringComparison.Ordinal) && !_eliminatedOptions.Contains(opt))
                {
                    toEliminate = opt;
                    _eliminatedOptions.Add(opt);
                    break;
                }
            }

            _hintsUsedInSession++;
            _hintsUsedOnCurrentQuestion++;

            _audio.PlaySfx("sfx_hint");
            _dialogue.ShowCharacterLine("hint", "小王子幫你刪走了一個錯誤部首，再試試看！");

            return new RadicalHintResult(true, toEliminate, current.imageHint, HintsRemaining);
        }

        /// <inheritdoc />
        public AnswerFeedback OnAnswer(AnswerSubmission submission)
        {
            if (submission == null) throw new ArgumentNullException(nameof(submission));
            if (!_isPlaying || CurrentQuestion == null)
            {
                throw new InvalidOperationException("Mini-game is not actively awaiting an answer.");
            }

            QuestionItem current = CurrentQuestion;
            int totalHintsForItem = Math.Max(submission.HintsUsed, _hintsUsedOnCurrentQuestion);
            bool isCorrect = string.Equals(submission.SelectedAnswer, current.answer, StringComparison.Ordinal);

            _totalDurationMs += submission.ResponseTimeMs;

            int pointsAwarded = 0;
            if (isCorrect)
            {
                _correctCount++;
                _streak++;
                int streakBonus = Math.Min(50, (_streak - 1) * 10);
                int penalty = totalHintsForItem * _tierSettings.hintPenaltyPoints;
                pointsAwarded = Math.Max(10, _tierSettings.basePointsPerCorrect + streakBonus - penalty);
                _score += pointsAwarded;

                _audio.PlaySfx("sfx_correct");
                _dialogue.ShowCharacterLine("happy", $"太棒了！{current.explanation}");
            }
            else
            {
                _mistakeCount++;
                _streak = 0;
                _missedItemIds.Add(current.id);

                _audio.PlaySfx("sfx_wrong");
                _dialogue.ShowCharacterLine("encourage", $"沒關係，再記住一次：{current.explanation}");
            }

            _currentIndex++;
            bool failedOut = _tierSettings.maxMistakesBeforeFail > 0 &&
                             _mistakeCount >= _tierSettings.maxMistakesBeforeFail;
            bool finished = failedOut || _currentIndex >= _sessionQuestions.Count;

            var feedback = new AnswerFeedback(
                isCorrect: isCorrect,
                expectedAnswer: current.answer,
                explanation: current.explanation,
                pointsAwarded: pointsAwarded,
                isSessionFinished: finished);

            AnswerEvaluated?.Invoke(submission, feedback);

            if (!finished)
            {
                PresentCurrentQuestion();
            }
            else
            {
                _isPlaying = false;
            }

            return feedback;
        }

        /// <inheritdoc />
        public MiniGameResult OnComplete()
        {
            if (_isCompleted)
            {
                return BuildResult();
            }

            _isPlaying = false;
            _isCompleted = true;

            MiniGameResult result = BuildResult();
            if (result.Passed)
            {
                _audio.PlaySfx("sfx_fanfare");
                _dialogue.ShowCharacterLine("celebrate", $"恭喜你完成了部首拼字，獲得 {result.StarsEarned} 顆星願星星！");
            }
            else
            {
                _audio.PlaySfx("sfx_complete_encourage");
                _dialogue.ShowCharacterLine("encourage", "你已經很努力了！我們再練習一次，星星就會亮起來！");
            }

            Completed?.Invoke(result);
            return result;
        }

        private void PresentCurrentQuestion()
        {
            QuestionItem q = _sessionQuestions[_currentIndex];
            _hintsUsedOnCurrentQuestion = 0;
            _eliminatedOptions.Clear();
            BuildDisplayOptions(q);

            if (!string.IsNullOrEmpty(q.audioText))
            {
                _audio.PlayVoice(q.audioText, _context.Language);
            }

            QuestionPresented?.Invoke(q, _currentDisplayOptions.AsReadOnly(), _currentIndex + 1, _sessionQuestions.Count);
        }

        private void BuildDisplayOptions(QuestionItem question)
        {
            _currentDisplayOptions.Clear();
            if (question.options == null || question.options.Count == 0)
            {
                return;
            }

            // Always include the correct answer, then fill up to optionCount with shuffled distractors.
            var distractors = new List<string>();
            for (int i = 0; i < question.options.Count; i++)
            {
                string opt = question.options[i];
                if (!string.Equals(opt, question.answer, StringComparison.Ordinal))
                {
                    distractors.Add(opt);
                }
            }

            Shuffle(distractors);

            _currentDisplayOptions.Add(question.answer);
            int distractorsNeeded = Math.Max(1, _tierSettings.optionCount - 1);
            for (int i = 0; i < distractors.Count && i < distractorsNeeded; i++)
            {
                _currentDisplayOptions.Add(distractors[i]);
            }

            Shuffle(_currentDisplayOptions);
        }

        private MiniGameResult BuildResult()
        {
            int answered = _correctCount + _mistakeCount;
            float accuracy = answered > 0 ? (float)_correctCount / answered : 0f;
            bool failedOut = _tierSettings.maxMistakesBeforeFail > 0 &&
                             _mistakeCount >= _tierSettings.maxMistakesBeforeFail;
            bool passed = !failedOut && answered > 0 && accuracy >= _tierSettings.passAccuracyThreshold;

            int stars = 0;
            if (passed)
            {
                if (accuracy >= 0.95f && _hintsUsedInSession == 0) stars = 3;
                else if (accuracy >= 0.8f) stars = 2;
                else stars = 1;
            }

            return new MiniGameResult(
                miniGameId: MiniGameId,
                passed: passed,
                totalAnswered: answered,
                correctCount: _correctCount,
                score: _score,
                starsEarned: stars,
                totalDurationMs: _totalDurationMs,
                missedItemIds: _missedItemIds.AsReadOnly());
        }

        private void Shuffle<T>(List<T> list)
        {
            for (int i = list.Count - 1; i > 0; i--)
            {
                int swapIndex = _rng.Next(i + 1);
                T temp = list[i];
                list[i] = list[swapIndex];
                list[swapIndex] = temp;
            }
        }
    }
}
