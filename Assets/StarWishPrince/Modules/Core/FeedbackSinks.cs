namespace StarWishPrince.Core
{
    /// <summary>
    /// Audio hook interface allowing mini-games to trigger SFX and voice cues without
    /// coupling directly to a concrete audio manager.
    /// </summary>
    public interface IAudioFeedbackSink
    {
        /// <summary>Plays a named sound effect (e.g. "sfx_correct", "sfx_wrong", "sfx_hint", "sfx_fanfare").</summary>
        void PlaySfx(string sfxKey);

        /// <summary>Plays spoken voice audio for a question or feedback line.</summary>
        void PlayVoice(string audioText, LanguageCode language);
    }

    /// <summary>
    /// Character dialogue hook interface for Star Wish Prince companion encouragement.
    /// </summary>
    public interface IDialogueFeedbackSink
    {
        /// <summary>Displays a character reaction line with an expression key (e.g. "happy", "encourage", "hint").</summary>
        void ShowCharacterLine(string expressionKey, string message);
    }

    /// <summary>
    /// No-op fallback implementation of <see cref="IAudioFeedbackSink"/> for headless or unit-test runs.
    /// </summary>
    public sealed class NullAudioFeedbackSink : IAudioFeedbackSink
    {
        /// <inheritdoc />
        public void PlaySfx(string sfxKey) { }

        /// <inheritdoc />
        public void PlayVoice(string audioText, LanguageCode language) { }
    }

    /// <summary>
    /// No-op fallback implementation of <see cref="IDialogueFeedbackSink"/> for headless or unit-test runs.
    /// </summary>
    public sealed class NullDialogueFeedbackSink : IDialogueFeedbackSink
    {
        /// <inheritdoc />
        public void ShowCharacterLine(string expressionKey, string message) { }
    }
}
