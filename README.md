# 摘星小王子 / 星夜重圓 (StarWishPrince) — Modular Unity C# Foundation

A modular, Unity 6 LTS-ready C# foundation for the Hong Kong Traditional Chinese children's literacy learning game **摘星小王子 / 星夜重圓**.

Every module lives in its own folder and Assembly Definition (`.asmdef`), connected through interfaces and events so new mini-games, adaptive difficulty, analytics, and content pipelines can be added without modifying core gameplay classes.

---

## Architecture Map

```mermaid
flowchart TD
    Core["StarWishPrince.Core<br/>QuestionItem, MiniGameConfig, Models, Feedback Sinks"]
    Framework["StarWishPrince.MiniGameFramework<br/>IMiniGame, MiniGameRunner, LegacyMiniGameAdapter"]
    Adaptive["StarWishPrince.AdaptiveDifficulty<br/>IAdaptiveDifficultyEngine, Spaced Review"]
    Analytics["StarWishPrince.LearningAnalytics<br/>IAnalytics, LocalJsonAnalyticsService"]
    Content["StarWishPrince.ContentPipeline<br/>QuestionContentImporter (JSON/CSV), Validator, Repo"]
    Radical["StarWishPrince.MiniGames.RadicalMatching<br/>部首拼字 MiniGame + Drag/Tap UI"]
    Tests["StarWishPrince.Tests.EditMode<br/>NUnit Test Suite"]

    Framework --> Core
    Adaptive --> Core
    Analytics --> Core
    Content --> Core
    Radical --> Core
    Radical --> Framework
    Radical --> Adaptive
    Radical --> Analytics
    Radical --> Content
    Tests --> Core
    Tests --> Framework
    Tests --> Adaptive
    Tests --> Analytics
    Tests --> Content
    Tests --> Radical
```

---

## Module Overview

| Module | Assembly Definition | Key Files |
| :--- | :--- | :--- |
| **Core** | `StarWishPrince.Core` | `QuestionItem.cs`, `MiniGameModels.cs`, `MiniGameConfig.cs`, `FeedbackSinks.cs` |
| **MiniGame Framework** | `StarWishPrince.MiniGameFramework` | `IMiniGame.cs`, `MiniGameRunner.cs`, `LegacyMiniGameAdapter.cs` |
| **Adaptive Difficulty** | `StarWishPrince.AdaptiveDifficulty` | `IAdaptiveDifficultyEngine.cs`, `AdaptiveDifficultyEngine.cs` |
| **Learning Analytics** | `StarWishPrince.LearningAnalytics` | `IAnalytics.cs`, `LocalJsonAnalyticsService.cs` |
| **Content Pipeline** | `StarWishPrince.ContentPipeline` | `QuestionValidator.cs`, `QuestionContentImporter.cs`, `QuestionBankRepository.cs` |
| **Sample Mini-Game (部首拼字)** | `StarWishPrince.MiniGames.RadicalMatching` | `RadicalMatchingMiniGame.cs`, `RadicalTileDraggable.cs`, `RadicalDropSlot.cs`, `RadicalMatchingView.cs` |
| **Handwriting (筆順寫字)** | `StarWishPrince.MiniGames.Handwriting` | `StrokeDataModels.cs`, `StrokeMatcher.cs`, `HandwritingMiniGame.cs` |
| **Dual-Language Audio** | `StarWishPrince.AudioLocalisation` | `AudioLocalisationTable.cs`, `DualLanguageAudioService.cs`, `VoiceRecordingScriptExporter.cs` |
| **Story & Dialogue** | `StarWishPrince.Narrative` | `DialogueModels.cs`, `StoryDialogueRunner.cs`, `SampleStoryChapters.json` |
| **Adventure World (5 Islands & Boss)** | `StarWishPrince.AdventureWorld` | `AdventureWorldModels.cs`, `AdventureWorldManager.cs`, `AdventureOverworldView.cs`, `StarfallCatcherMiniGame.cs`, `ForestLanternMiniGame.cs`, `ShadowCloudBossMiniGame.cs` |
| **School & Classroom Mode** | `StarWishPrince.ClassroomMode` | `ClassroomModels.cs`, `ClassroomProfileManager.cs` (shared-iPad profiles, QR login, homework packets, offline queue) |
| **Sample Data** | `Assets/StarWishPrince/Data/` | `SampleQuestionBank.json` (50 HK P1–P3 items: 30% easy / 50% medium / 20% hard), `SampleQuestionBank.csv`, `SampleStrokeBank.json`, `SampleStoryChapters.json` |
| **Playable Web Preview** | `WebPreview/` | `index.html`, `adventure.css`, `adventure.js`, `serve.ps1` |
| **EditMode Tests** | `StarWishPrince.Tests.EditMode` | `AdaptiveDifficultyEngineTests.cs`, `QuestionContentImporterTests.cs`, `RadicalMatchingAndFrameworkTests.cs`, `AudioAndHandwritingTests.cs`, `NarrativeAndClassroomTests.cs`, `AdventureWorldTests.cs` |

---

## Recommended Prefab Hierarchy for 部首拼字 (`RadicalMatching`)

```text
RadicalMatchingCanvas (Canvas - Scale With Screen Size 1920x1080)
├── TopBar
│   ├── ProgressText (Text)
│   └── HintButton (Button)
│       └── HintsRemainingText (Text)
├── PromptPanel
│   ├── PromptText (Text)
│   └── FeedbackText (Text)
├── DropZoneContainer
│   └── RadicalDropSlot (Image + RadicalDropSlot.cs)
└── RadicalTileTray (HorizontalLayoutGroup)
    ├── RadicalTile_0 (CanvasGroup + RadicalTileDraggable.cs)
    ├── RadicalTile_1 (CanvasGroup + RadicalTileDraggable.cs)
    ├── RadicalTile_2 (CanvasGroup + RadicalTileDraggable.cs)
    └── RadicalTile_3 (CanvasGroup + RadicalTileDraggable.cs)
```

Attach `MiniGameRunner` and `RadicalMatchingView` to a root `RadicalMatchingController` GameObject, assign `SampleQuestionBank.json` (and optionally a created `MiniGameConfig` asset via **Create → StarWishPrince → MiniGame Config**), and press **Play**.

---

## Running NUnit Tests in Unity

1. Open `StarWishPrince` in **Unity 6 LTS** (`6000.0.x`) or **Unity 2022.3 LTS**.
2. Open **Window → General → Test Runner**.
3. Select the **EditMode** tab and click **Run All**.
4. All tests in `StarWishPrince.Tests.EditMode` will validate:
   - Adaptive difficulty step-up, step-down, clamping, and spaced-review scheduling.
   - JSON & CSV question bank importing and schema validation.
   - `RadicalMatchingMiniGame` scoring, hint elimination, and tier option counts.
   - `LegacyMiniGameAdapter` bridging and `LocalJsonAnalyticsService` parental-consent enforcement.

---

## Build Steps (iOS, Android, PC)

### PC (Windows / macOS)
1. **File → Build Profiles → Windows / macOS**.
2. Add your boot/mini-game scene to the Scene List.
3. Click **Build** (or **Build And Run**).

### Android (AAB / APK)
1. **File → Build Profiles → Android → Switch Platform**.
2. **Player Settings → Other Settings**:
   - Scripting Backend: **IL2CPP**
   - Target Architectures: **ARM64** (required for Google Play)
   - Minimum API Level: **Android 8.0 (API 26)** or higher
3. Enable **Build App Bundle (Google Play)** for store release, then click **Build**.

### iOS (Xcode Project)
1. **File → Build Profiles → iOS → Switch Platform**.
2. **Player Settings → Other Settings**:
   - Set Bundle Identifier and Target minimum iOS Version (**14.0+**).
   - Architecture: **ARM64**.
3. Click **Build** to generate the Xcode project, then archive and sign in Xcode on macOS.
