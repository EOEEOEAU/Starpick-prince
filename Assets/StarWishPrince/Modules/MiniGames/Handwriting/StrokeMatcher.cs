using System;
using System.Collections.Generic;

namespace StarWishPrince.MiniGames.Handwriting
{
    /// <summary>
    /// Forgiving tolerance settings tuned for 6-10-year-old touch/stylus handwriting.
    /// </summary>
    [Serializable]
    public class StrokeMatchSettings
    {
        /// <summary>Maximum normalised distance allowed from expected start point.</summary>
        public float startTolerance = 0.26f;

        /// <summary>Maximum normalised distance allowed from expected end point.</summary>
        public float endTolerance = 0.28f;

        /// <summary>Minimum cosine similarity between overall drawn vector and expected vector.</summary>
        public float minDirectionCosine = 0.45f;

        /// <summary>Minimum drawn path length to ignore accidental finger taps.</summary>
        public float minStrokeLength = 0.08f;
    }

    /// <summary>
    /// Detailed evaluation result for a single drawn stroke.
    /// </summary>
    public sealed class StrokeMatchResult
    {
        /// <summary>Whether the drawn stroke passed validation.</summary>
        public bool IsMatch { get; }

        /// <summary>Child-friendly hint reason when <see cref="IsMatch"/> is false.</summary>
        public string FeedbackMessage { get; }

        /// <summary>Normalised start-point error distance.</summary>
        public float StartError { get; }

        /// <summary>Normalised end-point error distance.</summary>
        public float EndError { get; }

        /// <summary>Cosine similarity of stroke direction in [-1, 1].</summary>
        public float DirectionSimilarity { get; }

        /// <summary>Creates a new <see cref="StrokeMatchResult"/>.</summary>
        public StrokeMatchResult(
            bool isMatch,
            string feedbackMessage,
            float startError,
            float endError,
            float directionSimilarity)
        {
            IsMatch = isMatch;
            FeedbackMessage = feedbackMessage ?? string.Empty;
            StartError = startError;
            EndError = endError;
            DirectionSimilarity = directionSimilarity;
        }
    }

    /// <summary>
    /// Validates a child's drawn stroke against a <see cref="StrokeDefinition"/> using
    /// start-zone, end-zone, length, and direction checks.
    /// </summary>
    public static class StrokeMatcher
    {
        /// <summary>
        /// Evaluates <paramref name="drawnPoints"/> against <paramref name="expected"/>.
        /// </summary>
        public static StrokeMatchResult Evaluate(
            IReadOnlyList<StrokePoint2D> drawnPoints,
            StrokeDefinition expected,
            StrokeMatchSettings settings = null)
        {
            settings = settings ?? new StrokeMatchSettings();

            if (expected == null || expected.waypoints == null || expected.waypoints.Count < 2)
            {
                return new StrokeMatchResult(false, "筆畫資料不完整。", 1f, 1f, 0f);
            }

            if (drawnPoints == null || drawnPoints.Count < 2)
            {
                return new StrokeMatchResult(false, "請慢慢畫出完整的筆畫喔！", 1f, 1f, 0f);
            }

            float drawnLength = ComputePolylineLength(drawnPoints);
            if (drawnLength < settings.minStrokeLength)
            {
                return new StrokeMatchResult(false, "筆畫太短了，再畫長一點試試看！", 1f, 1f, 0f);
            }

            StrokePoint2D drawnStart = drawnPoints[0];
            StrokePoint2D drawnEnd = drawnPoints[drawnPoints.Count - 1];
            StrokePoint2D expStart = expected.waypoints[0];
            StrokePoint2D expEnd = expected.waypoints[expected.waypoints.Count - 1];

            float startErr = Distance(drawnStart, expStart);
            float endErr = Distance(drawnEnd, expEnd);
            float dirCos = ComputeDirectionCosine(drawnStart, drawnEnd, expStart, expEnd);

            if (dirCos < settings.minDirectionCosine)
            {
                return new StrokeMatchResult(false, $"方向好像反了，試試看順著「{expected.strokeName}」的方向畫！",
                    startErr, endErr, dirCos);
            }

            if (startErr > settings.startTolerance)
            {
                return new StrokeMatchResult(false, "起筆位置有一點偏移，跟著閃亮起點開始畫吧！",
                    startErr, endErr, dirCos);
            }

            if (endErr > settings.endTolerance)
            {
                return new StrokeMatchResult(false, "收筆位置再靠近一點就完美了！",
                    startErr, endErr, dirCos);
            }

            return new StrokeMatchResult(true, "寫得真漂亮！", startErr, endErr, dirCos);
        }

        private static float Distance(StrokePoint2D a, StrokePoint2D b)
        {
            float dx = a.x - b.x;
            float dy = a.y - b.y;
            return (float)Math.Sqrt(dx * dx + dy * dy);
        }

        private static float ComputePolylineLength(IReadOnlyList<StrokePoint2D> pts)
        {
            float total = 0f;
            for (int i = 1; i < pts.Count; i++)
            {
                total += Distance(pts[i - 1], pts[i]);
            }

            return total;
        }

        private static float ComputeDirectionCosine(
            StrokePoint2D dStart, StrokePoint2D dEnd,
            StrokePoint2D eStart, StrokePoint2D eEnd)
        {
            float dx = dEnd.x - dStart.x;
            float dy = dEnd.y - dStart.y;
            float ex = eEnd.x - eStart.x;
            float ey = eEnd.y - eStart.y;

            float dMag = (float)Math.Sqrt(dx * dx + dy * dy);
            float eMag = (float)Math.Sqrt(ex * ex + ey * ey);

            if (dMag < 1e-4f || eMag < 1e-4f)
            {
                return 0f;
            }

            return (dx * ex + dy * ey) / (dMag * eMag);
        }
    }
}
