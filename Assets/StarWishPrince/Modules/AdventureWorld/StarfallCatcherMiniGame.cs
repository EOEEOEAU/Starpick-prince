using System;
using System.Collections.Generic;
using StarWishPrince.Core;
using StarWishPrince.MiniGameFramework;

namespace StarWishPrince.AdventureWorld
{
    /// <summary>
    /// Represents a single falling word-star entity in normalised arena space (x in [0,1], y in [0,1]).
    /// </summary>
    public sealed class FallingWordStar
    {
        /// <summary>Horizontal normalised coordinate [0, 1].</summary>
        public float X { get; set; }

        /// <summary>Vertical normalised coordinate (0 = top, 1 = bottom).</summary>
        public float Y { get; set; }

        /// <summary>Vertical fall speed in normalised units per second.</summary>
        public float SpeedPerSecond { get; set; }

        /// <summary>Displayed Traditional Chinese character or word.</summary>
        public string Word { get; }

        /// <summary>True when this star holds the correct answer for the active prompt.</summary>
        public bool IsCorrectAnswer { get; }

        /// <summary>Creates a new <see cref="FallingWordStar"/>.</summary>
        public FallingWordStar(float x, float y, float speedPerSecond, string word, bool isCorrectAnswer)
        {
            X = x;
            Y = y;
            SpeedPerSecond = speedPerSecond;
            Word = word;
            IsCorrectAnswer = isCorrectAnswer;
        }
    }

    /// <summary>
    /// Island 2 ("燈籠星橋 · 流星詞語捕手"): Real-time action mini-game built on <see cref="IMiniGame"/>.
    /// The Little Prince steers a star-boat horizontally to catch falling stars carrying the correct
    /// word while dodging wrong meteors.
    /// </summary>
    public sealed class StarfallCatcherMiniGame : IMiniGame
    {
        private readonly Random _rng;
        private readonly List<QuestionItem> _questions = new List<QuestionItem>();
        private readonly List<FallingWordStar> _activeStars = new List<FallingWordStar>();
        private readonly List<string> _missedItemIds = new List<string>();

        private MiniGameContext _context;
        private IAudioFeedbackSink _audio;
        private IDialogueFeedbackSink _dialogue;

        private int _questionIndex;
        private int _hp = 3;
        private int _correctCount;
        private int _answeredCount;
        private int _score;
        private float _boatX = 0.5f;
        private long _totalDurationMs;
        private bool _isPlaying;
        private bool _isCompleted;

        /// <inheritdoc />
        public string MiniGameId => "starfall_word_catcher";

        /// <summary>Remaining star-boat hearts (0-3).</summary>
        public int RemainingHp => _hp;

        /// <summary>Current normalised boat X position [0.08, 0.92].</summary>
        public float BoatNormalizedX => _boatX;

        /// <summary>Currently falling word stars in the sky.</summary>
        public IReadOnlyList<FallingWordStar> ActiveStars => _activeStars.AsReadOnly();

        /// <summary>Active question prompt.</summary>
        public QuestionItem CurrentQuestion =>
            _isPlaying && _questionIndex >= 0 && _questionIndex < _questions.Count
                ? _questions[_questionIndex]
                : null;

        /// <inheritdoc />
        public event Action<AnswerSubmission, AnswerFeedback> AnswerEvaluated;

        /// <inheritdoc />
        public event Action<MiniGameResult> Completed;

        /// <summary>Creates a new <see cref="StarfallCatcherMiniGame"/>.</summary>
        public StarfallCatcherMiniGame(int? randomSeed = null)
        {
            _rng = randomSeed.HasValue ? new Random(randomSeed.Value) : new Random();
        }

        /// <inheritdoc />
        public void Init(MiniGameContext context)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
            _audio = _context.AudioSink ?? new NullAudioFeedbackSink();
            _dialogue = _context.DialogueSink ?? new NullDialogueFeedbackSink();

            _questions.Clear();
            _activeStars.Clear();
            _missedItemIds.Clear();

            for (int i = 0; i < _context.Questions.Count; i++)
            {
                if (_context.Questions[i] != null) _questions.Add(_context.Questions[i]);
            }

            _questionIndex = 0;
            _hp = 3;
            _correctCount = 0;
            _answeredCount = 0;
            _score = 0;
            _boatX = 0.5f;
            _totalDurationMs = 0;
            _isPlaying = false;
            _isCompleted = false;
        }

        /// <inheritdoc />
        public void Play()
        {
            if (_context == null) throw new InvalidOperationException("Init must be called before Play.");
            if (_questions.Count == 0)
            {
                OnComplete();
                return;
            }

            _isPlaying = true;
            SpawnWaveForCurrentQuestion();
        }

        /// <summary>
        /// Advances the real-time starfall simulation by <paramref name="deltaTime"/> seconds
        /// with the star-boat steered to <paramref name="targetBoatX"/> (normalised [0, 1]).
        /// </summary>
        public void Tick(float deltaTime, float targetBoatX)
        {
            if (!_isPlaying || CurrentQuestion == null || deltaTime <= 0f) return;

            _boatX = Math.Max(0.08f, Math.Min(0.92f, targetBoatX));
            _totalDurationMs += (long)(deltaTime * 1000f);

            const float catchMinY = 0.80f;
            const float catchMaxY = 0.94f;
            const float catchHalfWidth = 0.11f;

            bool anyOnScreen = false;
            for (int i = _activeStars.Count - 1; i >= 0; i--)
            {
                FallingWordStar star = _activeStars[i];
                star.Y += star.SpeedPerSecond * deltaTime;

                if (star.Y >= catchMinY && star.Y <= catchMaxY && Math.Abs(star.X - _boatX) <= catchHalfWidth)
                {
                    QuestionItem q = CurrentQuestion;
                    _activeStars.RemoveAt(i);
                    AnswerFeedback fb = OnAnswer(new AnswerSubmission(q.id, q.skillCode, star.Word, (long)(deltaTime * 1000f)));
                    if (fb.IsSessionFinished) return;
                    if (fb.IsCorrect) return; // Wave respawned for next question.
                    continue;
                }

                if (star.Y < 1.08f) anyOnScreen = true;
            }

            if (!anyOnScreen && _isPlaying)
            {
                SpawnWaveForCurrentQuestion();
            }
        }

        /// <inheritdoc />
        public AnswerFeedback OnAnswer(AnswerSubmission submission)
        {
            if (submission == null) throw new ArgumentNullException(nameof(submission));
            if (!_isPlaying || CurrentQuestion == null)
            {
                throw new InvalidOperationException("StarfallCatcherMiniGame is not active.");
            }

            QuestionItem q = CurrentQuestion;
            bool ok = string.Equals(submission.SelectedAnswer, q.answer, StringComparison.Ordinal);
            _answeredCount++;

            int points = 0;
            if (ok)
            {
                _correctCount++;
                points = 120;
                _score += points;
                _questionIndex++;
                _audio.PlaySfx("sfx_correct");
                _dialogue.ShowCharacterLine("happy", $"接住了正確流星「{q.answer}」！星燈亮起來了！");
            }
            else
            {
                _hp = Math.Max(0, _hp - 1);
                if (!_missedItemIds.Contains(q.id)) _missedItemIds.Add(q.id);
                _audio.PlaySfx("sfx_wrong");
                _dialogue.ShowCharacterLine("encourage", $"哎呀！「{submission.SelectedAnswer}」不是答案，小心躲開錯誤流星！");
            }

            bool finished = _hp <= 0 || _questionIndex >= _questions.Count;
            if (finished)
            {
                _isPlaying = false;
                _activeStars.Clear();
            }
            else if (ok)
            {
                SpawnWaveForCurrentQuestion();
            }

            var feedback = new AnswerFeedback(ok, q.answer, q.explanation, points, finished);
            AnswerEvaluated?.Invoke(submission, feedback);
            return feedback;
        }

        /// <inheritdoc />
        public MiniGameResult OnComplete()
        {
            if (_isCompleted) return BuildResult();

            _isPlaying = false;
            _isCompleted = true;
            _activeStars.Clear();

            MiniGameResult result = BuildResult();
            _audio.PlaySfx(result.Passed ? "sfx_fanfare" : "sfx_complete_encourage");
            Completed?.Invoke(result);
            return result;
        }

        private void SpawnWaveForCurrentQuestion()
        {
            _activeStars.Clear();
            QuestionItem q = CurrentQuestion;
            if (q == null || q.options == null || q.options.Count == 0) return;

            var options = new List<string>(q.options);
            // Limit to 3 lanes for clean readability on mobile & tablet screens.
            if (options.Count > 3)
            {
                var trimmed = new List<string> { q.answer };
                for (int i = 0; i < options.Count && trimmed.Count < 3; i++)
                {
                    if (!string.Equals(options[i], q.answer, StringComparison.Ordinal))
                    {
                        trimmed.Add(options[i]);
                    }
                }

                options = trimmed;
            }

            for (int i = options.Count - 1; i > 0; i--)
            {
                int swap = _rng.Next(i + 1);
                string tmp = options[i];
                options[i] = options[swap];
                options[swap] = tmp;
            }

            float[] lanes = { 0.20f, 0.50f, 0.80f };
            float baseSpeed = _context.StartingTier == DifficultyTier.Hard ? 0.36f
                : (_context.StartingTier == DifficultyTier.Medium ? 0.28f : 0.22f);

            for (int i = 0; i < options.Count; i++)
            {
                float laneX = lanes[i % lanes.Length];
                float startY = -0.05f - (i * 0.14f);
                _activeStars.Add(new FallingWordStar(
                    laneX,
                    startY,
                    baseSpeed,
                    options[i],
                    string.Equals(options[i], q.answer, StringComparison.Ordinal)));
            }
        }

        private MiniGameResult BuildResult()
        {
            bool passed = _hp > 0 && _questionIndex >= _questions.Count && _questions.Count > 0;
            int stars = !passed ? 0 : (_hp == 3 ? 3 : (_hp == 2 ? 2 : 1));

            return new MiniGameResult(
                MiniGameId,
                passed,
                _answeredCount,
                _correctCount,
                _score,
                stars,
                _totalDurationMs,
                _missedItemIds.AsReadOnly());
        }
    }
}
