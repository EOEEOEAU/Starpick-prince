using System;
using System.Collections.Generic;
using System.Linq;
using StarWishPrince.AudioLocalisation;

namespace StarWishPrince.Narrative
{
    /// <summary>
    /// Runtime dialogue & story-chapter runner with child-friendly auto-read hooks,
    /// choice branching, replay/skip support, and graph validation.
    /// </summary>
    public sealed class StoryDialogueRunner
    {
        private readonly IAudioService _audioService;
        private readonly Dictionary<string, DialogueNode> _nodesById =
            new Dictionary<string, DialogueNode>(StringComparer.Ordinal);

        private StoryChapter _activeChapter;
        private DialogueNode _currentNode;

        /// <summary>Currently active chapter, if any.</summary>
        public StoryChapter ActiveChapter => _activeChapter;

        /// <summary>Currently displayed dialogue node, or null if idle.</summary>
        public DialogueNode CurrentNode => _currentNode;

        /// <summary>True while a chapter is actively playing.</summary>
        public bool IsPlaying => _activeChapter != null && _currentNode != null;

        /// <summary>Raised whenever a new dialogue node is shown.</summary>
        public event Action<DialogueNode> NodeDisplayed;

        /// <summary>Raised when a choice triggers an <c>actionTag</c> (e.g. launching a mini-game).</summary>
        public event Action<string> ActionTriggered;

        /// <summary>Raised when a chapter reaches its end or is skipped.</summary>
        public event Action<string> ChapterCompleted;

        /// <summary>Creates a new <see cref="StoryDialogueRunner"/>.</summary>
        public StoryDialogueRunner(IAudioService audioService = null)
        {
            _audioService = audioService;
        }

        /// <summary>
        /// Checks whether <paramref name="chapter"/> is unlocked given <paramref name="progress"/>.
        /// </summary>
        public static bool IsChapterUnlocked(StoryChapter chapter, StoryProgressSaveData progress)
        {
            if (chapter == null) return false;
            if (progress == null) return chapter.requiredStars <= 0 && (chapter.requiredMiniGames == null || chapter.requiredMiniGames.Count == 0);

            if (progress.totalStarsEarned < chapter.requiredStars)
            {
                return false;
            }

            if (chapter.requiredMiniGames != null && chapter.requiredMiniGames.Count > 0)
            {
                var passed = new HashSet<string>(progress.passedMiniGameIds ?? new List<string>(), StringComparer.OrdinalIgnoreCase);
                for (int i = 0; i < chapter.requiredMiniGames.Count; i++)
                {
                    if (!passed.Contains(chapter.requiredMiniGames[i]))
                    {
                        return false;
                    }
                }
            }

            return true;
        }

        /// <summary>
        /// Starts playing <paramref name="chapter"/> from its <see cref="StoryChapter.startNodeId"/>.
        /// </summary>
        public void StartChapter(StoryChapter chapter)
        {
            if (chapter == null) throw new ArgumentNullException(nameof(chapter));

            _activeChapter = chapter;
            _nodesById.Clear();

            if (chapter.nodes != null)
            {
                for (int i = 0; i < chapter.nodes.Count; i++)
                {
                    DialogueNode n = chapter.nodes[i];
                    if (n != null && !string.IsNullOrEmpty(n.nodeId))
                    {
                        _nodesById[n.nodeId] = n;
                    }
                }
            }

            if (string.IsNullOrEmpty(chapter.startNodeId) || !_nodesById.TryGetValue(chapter.startNodeId, out DialogueNode start))
            {
                FinishChapter();
                return;
            }

            PresentNode(start);
        }

        /// <summary>
        /// Advances a linear dialogue node (tap-to-advance or auto-read timer).
        /// </summary>
        public void Advance()
        {
            if (!IsPlaying) return;

            if (_currentNode.choices != null && _currentNode.choices.Count > 0)
            {
                // Waiting for explicit choice selection.
                return;
            }

            if (string.IsNullOrEmpty(_currentNode.nextNodeId) ||
                !_nodesById.TryGetValue(_currentNode.nextNodeId, out DialogueNode next))
            {
                FinishChapter();
                return;
            }

            PresentNode(next);
        }

        /// <summary>
        /// Selects a choice branch by zero-based <paramref name="choiceIndex"/>.
        /// </summary>
        public void SelectChoice(int choiceIndex)
        {
            if (!IsPlaying || _currentNode.choices == null ||
                choiceIndex < 0 || choiceIndex >= _currentNode.choices.Count)
            {
                return;
            }

            DialogueChoice choice = _currentNode.choices[choiceIndex];
            if (!string.IsNullOrEmpty(choice.actionTag))
            {
                ActionTriggered?.Invoke(choice.actionTag);
            }

            if (string.IsNullOrEmpty(choice.nextNodeId) ||
                !_nodesById.TryGetValue(choice.nextNodeId, out DialogueNode next))
            {
                FinishChapter();
                return;
            }

            PresentNode(next);
        }

        /// <summary>
        /// Skips the rest of the current chapter cleanly.
        /// </summary>
        public void SkipChapter()
        {
            if (_activeChapter != null)
            {
                FinishChapter();
            }
        }

        /// <summary>
        /// Validates a <see cref="StoryChapter"/> for broken node links or missing start node.
        /// Returns a list of human-readable error strings (empty when valid).
        /// </summary>
        public static IReadOnlyList<string> ValidateChapter(StoryChapter chapter)
        {
            var errors = new List<string>();
            if (chapter == null)
            {
                errors.Add("Chapter is null.");
                return errors;
            }

            var ids = new HashSet<string>(StringComparer.Ordinal);
            if (chapter.nodes != null)
            {
                foreach (DialogueNode n in chapter.nodes)
                {
                    if (n == null || string.IsNullOrEmpty(n.nodeId))
                    {
                        errors.Add($"Chapter '{chapter.chapterId}' contains a node with an empty nodeId.");
                        continue;
                    }

                    if (!ids.Add(n.nodeId))
                    {
                        errors.Add($"Duplicate nodeId '{n.nodeId}' in chapter '{chapter.chapterId}'.");
                    }
                }
            }

            if (string.IsNullOrEmpty(chapter.startNodeId) || !ids.Contains(chapter.startNodeId))
            {
                errors.Add($"Chapter '{chapter.chapterId}' startNodeId '{chapter.startNodeId}' does not exist.");
            }

            if (chapter.nodes != null)
            {
                foreach (DialogueNode n in chapter.nodes.Where(x => x != null))
                {
                    if (!string.IsNullOrEmpty(n.nextNodeId) && !ids.Contains(n.nextNodeId))
                    {
                        errors.Add($"Node '{n.nodeId}' points to missing nextNodeId '{n.nextNodeId}'.");
                    }

                    if (n.choices != null)
                    {
                        foreach (DialogueChoice c in n.choices)
                        {
                            if (!string.IsNullOrEmpty(c.nextNodeId) && !ids.Contains(c.nextNodeId))
                            {
                                errors.Add($"Choice '{c.label}' in node '{n.nodeId}' points to missing nextNodeId '{c.nextNodeId}'.");
                            }
                        }
                    }
                }
            }

            return errors;
        }

        private void PresentNode(DialogueNode node)
        {
            _currentNode = node;
            if (_audioService != null && !string.IsNullOrEmpty(node.audioKey))
            {
                _audioService.PlayKey(node.audioKey);
            }

            NodeDisplayed?.Invoke(node);
        }

        private void FinishChapter()
        {
            string finishedId = _activeChapter != null ? _activeChapter.chapterId : string.Empty;
            _activeChapter = null;
            _currentNode = null;
            ChapterCompleted?.Invoke(finishedId);
        }
    }
}
