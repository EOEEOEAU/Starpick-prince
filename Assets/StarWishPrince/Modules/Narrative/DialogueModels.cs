using System;
using System.Collections.Generic;

namespace StarWishPrince.Narrative
{
    /// <summary>
    /// Interactive dialogue choice branch inside a <see cref="DialogueNode"/>.
    /// </summary>
    [Serializable]
    public class DialogueChoice
    {
        /// <summary>Choice button text shown to the child.</summary>
        public string label;

        /// <summary>Target node ID to jump to when selected.</summary>
        public string nextNodeId;

        /// <summary>Optional callback/event tag triggered on selection (e.g. "launch_radical_matching").</summary>
        public string actionTag;
    }

    /// <summary>
    /// Single dialogue beat in a story chapter.
    /// </summary>
    [Serializable]
    public class DialogueNode
    {
        /// <summary>Unique node ID within the chapter.</summary>
        public string nodeId;

        /// <summary>Speaker display name (e.g. "星願小王子").</summary>
        public string speakerName;

        /// <summary>Portrait / expression key (e.g. "prince_happy", "prince_wonder").</summary>
        public string portraitKey;

        /// <summary>Optional audio localisation key for Cantonese/Mandarin voice playback.</summary>
        public string audioKey;

        /// <summary>Traditional Chinese dialogue line.</summary>
        public string text;

        /// <summary>Linear next node ID when <see cref="choices"/> is empty (empty = end of chapter).</summary>
        public string nextNodeId;

        /// <summary>Optional branching choices.</summary>
        public List<DialogueChoice> choices = new List<DialogueChoice>();
    }

    /// <summary>
    /// Story chapter linking narrative scenes to literacy mini-game milestones.
    /// </summary>
    [Serializable]
    public class StoryChapter
    {
        /// <summary>Unique chapter ID (e.g. "ch01_starry_reunion").</summary>
        public string chapterId;

        /// <summary>Chapter title in Traditional Chinese.</summary>
        public string title;

        /// <summary>Minimum total stars required to unlock this chapter (0 = unlocked by default).</summary>
        public int requiredStars;

        /// <summary>Optional prerequisite mini-game IDs that must be passed to unlock.</summary>
        public List<string> requiredMiniGames = new List<string>();

        /// <summary>Entry node ID where playback starts.</summary>
        public string startNodeId;

        /// <summary>All dialogue nodes belonging to this chapter.</summary>
        public List<DialogueNode> nodes = new List<DialogueNode>();
    }

    /// <summary>
    /// Wrapper for JSON serialisation of story chapters.
    /// </summary>
    [Serializable]
    public class StoryBookWrapper
    {
        /// <summary>Schema version.</summary>
        public int schemaVersion = 1;

        /// <summary>Ordered chapters in the story.</summary>
        public List<StoryChapter> chapters = new List<StoryChapter>();
    }

    /// <summary>
    /// Backwards-compatible progression snapshot tracking unlocked/completed chapters.
    /// </summary>
    [Serializable]
    public class StoryProgressSaveData
    {
        /// <summary>Total stars earned across all mini-games.</summary>
        public int totalStarsEarned;

        /// <summary>IDs of mini-games passed at least once.</summary>
        public List<string> passedMiniGameIds = new List<string>();

        /// <summary>IDs of story chapters the child has finished reading.</summary>
        public List<string> completedChapterIds = new List<string>();
    }
}
