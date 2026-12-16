using System;
using System.Collections.Generic;
using StarWishPrince.Core;
using StarWishPrince.MiniGameFramework;

namespace StarWishPrince.AdventureWorld
{
    /// <summary>
    /// Island 5 ("星夜城堡 · 烏雲大魔王決戰"): Turn-based RPG Boss Battle built on <see cref="IMiniGame"/>.
    /// Correct answers fire a Golden Star Beam (with combo crits) damaging the Shadow Cloud King;
    /// wrong answers trigger a Shadow Cloud counter-attack against the Little Prince.
    /// </summary>
    public sealed class ShadowCloudBossMiniGame : IMiniGame
    {
        private readonly List<QuestionItem> _spellDeck = new List<QuestionItem>();
        private readonly List<string> _missedIds = new List<string>();

        private MiniGameContext _context;
        private IAudioFeedbackSink _audio;
        private IDialogueFeedbackSink _dialogue;

        private int _heroHp;
        private int _bossHp;
        private int _deckIndex;
        private int _combo;
        private int _answeredCount;
        private int _correctCount;
        private int _score;
        private long _totalDurationMs;
        private bool _isPlaying;
        private bool _isCompleted;

        /// <summary>Maximum HP of the Little Prince.</summary>
        public const int MaxHeroHp = 100;

        /// <summary>Maximum HP of the Shadow Cloud King.</summary>
        public const int MaxBossHp = 120;

        /// <inheritdoc />
        public string MiniGameId => "shadow_cloud_boss";

        /// <summary>Current Hero HP [0, 100].</summary>
        public int HeroHp => _heroHp;

        /// <summary>Current Shadow Cloud King HP [0, 120].</summary>
        public int BossHp => _bossHp;

        /// <summary>Current consecutive hit combo.</summary>
        public int ComboCount => _combo;

        /// <summary>Current active boss spell question.</summary>
        public QuestionItem CurrentSpellQuestion =>
            _isPlaying && _spellDeck.Count > 0
                ? _spellDeck[_deckIndex % _spellDeck.Count]
                : null;

        /// <inheritdoc />
        public event Action<AnswerSubmission, AnswerFeedback> AnswerEvaluated;

        /// <inheritdoc />
        public event Action<MiniGameResult> Completed;

        /// <summary>Raised when the Little Prince fires a Golden Star Beam (damageDealt, bossRemainingHp, isCrit).</summary>
        public event Action<int, int, bool> GoldenStarBeamFired;

        /// <summary>Raised when the Shadow Cloud King counter-attacks (damageTaken, heroRemainingHp).</summary>
        public event Action<int, int> HeroDamaged;

        /// <inheritdoc />
        public void Init(MiniGameContext context)
        {
            _context = context ?? throw new ArgumentNullException(nameof(context));
            _audio = _context.AudioSink ?? new NullAudioFeedbackSink();
            _dialogue = _context.DialogueSink ?? new NullDialogueFeedbackSink();

            _spellDeck.Clear();
            _missedIds.Clear();
            for (int i = 0; i < _context.Questions.Count; i++)
            {
                if (_context.Questions[i] != null) _spellDeck.Add(_context.Questions[i]);
            }

            _heroHp = MaxHeroHp;
            _bossHp = MaxBossHp;
            _deckIndex = 0;
            _combo = 0;
            _answeredCount = 0;
            _correctCount = 0;
            _score = 0;
            _totalDurationMs = 0;
            _isPlaying = false;
            _isCompleted = false;
        }

        /// <inheritdoc />
        public void Play()
        {
            if (_context == null) throw new InvalidOperationException("Init must be called before Play.");
            if (_spellDeck.Count == 0)
            {
                OnComplete();
                return;
            }

            _isPlaying = true;
            _dialogue.ShowCharacterLine("encourage", "烏雲大魔王現身了！答對漢字咒語，發射星願光束奪回星夜王冠！");
        }

        /// <inheritdoc />
        public AnswerFeedback OnAnswer(AnswerSubmission submission)
        {
            if (submission == null) throw new ArgumentNullException(nameof(submission));
            if (!_isPlaying || CurrentSpellQuestion == null)
            {
                throw new InvalidOperationException("ShadowCloudBossMiniGame is not active.");
            }

            QuestionItem q = CurrentSpellQuestion;
            bool ok = string.Equals(submission.SelectedAnswer, q.answer, StringComparison.Ordinal);
            _answeredCount++;
            _totalDurationMs += submission.ResponseTimeMs;

            int points = 0;
            if (ok)
            {
                _correctCount++;
                _combo++;
                bool isCrit = _combo >= 2;
                int damage = isCrit ? 40 : 30;
                _bossHp = Math.Max(0, _bossHp - damage);
                points = isCrit ? 200 : 150;
                _score += points;

                _audio.PlaySfx("sfx_star_beam");
                _dialogue.ShowCharacterLine("happy", $"星願光束命中！造成 {damage} 點傷害！{q.explanation}");
                GoldenStarBeamFired?.Invoke(damage, _bossHp, isCrit);
            }
            else
            {
                _combo = 0;
                const int bossAttack = 25;
                _heroHp = Math.Max(0, _heroHp - bossAttack);
                if (!_missedIds.Contains(q.id)) _missedIds.Add(q.id);

                _audio.PlaySfx("sfx_wrong");
                _dialogue.ShowCharacterLine("encourage", $"烏雲反擊了！正確答案是「{q.answer}」— {q.explanation}");
                HeroDamaged?.Invoke(bossAttack, _heroHp);
            }

            bool finished = _bossHp <= 0 || _heroHp <= 0;
            if (finished)
            {
                _isPlaying = false;
            }
            else
            {
                _deckIndex++;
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

            MiniGameResult result = BuildResult();
            if (result.Passed)
            {
                _audio.PlaySfx("sfx_fanfare");
                _dialogue.ShowCharacterLine("celebrate", "太不可思議了！你擊退了烏雲大魔王，奪回星夜王冠，讓星夜重圓！");
            }
            else
            {
                _audio.PlaySfx("sfx_complete_encourage");
                _dialogue.ShowCharacterLine("encourage", "先補充星光能量，我們再一起挑戰烏雲大魔王！");
            }

            Completed?.Invoke(result);
            return result;
        }

        private MiniGameResult BuildResult()
        {
            bool bossDefeated = _bossHp <= 0 && _heroHp > 0;
            int stars = !bossDefeated ? 0 : (_heroHp == MaxHeroHp ? 3 : (_heroHp >= 50 ? 2 : 1));

            return new MiniGameResult(
                MiniGameId,
                bossDefeated,
                _answeredCount,
                _correctCount,
                _score,
                stars,
                _totalDurationMs,
                _missedIds.AsReadOnly());
        }
    }
}
