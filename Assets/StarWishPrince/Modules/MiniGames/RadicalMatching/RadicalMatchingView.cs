using System;
using System.Collections.Generic;
using System.Diagnostics;
using StarWishPrince.AdaptiveDifficulty;
using StarWishPrince.ContentPipeline;
using StarWishPrince.Core;
using StarWishPrince.LearningAnalytics;
using StarWishPrince.MiniGameFramework;
using UnityEngine;
using UnityEngine.UI;
using Debug = UnityEngine.Debug;

namespace StarWishPrince.MiniGames.RadicalMatching
{
    /// <summary>
    /// Scene/prefab controller wiring <see cref="RadicalMatchingMiniGame"/>, <see cref="MiniGameRunner"/>,
    /// <see cref="AdaptiveDifficultyEngine"/>, and <see cref="LocalJsonAnalyticsService"/> together.
    /// </summary>
    public class RadicalMatchingView : MonoBehaviour
    {
        [Header("Core References")]
        [SerializeField] private MiniGameRunner runner;
        [SerializeField] private MiniGameConfig miniGameConfig;
        [SerializeField] private TextAsset sampleQuestionBankJson;

        [Header("UI Elements")]
        [SerializeField] private Text promptText;
        [SerializeField] private Text progressText;
        [SerializeField] private Text feedbackText;
        [SerializeField] private Text hintsRemainingText;
        [SerializeField] private Button hintButton;
        [SerializeField] private RadicalDropSlot dropSlot;
        [SerializeField] private List<RadicalTileDraggable> tileSlots = new List<RadicalTileDraggable>();

        private RadicalMatchingMiniGame _miniGame;
        private IAdaptiveDifficultyEngine _adaptiveEngine;
        private IAnalytics _analytics;
        private QuestionBankRepository _repository;
        private readonly Stopwatch _questionStopwatch = new Stopwatch();
        private int _hintsUsedCurrentQuestion;

        private void Awake()
        {
            _adaptiveEngine = new AdaptiveDifficultyEngine(initialDifficulty: 2);
            _analytics = new LocalJsonAnalyticsService();
            _repository = new QuestionBankRepository();

            if (sampleQuestionBankJson != null)
            {
                var importer = new QuestionContentImporter();
                QuestionImportResult importResult = importer.ImportFromJson(sampleQuestionBankJson.text);
                _repository.UpsertRange(importResult.ValidItems);
            }

            if (dropSlot != null)
            {
                dropSlot.RadicalDropped += HandleRadicalSelected;
            }

            for (int i = 0; i < tileSlots.Count; i++)
            {
                if (tileSlots[i] != null)
                {
                    tileSlots[i].Tapped += HandleRadicalSelected;
                }
            }

            if (hintButton != null)
            {
                hintButton.onClick.AddListener(HandleHintClicked);
            }
        }

        private void Start()
        {
            StartSession();
        }

        /// <summary>
        /// Starts a new adaptive session of 部首拼字.
        /// </summary>
        public void StartSession()
        {
            if (runner == null)
            {
                Debug.LogError("[RadicalMatchingView] MiniGameRunner is not assigned.");
                return;
            }

            MiniGameConfig config = miniGameConfig != null
                ? miniGameConfig
                : MiniGameConfig.CreateDefaultRuntime();

            DifficultyTier tier = _adaptiveEngine.CurrentTier;
            DifficultyTierSettings tierSettings = config.GetTierSettings(tier);

            IReadOnlyList<QuestionItem> pool = _repository.Query(config.targetSkillCodes, config.requiredTags);
            IReadOnlyList<QuestionItem> selected = _adaptiveEngine.SelectNextQuestions(
                pool,
                tierSettings.questionCount,
                DateTime.UtcNow);

            _miniGame = new RadicalMatchingMiniGame();
            _miniGame.QuestionPresented += HandleQuestionPresented;

            runner.OnAnyAnswerEvaluated -= HandleAnswerEvaluated;
            runner.OnAnyAnswerEvaluated += HandleAnswerEvaluated;
            runner.OnAnyMiniGameCompleted -= HandleSessionCompleted;
            runner.OnAnyMiniGameCompleted += HandleSessionCompleted;

            var context = new MiniGameContext(
                config: config,
                questions: selected,
                startingTier: tier,
                language: LanguageCode.CantoneseHK);

            runner.Run(_miniGame, context);
        }

        private void HandleQuestionPresented(
            QuestionItem question,
            IReadOnlyList<string> options,
            int currentNumber,
            int totalCount)
        {
            _hintsUsedCurrentQuestion = 0;
            _questionStopwatch.Restart();

            if (promptText != null) promptText.text = question.prompt;
            if (progressText != null) progressText.text = $"{currentNumber} / {totalCount}";
            if (feedbackText != null) feedbackText.text = string.Empty;

            UpdateHintsLabel();

            for (int i = 0; i < tileSlots.Count; i++)
            {
                if (tileSlots[i] == null) continue;
                if (i < options.Count)
                {
                    tileSlots[i].Bind(options[i]);
                }
                else
                {
                    tileSlots[i].gameObject.SetActive(false);
                }
            }
        }

        private void HandleRadicalSelected(string radical)
        {
            if (_miniGame == null || _miniGame.CurrentQuestion == null || !runner.IsRunning)
            {
                return;
            }

            _questionStopwatch.Stop();
            QuestionItem current = _miniGame.CurrentQuestion;

            var submission = new AnswerSubmission(
                itemId: current.id,
                skillCode: current.skillCode,
                selectedAnswer: radical,
                responseTimeMs: _questionStopwatch.ElapsedMilliseconds,
                hintsUsed: _hintsUsedCurrentQuestion);

            runner.SubmitAnswer(submission);
        }

        private void HandleHintClicked()
        {
            if (_miniGame == null) return;

            RadicalHintResult hint = _miniGame.RequestHint();
            if (!hint.Granted) return;

            _hintsUsedCurrentQuestion++;
            UpdateHintsLabel();

            if (!string.IsNullOrEmpty(hint.EliminatedOption))
            {
                for (int i = 0; i < tileSlots.Count; i++)
                {
                    if (tileSlots[i] != null &&
                        string.Equals(tileSlots[i].RadicalValue, hint.EliminatedOption, StringComparison.Ordinal))
                    {
                        tileSlots[i].MarkEliminated();
                        break;
                    }
                }
            }
        }

        private void HandleAnswerEvaluated(AnswerSubmission submission, AnswerFeedback feedback)
        {
            _adaptiveEngine.RecordAttempt(
                submission.ItemId,
                submission.SkillCode,
                feedback.IsCorrect,
                submission.ResponseTimeMs,
                submission.HintsUsed,
                DateTime.UtcNow);

            _analytics.LogAttempt(
                submission.ItemId,
                submission.SkillCode,
                feedback.IsCorrect,
                submission.ResponseTimeMs,
                submission.HintsUsed);

            if (feedbackText != null)
            {
                feedbackText.text = feedback.IsCorrect
                    ? $"答對了！+{feedback.PointsAwarded} 分 — {feedback.Explanation}"
                    : $"再加油！正確部首是「{feedback.ExpectedAnswer}」— {feedback.Explanation}";
            }
        }

        private void HandleSessionCompleted(MiniGameResult result)
        {
            if (feedbackText != null)
            {
                feedbackText.text = $"完成！得分：{result.Score}，星星：{result.StarsEarned}/3，準確率：{Mathf.RoundToInt(result.Accuracy * 100f)}%";
            }
        }

        private void UpdateHintsLabel()
        {
            if (hintsRemainingText != null && _miniGame != null)
            {
                hintsRemainingText.text = _miniGame.HintsRemaining < 0
                    ? "提示：無限"
                    : $"提示：{_miniGame.HintsRemaining}";
            }
        }

        private void OnDestroy()
        {
            if (dropSlot != null) dropSlot.RadicalDropped -= HandleRadicalSelected;
            for (int i = 0; i < tileSlots.Count; i++)
            {
                if (tileSlots[i] != null) tileSlots[i].Tapped -= HandleRadicalSelected;
            }

            if (hintButton != null) hintButton.onClick.RemoveListener(HandleHintClicked);
            if (_miniGame != null) _miniGame.QuestionPresented -= HandleQuestionPresented;
            if (runner != null)
            {
                runner.OnAnyAnswerEvaluated -= HandleAnswerEvaluated;
                runner.OnAnyMiniGameCompleted -= HandleSessionCompleted;
            }
        }
    }
}
