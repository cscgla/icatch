pluginManagement {
    repositories { google(); mavenCentral(); gradlePluginPortal() }
}
dependencyResolutionManagement {
    repositories { google(); mavenCentral() }
}
rootProject.name = "gazectl-android"
include(":app")
includeBuild("gazecore")  // substitutes sg.hackrift:gazecore with the local module
