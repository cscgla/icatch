plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

android {
    namespace = "sg.hackrift.gazectl"
    compileSdk = 35
    defaultConfig {
        applicationId = "sg.hackrift.gazectl"
        // 30 = Android 11: the first version where an AccessibilityService can take
        // screenshots (needed for AI tiles). Covers ~90% of active devices in SG.
        minSdk = 30
        targetSdk = 35
        versionCode = 1
        versionName = "0.1"
        // MediaPipe tasks-vision ships no x86_64 library. Leaving x86_64 out makes x86_64
        // emulators/Chromebooks install the arm64 build and run it through ARM translation,
        // instead of picking x86_64 and crashing on the missing libmediapipe_tasks_vision_jni.so.
        ndk { abiFilters += listOf("arm64-v8a", "armeabi-v7a", "x86") }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    // The face model is already compressed; storing it uncompressed lets MediaPipe memory-map it.
    androidResources { noCompress += listOf("task", "onnx") }
    packaging { resources { excludes += setOf("META-INF/*.md", "META-INF/LICENSE*", "META-INF/NOTICE*", "META-INF/DEPENDENCIES") } }
}

dependencies {
    implementation("sg.hackrift:gazecore:0.1.0")
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.lifecycle:lifecycle-service:2.8.7")
    implementation("androidx.camera:camera-core:1.4.1")
    implementation("androidx.camera:camera-camera2:1.4.1")
    implementation("androidx.camera:camera-lifecycle:1.4.1")
    implementation("com.google.mediapipe:tasks-vision:0.10.20")
    // BlazeGaze eye model (WebEyeTrack, MIT; assets/blazegaze.onnx) for the per-user
    // personal head (gazecore PersonalHead). Same runtime as the desktop app.
    implementation("com.microsoft.onnxruntime:onnxruntime-android:1.20.0")
}
