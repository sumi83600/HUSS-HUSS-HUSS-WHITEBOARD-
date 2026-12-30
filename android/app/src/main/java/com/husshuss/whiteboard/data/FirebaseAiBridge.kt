package com.husshuss.whiteboard.data

import android.content.Context
import com.husshuss.whiteboard.BuildConfig

/**
 * Optional Firebase AI Logic + App Check bridge.
 *
 * By default, this Android app talks securely to your existing backend server proxy
 * (`WHITEBOARD_API_BASE_URL`) so no Gemini API key ever lives inside the APK.
 *
 * If you want to switch to direct client-side free-tier Firebase AI Logic later:
 * 1. Create a free Firebase Spark project and add your Android app (`com.husshuss.whiteboard`).
 * 2. Place `google-services.json` inside `android/app/`.
 * 3. Uncomment the `google-services`, `firebase-vertexai`, and `firebase-appcheck-*`
 *    lines in `android/build.gradle.kts` and `android/app/build.gradle.kts`.
 * 4. Enable App Check (Play Integrity for release builds, Debug provider for USB testing)
 *    in the Firebase Console before calling Gemini directly.
 */
object FirebaseAiBridge {
    val isEnabled: Boolean
        get() = BuildConfig.USE_FIREBASE_AI_LOGIC

    fun initializeIfEnabled(@Suppress("UNUSED_PARAMETER") context: Context) {
        if (!isEnabled) return
        // Once Firebase dependencies are uncommented in build.gradle.kts:
        //
        // Firebase.initialize(context)
        // Firebase.appCheck.installAppCheckProviderFactory(
        //     if (BuildConfig.DEBUG) {
        //         DebugAppCheckProviderFactory.getInstance()
        //     } else {
        //         PlayIntegrityAppCheckProviderFactory.getInstance()
        //     }
        // )
    }
}
