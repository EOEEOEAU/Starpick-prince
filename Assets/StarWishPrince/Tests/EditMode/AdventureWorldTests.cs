using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using NUnit.Framework;
using StarWishPrince.AdventureWorld;
using StarWishPrince.Core;

namespace StarWishPrince.Tests.EditMode
{
    /// <summary>
    /// Unit tests for the 5-island Adventure World C# module:
    /// <see cref="AdventureWorldManager"/>, <see cref="StarfallCatcherMiniGame"/>,
    /// <see cref="ForestLanternMiniGame"/>, and <see cref="ShadowCloudBossMiniGame"/>.
    /// </summary>
    [TestFixture]
    public class AdventureWorldTests
    {
        [Test]
        public void AdventureWorldManager_RecordsIslandCompletionUnlocksRelicsAndPersists()
        {
            string tempSave = Path.Combine(Path.GetTempPath(), $"starwish_adv_{Guid.NewGuid():N}.json");
            try
            {
                var mgr = new AdventureWorldManager(tempSave);
                Assert.AreEqual(5, mgr.Islands.Count);
                Assert.IsFalse(mgr.IsStarryReunionComplete);

                var lakeResult = new MiniGameResult("radical_matching", true, 5, 5, 550, 3, 10000, Array.Empty<string>());
                bool unlocked = mgr.RecordIslandCompletion(AdventureIslandId.SilverMoonLake, lakeResult);

                Assert.IsTrue(unlocked);
                Assert.IsTrue(mgr.HasRelic(RelicId.ClearWaterDrop));
                Assert.AreEqual(3, mgr.GetBestStars(AdventureIslandId.SilverMoonLake));
                Assert.AreEqual(50, mgr.StarCoins);

                var bossResult = new MiniGameResult("shadow_cloud_boss", true, 4, 4, 700, 3, 15000, Array.Empty<string>());
                mgr.RecordIslandCompletion(AdventureIslandId.StarlightCastle, bossResult);
                Assert.IsTrue(mgr.IsStarryReunionComplete);

                // Reload from disk to verify atomic persistence.
                var reloaded = new AdventureWorldManager(tempSave);
                Assert.IsTrue(reloaded.IsStarryReunionComplete);
                Assert.AreEqual(170, reloaded.StarCoins);
                Assert.AreEqual(6, reloaded.TotalStars);
            }
            finally
            {
                if (File.Exists(tempSave)) File.Delete(tempSave);
            }
        }

        [Test]
        public void StarfallCatcherMiniGame_CatchingCorrectStarAdvancesAndPasses()
        {
            var questions = new List<QuestionItem>
            {
                new QuestionItem { id = "SF-1", skillCode = "MEASURE_WORD", prompt = "一（　）星星", options = new List<string> { "顆", "條", "本" }, answer = "顆" }
            };

            var game = new StarfallCatcherMiniGame(randomSeed: 12);
            game.Init(new MiniGameContext(null, questions, DifficultyTier.Easy));
            game.Play();

            FallingWordStar targetStar = game.ActiveStars.First(s => s.IsCorrectAnswer);
            // Simulate falling directly onto the boat positioned at targetStar.X
            for (int step = 0; step < 60 && game.CurrentQuestion != null; step++)
            {
                game.Tick(0.1f, targetStar.X);
            }

            MiniGameResult result = game.OnComplete();
            Assert.IsTrue(result.Passed);
            Assert.AreEqual(3, result.StarsEarned);
            Assert.AreEqual(3, game.RemainingHp);
        }

        [Test]
        public void ForestLanternMiniGame_LightsAllLanternsOnCorrectAnswers()
        {
            var questions = new List<QuestionItem>
            {
                new QuestionItem { id = "FL-1", skillCode = "MEASURE_WORD", prompt = "一（　）明月", options = new List<string> { "輪", "條" }, answer = "輪" },
                new QuestionItem { id = "FL-2", skillCode = "HOMOPHONE", prompt = "這是我的（　）位", options = new List<string> { "座", "坐" }, answer = "座" }
            };

            var game = new ForestLanternMiniGame();
            int litEvents = 0;
            game.LanternLit += (_, __) => litEvents++;

            game.Init(new MiniGameContext(null, questions, DifficultyTier.Easy));
            game.Play();

            game.OnAnswer(new AnswerSubmission("FL-1", "MEASURE_WORD", "輪", 2000));
            AnswerFeedback last = game.OnAnswer(new AnswerSubmission("FL-2", "HOMOPHONE", "座", 2000));

            Assert.IsTrue(last.IsSessionFinished);
            Assert.AreEqual(2, litEvents);
            Assert.AreEqual(2, game.LitLanternCount);

            MiniGameResult result = game.OnComplete();
            Assert.IsTrue(result.Passed);
            Assert.AreEqual(3, result.StarsEarned);
        }

        [Test]
        public void ShadowCloudBossMiniGame_ComboStarBeamsDefeatBossAndAwardThreeStars()
        {
            var spells = new List<QuestionItem>
            {
                new QuestionItem { id = "B-1", skillCode = "RADICAL_MATCH", prompt = "燥", options = new List<string> { "火", "氵" }, answer = "火" },
                new QuestionItem { id = "B-2", skillCode = "RADICAL_MATCH", prompt = "澡", options = new List<string> { "氵", "火" }, answer = "氵" },
                new QuestionItem { id = "B-3", skillCode = "HOMOPHONE", prompt = "珍惜", options = new List<string> { "珍", "真" }, answer = "珍" },
                new QuestionItem { id = "B-4", skillCode = "HOMOPHONE", prompt = "克服", options = new List<string> { "克", "刻" }, answer = "克" }
            };

            var game = new ShadowCloudBossMiniGame();
            int beamCount = 0;
            game.GoldenStarBeamFired += (_, __, ___) => beamCount++;

            game.Init(new MiniGameContext(null, spells, DifficultyTier.Hard));
            game.Play();

            // 1st hit: 30 dmg (90 left), 2nd combo crit: 40 dmg (50 left), 3rd combo crit: 40 dmg (10 left), 4th crit: 40 dmg (0 left -> Boss defeated!)
            AnswerFeedback fb = null;
            for (int i = 0; i < 4; i++)
            {
                QuestionItem q = game.CurrentSpellQuestion;
                fb = game.OnAnswer(new AnswerSubmission(q.id, q.skillCode, q.answer, 2500));
            }

            Assert.IsTrue(fb.IsSessionFinished);
            Assert.AreEqual(0, game.BossHp);
            Assert.AreEqual(100, game.HeroHp);
            Assert.AreEqual(4, beamCount);

            MiniGameResult result = game.OnComplete();
            Assert.IsTrue(result.Passed);
            Assert.AreEqual(3, result.StarsEarned);
        }
    }
}
