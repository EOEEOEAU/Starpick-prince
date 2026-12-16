using System.Collections.Generic;
using System.IO;
using NUnit.Framework;
using StarWishPrince.Core;
using StarWishPrince.LearningAnalytics;
using StarWishPrince.MiniGameFramework;
using StarWishPrince.MiniGames.RadicalMatching;
using UnityEngine;

namespace StarWishPrince.Tests.EditMode
{
    /// <summary>
    /// Unit tests for <see cref="RadicalMatchingMiniGame"/>, <see cref="LegacyMiniGameAdapter"/>,
    /// and <see cref="LocalJsonAnalyticsService"/>.
    /// </summary>
    [TestFixture]
    public class RadicalMatchingAndFrameworkTests
    {
        private MiniGameConfig _config;

        [SetUp]
        public void SetUp()
        {
            _config = MiniGameConfig.CreateDefaultRuntime("radical_matching", "部首拼字");
        }

        [TearDown]
        public void TearDown()
        {
            if (_config != null)
            {
                Object.DestroyImmediate(_config);
            }
        }

        [Test]
        public void RadicalMatching_FullPerfectSession_AwardsThreeStarsAndPasses()
        {
            List<QuestionItem> questions = CreateSampleQuestions(5);
            var game = new RadicalMatchingMiniGame(randomSeed: 42);
            var context = new MiniGameContext(_config, questions, DifficultyTier.Easy);

            game.Init(context);
            game.Play();

            for (int i = 0; i < 5; i++)
            {
                QuestionItem current = game.CurrentQuestion;
                Assert.IsNotNull(current);
                Assert.AreEqual(3, game.CurrentOptions.Count); // Easy tier shows 3 options.

                AnswerFeedback feedback = game.OnAnswer(
                    new AnswerSubmission(current.id, current.skillCode, current.answer, 3500, 0));

                Assert.IsTrue(feedback.IsCorrect);
                Assert.AreEqual(i == 4, feedback.IsSessionFinished);
            }

            MiniGameResult result = game.OnComplete();
            Assert.IsTrue(result.Passed);
            Assert.AreEqual(5, result.CorrectCount);
            Assert.AreEqual(3, result.StarsEarned);
            Assert.Greater(result.Score, 500);
        }

        [Test]
        public void RadicalMatching_RequestHint_EliminatesWrongOptionAndReducesPoints()
        {
            List<QuestionItem> questions = CreateSampleQuestions(2);
            var game = new RadicalMatchingMiniGame(randomSeed: 7);
            game.Init(new MiniGameContext(_config, questions, DifficultyTier.Easy));
            game.Play();

            RadicalHintResult hint = game.RequestHint();
            Assert.IsTrue(hint.Granted);
            Assert.IsNotEmpty(hint.EliminatedOption);
            Assert.AreNotEqual(game.CurrentQuestion.answer, hint.EliminatedOption);
            Assert.AreEqual(2, hint.HintsRemaining);

            AnswerFeedback feedback = game.OnAnswer(
                new AnswerSubmission(game.CurrentQuestion.id, "RADICAL_MATCH", game.CurrentQuestion.answer, 4000, 1));

            Assert.IsTrue(feedback.IsCorrect);
            Assert.AreEqual(85, feedback.PointsAwarded); // 100 base - 15 Easy hint penalty
        }

        [Test]
        public void LegacyMiniGameAdapter_WrapsLegacyControllerThroughIMiniGame()
        {
            var fakeLegacy = new FakeLegacyMiniGame();
            var adapter = new LegacyMiniGameAdapter(fakeLegacy);
            var context = new MiniGameContext(_config, CreateSampleQuestions(2), DifficultyTier.Easy);

            adapter.Init(context);
            adapter.Play();
            Assert.IsTrue(fakeLegacy.Started);

            AnswerFeedback fb = adapter.OnAnswer(new AnswerSubmission("L1", "LEGACY", "正確", 2000));
            Assert.IsTrue(fb.IsCorrect);

            MiniGameResult res = adapter.OnComplete();
            Assert.IsTrue(fakeLegacy.Stopped);
            Assert.AreEqual("LegacyWordMatch", res.MiniGameId);
            Assert.AreEqual(100, res.Score);
        }

        [Test]
        public void LocalJsonAnalyticsService_EnforcesParentalConsentAndExportsSafely()
        {
            string tempFile = Path.Combine(Path.GetTempPath(), $"starwish_test_{System.Guid.NewGuid():N}.json");
            try
            {
                var analytics = new LocalJsonAnalyticsService(tempFile, "anon_01", "小王子");
                analytics.LogAttempt("RAD-001", "RADICAL_MATCH", true, 3200, 0);
                analytics.LogAttempt("RAD-002", "RADICAL_MATCH", false, 8100, 1);

                Assert.Throws<System.InvalidOperationException>(() => analytics.ExportSummaryJson(enforceConsent: true));

                analytics.HasParentalExportConsent = true;
                string summaryJson = analytics.ExportSummaryJson(enforceConsent: true);
                string csv = analytics.ExportCsv(enforceConsent: true);

                StringAssert.Contains("RADICAL_MATCH", summaryJson);
                StringAssert.Contains("RAD-002", summaryJson);
                StringAssert.Contains("anon_01,RAD-001,RADICAL_MATCH,true,3200,0", csv);

                analytics.ClearAllData();
                Assert.AreEqual(0, analytics.GetStoredAttempts().Count);
                Assert.IsFalse(File.Exists(tempFile));
            }
            finally
            {
                if (File.Exists(tempFile)) File.Delete(tempFile);
            }
        }

        private static List<QuestionItem> CreateSampleQuestions(int count)
        {
            var list = new List<QuestionItem>();
            for (int i = 0; i < count; i++)
            {
                list.Add(new QuestionItem
                {
                    id = $"RAD-TEST-{i:000}",
                    skillCode = "RADICAL_MATCH",
                    gradeLevel = "P1",
                    difficulty = 1,
                    type = "radical_match",
                    prompt = $"測試題目 {i + 1}",
                    options = new List<string> { "氵", "日", "木", "火" },
                    answer = "氵",
                    explanation = "三點水和水有關。",
                    audioText = "測試語音"
                });
            }

            return list;
        }

        private sealed class FakeLegacyMiniGame : ILegacyMiniGame
        {
            public string LegacyName => "LegacyWordMatch";
            public bool Started { get; private set; }
            public bool Stopped { get; private set; }
            private int _score;

            public void StartLegacyGame(int difficultyIndex) => Started = true;

            public bool SubmitLegacyAnswer(string answerText)
            {
                if (answerText == "正確")
                {
                    _score += 100;
                    return true;
                }

                return false;
            }

            public int GetLegacyScore() => _score;
            public void StopLegacyGame() => Stopped = true;
        }
    }
}
