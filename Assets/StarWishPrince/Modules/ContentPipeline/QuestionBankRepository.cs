using System;
using System.Collections.Generic;
using System.Linq;
using StarWishPrince.Core;

namespace StarWishPrince.ContentPipeline
{
    /// <summary>
    /// Queryable repository of validated <see cref="QuestionItem"/> entries.
    /// </summary>
    public sealed class QuestionBankRepository
    {
        private readonly Dictionary<string, QuestionItem> _itemsById =
            new Dictionary<string, QuestionItem>(StringComparer.Ordinal);

        /// <summary>Total number of loaded questions.</summary>
        public int Count => _itemsById.Count;

        /// <summary>
        /// Adds or replaces validated items in the repository.
        /// </summary>
        public void UpsertRange(IEnumerable<QuestionItem> items)
        {
            if (items == null) return;

            foreach (QuestionItem item in items)
            {
                if (item != null && !string.IsNullOrEmpty(item.id))
                {
                    _itemsById[item.id] = item;
                }
            }
        }

        /// <summary>
        /// Returns all questions matching optional skill codes, tags, and grade filter.
        /// </summary>
        public IReadOnlyList<QuestionItem> Query(
            IReadOnlyList<string> skillCodes = null,
            IReadOnlyList<string> requiredTags = null,
            string gradeLevel = null)
        {
            IEnumerable<QuestionItem> query = _itemsById.Values;

            if (skillCodes != null && skillCodes.Count > 0)
            {
                var skillSet = new HashSet<string>(skillCodes, StringComparer.OrdinalIgnoreCase);
                query = query.Where(q => !string.IsNullOrEmpty(q.skillCode) && skillSet.Contains(q.skillCode));
            }

            if (!string.IsNullOrWhiteSpace(gradeLevel))
            {
                query = query.Where(q => string.Equals(q.gradeLevel, gradeLevel, StringComparison.OrdinalIgnoreCase));
            }

            if (requiredTags != null && requiredTags.Count > 0)
            {
                query = query.Where(q =>
                    q.tags != null &&
                    requiredTags.All(req => q.tags.Any(t => string.Equals(t, req, StringComparison.OrdinalIgnoreCase))));
            }

            return query.OrderBy(q => q.id, StringComparer.Ordinal).ToList();
        }

        /// <summary>
        /// Looks up a single item by its ID.
        /// </summary>
        public bool TryGetById(string id, out QuestionItem item)
        {
            return _itemsById.TryGetValue(id, out item);
        }
    }
}
