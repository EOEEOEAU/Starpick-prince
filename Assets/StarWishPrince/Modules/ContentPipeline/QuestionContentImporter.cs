using System;
using System.Collections.Generic;
using System.Globalization;
using System.Text;
using StarWishPrince.Core;
using UnityEngine;

namespace StarWishPrince.ContentPipeline
{
    /// <summary>
    /// Imports Chinese-literacy question items from JSON or RFC-4180 CSV into validated
    /// <see cref="QuestionItem"/> instances with zero third-party package dependencies.
    /// </summary>
    public sealed class QuestionContentImporter
    {
        /// <summary>
        /// Parses and validates a JSON string containing either a <see cref="QuestionBankWrapper"/>
        /// object (<c>{"items":[...]}</c>) or a top-level JSON array (<c>[...]</c>).
        /// </summary>
        public QuestionImportResult ImportFromJson(string json)
        {
            if (string.IsNullOrWhiteSpace(json))
            {
                return new QuestionImportResult(
                    Array.Empty<QuestionItem>(),
                    new[] { new ValidationIssue(-1, string.Empty, "json", ValidationSeverity.Error, "JSON input is empty.") });
            }

            string trimmed = json.Trim();
            if (trimmed.StartsWith("[", StringComparison.Ordinal))
            {
                trimmed = "{\"schemaVersion\":1,\"items\":" + trimmed + "}";
            }

            try
            {
                QuestionBankWrapper wrapper = JsonUtility.FromJson<QuestionBankWrapper>(trimmed);
                if (wrapper == null || wrapper.items == null)
                {
                    return new QuestionImportResult(
                        Array.Empty<QuestionItem>(),
                        new[] { new ValidationIssue(-1, string.Empty, "json", ValidationSeverity.Error, "Failed to parse JSON question wrapper.") });
                }

                return QuestionValidator.ValidateBatch(wrapper.items);
            }
            catch (Exception ex)
            {
                return new QuestionImportResult(
                    Array.Empty<QuestionItem>(),
                    new[] { new ValidationIssue(-1, string.Empty, "json", ValidationSeverity.Error, $"JSON parse error: {ex.Message}") });
            }
        }

        /// <summary>
        /// Parses and validates an RFC-4180 CSV string with header row:
        /// <c>id,skillCode,gradeLevel,difficulty,type,prompt,options,answer,explanation,audioText,imageHint,tags</c>.
        /// List columns (<c>options</c>, <c>tags</c>) are separated by <c>|</c>.
        /// </summary>
        public QuestionImportResult ImportFromCsv(string csv)
        {
            if (string.IsNullOrWhiteSpace(csv))
            {
                return new QuestionImportResult(
                    Array.Empty<QuestionItem>(),
                    new[] { new ValidationIssue(-1, string.Empty, "csv", ValidationSeverity.Error, "CSV input is empty.") });
            }

            List<List<string>> rows = ParseCsvRows(csv);
            if (rows.Count < 2)
            {
                return new QuestionImportResult(
                    Array.Empty<QuestionItem>(),
                    new[] { new ValidationIssue(-1, string.Empty, "csv", ValidationSeverity.Error, "CSV must contain a header row and at least one data row.") });
            }

            Dictionary<string, int> headerMap = BuildHeaderMap(rows[0]);
            var parsedItems = new List<QuestionItem>();
            var parseIssues = new List<ValidationIssue>();

            for (int r = 1; r < rows.Count; r++)
            {
                List<string> row = rows[r];
                if (IsRowEmpty(row))
                {
                    continue;
                }

                string difficultyRaw = GetCell(row, headerMap, "difficulty");
                int difficulty = 0;
                if (!int.TryParse(difficultyRaw, NumberStyles.Integer, CultureInfo.InvariantCulture, out difficulty))
                {
                    parseIssues.Add(new ValidationIssue(r - 1, GetCell(row, headerMap, "id"), "difficulty",
                        ValidationSeverity.Error, $"Invalid integer difficulty '{difficultyRaw}' on CSV row {r + 1}."));
                }

                var item = new QuestionItem
                {
                    id = GetCell(row, headerMap, "id"),
                    skillCode = GetCell(row, headerMap, "skillCode"),
                    gradeLevel = GetCell(row, headerMap, "gradeLevel"),
                    difficulty = difficulty,
                    type = GetCell(row, headerMap, "type"),
                    prompt = GetCell(row, headerMap, "prompt"),
                    options = SplitPipeList(GetCell(row, headerMap, "options")),
                    answer = GetCell(row, headerMap, "answer"),
                    explanation = GetCell(row, headerMap, "explanation"),
                    audioText = GetCell(row, headerMap, "audioText"),
                    imageHint = GetCell(row, headerMap, "imageHint"),
                    tags = SplitPipeList(GetCell(row, headerMap, "tags"))
                };

                parsedItems.Add(item);
            }

            QuestionImportResult validated = QuestionValidator.ValidateBatch(parsedItems);
            if (parseIssues.Count == 0)
            {
                return validated;
            }

            var combinedIssues = new List<ValidationIssue>(parseIssues);
            combinedIssues.AddRange(validated.Issues);
            return new QuestionImportResult(validated.ValidItems, combinedIssues);
        }

        private static Dictionary<string, int> BuildHeaderMap(List<string> headerRow)
        {
            var map = new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase);
            for (int i = 0; i < headerRow.Count; i++)
            {
                string key = headerRow[i].Trim();
                if (!string.IsNullOrEmpty(key) && !map.ContainsKey(key))
                {
                    map[key] = i;
                }
            }

            return map;
        }

        private static string GetCell(List<string> row, Dictionary<string, int> headerMap, string columnName)
        {
            if (headerMap.TryGetValue(columnName, out int idx) && idx >= 0 && idx < row.Count)
            {
                return row[idx].Trim();
            }

            return string.Empty;
        }

        private static List<string> SplitPipeList(string raw)
        {
            var list = new List<string>();
            if (string.IsNullOrWhiteSpace(raw)) return list;

            string[] parts = raw.Split('|');
            for (int i = 0; i < parts.Length; i++)
            {
                string trimmed = parts[i].Trim();
                if (!string.IsNullOrEmpty(trimmed))
                {
                    list.Add(trimmed);
                }
            }

            return list;
        }

        private static bool IsRowEmpty(List<string> row)
        {
            for (int i = 0; i < row.Count; i++)
            {
                if (!string.IsNullOrWhiteSpace(row[i])) return false;
            }

            return true;
        }

        private static List<List<string>> ParseCsvRows(string csv)
        {
            var rows = new List<List<string>>();
            var currentRow = new List<string>();
            var field = new StringBuilder();
            bool inQuotes = false;

            for (int i = 0; i < csv.Length; i++)
            {
                char c = csv[i];

                if (inQuotes)
                {
                    if (c == '"')
                    {
                        if (i + 1 < csv.Length && csv[i + 1] == '"')
                        {
                            field.Append('"');
                            i++;
                        }
                        else
                        {
                            inQuotes = false;
                        }
                    }
                    else
                    {
                        field.Append(c);
                    }
                }
                else
                {
                    if (c == '"')
                    {
                        inQuotes = true;
                    }
                    else if (c == ',')
                    {
                        currentRow.Add(field.ToString());
                        field.Length = 0;
                    }
                    else if (c == '\r')
                    {
                        if (i + 1 < csv.Length && csv[i + 1] == '\n') i++;
                        currentRow.Add(field.ToString());
                        field.Length = 0;
                        rows.Add(currentRow);
                        currentRow = new List<string>();
                    }
                    else if (c == '\n')
                    {
                        currentRow.Add(field.ToString());
                        field.Length = 0;
                        rows.Add(currentRow);
                        currentRow = new List<string>();
                    }
                    else
                    {
                        field.Append(c);
                    }
                }
            }

            if (field.Length > 0 || currentRow.Count > 0)
            {
                currentRow.Add(field.ToString());
                rows.Add(currentRow);
            }

            return rows;
        }
    }
}
