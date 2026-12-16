using System;
using System.Collections.Generic;
using System.Linq;
using StarWishPrince.Core;

namespace StarWishPrince.ContentPipeline
{
    /// <summary>
    /// Severity level for a content validation finding.
    /// </summary>
    public enum ValidationSeverity
    {
        /// <summary>Non-blocking quality recommendation.</summary>
        Warning = 0,
        /// <summary>Blocking error that prevents the item from being imported.</summary>
        Error = 1
    }

    /// <summary>
    /// Describes a single validation error or warning on a question item.
    /// </summary>
    public sealed class ValidationIssue
    {
        /// <summary>Zero-based index of the item in the source batch (-1 for batch-level issues).</summary>
        public int ItemIndex { get; }

        /// <summary>Item ID if available.</summary>
        public string ItemId { get; }

        /// <summary>Field name that failed validation.</summary>
        public string FieldName { get; }

        /// <summary>Severity level.</summary>
        public ValidationSeverity Severity { get; }

        /// <summary>Human-readable diagnostic message.</summary>
        public string Message { get; }

        /// <summary>Creates a new <see cref="ValidationIssue"/>.</summary>
        public ValidationIssue(
            int itemIndex,
            string itemId,
            string fieldName,
            ValidationSeverity severity,
            string message)
        {
            ItemIndex = itemIndex;
            ItemId = itemId ?? string.Empty;
            FieldName = fieldName ?? string.Empty;
            Severity = severity;
            Message = message ?? string.Empty;
        }
    }

    /// <summary>
    /// Result returned by <see cref="QuestionContentImporter"/> and <see cref="QuestionValidator"/>.
    /// </summary>
    public sealed class QuestionImportResult
    {
        /// <summary>Items that passed all blocking validation checks.</summary>
        public IReadOnlyList<QuestionItem> ValidItems { get; }

        /// <summary>All errors and warnings recorded during import.</summary>
        public IReadOnlyList<ValidationIssue> Issues { get; }

        /// <summary>True when there are zero blocking errors.</summary>
        public bool HasErrors => Issues.Any(i => i.Severity == ValidationSeverity.Error);

        /// <summary>Creates a new <see cref="QuestionImportResult"/>.</summary>
        public QuestionImportResult(
            IReadOnlyList<QuestionItem> validItems,
            IReadOnlyList<ValidationIssue> issues)
        {
            ValidItems = validItems ?? Array.Empty<QuestionItem>();
            Issues = issues ?? Array.Empty<ValidationIssue>();
        }
    }

    /// <summary>
    /// Validates batches of <see cref="QuestionItem"/> entries against schema, curriculum,
    /// and distractor rules.
    /// </summary>
    public static class QuestionValidator
    {
        private static readonly HashSet<string> ValidGrades = new HashSet<string>(StringComparer.OrdinalIgnoreCase)
        {
            "K3", "P1", "P2", "P3", "P4", "P5", "P6"
        };

        /// <summary>
        /// Validates all items in <paramref name="items"/> and returns valid items alongside any issues.
        /// </summary>
        public static QuestionImportResult ValidateBatch(IReadOnlyList<QuestionItem> items)
        {
            var validItems = new List<QuestionItem>();
            var issues = new List<ValidationIssue>();

            if (items == null || items.Count == 0)
            {
                issues.Add(new ValidationIssue(-1, string.Empty, "items", ValidationSeverity.Error,
                    "Question batch is empty."));
                return new QuestionImportResult(validItems, issues);
            }

            var seenIds = new HashSet<string>(StringComparer.Ordinal);

            for (int i = 0; i < items.Count; i++)
            {
                QuestionItem item = items[i];
                if (item == null)
                {
                    issues.Add(new ValidationIssue(i, string.Empty, "item", ValidationSeverity.Error,
                        "Question item is null."));
                    continue;
                }

                bool itemHasError = false;
                string id = item.id != null ? item.id.Trim() : string.Empty;

                if (string.IsNullOrEmpty(id))
                {
                    issues.Add(new ValidationIssue(i, id, "id", ValidationSeverity.Error,
                        "Question id is required."));
                    itemHasError = true;
                }
                else if (!seenIds.Add(id))
                {
                    issues.Add(new ValidationIssue(i, id, "id", ValidationSeverity.Error,
                        $"Duplicate question id '{id}'."));
                    itemHasError = true;
                }

                if (string.IsNullOrWhiteSpace(item.skillCode))
                {
                    issues.Add(new ValidationIssue(i, id, "skillCode", ValidationSeverity.Error,
                        "skillCode is required."));
                    itemHasError = true;
                }

                if (string.IsNullOrWhiteSpace(item.gradeLevel) || !ValidGrades.Contains(item.gradeLevel.Trim()))
                {
                    issues.Add(new ValidationIssue(i, id, "gradeLevel", ValidationSeverity.Warning,
                        $"Unexpected gradeLevel '{item.gradeLevel}'. Expected K3 or P1-P6."));
                }

                if (item.difficulty < 1 || item.difficulty > 5)
                {
                    issues.Add(new ValidationIssue(i, id, "difficulty", ValidationSeverity.Error,
                        $"difficulty must be between 1 and 5 (found {item.difficulty})."));
                    itemHasError = true;
                }

                if (string.IsNullOrWhiteSpace(item.prompt))
                {
                    issues.Add(new ValidationIssue(i, id, "prompt", ValidationSeverity.Error,
                        "prompt is required."));
                    itemHasError = true;
                }

                if (string.IsNullOrWhiteSpace(item.answer))
                {
                    issues.Add(new ValidationIssue(i, id, "answer", ValidationSeverity.Error,
                        "answer is required."));
                    itemHasError = true;
                }

                if (item.options == null || item.options.Count < 2)
                {
                    issues.Add(new ValidationIssue(i, id, "options", ValidationSeverity.Error,
                        "At least 2 options are required."));
                    itemHasError = true;
                }
                else
                {
                    var distinctOptions = new HashSet<string>(item.options, StringComparer.Ordinal);
                    if (distinctOptions.Count != item.options.Count)
                    {
                        issues.Add(new ValidationIssue(i, id, "options", ValidationSeverity.Error,
                            "Duplicate options detected in item."));
                        itemHasError = true;
                    }

                    if (!string.IsNullOrWhiteSpace(item.answer) && !distinctOptions.Contains(item.answer))
                    {
                        issues.Add(new ValidationIssue(i, id, "answer", ValidationSeverity.Error,
                            $"Answer '{item.answer}' does not match any entry in options."));
                        itemHasError = true;
                    }
                }

                if (string.IsNullOrWhiteSpace(item.explanation))
                {
                    issues.Add(new ValidationIssue(i, id, "explanation", ValidationSeverity.Warning,
                        "Missing child-friendly explanation."));
                }

                if (!itemHasError)
                {
                    validItems.Add(item);
                }
            }

            return new QuestionImportResult(validItems, issues);
        }
    }
}
