using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Text;
using UnityEngine;

namespace StarWishPrince.LearningAnalytics
{
    /// <summary>
    /// Local-first, child-privacy-safe implementation of <see cref="IAnalytics"/>.
    /// Stores anonymised attempts in a local JSON file with atomic writes and gates exports
    /// behind explicit parental consent.
    /// </summary>
    public sealed class LocalJsonAnalyticsService : IAnalytics
    {
        [Serializable]
        private class AttemptStoreWrapper
        {
            public int schemaVersion = 1;
            public List<AttemptRecord> records = new List<AttemptRecord>();
        }

        private readonly string _storageFilePath;
        private readonly string _anonymousProfileId;
        private readonly string _nickname;
        private readonly List<AttemptRecord> _records = new List<AttemptRecord>();

        /// <inheritdoc />
        public bool HasParentalExportConsent { get; set; }

        /// <summary>
        /// Creates a new <see cref="LocalJsonAnalyticsService"/>.
        /// </summary>
        /// <param name="storageFilePath">Absolute path to the local JSON file (defaults to persistentDataPath).</param>
        /// <param name="anonymousProfileId">Anonymous random local profile ID.</param>
        /// <param name="nickname">Optional child nickname (no real names or PII).</param>
        public LocalJsonAnalyticsService(
            string storageFilePath = null,
            string anonymousProfileId = null,
            string nickname = "小王子")
        {
            _storageFilePath = string.IsNullOrEmpty(storageFilePath)
                ? Path.Combine(Application.persistentDataPath, "starwish_analytics_v1.json")
                : storageFilePath;

            _anonymousProfileId = string.IsNullOrEmpty(anonymousProfileId)
                ? Guid.NewGuid().ToString("N")
                : anonymousProfileId;

            _nickname = nickname ?? string.Empty;

            LoadFromDisk();
        }

        /// <inheritdoc />
        public void LogAttempt(string itemId, string skill, bool correct, long timeMs, int hintsUsed = 0)
        {
            var record = new AttemptRecord
            {
                anonymousProfileId = _anonymousProfileId,
                itemId = itemId ?? string.Empty,
                skill = skill ?? string.Empty,
                correct = correct,
                timeMs = Math.Max(0, timeMs),
                hintsUsed = Math.Max(0, hintsUsed),
                timestampUtc = DateTime.UtcNow.ToString("O", CultureInfo.InvariantCulture)
            };

            _records.Add(record);
            Flush();
        }

        /// <inheritdoc />
        public IReadOnlyList<AttemptRecord> GetStoredAttempts()
        {
            return _records.AsReadOnly();
        }

        /// <inheritdoc />
        public void Flush()
        {
            string directory = Path.GetDirectoryName(_storageFilePath);
            if (!string.IsNullOrEmpty(directory) && !Directory.Exists(directory))
            {
                Directory.CreateDirectory(directory);
            }

            var wrapper = new AttemptStoreWrapper
            {
                schemaVersion = 1,
                records = _records
            };

            string json = JsonUtility.ToJson(wrapper, true);
            string tempPath = _storageFilePath + ".tmp";
            File.WriteAllText(tempPath, json, Encoding.UTF8);

            if (File.Exists(_storageFilePath))
            {
                File.Delete(_storageFilePath);
            }

            File.Move(tempPath, _storageFilePath);
        }

        /// <inheritdoc />
        public string ExportSummaryJson(bool enforceConsent = true)
        {
            EnsureConsent(enforceConsent);

            var bundle = new AnalyticsExportBundle
            {
                schemaVersion = 1,
                anonymousProfileId = _anonymousProfileId,
                nickname = _nickname,
                exportedAtUtc = DateTime.UtcNow.ToString("O", CultureInfo.InvariantCulture)
            };

            foreach (IGrouping<string, AttemptRecord> group in _records.GroupBy(r => r.skill))
            {
                int total = group.Count();
                int correct = group.Count(r => r.correct);
                long avgMs = total > 0 ? (long)group.Average(r => r.timeMs) : 0;

                bundle.skills.Add(new SkillSummary
                {
                    skill = group.Key,
                    totalAttempts = total,
                    correctAttempts = correct,
                    averageTimeMs = avgMs
                });
            }

            bundle.weakItemIds = _records
                .Where(r => !r.correct && !string.IsNullOrEmpty(r.itemId))
                .GroupBy(r => r.itemId)
                .OrderByDescending(g => g.Count())
                .Take(10)
                .Select(g => g.Key)
                .ToList();

            return JsonUtility.ToJson(bundle, true);
        }

        /// <inheritdoc />
        public string ExportCsv(bool enforceConsent = true)
        {
            EnsureConsent(enforceConsent);

            var sb = new StringBuilder();
            sb.AppendLine("anonymousProfileId,itemId,skill,correct,timeMs,hintsUsed,timestampUtc");

            for (int i = 0; i < _records.Count; i++)
            {
                AttemptRecord r = _records[i];
                sb.Append(EscapeCsv(r.anonymousProfileId)).Append(',')
                  .Append(EscapeCsv(r.itemId)).Append(',')
                  .Append(EscapeCsv(r.skill)).Append(',')
                  .Append(r.correct ? "true" : "false").Append(',')
                  .Append(r.timeMs.ToString(CultureInfo.InvariantCulture)).Append(',')
                  .Append(r.hintsUsed.ToString(CultureInfo.InvariantCulture)).Append(',')
                  .AppendLine(EscapeCsv(r.timestampUtc));
            }

            return sb.ToString();
        }

        /// <inheritdoc />
        public void ClearAllData()
        {
            _records.Clear();
            if (File.Exists(_storageFilePath))
            {
                File.Delete(_storageFilePath);
            }
        }

        private void EnsureConsent(bool enforceConsent)
        {
            if (enforceConsent && !HasParentalExportConsent)
            {
                throw new InvalidOperationException(
                    "Parental consent is required before exporting child learning analytics.");
            }
        }

        private void LoadFromDisk()
        {
            if (!File.Exists(_storageFilePath))
            {
                return;
            }

            try
            {
                string json = File.ReadAllText(_storageFilePath, Encoding.UTF8);
                AttemptStoreWrapper wrapper = JsonUtility.FromJson<AttemptStoreWrapper>(json);
                if (wrapper != null && wrapper.records != null)
                {
                    _records.Clear();
                    _records.AddRange(wrapper.records);
                }
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[LearningAnalytics] Failed to read local analytics file: {ex.Message}");
            }
        }

        private static string EscapeCsv(string value)
        {
            if (string.IsNullOrEmpty(value)) return string.Empty;
            if (value.Contains(",") || value.Contains("\"") || value.Contains("\n") || value.Contains("\r"))
            {
                return "\"" + value.Replace("\"", "\"\"") + "\"";
            }

            return value;
        }
    }
}
