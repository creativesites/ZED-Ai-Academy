import java.util.Properties

plugins {
    id("com.android.application")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// Set together with --dart-define=CS_SAMPLE=true. The sample version installs next to the real one.
val sample = System.getenv("CS_SAMPLE") == "true"

android {
    namespace = "site.creativesites.cs_academy"
    // What the notifications package is built against. Not the version phones need.
    compileSdk = 37
    ndkVersion = flutter.ndkVersion

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        // For reminders on older phones.
        isCoreLibraryDesugaringEnabled = true
    }

    defaultConfig {
        // TODO: Specify your own unique Application ID (https://developer.android.com/studio/build/application-id.html).
        applicationId = "site.creativesites.cs_academy"
        // You can update the following values to match your application needs.
        // For more information, see: https://flutter.dev/to/review-gradle-config.
        minSdk = flutter.minSdkVersion
        targetSdk = flutter.targetSdkVersion
        // Uses the version code from pubspec.yaml. When using split APKs, 1000 * ABI_VERSION
        // is added automatically by Flutter. (https://developer.android.com/studio/build/configure-apk-splits#configure-APK-versions)
        // You can force using the value of versionCode by specifying the `-P force-version-code-ignoring-abi=true`
        // flag during build.
        versionCode = flutter.versionCode
        versionName = flutter.versionName
        if (sample) applicationIdSuffix = ".sample"
        manifestPlaceholders["appLabel"] = if (sample) "CS Learn Academy Sample" else "CS Learn Academy"
    }

    // The sample version is sent as a file, so it is squeezed. A store does that itself.
    packaging { jniLibs { useLegacyPackaging = sample } }

    signingConfigs {
        val file = rootProject.file("key.properties")
        if (file.exists()) {
            val keys = Properties().apply { file.inputStream().use { load(it) } }
            create("release") {
                storeFile = rootProject.file(keys.getProperty("storeFile"))
                storePassword = keys.getProperty("storePassword")
                keyAlias = keys.getProperty("keyAlias")
                keyPassword = keys.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            // Your own key when android/key.properties names one (see docs/APPS.md). Without it the debug
            // key, which is fine for trying on your own phone and no use for a store.
            signingConfig = signingConfigs.findByName("release") ?: signingConfigs.getByName("debug")
            // Shrinking can remove code the call library needs, and only a real phone shows it. Turn on once tested on one.
            isMinifyEnabled = false
            isShrinkResources = false
        }
    }
}

kotlin {
    compilerOptions {
        jvmTarget = org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17
    }
}

flutter {
    source = "../.."
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.5")
}
