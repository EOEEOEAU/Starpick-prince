using System;
using StarWishPrince.Core;

namespace StarWishPrince.MiniGameFramework
{
    /// <summary>
    /// Standard plug-in contract implemented by every mini-game (native or adapted legacy)
    /// in 星願小王子 / 星夜重圓.
    /// </summary>
    public interface IMiniGame
    {
        /// <summary>Unique mini-game identifier.</summary>
        string MiniGameId { get; }

        /// <summary>Raised whenever an answer is evaluated.</summary>
        event Action<AnswerSubmission, AnswerFeedback> AnswerEvaluated;

        /// <summary>Raised when the mini-game finishes its session.</summary>
        event Action<MiniGameResult> Completed;

        /// <summary>
        /// Initialises the mini-game with its runtime context, configuration and question pool.
        /// </summary>
        void Init(MiniGameContext context);

        /// <summary>
        /// Starts active gameplay and presents the first question.
        /// </summary>
        void Play();

        /// <summary>
        /// Evaluates a player's submitted answer and returns immediate feedback.
        /// </summary>
        AnswerFeedback OnAnswer(AnswerSubmission submission);

        /// <summary>
        /// Finalises the session, releases temporary state, and returns the final <see cref="MiniGameResult"/>.
        /// </summary>
        MiniGameResult OnComplete();
    }
}
