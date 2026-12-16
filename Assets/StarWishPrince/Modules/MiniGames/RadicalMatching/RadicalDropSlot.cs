using System;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace StarWishPrince.MiniGames.RadicalMatching
{
    /// <summary>
    /// Target drop zone for dragged <see cref="RadicalTileDraggable"/> tiles,
    /// with gentle highlight feedback when a child hovers over it.
    /// </summary>
    public class RadicalDropSlot : MonoBehaviour, IDropHandler, IPointerEnterHandler, IPointerExitHandler
    {
        [SerializeField] private Image slotBackground;
        [SerializeField] private Color normalColor = new Color(0.95f, 0.96f, 1f, 0.85f);
        [SerializeField] private Color hoverColor = new Color(1f, 0.94f, 0.65f, 1f);

        /// <summary>Raised when a radical tile is dropped onto this slot.</summary>
        public event Action<string> RadicalDropped;

        private void Awake()
        {
            SetColor(normalColor);
        }

        /// <inheritdoc />
        public void OnPointerEnter(PointerEventData eventData)
        {
            if (eventData.pointerDrag != null &&
                eventData.pointerDrag.GetComponent<RadicalTileDraggable>() != null)
            {
                SetColor(hoverColor);
            }
        }

        /// <inheritdoc />
        public void OnPointerExit(PointerEventData eventData)
        {
            SetColor(normalColor);
        }

        /// <inheritdoc />
        public void OnDrop(PointerEventData eventData)
        {
            SetColor(normalColor);
            if (eventData.pointerDrag == null) return;

            RadicalTileDraggable tile = eventData.pointerDrag.GetComponent<RadicalTileDraggable>();
            if (tile != null && !string.IsNullOrEmpty(tile.RadicalValue))
            {
                RadicalDropped?.Invoke(tile.RadicalValue);
            }
        }

        private void SetColor(Color color)
        {
            if (slotBackground != null)
            {
                slotBackground.color = color;
            }
        }
    }
}
