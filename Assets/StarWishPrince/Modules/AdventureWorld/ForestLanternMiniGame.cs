using System;
using System.Collections.Generic;
using StarWishPrince.Core;
using StarWishPrince.MiniGameFramework;

namespace StarWishPrince.AdventureWorld
{
    /// <summary>
    /// Island 4 ("迷霧字林 · 點亮語文星燈"): Measure-word and homophone riddle mini-game
    /// built on <see cref="IMiniGame"/> where each solved riddle lights an enchanted forest lantern.
    /// </summary>
    public sealed class ForestLanternMiniGame : IMiniGame
    {
        private readonly List<QuestionItem> _questions = new List<QuestionItem>();
        private readonly List<string> _missedIds = new List<string>();

        private MiniGameContext _context;
        private IAudioFeedbackSink _audio;
        private IDialogueFeedbackSink _dialogue;

        private int _currentIndex;
        private int _litLanterns;
        private int _score;
        private long _totalDurationMs;
        private bool _isPlaying;
        private bool _isCompleted;

        /// <inheritdoc />
        public string MiniGameId => "forest_lantern_riddles";

        /// <summary>Number of forest lanterns currently lit.</summary>
        public int LitLanternCount => _litLanterns;

        /// <summary>Total lanterns in the forest path.</summary>
        public int TotalLanterns => _questions.Count;

        /// <summary>Active riddle question.</summary>
        public QuestionItem CurrentQuestion =>
            _isPlaying && _currentIndex >= 0 && _currentIndex < _questions.Count
                ? _questions[_currentIndex]
                : null;

        /// <inheritdoc />
        public event Action<AnswerSubmission, AnswerFeedback> AnswerEvaluated;

        /// <inheritdoc />
        public event Action<MiniGameResult> Completed;

        /// <summary>Raised when a lantern lights up (lanternIndex, totalLanterns).</summary>
        public event Action<int, int> LanternLit;

        /// <inheritdoc />
        public void Init(MiniGameContext context)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
            _audio = _context.AudioSink ?? new NullAudioFeedbackSink();
            _dialogue = _context.DialogueSink ?? new NullDialogueFeedbackSink();

            _questions.Clear();
            _missedIds.Clear();

            int takeCount = _context.Config != null
                ? Math.Min(_context.Config.GetTierSettings(_context.StartingTier).questionCount, _context.Questions.Count)
                : _context.Questions.Count;

            for (int i = 0; i < takeCount; i++)
            {
                if (_context.Questions[i] != null) _questions.Add(_context.Questions[i]);
            }

            _currentIndex = 0;
            _litLanterns = 0;
            _score = 0;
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
            _dialogue.ShowCharacterLine("happy", "答對森林貓頭鷹長老的謎題，點亮全部星燈即可穿越迷霧！");
        }

        /// <inheritdoc />
        public AnswerFeedback OnAnswer(AnswerSubmission submission)
        {
            if (submission == null) throw new ArgumentNullException(nameof(submission));
            if (!_isPlaying || CurrentQuestion == null)
            {
                throw new InvalidOperationException("ForestLanternMiniGame is not active.");
            }

            QuestionItem q = CurrentQuestion;
            bool ok = string.Equals(submission.SelectedAnswer, q.answer, StringComparison.Ordinal);
            _totalDurationMs += submission.ResponseTimeMs;

            int points = 0;
            if (ok)
            {
                _litLanterns++;
                points = 100;
                _score += points;
                _audio.PlaySfx("sfx_correct");
                _dialogue.ShowCharacterLine("happy", $"星燈亮起來了！{q.explanation}");
                LanternLit?.Invoke(_litLanterns, _questions.Count);
            }
            else
            {
                _missedIds.Add(q.id);
                _audio.PlaySfx("sfx_wrong");
                _dialogue.ShowCharacterLine("encourage", $"正確答案是「{q.answer}」— {q.explanation}");
            }

            _currentIndex++;
            bool finished = _currentIndex >= _questions.Count;
            if (finished) _isPlaying = false;

            var fb = new AnswerFeedback(ok, q.answer, q.explanation, points, finished);
            AnswerEvaluated?.Invoke(submission, fb);
            return fb;
        }

        /// <inheritdoc />
        public MiniGameResult OnComplete()
        {
            if (_isCompleted) return BuildResult();

            _isPlaying = false;
            _isCompleted = true;
            MiniGameResult result = BuildResult();
            _audio.PlaySfx(result.Passed ? "sfx_fanfare" : "sfx_complete_encourage");
            Completed?.Invoke(result);
            return result;
        }

        private MiniGameResult BuildResult()
        {
            int total = _questions.Count;
            float acc = total > 0 ? (float)_litLanterns / total : 0f;
            bool passed = total > 0 && acc >= 0.6f;
            int stars = !passed ? 0 : (acc >= 0.95f ? 3 : (acc >= 0.8f ? 2 : 1));

            return new MiniGameResult(
                MiniGameId,
                passed,
                total,
                _litLanterns,
                _score,
                stars,
                _totalDurationMs,
                _missedIds.AsReadOnly());
        }
    }
}
