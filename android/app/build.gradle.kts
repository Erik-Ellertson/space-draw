plugins {
    id("com.android.application")
}

// The web app in the repo root is the single source of truth: it is copied into the APK at build time.
val webRoot = rootProject.projectDir.parentFile
val webAssets = layout.buildDirectory.dir("webassets")
val copyWeb by tasks.registering(Sync::class) {
    from(webRoot) {
        include("index.html", "real.js", "stamps.js", "shapes.js", "space.js", "photos.js", "coloring.js", "movers.js", "sounds.js", "chomper.js", "devour.js", "spray.js", "fly.js", "maps/*.webp", "space/*.webp", "photos/*.webp", "manifest.webmanifest", "icon-192.png", "fonts/*.woff2")
        // the photo face and recorded voice for the chomper: only on the computer that has them, never in git
        include("private/face-*.webp", "private/chomp-*.ogg", "private/laugh-*.ogg", "private/villain-*.ogg", "private/raspberry*", "private/name.txt")
    }
    into(webAssets.map { it.dir("www") })
}

// Release signing comes from ~/.gradle/gradle.properties (never from the repo). See android/README.md.
val storeFilePath = providers.gradleProperty("SPACEDOODLES_STORE_FILE").orNull

android {
    namespace = "io.github.erikellertson.spacedoodles"
    compileSdk = 36

    defaultConfig {
        applicationId = "io.github.erikellertson.spacedoodles"
        minSdk = 29
        targetSdk = 36
        versionCode = 20
        versionName = "1.12"
    }

    signingConfigs {
        if (storeFilePath != null) {
            create("release") {
                storeFile = file(storeFilePath)
                storePassword = providers.gradleProperty("SPACEDOODLES_STORE_PASSWORD").get()
                keyAlias = providers.gradleProperty("SPACEDOODLES_KEY_ALIAS").get()
                keyPassword = providers.gradleProperty("SPACEDOODLES_KEY_PASSWORD").get()
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            if (storeFilePath != null) signingConfig = signingConfigs.getByName("release")
        }
    }

    sourceSets["main"].assets.directories.add(webAssets.get().asFile.path)

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

tasks.named("preBuild") { dependsOn(copyWeb) }
