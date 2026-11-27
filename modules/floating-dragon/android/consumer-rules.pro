# Expo constructs the GL preview through reflection. GLView extends TextureView,
# so Expo's general ExpoView constructor keep rule does not cover it in SDK 58.
# The floating companion needs this preview to render its transparent snapshot.
-keep class expo.modules.gl.GLView {
  public <init>(android.content.Context, expo.modules.kotlin.AppContext);
}

# EXGLJniApi.cpp looks up this callback by its literal Java method name.
-keepclassmembers class expo.modules.gl.GLContext {
  public void flush();
}
