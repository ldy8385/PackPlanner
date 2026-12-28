# 출시용 앱을 줄일 때(R8) 지킬 것. 라이브러리가 스스로 규칙을 넣어 오는 것은 적지 않는다.

# 오류 보고에 줄 번호를 남긴다. 이름은 Crashlytics 가 되돌려 보여 준다
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# react-native-fast-image 의 안내에 있는 규칙 (Glide 가 이름으로 찾는다)
-keep public class com.dylanvann.fastimage.* {*;}
-keep public class com.dylanvann.fastimage.** {*;}
-keep public class * implements com.bumptech.glide.module.GlideModule
-keep public class * extends com.bumptech.glide.module.AppGlideModule
-keep public enum com.bumptech.glide.load.ImageHeaderParser$** {
  **[] $VALUES;
  public *;
}

# React Native 0.77 의 네이티브 코드가 이름으로 찾는데 보존 표시가 빠져 있다.
# 지워지거나 이름이 바뀌면 아래쪽 창(Modal)을 여는 순간 앱이 꺼진다.
-keep class com.facebook.react.views.modal.ReactModalHostView {
  static long getScreenDisplayMetricsWithoutInsets();
}
