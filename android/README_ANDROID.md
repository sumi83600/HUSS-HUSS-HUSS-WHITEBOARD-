# HUSS HUSS HUSS WHITEBOARD — Native Android App (Kotlin & Jetpack Compose)

This `android/` folder is a complete native Android Studio project matching your web app's warm ivory sketchbook design, animated whiteboard drawings, AI tutoring, natural voice narration, document uploads, flashcards, quizzes, and offline-first local storage.

> **Note about APKs:** This cloud web environment does not include the Android SDK or Gradle compiler, so it cannot generate a pre-compiled `.apk` binary here. Follow the simple free steps below to build and install it on your physical Android phone using **Android Studio** (100% free).

## What Is Included

- **Kotlin + Jetpack Compose + Material 3** UI tailored for phone screens.
- **Interactive Touch Whiteboard (`WhiteboardCanvas.kt`)**:
  - Progressive hand-drawn stroke animations + moving wooden pencil tip.
  - Pinch-to-zoom and drag-to-pan touch gestures.
  - Freehand **Drawing Mode** overlay (draw notes right on top of diagrams with color swatches, undo, and clear).
- **Natural Voice Narration (`VoiceNarrator.kt`)**: Free built-in Android `TextToSpeech` with math-to-speech cleanup, sentence queuing, English/Hindi selection, pace & warmth sliders, and live preview.
- **Voice Topic Input**: Built-in Android Speech Recognition microphone button on the Home screen.
- **All Learning Screens**: Home, Lesson Player (with Pause & Ask Teacher Q&A), Upload Notes (PDF/TXT/Markdown/images), 3D Flip Flashcards, Paper Worksheet Quiz (with weak-topic re-drawing), and Local Study Notebook.
- **Offline Built-In Guides**: Starter lessons (Binary Search Trees, Photosynthesis, Ohm's Law), flashcards, and quiz work immediately even without internet.
- **Secure API Integration**: No Gemini API key is embedded in the Android app. By default, requests go over HTTPS to your existing backend server proxy (`WHITEBOARD_API_BASE_URL`).

## Free Step-by-Step Guide to Install on Your Android Phone

### 1. Open in Android Studio (Free)
1. Download and install **Android Studio** from [developer.android.com/studio](https://developer.android.com/studio).
2. Download or export this project folder from AI Studio.
3. Open Android Studio → **Open** → select the **`android/`** folder.
4. Wait a few minutes while Gradle downloads the free AndroidX & Compose libraries automatically.

### 2. Verify Your Backend Server URL (No API Key Needed in APK)
By default, `android/app/build.gradle.kts` points `WHITEBOARD_API_BASE_URL` to your deployed app URL:
```kotlin
"https://ais-pre-5ksy6tnfqsgblvzfdl5yno-457223807672.asia-northeast1.run.app"
```
If you redeploy or publish your web app to a different free HTTPS URL, update that single line (or pass `-PWHITEBOARD_API_BASE_URL=https://your-url.example`) and re-sync Gradle. Your Gemini API key stays safely on the server.

### 3. Build an APK or Run Directly on Your Phone
- **Direct USB install (fastest):**
  1. On your Android phone, open **Settings → About phone** and tap **Build number** 7 times to enable **Developer options**.
  2. In **Settings → Developer options**, turn on **USB debugging**.
  3. Plug your phone into your computer with a USB cable and tap **Allow**.
  4. In Android Studio, pick your phone from the device dropdown and click the green **Run ▶** button.
- **Create a standalone APK file:**
  1. In Android Studio, click **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
  2. When finished, click **locate** — your file is at `android/app/build/outputs/apk/debug/app-debug.apk`.
  3. Copy `app-debug.apk` to your phone and open it to install.

### 4. Optional: Use Firebase AI Logic + App Check Directly
If you later prefer not to rely on the backend server proxy:
1. Create a free **Firebase Spark** project at [console.firebase.google.com](https://console.firebase.google.com).
2. Add an Android app with package name `com.husshuss.whiteboard`.
3. Place the downloaded `google-services.json` inside `android/app/`.
4. Uncomment the `google-services`, `firebase-vertexai`, and `firebase-appcheck-*` lines in `android/build.gradle.kts` and `android/app/build.gradle.kts`.
5. Set `USE_FIREBASE_AI_LOGIC` to `true` and uncomment the setup snippet inside `FirebaseAiBridge.kt`.
6. Register **Play Integrity** (for release builds) or the **Debug provider** (for local USB testing) in Firebase App Check.

### 5. Optional: Offline Handwritten Fonts
The project uses system cursive/sans/monospace defaults so it compiles offline with zero extra downloads. To match the exact web typography (`Caveat` and `DM Sans`):
1. Download the free TTF files from Google Fonts.
2. Put them in `android/app/src/main/res/font/`.
3. Update `HandwrittenFontFamily` and `BodyFontFamily` in `ui/theme/Type.kt`.

## Zero-Cost Summary
- **IDE & SDK**: Android Studio (free)
- **Voice Narration & Mic**: Android built-in `TextToSpeech` & `SpeechRecognizer` (free)
- **Local Storage**: Private app-internal JSON files (free, no login)
- **AI Security**: Server-side backend proxy (no keys in APK) + optional Firebase AI Logic with App Check
