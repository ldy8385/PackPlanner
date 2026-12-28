package com.packplanner.reminder

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    when (intent.action) {
      Intent.ACTION_BOOT_COMPLETED, Intent.ACTION_MY_PACKAGE_REPLACED -> Reminders.scheduleAll(context)
      // reminder:window/<캠핑 번호>
      else -> intent.data?.schemeSpecificPart?.substringAfter('/')?.let { Reminders.show(context, it) }
    }
  }
}
