package com.packplanner

import android.content.Intent
import android.content.res.Configuration
import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.view.ViewGroup
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  override fun onCreate(savedInstanceState: Bundle?) {
    // 최근 목록에서 되살아날 때는 처음 띄운 주소가 그대로 남아 있다. 지난 알림을 다시 열지 않게 비운다
    if (savedInstanceState != null) intent = Intent(Intent.ACTION_MAIN)
    super.onCreate(savedInstanceState)
    applySystemBarColors()

    val rootView = findViewById<ViewGroup>(android.R.id.content)
    // 소개 카드가 시계 줄 뒤까지 색을 칠할 수 있게 한다
    rootView.clipChildren = false
    rootView.clipToPadding = false
    ViewCompat.setOnApplyWindowInsetsListener(rootView) { view, insets ->
      val systemBars = insets.getInsets(WindowInsetsCompat.Type.systemBars())
      val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
      view.setPadding(systemBars.left, systemBars.top, systemBars.right, maxOf(systemBars.bottom, ime.bottom))
      WindowInsetsCompat.CONSUMED
    }
  }

  /** 꺼진 앱을 알림이 되살리면 화면 코드가 뜨기 전에 주소가 온다. 나중에 읽을 수 있게 남겨 둔다 */
  override fun onNewIntent(intent: Intent) {
    setIntent(intent)
    super.onNewIntent(intent)
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    applySystemBarColors()
  }

  private fun applySystemBarColors() {
    val isDark = (resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES
    val controller = WindowInsetsControllerCompat(window, window.decorView)
    // Android 15 부터 statusBarColor 는 무시되고 시스템바 뒤로 이 배경이 비친다
    findViewById<View>(android.R.id.content)
      .setBackgroundColor(Color.parseColor(if (isDark) "#111827" else "#F9FAFB"))

    if (isDark) {
      window.statusBarColor = Color.parseColor("#111827")
      window.navigationBarColor = Color.parseColor("#1F2937")
      controller.isAppearanceLightStatusBars = false
      controller.isAppearanceLightNavigationBars = false
    } else {
      window.statusBarColor = Color.parseColor("#F9FAFB")
      window.navigationBarColor = Color.parseColor("#FFFFFF")
      controller.isAppearanceLightStatusBars = true
      controller.isAppearanceLightNavigationBars = true
    }
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "PackPlanner"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)
}
