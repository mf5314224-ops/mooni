import java.io.File

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

val syncMooniWebAssets by tasks.registering(Copy::class) {
    val repoRoot = rootProject.projectDir.parentFile
    val targetAssetsDir = layout.projectDirectory.dir("src/main/assets/mooni")

    from(repoRoot) {
        include("index.html", "styles.css", "app.js", "mooni-native-bridge.js")
    }
    into(targetAssetsDir)
}

android {
    namespace = "com.mooni.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.mooni.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 3
        versionName = "0.2.1-chatfirst"
    }

    // Persistent debug signing so every CI build installs over the last.
    // Debug-only key, same approach as Musa AI's musa-debug.keystore.
    signingConfigs {
        getByName("debug") {
            storeFile = file("mooni-debug.keystore")
            storePassword = "mooni-debug"
            keyAlias = "mooni-debug"
            keyPassword = "mooni-debug"
            storeType = "PKCS12"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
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
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.webkit:webkit:1.12.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.9.0")
}

tasks.named("preBuild") {
    dependsOn(syncMooniWebAssets)
}