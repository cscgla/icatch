plugins {
    kotlin("jvm") version "2.0.21"
    `java-library`
}

group = "sg.hackrift"
version = "0.1.0"

// Bytecode 17 (what Android's D8 accepts) without pinning a JDK install.
java { sourceCompatibility = JavaVersion.VERSION_17; targetCompatibility = JavaVersion.VERSION_17 }
kotlin { compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) } }

dependencies {
    api("com.anthropic:anthropic-java:3.16.0")
    testImplementation(kotlin("test"))
}

tasks.test { useJUnitPlatform() }
