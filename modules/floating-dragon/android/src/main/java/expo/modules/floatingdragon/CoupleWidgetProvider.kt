package expo.modules.floatingdragon

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews

class CoupleWidgetProvider : AppWidgetProvider() {
  companion object {
    const val PREFS_NAME = "couppair_widget"

    fun refreshAll(context: Context) {
      val manager = AppWidgetManager.getInstance(context)
      val component = ComponentName(context, CoupleWidgetProvider::class.java)
      val ids = manager.getAppWidgetIds(component)
      if (ids.isEmpty()) return
      for (id in ids) {
        updateOne(context, manager, id)
      }
    }

    private fun updateOne(context: Context, manager: AppWidgetManager, widgetId: Int) {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      val myName = prefs.getString("myName", "You") ?: "You"
      val partnerName = prefs.getString("partnerName", "Partner") ?: "Partner"
      val myDragon = prefs.getString("myDragon", "Clover") ?: "Clover"
      val partnerDragon = prefs.getString("partnerDragon", "Atlas") ?: "Atlas"
      val myMood = prefs.getString("myMood", "\uD83C\uDF3F Calm") ?: "\uD83C\uDF3F Calm"
      val partnerMood = prefs.getString("partnerMood", "\u2600\uFE0F Happy") ?: "\u2600\uFE0F Happy"
      val days = prefs.getInt("daysTogether", 0)
      val stageLabel = prefs.getString("stageLabel", "\uD83E\uDD5A Hatchling") ?: "\uD83E\uDD5A Hatchling"
      val latestNote = prefs.getString("latestNote", "Open couppair to send a hug") ?: "Open couppair to send a hug"

      val views = RemoteViews(context.packageName, R.layout.couple_widget).apply {
        setTextViewText(R.id.widget_days, "\uD83D\uDC95 $days days")
        setTextViewText(R.id.widget_stage, stageLabel)
        setTextViewText(R.id.widget_my_name, "$myName · $myDragon")
        setTextViewText(R.id.widget_my_mood, myMood)
        setTextViewText(R.id.widget_partner_name, "$partnerName · $partnerDragon")
        setTextViewText(R.id.widget_partner_mood, partnerMood)
        setTextViewText(R.id.widget_note, latestNote)

        val launch = (context.packageManager.getLaunchIntentForPackage(context.packageName)
          ?: Intent(Intent.ACTION_VIEW, Uri.parse("couppair://")))
          .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
        val pending = PendingIntent.getActivity(
          context,
          widgetId,
          launch,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        setOnClickPendingIntent(R.id.widget_root, pending)
      }
      manager.updateAppWidget(widgetId, views)
    }
  }

  override fun onUpdate(context: Context, appWidgetManager: AppWidgetManager, appWidgetIds: IntArray) {
    for (widgetId in appWidgetIds) {
      updateOne(context, appWidgetManager, widgetId)
    }
  }
}
