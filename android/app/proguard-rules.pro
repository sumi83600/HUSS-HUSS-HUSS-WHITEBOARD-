-keepattributes *Annotation*, Signature
-keepclassmembers class kotlinx.serialization.json.** { *; }
-keep,includedescriptorclasses class com.husshuss.whiteboard.data.model.**$$serializer { *; }
-keepclassmembers class com.husshuss.whiteboard.data.model.** {
    *** Companion;
}
