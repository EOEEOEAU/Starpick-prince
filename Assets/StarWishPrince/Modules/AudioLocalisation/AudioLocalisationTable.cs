using System;
using System.Collections.Generic;
using StarWishPrince.Core;

namespace StarWishPrince.AudioLocalisation
{
    /// <summary>
    /// Single localised audio entry mapping a logical audio key to Cantonese and Mandarin
    /// spoken scripts and clip resource/Addressables keys.
    /// </summary>
    [Serializable]
    public class AudioLocalisationEntry
    {
        /// <summary>Stable audio key (e.g. "q_RAD-P1-001", "dlg_prince_welcome").</summary>
        public string audioKey;

        /// <summary>Speaker or category tag (e.g. "Prince", "Narrator", "Question").</summary>
        public string speaker;

        /// <summary>Cantonese (zh-HK) Traditional Chinese spoken text.</summary>
        public string cantoneseText;

        /// <summary>Mandarin (zh-TW/zh-CN) Traditional Chinese spoken text.</summary>
        public string mandarinText;

        /// <summary>Returns the spoken text for <paramref name="language"/>.</summary>
        public string GetText(LanguageCode language)
        {
            return language == LanguageCode.CantoneseHK ? cantoneseText : mandarinText;
        }

        /// <summary>
        /// Builds the canonical voice-actor / Addressables clip filename for <paramref name="language"/>.
        /// Format: <c>vo_{lang}_{audioKey}</c> (e.g. <c>vo_yue_q_RAD-P1-001</c>).
        /// </summary>
        public string GetClipAddress(LanguageCode language)
        {
            string langPrefix = language == LanguageCode.CantoneseHK ? "yue" : "cmn";
            return $"vo_{langPrefix}_{audioKey}";
        }
    }

    /// <summary>
    /// Lookup table holding all localised voice lines for runtime playback and CSV recording-script export.
    /// </summary>
    [Serializable]
    public class AudioLocalisationTable
    {
        /// <summary>Schema version.</summary>
        public int schemaVersion = 1;

        /// <summary>All registered audio entries.</summary>
        public List<AudioLocalisationEntry> entries = new List<AudioLocalisationEntry>();

        /// <summary>
        /// Looks up an entry by <paramref name="audioKey"/>.
        /// </summary>
        public bool TryGetEntry(string audioKey, out AudioLocalisationEntry entry)
        {
            if (entries != null && !string.IsNullOrEmpty(audioKey))
            {
                for (int i = 0; i < entries.Count; i++)
                {
                    if (entries[i] != null && string.Equals(entries[i].audioKey, audioKey, StringComparison.Ordinal))
                    {
                        entry = entries[i];
                        return true;
                    }
                }
            }

            entry = null;
            return false;
        }

        /// <summary>
        /// Adds or updates an audio entry in the table.
        /// </summary>
        public void Upsert(AudioLocalisationEntry entry)
        {
            if (entry == null || string.IsNullOrEmpty(entry.audioKey)) return;

            for (int i = 0; i < entries.Count; i++)
            {
                if (entries[i] != null && string.Equals(entries[i].audioKey, entry.audioKey, StringComparison.Ordinal))
                {
                    entries[i] = entry;
                    return;
                }
            }

            entries.Add(entry);
        }
    }
}
