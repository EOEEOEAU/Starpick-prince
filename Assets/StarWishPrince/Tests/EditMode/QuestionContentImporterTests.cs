using System.Linq;
using NUnit.Framework;
using StarWishPrince.ContentPipeline;

namespace StarWishPrince.Tests.EditMode
{
    /// <summary>
    /// Unit tests for <see cref="QuestionContentImporter"/> and <see cref="QuestionValidator"/>.
    /// </summary>
    [TestFixture]
    public class QuestionContentImporterTests
    {
        private QuestionContentImporter _importer;

        [SetUp]
        public void SetUp()
        {
            _importer = new QuestionContentImporter();
        }

        [Test]
        public void ImportFromJson_ValidArray_ImportsSuccessfully()
        {
            const string json = @"[
              {
                ""id"": ""RAD-T-001"",
                ""skillCode"": ""RADICAL_MATCH"",
                ""gradeLevel"": ""P1"",
                ""difficulty"": 1,
                ""type"": ""radical_match"",
                ""prompt"": ""選出正確部首配對「青」拼出「清」："",
                ""options"": [""氵"", ""日"", ""木""],
                ""answer"": ""氵"",
                ""explanation"": ""水很清澈，所以用三點水。"",
                ""audioText"": ""清澈的清"",
                ""imageHint"": ""hint_water"",
                ""tags"": [""部首拼字"", ""水部""]
              }
            ]";

            QuestionImportResult result = _importer.ImportFromJson(json);

            Assert.IsFalse(result.HasErrors);
            Assert.AreEqual(1, result.ValidItems.Count);
            Assert.AreEqual("RAD-T-001", result.ValidItems[0].id);
            Assert.AreEqual("氵", result.ValidItems[0].answer);
        }

        [Test]
        public void ImportFromCsv_QuotedCommasAndPipeLists_ParsesCorrectly()
        {
            const string csv =
                "id,skillCode,gradeLevel,difficulty,type,prompt,options,answer,explanation,audioText,imageHint,tags\n" +
                "RAD-CSV-1,RADICAL_MATCH,P2,3,radical_match,\"選出部首, 拼出「跑」字\",足|扌|氵|火,足,\"跑步要用腳, 所以是足部\",跑步的跑,hint_run,部首拼字|足部\n";

            QuestionImportResult result = _importer.ImportFromCsv(csv);

            Assert.IsFalse(result.HasErrors);
            Assert.AreEqual(1, result.ValidItems.Count);
            Assert.AreEqual(4, result.ValidItems[0].options.Count);
            Assert.AreEqual("足", result.ValidItems[0].answer);
            Assert.AreEqual(2, result.ValidItems[0].tags.Count);
        }

        [Test]
        public void ImportFromJson_DuplicateIdsAndInvalidAnswer_ReportsErrorsAndFiltersBadItems()
        {
            const string json = @"{
              ""items"": [
                {
                  ""id"": ""DUP-1"",
                  ""skillCode"": ""RADICAL_MATCH"",
                  ""gradeLevel"": ""P1"",
                  ""difficulty"": 2,
                  ""type"": ""radical_match"",
                  ""prompt"": ""題目一"",
                  ""options"": [""氵"", ""日""],
                  ""answer"": ""氵"",
                  ""explanation"": ""說明""
                },
                {
                  ""id"": ""DUP-1"",
                  ""skillCode"": ""RADICAL_MATCH"",
                  ""gradeLevel"": ""P1"",
                  ""difficulty"": 9,
                  ""type"": ""radical_match"",
                  ""prompt"": ""題目二"",
                  ""options"": [""木"", ""火""],
                  ""answer"": ""水"",
                  ""explanation"": ""說明""
                }
              ]
            }";

            QuestionImportResult result = _importer.ImportFromJson(json);

            Assert.IsTrue(result.HasErrors);
            Assert.AreEqual(1, result.ValidItems.Count);
            Assert.IsTrue(result.Issues.Any(i => i.FieldName == "id"));
            Assert.IsTrue(result.Issues.Any(i => i.FieldName == "difficulty"));
            Assert.IsTrue(result.Issues.Any(i => i.FieldName == "answer"));
        }
    }
}
