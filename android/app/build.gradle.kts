plugins {
    id("com.android.application") version "9.3.0"
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.10"
}

// The app and site ship the same artwork. Keep generated copies out of Git.
abstract class Atelier : DefaultTask() {
    @get:InputFiles @get:PathSensitive(PathSensitivity.NAME_ONLY)
    abstract val pictures: ConfigurableFileCollection
    @get:OutputDirectory abstract val destination: DirectoryProperty
    @get:Inject abstract val fs: FileSystemOperations

    @TaskAction fun bundle() {
        check(pictures.any { it.name == "catalog.json" }) {
            "Run node android/prepare-catalog.mjs from the repository root before assembling the app."
        }
        fs.sync { from(pictures); into(destination) }
    }
}

androidComponents.onVariants { variant ->
    val images = tasks.register<Atelier>("bundleAtelier" + variant.name.replaceFirstChar { it.uppercase() }) {
        pictures.from(rootProject.fileTree("../public/atelier") {
            include("collection-mobile.webp", "pier.webp")
        })
        pictures.from(rootProject.fileTree(".catalog") {
            include("catalog.json", "*.webp")
        })
    }
    variant.sources.assets?.addGeneratedSourceDirectory(images, Atelier::destination)
}

android {
    namespace = "ru.parazovet.app"
    compileSdk = 36

    defaultConfig {
        applicationId = "ru.parazovet.app"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    val store = System.getenv("PZ_KEYSTORE")
    if (store != null) {
        signingConfigs.create("distribution") {
            storeFile = file(store)
            storePassword = System.getenv("PZ_STORE_PASSWORD")
            keyAlias = "parazovet"
            keyPassword = System.getenv("PZ_KEY_PASSWORD")
        }
    }
    buildTypes {
        debug {
            applicationIdSuffix = ".debug"
            val local = providers.gradleProperty("localServer").orNull == "true"
            val server = if (local) "http://127.0.0.1:3198" else "https://parazovet.ru"
            buildConfigField("String", "ORIGIN", "\"$server\"")
        }
        release {
            buildConfigField("String", "ORIGIN", "\"https://parazovet.ru\"")
            if (store != null) signingConfig = signingConfigs["distribution"]
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }
}

dependencies {
    val bom = platform("androidx.compose:compose-bom:2025.12.00")
    implementation(bom)
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-core")
    implementation("androidx.activity:activity-compose:1.12.4")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.10.0")
    implementation("androidx.work:work-runtime-ktx:2.11.1")
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.json:json:20250517")
    androidTestImplementation(bom)
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
    androidTestImplementation("androidx.test:runner:1.7.0")
}
