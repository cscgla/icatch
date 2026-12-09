// Standalone build: the platform-free core can be compiled and tested on any JVM
// (no Android SDK needed). The app pulls it in as a composite build.
pluginManagement { repositories { gradlePluginPortal(); mavenCentral() } }
dependencyResolutionManagement { repositories { mavenCentral() } }
rootProject.name = "gazecore"
