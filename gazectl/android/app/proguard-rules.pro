# Native code (JNI) looks these classes and members up by name: keep them whole.
-keep class ai.onnxruntime.** { *; }
-keep class com.google.mediapipe.** { *; }
-keep class com.google.protobuf.** { *; }
-keep class sg.hackrift.** { *; }
-dontwarn com.google.**
-dontwarn javax.annotation.**
# Compile-time annotation tooling bundled inside MediaPipe's jar; never used at run time.
-dontwarn javax.lang.model.**
-dontwarn autovalue.shaded.**
-dontwarn com.google.auto.value.**
