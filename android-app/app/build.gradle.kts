import java.util.Properties

plugins {
    id("com.android.application")
}

val ver = Properties().apply { rootProject.file("version.properties").inputStream().use { load(it) } }
val ksFile = file("D:/AppKeys/NeonStriker/keystore.properties")
val ks = if (ksFile.exists()) Properties().apply { ksFile.inputStream().use { load(it) } } else null

android {
    namespace = "com.tquocdev.neonstriker"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.tquocdev.neonstriker"
        minSdk = 24
        targetSdk = 36
        versionCode = ver.getProperty("VERSION_CODE").trim().toInt()
        versionName = ver.getProperty("VERSION_NAME").trim()
    }

    signingConfigs {
        if (ks != null) {
            create("release") {
                storeFile = file(ks.getProperty("storeFile"))
                storePassword = ks.getProperty("storePassword")
                keyAlias = ks.getProperty("keyAlias")
                keyPassword = ks.getProperty("keyPassword")
                enableV1Signing = true
                enableV2Signing = true
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            if (ks != null) {
                signingConfig = signingConfigs.getByName("release")
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.18.0")
}
