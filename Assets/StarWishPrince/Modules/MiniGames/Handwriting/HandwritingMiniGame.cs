using System;
using System.Collections.Generic;
using StarWishPrince.Core;
using StarWishPrince.MiniGameFramework;

namespace StarWishPrince.MiniGames.Handwriting
{
    /// <summary>
    /// "筆順寫字" (Traditional Chinese Handwriting & Stroke-Order) mini-game built on <see cref="IMiniGame"/>.
    /// Automatically activates a ghost-trace hint after 2 consecutive misses on a stroke.
    /// </summary>
    public sealed class HandwritingMiniGame : IMiniGame
    {
        private readonly IReadOnlyList<CharacterStrokeSpec> _characterSpecs;
        private readonly StrokeMatchSettings _matchSettings;

        private MiniGameContext _context;
        private IAudioFeedbackSink _audio;
        private IDialogueFeedbackSink _dialogue;

        private int _charIndex;
        private int _strokeIndex;
        private int _consecutiveStrokeMisses;
        private int _completedCharacters;
        private int _totalMistakes;
        private int _score;
        private long _totalDurationMs;
        private readonly List<string> _missedCharacters = new List<string>();
        private bool _isPlaying;
        private bool _isCompleted;

        /// <inheritdoc />
        public string MiniGameId => _context?.Config != null ? _context.Config.miniGameId : "handwriting_stroke_order";

        /// <summary>Currently active character spec.</summary>
        public CharacterStrokeSpec CurrentCharacter =>
            _isPlaying && _charIndex >= 0 && _charIndex < _characterSpecs.Count
                ? _characterSpecs[_charIndex]
                : null;

        /// <summary>Zero-based index of the stroke currently expected.</summary>
        public int CurrentStrokeIndex => _strokeIndex;

        /// <summary>True when the child has missed the current stroke at least twice and should see an animated guide.</summary>
        public bool ShouldShowGhostTraceHint => _consecutiveStrokeMisses >= 2;

        /// <inheritdoc />
        public event Action<AnswerSubmission, AnswerFeedback> AnswerEvaluated;

        /// <inheritdoc />
        public event Action<MiniGameResult> Completed;

        /// <summary>Raised whenever a stroke is evaluated (character, strokeIndex, result, ghostHintActive).</summary>
        public event Action<string, int, StrokeMatchResult, bool> StrokeEvaluated;

        /// <summary>
        /// Creates a new <see cref="HandwritingMiniGame"/>.
        /// </summary>
        public HandwritingMiniGame(
            IReadOnlyList<CharacterStrokeSpec> characterSpecs,
            StrokeMatchSettings matchSettings = null)
        {
            _characterSpecs = characterSpecs ?? Array.Empty<CharacterStrokeSpec>();
            _matchSettings = matchSettings ?? new StrokeMatchSettings();
        }

        /// <inheritdoc />
        public void Init(MiniGameContext context)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
            _audio = _context.AudioSink ?? new NullAudioFeedbackSink();
            _dialogue = _context.DialogueSink ?? new NullDialogueFeedbackSink();

            _charIndex = 0;
            _strokeIndex = 0;
            _consecutiveStrokeMisses = 0;
            _completedCharacters = 0;
            _totalMistakes = 0;
            _score = 0;
            _totalDurationMs = 0;
            _missedCharacters.Clear();
            _isPlaying = false;
            _isCompleted = false;
        }

        /// <inheritdoc />
        public void Play()
        {
            if (_context == null) throw new InvalidOperationException("Init must be called before Play.");
            if (_characterSpecs.Count == 0)
            {
                OnComplete();
                return;
            }

            _isPlaying = true;
            _dialogue.ShowCharacterLine("happy", $"一起來寫「{CurrentCharacter.character}」字吧！");
        }

        /// <summary>
        /// Evaluates a single drawn stroke against the current character's expected stroke.
        /// </summary>
        public StrokeMatchResult SubmitStroke(IReadOnlyList<StrokePoint2D> drawnPoints, long strokeDurationMs = 1500)
        {
            if (!_isPlaying || CurrentCharacter == null)
            {
                throw new InvalidOperationException("Handwriting mini-game is not active.");
            }

            CharacterStrokeSpec spec = CurrentCharacter;
            StrokeDefinition expected = spec.strokes[_strokeIndex];
            StrokeMatchResult result = StrokeMatcher.Evaluate(drawnPoints, expected, _matchSettings);
            _totalDurationMs += Math.Max(0, strokeDurationMs);

            if (result.IsMatch)
            {
                _consecutiveStrokeMisses = 0;
                _strokeIndex++;
                _score += 30;
                _audio.PlaySfx("sfx_stroke_ok");

                bool charDone = _strokeIndex >= spec.strokes.Count;
                StrokeEvaluated?.Invoke(spec.character, _strokeIndex - 1, result, false);

                if (charDone)
                {
                    OnAnswer(new AnswerSubmission(
                        itemId: $"HW-{spec.character}",
                        skillCode: "HANDWRITING_STROKE_ORDER",
                        selectedAnswer: spec.character,
                        responseTimeMs: strokeDurationMs,
                        hintsUsed: 0));
                }
            }
            else
            {
                _consecutiveStrokeMisses++;
                _totalMistakes++;
                _audio.PlaySfx("sfx_wrong");

                if (!_missedCharacters.Contains(spec.character))
                {
                    _missedCharacters.Add(spec.character);
                }

                if (ShouldShowGhostTraceHint)
                {
                    _dialogue.ShowCharacterLine("hint", $"跟著發光虛線畫「{expected.strokeName}」吧！");
                }
                else
                {
                    _dialogue.ShowCharacterLine("encourage", result.FeedbackMessage);
                }

                StrokeEvaluated?.Invoke(spec.character, _strokeIndex, result, ShouldShowGhostTraceHint);
            }

            return result;
        }

        /// <inheritdoc />
        public AnswerFeedback OnAnswer(AnswerSubmission submission)
        {
            if (submission == null) throw new ArgumentNullException(nameof(submission));

            CharacterStrokeSpec spec = CurrentCharacter;
            bool isCorrect = spec != null && string.Equals(submission.SelectedAnswer, spec.character, StringComparison.Ordinal);

            int points = 0;
            if (isCorrect)
            {
                _completedCharacters++;
                points = 100;
                _score += points;
                _audio.PlaySfx("sfx_correct");
                _dialogue.ShowCharacterLine("happy", $"太厲害了！你完美寫出了「{spec.character}」字！");
            }

            _charIndex++;
            _strokeIndex = 0;
            _consecutiveStrokeMisses = 0;

            bool finished = _charIndex >= _characterSpecs.Count;
            if (finished)
            {
                _isPlaying = false;
            }

            var feedback = new AnswerFeedback(
                isCorrect: isCorrect,
                expectedAnswer: spec != null ? spec.character : string.Empty,
                explanation: spec != null ? $"共 {spec.strokes.Count} 畫" : string.Empty,
                pointsAwarded: points,
                isSessionFinished: finished);

            AnswerEvaluated?.Invoke(submission, feedback);
            return feedback;
        }

        /// <inheritdoc />
        public MiniGameResult OnComplete()
        {
            if (_isCompleted) return BuildResult();

            _isPlaying = false;
            _isCompleted = true;
            MiniGameResult result = BuildResult();
            _audio.PlaySfx("sfx_fanfare");
            Completed?.Invoke(result);
            return result;
        }

        private MiniGameResult BuildResult()
        {
            int total = _characterSpecs.Count;
            bool passed = total > 0 && _completedCharacters >= total;
            int stars = !passed ? 0 : (_totalMistakes == 0 ? 3 : (_totalMistakes <= 3 ? 2 : 1));

            return new MiniGameResult(
                miniGameId: MiniGameId,
                passed: passed,
                totalAnswered: total,
                correctCount: _completedCharacters,
                score: _score,
                starsEarned: stars,
                totalDurationMs: _totalDurationMs,
                missedItemIds: _missedCharacters.AsReadOnly());
        }
    }
}
