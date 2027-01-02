# Keep expo-audio reflection hooks used by RudraEqualizerEngine
-keepclassmembers class expo.modules.audio.AudioModule {
    private java.util.concurrent.ConcurrentHashMap players;
}
-keepclassmembers class expo.modules.audio.BaseAudioPlayer {
    *;
}
-keepclassmembers class expo.modules.kotlin.sharedobjects.SharedRef {
    public java.lang.Object getRef();
    private java.lang.Object ref;
}
-keepclassmembers interface androidx.media3.exoplayer.ExoPlayer {
    public int getAudioSessionId();
}
-keepclassmembers class androidx.media3.exoplayer.ExoPlayerImpl {
    public int getAudioSessionId();
    public boolean isPlaying();
}
-keepclassmembers interface androidx.media3.common.Player {
    public boolean isPlaying();
}
# Keep native module class & methods invoked by Expo autolinking / R8
-keep class com.rudra.radio.nativekit.** { *; }
