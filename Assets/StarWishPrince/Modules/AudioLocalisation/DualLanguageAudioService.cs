using System;
using System.Collections.Generic;
using StarWishPrince.Core;
using UnityEngine;

namespace StarWishPrince.AudioLocalisation
{
    /// <summary>
    /// Pluggable clip loader (e.g. Addressables or Resources) so <see cref="DualLanguageAudioService"/>
    /// stays testable without requiring Addressables assets in EditMode tests.
    /// </summary>
    public interface IAudioClipProvider
    {
        /// <summary>Attempts to load an <see cref="AudioClip"/> by its address key.</summary>
        bool TryLoadClip(string clipAddress, out AudioClip clip);
    }

    /// <summary>
    /// Text-to-Speech fallback invoked whenever a recorded voice clip is missing.
    /// </summary>
    public interface ITextToSpeechFallback
    {
        /// <summary>Speaks <paramref name="text"/> in <paramref name="language"/> at <paramref name="playbackSpeed"/>.</summary>
        void Speak(string text, LanguageCode language, float playbackSpeed);
    }

    /// <summary>
    /// Runtime voice & SFX service supporting instant Cantonese/Mandarin switching,
    /// clip caching, subtitle notifications, and TTS fallback.
    /// </summary>
    public interface IAudioService : IAudioFeedbackSink
    {
        /// <summary>Active voice language.</summary>
        LanguageCode CurrentLanguage { get; }

        /// <summary>Voice playback speed multiplier (0.75 to 1.25).</summary>
        float PlaybackSpeed { get; }

        /// <summary>Whether on-screen subtitles are enabled.</summary>
        bool SubtitlesEnabled { get; }

        /// <summary>Raised when language, speed, or subtitle settings change.</summary>
        event Action SettingsChanged;

        /// <summary>Raised when a voice line starts playing and subtitles are enabled.</summary>
        event Action<string> SubtitleRequested;

        /// <summary>Switches active voice language at runtime.</summary>
        void SetLanguage(LanguageCode language);

        /// <summary>Sets voice playback speed (clamped to [0.75, 1.25]).</summary>
        void SetPlaybackSpeed(float speed);

        /// <summary>Toggles on-screen subtitles.</summary>
        void SetSubtitlesEnabled(bool enabled);

        /// <summary>Plays a localised line by its <paramref name="audioKey"/>, falling back to TTS if missing.</summary>
        void PlayKey(string audioKey);

        /// <summary>Clears cached clips (e.g. after switching language to free memory on low-end tablets).</summary>
        void ClearCache();
    }

    /// <summary>
    /// Default implementation of <see cref="IAudioService"/> with LRU-style cache clearing
    /// on language switch and graceful TTS fallback.
    /// </summary>
    public sealed class DualLanguageAudioService : IAudioService
    {
        private readonly AudioLocalisationTable _table;
        private readonly IAudioClipProvider _clipProvider;
        private readonly ITextToSpeechFallback _ttsFallback;
        private readonly Action<AudioClip, float> _clipPlayer;
        private readonly Dictionary<string, AudioClip> _clipCache =
            new Dictionary<string, AudioClip>(StringComparer.Ordinal);

        /// <inheritdoc />
        public LanguageCode CurrentLanguage { get; private set; }

        /// <inheritdoc />
        public float PlaybackSpeed { get; private set; } = 1.0f;

        /// <inheritdoc />
        public bool SubtitlesEnabled { get; private set; } = true;

        /// <inheritdoc />
        public event Action SettingsChanged;

        /// <inheritdoc />
        public event Action<string> SubtitleRequested;

        /// <summary>
        /// Creates a new <see cref="DualLanguageAudioService"/>.
        /// </summary>
        public DualLanguageAudioService(
            AudioLocalisationTable table,
            IAudioClipProvider clipProvider = null,
            ITextToSpeechFallback ttsFallback = null,
            Action<AudioClip, float> clipPlayer = null,
            LanguageCode initialLanguage = LanguageCode.CantoneseHK)
        {
            _table = table ?? new AudioLocalisationTable();
            _clipProvider = clipProvider;
            _ttsFallback = ttsFallback;
            _clipPlayer = clipPlayer;
            CurrentLanguage = initialLanguage;
        }

        /// <inheritdoc />
        public void SetLanguage(LanguageCode language)
        {
            if (CurrentLanguage == language) return;
            CurrentLanguage = language;
            ClearCache();
            SettingsChanged?.Invoke();
        }

        /// <inheritdoc />
        public void SetPlaybackSpeed(float speed)
        {
            float clamped = Math.Max(0.75f, Math.Min(1.25f, speed));
            if (Math.Abs(PlaybackSpeed - clamped) < 0.001f) return;
            PlaybackSpeed = clamped;
            SettingsChanged?.Invoke();
        }

        /// <inheritdoc />
        public void SetSubtitlesEnabled(bool enabled)
        {
            if (SubtitlesEnabled == enabled) return;
            SubtitlesEnabled = enabled;
            SettingsChanged?.Invoke();
        }

        /// <inheritdoc />
        public void PlayKey(string audioKey)
        {
            if (!_table.TryGetEntry(audioKey, out AudioLocalisationEntry entry))
            {
                return;
            }

            string spokenText = entry.GetText(CurrentLanguage);
            if (SubtitlesEnabled && !string.IsNullOrEmpty(spokenText))
            {
                SubtitleRequested?.Invoke(spokenText);
            }

            string address = entry.GetClipAddress(CurrentLanguage);
            if (TryGetOrLoadClip(address, out AudioClip clip))
            {
                _clipPlayer?.Invoke(clip, PlaybackSpeed);
            }
            else if (!string.IsNullOrEmpty(spokenText))
            {
                _ttsFallback?.Speak(spokenText, CurrentLanguage, PlaybackSpeed);
            }
        }

        /// <inheritdoc />
        public void PlaySfx(string sfxKey)
        {
            if (string.IsNullOrEmpty(sfxKey)) return;
            if (TryGetOrLoadClip(sfxKey, out AudioClip clip))
            {
                _clipPlayer?.Invoke(clip, 1.0f);
            }
        }

        /// <inheritdoc />
        public void PlayVoice(string audioText, LanguageCode language)
        {
            if (string.IsNullOrEmpty(audioText)) return;

            if (SubtitlesEnabled)
            {
                SubtitleRequested?.Invoke(audioText);
            }

            _ttsFallback?.Speak(audioText, language, PlaybackSpeed);
        }

        /// <inheritdoc />
        public void ClearCache()
        {
            _clipCache.Clear();
        }

        private bool TryGetOrLoadClip(string address, out AudioClip clip)
        {
            if (_clipCache.TryGetValue(address, out clip) && clip != null)
            {
                return true;
            }

            if (_clipProvider != null && _clipProvider.TryLoadClip(address, out clip) && clip != null)
            {
                _clipCache[address] = clip;
                return true;
            }

            clip = null;
            return false;
        }
    }
}
