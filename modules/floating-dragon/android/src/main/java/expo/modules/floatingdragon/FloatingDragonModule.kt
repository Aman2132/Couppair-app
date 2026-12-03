package expo.modules.floatingdragon

import android.Manifest
import android.app.NotificationManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.graphics.BitmapFactory
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import java.io.File

class FloatingDragonModule : Module() {
  private fun context(): Context = appContext.reactContext ?: error("The app is not ready.")

  private suspend fun startCompanion(uris: List<String>, name: String, reducedMotion: Boolean) {
    if (Build.VERSION.SDK_INT < 26) error("The floating companion requires Android 8 or newer.")
    check(uris.size == 1 || uris.size == 4) { "Capture the dragon and its three expressions first." }
    val ctx = context()
    check(Settings.canDrawOverlays(ctx)) { "Allow Display over other apps first." }
    check(notificationsAllowed(ctx)) { "Allow couppair notifications so you can always stop the companion." }
    val sources = uris.map { uri ->
      val source = File(Uri.parse(uri).path ?: error("No dragon image was captured.")).canonicalFile
      check(Uri.parse(uri).scheme == "file" && source.path.startsWith(ctx.cacheDir.canonicalPath + File.separator)) { "The dragon image must be in the app cache." }
      check(source.isFile && source.length() in 1L..4_194_304L) { "The dragon image could not be read." }
      val dimensions = BitmapFactory.Options().apply { inJustDecodeBounds = true }
      BitmapFactory.decodeFile(source.path, dimensions)
      check(dimensions.outWidth in 1..2048 && dimensions.outHeight in 1..2048) { "The dragon preview is too large or invalid." }
      source
    }
    sources.forEachIndexed { index, source ->
      source.copyTo(File(ctx.cacheDir, FloatingDragonService.IMAGE_NAMES[index]), overwrite = true)
    }
    FloatingDragonService.IMAGE_NAMES.drop(sources.size).forEach { File(ctx.cacheDir, it).delete() }
    FloatingDragonService.lastError = null
    val requestId = System.nanoTime()
    withContext(Dispatchers.Main) {
      val activity = appContext.currentActivity
      check(activity is LifecycleOwner && activity.lifecycle.currentState.isAtLeast(Lifecycle.State.RESUMED)) { "Open couppair before starting the floating companion." }
      ctx.startForegroundService(Intent(ctx, FloatingDragonService::class.java).apply {
        putExtra("name", name.take(30))
        putExtra("reducedMotion", reducedMotion)
        putExtra("frames", sources.size)
        putExtra("requestId", requestId)
      })
    }
    for (attempt in 0 until 50) {
      delay(100)
      FloatingDragonService.lastError?.let { error(it) }
      if (FloatingDragonService.running && FloatingDragonService.completedRequestId == requestId) return
    }
    ctx.stopService(Intent(ctx, FloatingDragonService::class.java))
    error("The floating companion did not start. Reopen couppair and try again.")
  }

  override fun definition() = ModuleDefinition {
    Name("FloatingDragon")

    AsyncFunction("getStatusAsync") {
      val ctx = context()
      if (Build.VERSION.SDK_INT < 26) return@AsyncFunction mapOf("available" to false, "overlayAllowed" to false, "notificationsAllowed" to false, "running" to false)
      mapOf(
        "available" to true,
        "overlayAllowed" to Settings.canDrawOverlays(ctx),
        "notificationsAllowed" to notificationsAllowed(ctx),
        "running" to FloatingDragonService.running,
        "error" to FloatingDragonService.lastError
      )
    }

    AsyncFunction("openPermissionAsync") {
      val ctx = context()
      ctx.startActivity(Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:${ctx.packageName}")).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }

    AsyncFunction("startAsync").SuspendBody { uri: String, name: String, reducedMotion: Boolean ->
      startCompanion(listOf(uri), name, reducedMotion)
    }

    AsyncFunction("startExpressionsAsync").SuspendBody { uris: List<String>, name: String, reducedMotion: Boolean ->
      check(uris.size == 4) { "Capture all four dragon expressions first." }
      startCompanion(uris, name, reducedMotion)
    }

    AsyncFunction("sendReactionAsync") { message: String, expression: String ->
      if (Build.VERSION.SDK_INT < 26 || !FloatingDragonService.running) return@AsyncFunction null
      val ctx = context()
      ctx.startService(Intent(ctx, FloatingDragonService::class.java).apply {
        action = FloatingDragonService.ACTION_REACT
        putExtra("message", message.take(64))
        putExtra("expression", expression)
      })
    }

    AsyncFunction("updateWidgetAsync") { payload: Map<String, Any?> ->
      val ctx = context()
      val prefs = ctx.getSharedPreferences(CoupleWidgetProvider.PREFS_NAME, Context.MODE_PRIVATE)
      prefs.edit().apply {
        putString("myName", (payload["myName"] as? String)?.take(24) ?: "You")
        putString("partnerName", (payload["partnerName"] as? String)?.take(24) ?: "Partner")
        putString("myDragon", (payload["myDragon"] as? String)?.take(24) ?: "Clover")
        putString("partnerDragon", (payload["partnerDragon"] as? String)?.take(24) ?: "Atlas")
        putString("myMood", (payload["myMood"] as? String)?.take(32) ?: "🌿 Calm")
        putString("partnerMood", (payload["partnerMood"] as? String)?.take(32) ?: "☀️ Happy")
        val days = (payload["daysTogether"] as? Number)?.toInt() ?: 0
        putInt("daysTogether", maxOf(0, days))
        putString("stageLabel", (payload["stageLabel"] as? String)?.take(32) ?: "🥚 Hatchling")
        putString("latestNote", (payload["latestNote"] as? String)?.take(80) ?: "Cozy together")
      }.apply()
      CoupleWidgetProvider.refreshAll(ctx)
    }

    AsyncFunction("stopAsync").SuspendBody { ->
      if (Build.VERSION.SDK_INT < 26) return@SuspendBody null
      val ctx = context()
      ctx.stopService(Intent(ctx, FloatingDragonService::class.java))
      for (attempt in 0 until 20) {
        if (!FloatingDragonService.running) break
        delay(50)
      }
      FloatingDragonService.IMAGE_NAMES.forEach { File(ctx.cacheDir, it).delete() }
    }
  }

  private fun notificationsAllowed(ctx: Context): Boolean {
    if (Build.VERSION.SDK_INT >= 33 && ctx.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return false
    val manager = ctx.getSystemService(NotificationManager::class.java)
    return manager.areNotificationsEnabled() && (Build.VERSION.SDK_INT < 26 || manager.getNotificationChannel("floating-dragon")?.importance != NotificationManager.IMPORTANCE_NONE)
  }
}
