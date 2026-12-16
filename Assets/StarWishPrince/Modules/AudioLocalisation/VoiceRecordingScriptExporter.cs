using System.Collections.Generic;
using System.Text;
using StarWishPrince.Core;

namespace StarWishPrince.AudioLocalisation
{
    /// <summary>
    /// Exports an <see cref="AudioLocalisationTable"/> (and optional question bank) into a
    /// voice-actor recording script CSV with canonical Cantonese & Mandarin file-naming rules.
    /// </summary>
    public static class VoiceRecordingScriptExporter
    {
        /// <summary>
        /// Builds an <see cref="AudioLocalisationTable"/> populated from question items.
        /// </summary>
        public static AudioLocalisationTable BuildFromQuestions(IEnumerable<QuestionItem> questions)
        {
            var table = new AudioLocalisationTable();
            if (questions == null) return table;

            foreach (QuestionItem q in questions)
            {
                if (q == null || string.IsNullOrEmpty(q.id)) continue;

                string text = !string.IsNullOrEmpty(q.audioText) ? q.audioText : q.prompt;
                table.Upsert(new AudioLocalisationEntry
                {
                    audioKey = $"q_{q.id}",
                    speaker = "Narrator",
                    cantoneseText = text,
                    mandarinText = text
                });

                if (!string.IsNullOrEmpty(q.explanation))
                {
                    table.Upsert(new AudioLocalisationEntry
                    {
                        audioKey = $"exp_{q.id}",
                        speaker = "StarWishPrince",
                        cantoneseText = q.explanation,
                        mandarinText = q.explanation
                    });
                }
            }

            return table;
        }

        /// <summary>
        /// Generates an RFC-4180 CSV recording script for voice actors and audio engineers.
        /// </summary>
        public static string ExportRecordingScriptCsv(AudioLocalisationTable table)
        {
            var sb = new StringBuilder();
            sb.AppendLine("audioKey,speaker,cantoneseFile,cantoneseText,mandarinFile,mandarinText");

            if (table == null || table.entries == null)
            {
                return sb.ToString();
            }

            for (int i = 0; i < table.entries.Count; i++)
            {
                AudioLocalisationEntry e = table.entries[i];
                if (e == null) continue;

                sb.Append(Escape(e.audioKey)).Append(',')
                  .Append(Escape(e.speaker)).Append(',')
                  .Append(Escape(e.GetClipAddress(LanguageCode.CantoneseHK) + ".wav")).Append(',')
                  .Append(Escape(e.cantoneseText)).Append(',')
                  .Append(Escape(e.GetClipAddress(LanguageCode.MandarinTC) + ".wav")).Append(',')
                  .AppendLine(Escape(e.mandarinText));
            }

            return sb.ToString();
        }

        private static string Escape(string value)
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
