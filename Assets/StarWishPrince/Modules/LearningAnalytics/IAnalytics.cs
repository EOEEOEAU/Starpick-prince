using System;
using System.Collections.Generic;

namespace StarWishPrince.LearningAnalytics
{
    /// <summary>
    /// Privacy-safe learning attempt record. Contains no personally identifiable information (PII)—
    /// only an anonymous local profile ID, curriculum item, and performance metrics.
    /// </summary>
    [Serializable]
    public class AttemptRecord
    {
        /// <summary>Anonymous local profile token (never real name, email, or device ID).</summary>
        public string anonymousProfileId;

        /// <summary>Question/character item ID.</summary>
        public string itemId;

        /// <summary>Curriculum skill code (e.g. "RADICAL_MATCH").</summary>
        public string skill;

        /// <summary>Whether the child answered correctly.</summary>
        public bool correct;

        /// <summary>Elapsed response time in milliseconds.</summary>
        public long timeMs;

        /// <summary>Number of hints used for this attempt.</summary>
        public int hintsUsed;

        /// <summary>UTC timestamp in ISO-8601 format.</summary>
        public string timestampUtc;
    }

    /// <summary>
    /// Aggregated skill mastery summary suitable for a parent or teacher dashboard export.
    /// </summary>
    [Serializable]
    public class SkillSummary
    {
        /// <summary>Curriculum skill code.</summary>
        public string skill;

        /// <summary>Total attempts logged for this skill.</summary>
        public int totalAttempts;

        /// <summary>Total correct attempts logged for this skill.</summary>
        public int correctAttempts;

        /// <summary>Average response time in milliseconds.</summary>
        public long averageTimeMs;
    }

    /// <summary>
    /// Export bundle containing anonymised summaries for parents/teachers.
    /// </summary>
    [Serializable]
    public class AnalyticsExportBundle
    {
        /// <summary>Schema version.</summary>
        public int schemaVersion = 1;

        /// <summary>Anonymous local profile ID.</summary>
        public string anonymousProfileId;

        /// <summary>Optional child-chosen nickname (never required).</summary>
        public string nickname;

        /// <summary>UTC export generation timestamp.</summary>
        public string exportedAtUtc;

        /// <summary>Per-skill aggregated summaries.</summary>
        public List<SkillSummary> skills = new List<SkillSummary>();

        /// <summary>Items missed most frequently for targeted review.</summary>
        public List<string> weakItemIds = new List<string>();
    }

    /// <summary>
    /// Analytics contract for logging child learning attempts locally with optional privacy-safe export.
    /// </summary>
    public interface IAnalytics
    {
        /// <summary>Whether a parent/guardian has granted consent to export data off-device.</summary>
        bool HasParentalExportConsent { get; set; }

        /// <summary>
        /// Logs a single learning attempt.
        /// </summary>
        void LogAttempt(string itemId, string skill, bool correct, long timeMs, int hintsUsed = 0);

        /// <summary>
        /// Returns all locally stored attempts for the current profile.
        /// </summary>
        IReadOnlyList<AttemptRecord> GetStoredAttempts();

        /// <summary>
        /// Persists pending records to local storage immediately.
        /// </summary>
        void Flush();

        /// <summary>
        /// Exports an anonymised summary JSON for a parent/teacher dashboard.
        /// Throws <see cref="InvalidOperationException"/> if parental consent is required and not granted.
        /// </summary>
        string ExportSummaryJson(bool enforceConsent = true);

        /// <summary>
        /// Exports attempts as RFC-4180 CSV for teacher spreadsheet review.
        /// </summary>
        string ExportCsv(bool enforceConsent = true);

        /// <summary>
        /// Deletes all locally stored learning analytics for this profile (right to erasure).
        /// </summary>
        void ClearAllData();
    }
}
