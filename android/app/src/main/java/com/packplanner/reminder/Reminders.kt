package com.packplanner.reminder

import android.Manifest
import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.packplanner.MainActivity
import com.packplanner.R
import org.json.JSONArray
import org.json.JSONObject

/** 출발 전 알림. 앱이 넘긴 목록을 휴대폰에 적어 두고 정한 시각에 하나씩 띄운다. */
object Reminders {
  private const val CHANNEL = "trip_reminder"
  private const val LIST = "list"
  private const val WINDOW_MS = 10 * 60 * 1000L

  private fun store(context: Context) = context.getSharedPreferences("reminders", Context.MODE_PRIVATE)

  private fun load(context: Context): List<JSONObject> {
    val list = JSONArray(store(context).getString(LIST, "[]"))
    return List(list.length()) { list.getJSONObject(it) }
  }

  private fun save(context: Context, reminders: List<JSONObject>) =
      store(context).edit().putString(LIST, JSONArray(reminders).toString()).apply()

  fun replaceAll(context: Context, list: String, channelName: String) {
    load(context).forEach { cancel(context, it) }
    NotificationManagerCompat.from(context).createNotificationChannel(
        NotificationChannelCompat.Builder(CHANNEL, NotificationManagerCompat.IMPORTANCE_DEFAULT)
            .setName(channelName)
            .build())
    store(context).edit().putString(LIST, list).apply()
    scheduleAll(context)
  }

  /** 휴대폰을 껐다 켜면 예약이 사라지므로 적어 둔 것을 다시 맞춘다. 그사이 지난 것은 바로 울린다. */
  fun scheduleAll(context: Context) {
    val alarms = context.getSystemService(AlarmManager::class.java)
    load(context).forEach {
      val at = it.getLong("at")
      val (onTime, whileIdle) = alarmIntents(context, it)
      // 정확한 시각에 울리는 예약은 사용자가 따로 허락해야 한다. 대신 둘을 걸어 먼저 울린 쪽만 쓴다.
      // 앞의 것은 10분 안에 울리지만 휴대폰이 깊이 잠들면 밀리고, 뒤의 것은 잠들어 있어도 울린다.
      alarms.setWindow(AlarmManager.RTC_WAKEUP, at, WINDOW_MS, onTime)
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, whileIdle)
    }
  }

  fun show(context: Context, id: String) {
    val reminders = load(context)
    val reminder = reminders.find { it.getString("id") == id } ?: return
    cancel(context, reminder)
    save(context, reminders - reminder)
    // '내일 출발합니다'를 다음 날 띄우지 않는다
    if (System.currentTimeMillis() >= reminder.getLong("until")) return
    if (Build.VERSION.SDK_INT >= 33 &&
        ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) !=
            PackageManager.PERMISSION_GRANTED) return

    val openTrip = Intent(Intent.ACTION_VIEW, Uri.parse("packplanner://trip/$id"), context, MainActivity::class.java)
    val body = reminder.getString("body")
    val notification = NotificationCompat.Builder(context, CHANNEL)
        .setSmallIcon(R.drawable.ic_reminder)
        .setColor(0xFF4F46E5.toInt())
        .setContentTitle(reminder.getString("title"))
        .setContentText(body)
        .setStyle(NotificationCompat.BigTextStyle().bigText(body))
        .setCategory(NotificationCompat.CATEGORY_REMINDER)
        .setContentIntent(PendingIntent.getActivity(context, 0, openTrip, FLAGS))
        .setAutoCancel(true)
        .build()
    NotificationManagerCompat.from(context).notify(id, 0, notification)
  }

  private fun cancel(context: Context, reminder: JSONObject) {
    val alarms = context.getSystemService(AlarmManager::class.java)
    alarmIntents(context, reminder).toList().forEach { alarms.cancel(it) }
  }

  private fun alarmIntents(context: Context, reminder: JSONObject): Pair<PendingIntent, PendingIntent> {
    val id = Uri.encode(reminder.getString("id"))
    val intent = { kind: String ->
      val target = Intent(context, ReminderReceiver::class.java).setData(Uri.parse("reminder:$kind/$id"))
      PendingIntent.getBroadcast(context, 0, target, FLAGS)
    }
    return intent("window") to intent("idle")
  }

  private const val FLAGS = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
}
