package com.packplanner.reminder

import androidx.core.app.NotificationManagerCompat
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.uimanager.ViewManager

/** src/utils/reminders.ts 가 부른다 */
class ReminderModule(private val context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "Reminders"

  /** 적어 둔 알림을 모두 거두고 새 목록으로 바꾼다 */
  @ReactMethod
  fun replaceAll(list: String, channelName: String) = Reminders.replaceAll(context, list, channelName)

  @ReactMethod
  fun isAllowed(promise: Promise) =
      promise.resolve(NotificationManagerCompat.from(context).areNotificationsEnabled())
}

class ReminderPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> =
      listOf(ReminderModule(context))

  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}
