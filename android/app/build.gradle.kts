plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
    alias(libs.plugins.kotlin.serialization)
    // Optional Firebase AI Logic + App Check:
    // Uncomment once android/app/google-services.json is placed from your Firebase Spark project.
    // alias(libs.plugins.google.services)
}

val apiBaseUrl: String = (project.findProperty("WHITEBOARD_API_BASE_URL") as String?)
    ?: "https://ais-pre-5ksy6tnfqsgblvzfdl5yno-457223807672.asia-northeast1.run.app"

android {
    namespace = "com.husshuss.whiteboard"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.husshuss.whiteboard"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        // Points securely to your existing backend proxy (no Gemini API key in APK!)
        buildConfigField("String", "WHITEBOARD_API_BASE_URL", "\"$apiBaseUrl\"")
        buildConfigField("Boolean", "USE_FIREBASE_AI_LOGIC", "false")

        vectorDrawables {
            useSupportLibrary = true
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            isMinifyEnabled = false
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.ui.graphics)
    implementation(libs.androidx.ui.tooling.preview)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.material.icons.extended)
    implementation(libs.androidx.navigation.compose)
    implementation(libs.kotlinx.serialization.json)
    implementation(libs.kotlinx.coroutines.android)

    // Optional Firebase AI Logic + App Check (Play Integrity) for free-tier Spark Gemini access.
    // Uncomment after adding google-services.json and enabling the google-services plugin above:
    // implementation(platform(libs.firebase.bom))
    // implementation(libs.firebase.vertexai)
    // implementation(libs.firebase.appcheck.playintegrity)
    // debugImplementation(libs.firebase.appcheck.debug)

    debugImplementation(libs.androidx.ui.tooling)
}
