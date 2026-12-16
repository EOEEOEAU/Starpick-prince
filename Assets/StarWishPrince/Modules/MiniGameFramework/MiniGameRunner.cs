using System;
using StarWishPrince.Core;
using UnityEngine;

namespace StarWishPrince.MiniGameFramework
{
    /// <summary>
    /// Host MonoBehaviour that runs any <see cref="IMiniGame"/> plug-in and broadcasts
    /// answer and completion events to decoupled listeners (adaptive difficulty, analytics, UI).
    /// </summary>
    public class MiniGameRunner : MonoBehaviour
    {
        private IMiniGame _activeGame;
        private bool _isRunning;

        /// <summary>Currently active mini-game instance, if any.</summary>
        public IMiniGame ActiveGame => _activeGame;

        /// <summary>True while a mini-game session is actively in progress.</summary>
        public bool IsRunning => _isRunning;

        /// <summary>Raised whenever the active mini-game evaluates an answer.</summary>
        public event Action<AnswerSubmission, AnswerFeedback> OnAnyAnswerEvaluated;

        /// <summary>Raised whenever the active mini-game completes.</summary>
        public event Action<MiniGameResult> OnAnyMiniGameCompleted;

        /// <summary>
        /// Initialises and starts the supplied <paramref name="miniGame"/>.
        /// </summary>
        public void Run(IMiniGame miniGame, MiniGameContext context)
        {
            if (miniGame == null) throw new ArgumentNullException(nameof(miniGame));
            if (context == null) throw new ArgumentNullException(nameof(context));

            if (_isRunning && _activeGame != null)
            {
                CompleteCurrent();
            }

            DetachActiveGame();

            _activeGame = miniGame;
            _activeGame.AnswerEvaluated += HandleAnswerEvaluated;
            _activeGame.Completed += HandleCompleted;

            _activeGame.Init(context);
            _isRunning = true;
            _activeGame.Play();
        }

        /// <summary>
        /// Forwards a player's answer submission to the active mini-game.
        /// Automatically completes the session if the mini-game flags <see cref="AnswerFeedback.IsSessionFinished"/>.
        /// </summary>
        public AnswerFeedback SubmitAnswer(AnswerSubmission submission)
        {
            if (!_isRunning || _activeGame == null)
            {
                throw new InvalidOperationException("No active mini-game is currently running.");
            }

            AnswerFeedback feedback = _activeGame.OnAnswer(submission);
            if (feedback.IsSessionFinished && _isRunning)
            {
                CompleteCurrent();
            }

            return feedback;
        }

        /// <summary>
        /// Explicitly finishes the current mini-game and returns its <see cref="MiniGameResult"/>.
        /// </summary>
        public MiniGameResult CompleteCurrent()
        {
            if (_activeGame == null)
            {
                return null;
            }

            _isRunning = false;
            MiniGameResult result = _activeGame.OnComplete();
            DetachActiveGame();
            return result;
        }

        private void HandleAnswerEvaluated(AnswerSubmission submission, AnswerFeedback feedback)
        {
            OnAnyAnswerEvaluated?.Invoke(submission, feedback);
        }

        private void HandleCompleted(MiniGameResult result)
        {
            _isRunning = false;
            OnAnyMiniGameCompleted?.Invoke(result);
        }

        private void DetachActiveGame()
        {
            if (_activeGame != null)
            {
                _activeGame.AnswerEvaluated -= HandleAnswerEvaluated;
                _activeGame.Completed -= HandleCompleted;
                _activeGame = null;
            }
        }

        private void OnDestroy()
        {
            DetachActiveGame();
        }
    }
}
