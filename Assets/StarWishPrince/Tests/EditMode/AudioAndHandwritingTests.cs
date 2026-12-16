using System.Collections.Generic;
using NUnit.Framework;
using StarWishPrince.AudioLocalisation;
using StarWishPrince.Core;
using StarWishPrince.MiniGames.Handwriting;

namespace StarWishPrince.Tests.EditMode
{
    /// <summary>
    /// Unit tests for <see cref="DualLanguageAudioService"/>, <see cref="VoiceRecordingScriptExporter"/>,
    /// <see cref="StrokeMatcher"/>, and <see cref="HandwritingMiniGame"/>.
    /// </summary>
    [TestFixture]
    public class AudioAndHandwritingTests
    {
        [Test]
        public void DualLanguageAudioService_MissingClip_FallsBackToTtsAndSwitchesLanguage()
        {
            var table = new AudioLocalisationTable();
            table.Upsert(new AudioLocalisationEntry
            {
                audioKey = "q_RAD-001",
                speaker = "Narrator",
                cantoneseText = "邊個部首加青係清？",
                mandarinText = "哪一個部首加青是清？"
            });

            var spyTts = new SpyTtsFallback();
            string lastSubtitle = null;

            var audio = new DualLanguageAudioService(table, clipProvider: null, ttsFallback: spyTts);
            audio.SubtitleRequested += text => lastSubtitle = text;

            audio.PlayKey("q_RAD-001");
            Assert.AreEqual(LanguageCode.CantoneseHK, spyTts.LastLanguage);
            Assert.AreEqual("邊個部首加青係清？", spyTts.LastText);
            Assert.AreEqual("邊個部首加青係清？", lastSubtitle);

            audio.SetLanguage(LanguageCode.MandarinTC);
            audio.SetPlaybackSpeed(0.85f);
            audio.PlayKey("q_RAD-001");

            Assert.AreEqual(LanguageCode.MandarinTC, spyTts.LastLanguage);
            Assert.AreEqual("哪一個部首加青是清？", spyTts.LastText);
            Assert.AreEqual(0.85f, spyTts.LastSpeed, 0.001f);
        }

        [Test]
        public void VoiceRecordingScriptExporter_GeneratesValidCsvWithCanonicalFilenames()
        {
            var questions = new List<QuestionItem>
            {
                new QuestionItem
                {
                    id = "RAD-P1-001",
                    audioText = "清澈的清",
                    explanation = "三點水和水有關。"
                }
            };

            AudioLocalisationTable table = VoiceRecordingScriptExporter.BuildFromQuestions(questions);
            string csv = VoiceRecordingScriptExporter.ExportRecordingScriptCsv(table);

            StringAssert.Contains("vo_yue_q_RAD-P1-001.wav", csv);
            StringAssert.Contains("vo_cmn_q_RAD-P1-001.wav", csv);
            StringAssert.Contains("vo_yue_exp_RAD-P1-001.wav", csv);
        }

        [Test]
        public void StrokeMatcher_CorrectDirectionPassesAndReversedDirectionFails()
        {
            var horizontalStroke = new StrokeDefinition
            {
                strokeName = "橫",
                waypoints = new List<StrokePoint2D>
                {
                    new StrokePoint2D(0.15f, 0.50f),
                    new StrokePoint2D(0.85f, 0.50f)
                }
            };

            var goodDrawn = new List<StrokePoint2D>
            {
                new StrokePoint2D(0.18f, 0.48f),
                new StrokePoint2D(0.50f, 0.51f),
                new StrokePoint2D(0.82f, 0.50f)
            };

            var reversedDrawn = new List<StrokePoint2D>
            {
                new StrokePoint2D(0.82f, 0.50f),
                new StrokePoint2D(0.18f, 0.50f)
            };

            Assert.IsTrue(StrokeMatcher.Evaluate(goodDrawn, horizontalStroke).IsMatch);
            Assert.IsFalse(StrokeMatcher.Evaluate(reversedDrawn, horizontalStroke).IsMatch);
        }

        [Test]
        public void HandwritingMiniGame_TriggersGhostTraceHintAfterTwoMissesAndCompletesCharacter()
        {
            var spec = new CharacterStrokeSpec
            {
                character = "一",
                gradeLevel = "P1",
                strokes = new List<StrokeDefinition>
                {
                    new StrokeDefinition
                    {
                        strokeName = "橫",
                        waypoints = new List<StrokePoint2D>
                        {
                            new StrokePoint2D(0.15f, 0.50f),
                            new StrokePoint2D(0.85f, 0.50f)
                        }
                    }
                }
            };

            var game = new HandwritingMiniGame(new[] { spec });
            game.Init(new MiniGameContext(null, null, DifficultyTier.Easy));
            game.Play();

            var wrongStroke = new List<StrokePoint2D>
            {
                new StrokePoint2D(0.85f, 0.50f),
                new StrokePoint2D(0.15f, 0.50f)
            };

            game.SubmitStroke(wrongStroke);
            Assert.IsFalse(game.ShouldShowGhostTraceHint);

            game.SubmitStroke(wrongStroke);
            Assert.IsTrue(game.ShouldShowGhostTraceHint);

            var rightStroke = new List<StrokePoint2D>
            {
                new StrokePoint2D(0.16f, 0.50f),
                new StrokePoint2D(0.84f, 0.50f)
            };

            StrokeMatchResult pass = game.SubmitStroke(rightStroke);
            Assert.IsTrue(pass.IsMatch);

            MiniGameResult result = game.OnComplete();
            Assert.IsTrue(result.Passed);
            Assert.AreEqual(1, result.CorrectCount);
            Assert.AreEqual(2, result.StarsEarned); // 2 mistakes -> 2 stars
        }

        private sealed class SpyTtsFallback : ITextToSpeechFallback
        {
            public string LastText { get; private set; }
            public LanguageCode LastLanguage { get; private set; }
            public float LastSpeed { get; private set; }

            public void Speak(string text, LanguageCode language, float playbackSpeed)
            {
                LastText = text;
                LastLanguage = language;
                LastSpeed = playbackSpeed;
            }
        }
    }
}
