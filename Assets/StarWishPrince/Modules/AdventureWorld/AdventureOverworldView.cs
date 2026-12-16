using System;
using System.Collections.Generic;
using StarWishPrince.Core;
using StarWishPrince.MiniGameFramework;
using UnityEngine;
using UnityEngine.UI;

namespace StarWishPrince.AdventureWorld
{
    /// <summary>
    /// Unity MonoBehaviour driving the 5-island Star Wish Kingdom overworld map UI:
    /// displays stars, Star Coins, 5 Relic icons, moves the Little Prince avatar smoothly
    /// between islands, and raises launch events for <see cref="MiniGameRunner"/>.
    /// </summary>
    public class AdventureOverworldView : MonoBehaviour
    {
        [Serializable]
        private struct IslandButtonBinding
        {
            public AdventureIslandId islandId;
            public Button button;
            public Text starsLabel;
            public Image relicIcon;
        }

        [Header("HUD")]
        [SerializeField] private Text totalStarsText;
        [SerializeField] private Text starCoinsText;
        [SerializeField] private Text dialogueText;
        [SerializeField] private RectTransform princeAvatarTransform;
        [SerializeField] private RectTransform mapContainer;

        [Header("Island Nodes")]
        [SerializeField] private List<IslandButtonBinding> islandBindings = new List<IslandButtonBinding>();

        private AdventureWorldManager _worldManager;

        /// <summary>Underlying progression manager.</summary>
        public AdventureWorldManager WorldManager => _worldManager;

        /// <summary>Raised when the player selects an island to enter its mini-game.</summary>
        public event Action<IslandDefinition> IslandEntered;

        private void Awake()
        {
            _worldManager = new AdventureWorldManager();
            _worldManager.ProgressChanged += RefreshUi;

            for (int i = 0; i < islandBindings.Count; i++)
            {
                AdventureIslandId targetId = islandBindings[i].islandId;
                if (islandBindings[i].button != null)
                {
                    islandBindings[i].button.onClick.AddListener(() => HandleIslandClicked(targetId));
                }
            }
        }

        private void Start()
        {
            RefreshUi();
        }

        /// <summary>
        /// Updates HUD counters, per-island star displays, relic shelf opacity, and avatar position.
        /// </summary>
        public void RefreshUi()
        {
            if (_worldManager == null) return;

            if (totalStarsText != null) totalStarsText.text = $"⭐ {_worldManager.TotalStars}";
            if (starCoinsText != null) starCoinsText.text = $"🪙 {_worldManager.StarCoins}";

            for (int i = 0; i < islandBindings.Count; i++)
            {
                IslandButtonBinding b = islandBindings[i];
                int stars = _worldManager.GetBestStars(b.islandId);
                if (b.starsLabel != null)
                {
                    b.starsLabel.text = new string('★', stars) + new string('☆', 3 - stars);
                }

                IslandDefinition def = _worldManager.GetIsland(b.islandId);
                if (b.relicIcon != null && def != null)
                {
                    bool unlocked = _worldManager.HasRelic(def.rewardRelic);
                    b.relicIcon.color = unlocked ? Color.white : new Color(1f, 1f, 1f, 0.25f);
                }
            }

            MovePrinceToIsland(_worldManager.CurrentIsland);
        }

        /// <summary>
        /// Records a finished mini-game result onto the currently active island.
        /// </summary>
        public void OnMiniGameCompleted(AdventureIslandId islandId, MiniGameResult result)
        {
            _worldManager.RecordIslandCompletion(islandId, result);
        }

        private void HandleIslandClicked(AdventureIslandId islandId)
        {
            IslandDefinition def = _worldManager.TravelToIsland(islandId);
            if (def == null) return;

            if (dialogueText != null)
            {
                dialogueText.text = def.introDialogue;
            }

            MovePrinceToIsland(islandId);
            IslandEntered?.Invoke(def);
        }

        private void MovePrinceToIsland(AdventureIslandId islandId)
        {
            if (princeAvatarTransform == null || mapContainer == null) return;
            IslandDefinition def = _worldManager.GetIsland(islandId);
            if (def == null) return;

            Rect rect = mapContainer.rect;
            float x = (def.normalizedMapPosition.x - 0.5f) * rect.width;
            float y = (0.5f - def.normalizedMapPosition.y) * rect.height;
            princeAvatarTransform.anchoredPosition = new Vector2(x, y);
        }

        private void OnDestroy()
        {
            if (_worldManager != null)
            {
                _worldManager.ProgressChanged -= RefreshUi;
            }
        }
    }
}
