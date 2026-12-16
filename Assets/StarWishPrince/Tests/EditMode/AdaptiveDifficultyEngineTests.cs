using System;
using System.Collections.Generic;
using System.Linq;
using NUnit.Framework;
using StarWishPrince.AdaptiveDifficulty;
using StarWishPrince.Core;

namespace StarWishPrince.Tests.EditMode
{
    /// <summary>
    /// Unit tests for <see cref="AdaptiveDifficultyEngine"/> covering difficulty progression,
    /// hint/time penalties, and spaced review scheduling for missed characters.
    /// </summary>
    [TestFixture]
    public class AdaptiveDifficultyEngineTests
    {
        private static readonly DateTime BaseTime = new DateTime(2026, 12, 14, 10, 0, 0, DateTimeKind.Utc);

        [Test]
        public void RecordAttempt_FastAccurateStreak_StepsDifficultyUp()
        {
            var engine = new AdaptiveDifficultyEngine(initialDifficulty: 2);

            for (int i = 0; i < 5; i++)
            {
                engine.RecordAttempt($"RAD-00{i}", "RADICAL_MATCH", true, 4000, 0, BaseTime.AddSeconds(i * 10));
            }

            Assert.AreEqual(3, engine.CurrentDifficulty);
            Assert.AreEqual(DifficultyTier.Medium, engine.CurrentTier);
        }

        [Test]
        public void RecordAttempt_RepeatedMisses_StepsDifficultyDownAndClampsAtOne()
        {
            var engine = new AdaptiveDifficultyEngine(initialDifficulty: 2);

            for (int i = 0; i < 5; i++)
            {
                engine.RecordAttempt($"RAD-00{i}", "RADICAL_MATCH", false, 15000, 1, BaseTime.AddSeconds(i * 10));
            }

            Assert.AreEqual(1, engine.CurrentDifficulty);

            // Another weak window should stay clamped at 1.
            for (int i = 0; i < 5; i++)
            {
                engine.RecordAttempt($"RAD-10{i}", "RADICAL_MATCH", false, 15000, 2, BaseTime.AddMinutes(5));
            }

            Assert.AreEqual(1, engine.CurrentDifficulty);
        }

        [Test]
        public void RecordAttempt_MissedCharacter_IsPrioritisedWhenDueForSpacedReview()
        {
            var settings = new AdaptiveDifficultySettings { missedReviewDelayMinutes = 10.0 };
            var engine = new AdaptiveDifficultyEngine(initialDifficulty: 2, settings: settings);

            engine.RecordAttempt("RAD-MISS", "RADICAL_MATCH", false, 9000, 0, BaseTime);

            // Not yet due at +5 minutes.
            Assert.IsEmpty(engine.GetDueReviewItemIds(BaseTime.AddMinutes(5)));

            // Due at +11 minutes.
            DateTime reviewTime = BaseTime.AddMinutes(11);
            IReadOnlyList<string> due = engine.GetDueReviewItemIds(reviewTime);
            Assert.AreEqual(1, due.Count);
            Assert.AreEqual("RAD-MISS", due[0]);

            var pool = new List<QuestionItem>
            {
                new QuestionItem { id = "RAD-FRESH-1", difficulty = 2 },
                new QuestionItem { id = "RAD-FRESH-2", difficulty = 2 },
                new QuestionItem { id = "RAD-MISS", difficulty = 4 }
            };

            IReadOnlyList<QuestionItem> selected = engine.SelectNextQuestions(pool, 2, reviewTime);
            Assert.AreEqual(2, selected.Count);
            Assert.AreEqual("RAD-MISS", selected[0].id);
        }

        [Test]
        public void ExportAndImportReviewStates_PreservesSpacedReviewSchedule()
        {
            var engineA = new AdaptiveDifficultyEngine(initialDifficulty: 2);
            engineA.RecordAttempt("RAD-SAVE-1", "RADICAL_MATCH", false, 8000, 0, BaseTime);

            IReadOnlyList<CharacterReviewState> exported = engineA.ExportReviewStates();

            var engineB = new AdaptiveDifficultyEngine(initialDifficulty: 2);
            engineB.ImportReviewStates(exported);

            IReadOnlyList<string> due = engineB.GetDueReviewItemIds(BaseTime.AddMinutes(15));
            Assert.IsTrue(due.Contains("RAD-SAVE-1"));
        }
    }
}
