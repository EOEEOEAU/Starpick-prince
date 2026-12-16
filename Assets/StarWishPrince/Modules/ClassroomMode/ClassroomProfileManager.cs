using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using System.Text;
using StarWishPrince.Core;
using UnityEngine;

namespace StarWishPrince.ClassroomMode
{
    /// <summary>
    /// Manages shared-tablet student profiles, QR quick-login, teacher assignment packets (功課模式),
    /// teacher-lock PIN checks, and offline-first result queueing.
    /// </summary>
    public sealed class ClassroomProfileManager
    {
        [Serializable]
        private class ClassroomStateWrapper
        {
            public int schemaVersion = 1;
            public List<StudentProfile> profiles = new List<StudentProfile>();
            public List<QueuedClassroomResult> pendingUploads = new List<QueuedClassroomResult>();
        }

        private readonly string _storagePath;
        private readonly string _teacherPin;
        private readonly List<StudentProfile> _profiles = new List<StudentProfile>();
        private readonly List<QueuedClassroomResult> _pendingUploads = new List<QueuedClassroomResult>();

        /// <summary>Currently active student profile on this shared tablet.</summary>
        public StudentProfile ActiveProfile { get; private set; }

        /// <summary>Currently active teacher assignment packet, if in Homework Mode.</summary>
        public TeacherAssignmentPacket ActiveAssignment { get; private set; }

        /// <summary>All registered local profiles on this device.</summary>
        public IReadOnlyList<StudentProfile> Profiles => _profiles.AsReadOnly();

        /// <summary>Offline results queued for upload once Wi-Fi reconnects.</summary>
        public IReadOnlyList<QueuedClassroomResult> PendingUploads => _pendingUploads.AsReadOnly();

        /// <summary>Raised when the active student profile changes.</summary>
        public event Action<StudentProfile> ActiveProfileChanged;

        /// <summary>
        /// Creates a new <see cref="ClassroomProfileManager"/>.
        /// </summary>
        public ClassroomProfileManager(string storagePath = null, string teacherPin = "2468")
        {
            _storagePath = string.IsNullOrEmpty(storagePath)
                ? Path.Combine(Application.persistentDataPath, "starwish_classroom_v1.json")
                : storagePath;
            _teacherPin = string.IsNullOrEmpty(teacherPin) ? "2468" : teacherPin;
            Load();
        }

        /// <summary>
        /// Verifies the teacher/parent PIN protecting classroom settings.
        /// </summary>
        public bool VerifyTeacherPin(string candidatePin)
        {
            return !string.IsNullOrEmpty(candidatePin) &&
                   string.Equals(candidatePin.Trim(), _teacherPin, StringComparison.Ordinal);
        }

        /// <summary>
        /// Adds or updates a student profile and persists it locally.
        /// </summary>
        public StudentProfile RegisterOrSelectProfile(string classCode, int classNumber, string avatarId = "star_prince", string nickname = null)
        {
            string normalizedClass = (classCode ?? "1A").Trim().ToUpperInvariant();
            string profileId = $"{normalizedClass}-{classNumber:00}";

            StudentProfile existing = _profiles.Find(p => string.Equals(p.profileId, profileId, StringComparison.Ordinal));
            if (existing == null)
            {
                existing = new StudentProfile
                {
                    profileId = profileId,
                    classCode = normalizedClass,
                    classNumber = classNumber,
                    avatarId = string.IsNullOrEmpty(avatarId) ? "star_prince" : avatarId,
                    nickname = string.IsNullOrEmpty(nickname) ? $"{normalizedClass} ({classNumber}號)" : nickname
                };
                _profiles.Add(existing);
            }
            else
            {
                if (!string.IsNullOrEmpty(avatarId)) existing.avatarId = avatarId;
                if (!string.IsNullOrEmpty(nickname)) existing.nickname = nickname;
            }

            ActiveProfile = existing;
            Save();
            ActiveProfileChanged?.Invoke(ActiveProfile);
            return existing;
        }

        /// <summary>
        /// Parses a passwordless student QR code payload of the form:
        /// <c>SWP_LOGIN|2A|12|moon_rabbit</c> and immediately switches to that student.
        /// </summary>
        public bool TryLoginWithQrPayload(string qrPayload, out StudentProfile profile)
        {
            profile = null;
            if (string.IsNullOrWhiteSpace(qrPayload)) return false;

            string[] parts = qrPayload.Trim().Split('|');
            if (parts.Length < 3 || !string.Equals(parts[0], "SWP_LOGIN", StringComparison.OrdinalIgnoreCase))
            {
                return false;
            }

            string classCode = parts[1].Trim();
            if (string.IsNullOrEmpty(classCode) ||
                !int.TryParse(parts[2].Trim(), NumberStyles.Integer, CultureInfo.InvariantCulture, out int seatNumber) ||
                seatNumber <= 0)
            {
                return false;
            }

            string avatar = parts.Length >= 4 ? parts[3].Trim() : "star_prince";
            profile = RegisterOrSelectProfile(classCode, seatNumber, avatar);
            return true;
        }

        /// <summary>
        /// Loads a teacher assignment packet from a QR/JSON payload (功課模式).
        /// </summary>
        public bool TryLoadAssignmentJson(string json, out TeacherAssignmentPacket packet)
        {
            packet = null;
            if (string.IsNullOrWhiteSpace(json)) return false;

            try
            {
                TeacherAssignmentPacket parsed = JsonUtility.FromJson<TeacherAssignmentPacket>(json);
                if (parsed == null || string.IsNullOrEmpty(parsed.packetId))
                {
                    return false;
                }

                ActiveAssignment = parsed;
                packet = parsed;
                return true;
            }
            catch
            {
                return false;
            }
        }

        /// <summary>
        /// Queues a completed mini-game result locally for offline-resilient classroom sync.
        /// </summary>
        public void EnqueueResult(MiniGameResult result)
        {
            if (result == null) return;

            _pendingUploads.Add(new QueuedClassroomResult
            {
                profileId = ActiveProfile != null ? ActiveProfile.profileId : "GUEST",
                packetId = ActiveAssignment != null ? ActiveAssignment.packetId : string.Empty,
                miniGameId = result.MiniGameId,
                correctCount = result.CorrectCount,
                totalAnswered = result.TotalAnswered,
                starsEarned = result.StarsEarned,
                completedAtUtc = DateTime.UtcNow.ToString("O", CultureInfo.InvariantCulture)
            });

            Save();
        }

        /// <summary>
        /// Attempts to flush queued results using a caller-provided upload delegate.
        /// Keeps items queued if the upload fails (e.g. school Wi-Fi offline).
        /// </summary>
        public int FlushPendingUploads(Func<IReadOnlyList<QueuedClassroomResult>, bool> uploader)
        {
            if (uploader == null || _pendingUploads.Count == 0) return 0;

            int count = _pendingUploads.Count;
            if (uploader(_pendingUploads.AsReadOnly()))
            {
                _pendingUploads.Clear();
                Save();
                return count;
            }

            return 0;
        }

        private void Save()
        {
            string dir = Path.GetDirectoryName(_storagePath);
            if (!string.IsNullOrEmpty(dir) && !Directory.Exists(dir))
            {
                Directory.CreateDirectory(dir);
            }

            var wrapper = new ClassroomStateWrapper
            {
                schemaVersion = 1,
                profiles = _profiles,
                pendingUploads = _pendingUploads
            };

            string json = JsonUtility.ToJson(wrapper, true);
            string tmp = _storagePath + ".tmp";
            File.WriteAllText(tmp, json, Encoding.UTF8);
            if (File.Exists(_storagePath)) File.Delete(_storagePath);
            File.Move(tmp, _storagePath);
        }

        private void Load()
        {
            if (!File.Exists(_storagePath)) return;

            try
            {
                string json = File.ReadAllText(_storagePath, Encoding.UTF8);
                ClassroomStateWrapper wrapper = JsonUtility.FromJson<ClassroomStateWrapper>(json);
                if (wrapper != null)
                {
                    if (wrapper.profiles != null) _profiles.AddRange(wrapper.profiles);
                    if (wrapper.pendingUploads != null) _pendingUploads.AddRange(wrapper.pendingUploads);
                }
            }
            catch (Exception ex)
            {
                Debug.LogWarning($"[ClassroomMode] Failed to load classroom state: {ex.Message}");
            }
        }
    }
}
