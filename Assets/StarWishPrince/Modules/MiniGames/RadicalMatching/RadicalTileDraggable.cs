using System;
using UnityEngine;
using UnityEngine.EventSystems;
using UnityEngine.UI;

namespace StarWishPrince.MiniGames.RadicalMatching
{
    /// <summary>
    /// Draggable AND tappable radical tile supporting both touch and mouse input.
    /// Provides a tap-to-select accessibility fallback for younger children.
    /// </summary>
    [RequireComponent(typeof(RectTransform))]
    [RequireComponent(typeof(CanvasGroup))]
    public class RadicalTileDraggable : MonoBehaviour,
        IBeginDragHandler, IDragHandler, IEndDragHandler, IPointerClickHandler
    {
        [SerializeField] private Text labelText;
        [SerializeField] private float dragScale = 1.12f;

        private RectTransform _rectTransform;
        private CanvasGroup _canvasGroup;
        private Canvas _rootCanvas;
        private Vector2 _originAnchoredPosition;
        private Vector3 _originScale;
        private bool _isDragging;
        private bool _isDisabled;

        /// <summary>Radical string represented by this tile.</summary>
        public string RadicalValue { get; private set; }

        /// <summary>Raised when a child taps/clicks this tile directly (tap-to-answer fallback).</summary>
        public event Action<string> Tapped;

        private void Awake()
        {
            _rectTransform = GetComponent<RectTransform>();
            _canvasGroup = GetComponent<CanvasGroup>();
            _rootCanvas = GetComponentInParent<Canvas>();
            _originScale = _rectTransform.localScale;
        }

        /// <summary>
        /// Configures the tile with a radical value and resets its visual state.
        /// </summary>
        public void Bind(string radicalValue)
        {
            RadicalValue = radicalValue;
            _isDisabled = false;

            if (labelText != null)
            {
                labelText.text = radicalValue;
            }

            if (_canvasGroup != null)
            {
                _canvasGroup.alpha = 1f;
                _canvasGroup.blocksRaycasts = true;
            }

            gameObject.SetActive(true);
        }

        /// <summary>
        /// Visually dims and disables the tile when eliminated by a hint.
        /// </summary>
        public void MarkEliminated()
        {
            _isDisabled = true;
            if (_canvasGroup != null)
            {
                _canvasGroup.alpha = 0.25f;
                _canvasGroup.blocksRaycasts = false;
            }
        }

        /// <inheritdoc />
        public void OnBeginDrag(PointerEventData eventData)
        {
            if (_isDisabled) return;

            _isDragging = true;
            _originAnchoredPosition = _rectTransform.anchoredPosition;
            _rectTransform.localScale = _originScale * dragScale;
            _canvasGroup.blocksRaycasts = false;
            _canvasGroup.alpha = 0.9f;
        }

        /// <inheritdoc />
        public void OnDrag(PointerEventData eventData)
        {
            if (!_isDragging || _isDisabled) return;

            float scaleFactor = _rootCanvas != null && _rootCanvas.scaleFactor > 0f
                ? _rootCanvas.scaleFactor
                : 1f;

            _rectTransform.anchoredPosition += eventData.delta / scaleFactor;
        }

        /// <inheritdoc />
        public void OnEndDrag(PointerEventData eventData)
        {
            if (!_isDragging) return;

            _isDragging = false;
            _rectTransform.anchoredPosition = _originAnchoredPosition;
            _rectTransform.localScale = _originScale;
            _canvasGroup.blocksRaycasts = !_isDisabled;
            _canvasGroup.alpha = _isDisabled ? 0.25f : 1f;
        }

        /// <inheritdoc />
        public void OnPointerClick(PointerEventData eventData)
        {
            if (_isDisabled || _isDragging) return;
            Tapped?.Invoke(RadicalValue);
        }
    }
}
