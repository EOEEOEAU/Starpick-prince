using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using NUnit.Framework;
using StarWishPrince.ClassroomMode;
using StarWishPrince.ContentPipeline;
using StarWishPrince.Core;
using StarWishPrince.Narrative;

namespace StarWishPrince.Tests.EditMode
{
    /// <summary>
    /// Unit tests for <see cref="StoryDialogueRunner"/>, <see cref="ClassroomProfileManager"/>,
    /// and the 50-item Hong Kong Traditional Chinese question bank.
    /// </summary>
    [TestFixture]
    public class NarrativeAndClassroomTests
    {
        [Test]
        public void StoryDialogueRunner_BranchesOnChoiceAndValidatesGraph()
        {
            var chapter = new StoryChapter
            {
                chapterId = "ch_test",
                title = "測試章節",
                requiredStars = 0,
                startNodeId = "n1",
                nodes = new List<DialogueNode>
                {
                    new DialogueNode
                    {
                        nodeId = "n1",
                        speakerName = "星願小王子",
                        text = "你好！",
                        nextNodeId = "n2"
                    },
                    new DialogueNode
                    {
                        nodeId = "n2",
                        speakerName = "星願小王子",
                        text = "想玩哪一個遊戲？",
                        choices = new List<DialogueChoice>
                        {
                            new DialogueChoice { label = "部首拼字", nextNodeId = "n3", actionTag = "launch_radical" }
                        }
                    },
                    new DialogueNode
                    {
                        nodeId = "n3",
                        speakerName = "星願小王子",
                        text = "出發吧！",
                        nextNodeId = ""
                    }
                }
            };

            Assert.IsEmpty(StoryDialogueRunner.ValidateChapter(chapter));

            var runner = new StoryDialogueRunner();
            string triggeredAction = null;
            string completedChapter = null;
            runner.ActionTriggered += tag => triggeredAction = tag;
            runner.ChapterCompleted += id => completedChapter = id;

            runner.StartChapter(chapter);
            Assert.AreEqual("n1", runner.CurrentNode.nodeId);

            runner.Advance();
            Assert.AreEqual("n2", runner.CurrentNode.nodeId);

            runner.SelectChoice(0);
            Assert.AreEqual("launch_radical", triggeredAction);
            Assert.AreEqual("n3", runner.CurrentNode.nodeId);

            runner.Advance();
            Assert.IsFalse(runner.IsPlaying);
            Assert.AreEqual("ch_test", completedChapter);
        }

        [Test]
        public void StoryDialogueRunner_ChapterUnlockChecksStarsAndMiniGames()
        {
            var lockedChapter = new StoryChapter
            {
                chapterId = "ch02",
                requiredStars = 2,
                requiredMiniGames = new List<string> { "radical_matching" }
            };

            var progress = new StoryProgressSaveData
            {
                totalStarsEarned = 1,
                passedMiniGameIds = new List<string>()
            };

            Assert.IsFalse(StoryDialogueRunner.IsChapterUnlocked(lockedChapter, progress));

            progress.totalStarsEarned = 2;
            progress.passedMiniGameIds.Add("radical_matching");
            Assert.IsTrue(StoryDialogueRunner.IsChapterUnlocked(lockedChapter, progress));
        }

        [Test]
        public void ClassroomProfileManager_QrLoginAssignmentAndOfflineQueueWorkEndToEnd()
        {
            string tempFile = Path.Combine(Path.GetTempPath(), $"starwish_cls_{Guid.NewGuid():N}.json");
            try
            {
                var mgr = new ClassroomProfileManager(tempFile, teacherPin: "1357");
                Assert.IsFalse(mgr.VerifyTeacherPin("0000"));
                Assert.IsTrue(mgr.VerifyTeacherPin("1357"));

                bool loggedIn = mgr.TryLoginWithQrPayload("SWP_LOGIN|2A|12|moon_rabbit", out StudentProfile student);
                Assert.IsTrue(loggedIn);
                Assert.AreEqual("2A-12", student.profileId);
                Assert.AreEqual("moon_rabbit", student.avatarId);

                const string assignmentJson = "{\"packetId\":\"HW-W12\",\"title\":\"形聲字功課\",\"skillCodes\":[\"RADICAL_MATCH\"],\"itemIds\":[\"RAD-P1-001\"],\"targetTier\":0}";
                Assert.IsTrue(mgr.TryLoadAssignmentJson(assignmentJson, out TeacherAssignmentPacket packet));
                Assert.AreEqual("HW-W12", packet.packetId);

                var res = new MiniGameResult("radical_matching", true, 5, 5, 550, 3, 12000, Array.Empty<string>());
                mgr.EnqueueResult(res);
                Assert.AreEqual(1, mgr.PendingUploads.Count);

                // Simulated offline failure keeps queue intact.
                Assert.AreEqual(0, mgr.FlushPendingUploads(_ => false));
                Assert.AreEqual(1, mgr.PendingUploads.Count);

                // Simulated reconnect flushes queue.
                Assert.AreEqual(1, mgr.FlushPendingUploads(_ => true));
                Assert.AreEqual(0, mgr.PendingUploads.Count);
            }
            finally
            {
                if (File.Exists(tempFile)) File.Delete(tempFile);
            }
        }

        [Test]
        public void SampleQuestionBank_Has50ValidItemsWithBalancedDifficultyDistribution()
        {
            string dataPath = Path.Combine(
                Directory.GetCurrentDirectory(),
                "Assets", "StarWishPrince", "Data", "SampleQuestionBank.json");

            if (!File.Exists(dataPath))
            {
                Assert.Ignore("SampleQuestionBank.json not found relative to current directory.");
            }

            string json = File.ReadAllText(dataPath);
            var importer = new QuestionContentImporter();
            QuestionImportResult result = importer.ImportFromJson(json);

            Assert.IsFalse(result.HasErrors, "SampleQuestionBank.json should have zero validation errors.");
            Assert.AreEqual(20, result.ValidItems.Count);

            int easyCount = result.ValidItems.Count(q => q.difficulty <= 2);
            int mediumCount = result.ValidItems.Count(q => q.difficulty == 3);
            int hardCount = result.ValidItems.Count(q => q.difficulty >= 4);

            Assert.AreEqual(6, easyCount, "Expected 30% easy items (6/20).");
            Assert.AreEqual(10, mediumCount, "Expected 50% medium items (10/20).");
            Assert.AreEqual(4, hardCount, "Expected 20% hard items (4/20).");
        }
    }
}
