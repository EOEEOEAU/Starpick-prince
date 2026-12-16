using System;
using System.Collections.Generic;
using StarWishPrince.Core;

namespace StarWishPrince.ClassroomMode
{
    /// <summary>
    /// Passwordless student profile for shared school iPads/tablets.
    /// Uses class code + seat number + avatar (no emails, real names, or PII).
    /// </summary>
    [Serializable]
    public class StudentProfile
    {
        /// <summary>Stable local anonymous profile ID (e.g. "2A-12").</summary>
        public string profileId;

        /// <summary>Hong Kong primary class code (e.g. "1A", "2B").</summary>
        public string classCode;

        /// <summary>Student class/seat number (e.g. 12).</summary>
        public int classNumber;

        /// <summary>Avatar icon key (e.g. "star_fox", "moon_rabbit").</summary>
        public string avatarId = "star_prince";

        /// <summary>Optional child-chosen nickname.</summary>
        public string nickname = "小星星";
    }

    /// <summary>
    /// Teacher-assigned homework/lesson packet (功課模式) loadable via QR code or JSON.
    /// </summary>
    [Serializable]
    public class TeacherAssignmentPacket
    {
        /// <summary>Unique assignment identifier (e.g. "HW-2026-W12").</summary>
        public string packetId;

        /// <summary>Traditional Chinese display title (e.g. "二年級：形聲字溫習").</summary>
        public string title;

        /// <summary>Target skill codes (e.g. ["RADICAL_MATCH"]).</summary>
        public List<string> skillCodes = new List<string>();

        /// <summary>Specific question IDs to include in this lesson/homework.</summary>
        public List<string> itemIds = new List<string>();

        /// <summary>Recommended difficulty tier.</summary>
        public DifficultyTier targetTier = DifficultyTier.Easy;
    }

    /// <summary>
    /// Queued anonymised classroom session summary waiting for school Wi-Fi reconnection.
    /// </summary>
    [Serializable]
    public class QueuedClassroomResult
    {
        /// <summary>Student profile ID (e.g. "2A-12").</summary>
        public string profileId;

        /// <summary>Optional assignment packet ID if completed in Homework Mode.</summary>
        public string packetId;

        /// <summary>Mini-game identifier.</summary>
        public string miniGameId;

        /// <summary>Total correct count.</summary>
        public int correctCount;

        /// <summary>Total answered count.</summary>
        public int totalAnswered;

        /// <summary>Stars earned (0-3).</summary>
        public int starsEarned;

        /// <summary>UTC completion timestamp (ISO-8601).</summary>
        public string completedAtUtc;
    }
}
