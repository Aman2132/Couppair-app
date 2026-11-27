package expo.modules.floatingdragon

import android.animation.Animator
import android.animation.AnimatorListenerAdapter
import android.animation.AnimatorSet
import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.app.KeyguardManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.content.res.Configuration
import android.content.pm.ServiceInfo
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.InsetDrawable
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.WindowManager
import android.view.animation.AccelerateDecelerateInterpolator
import android.widget.FrameLayout
import android.widget.ImageButton
import android.widget.ImageView
import android.widget.TextView
import android.widget.Toast
import android.os.PowerManager
import java.io.File
import kotlin.math.abs

@android.annotation.TargetApi(26)
class FloatingDragonService : Service() {
  companion object {
    const val IMAGE_NAME = "floating-dragon.png"
    private const val CHANNEL = "floating-dragon"
    private const val NOTIFICATION = 7421
    private const val STOP = "com.couppair.STOP_FLOATING_DRAGON"
    @Volatile var running = false
    @Volatile var lastError: String? = null
  }

  private val handler = Handler(Looper.getMainLooper())
  private lateinit var manager: WindowManager
  private var bubble: View? = null
  private var layout: WindowManager.LayoutParams? = null
  private var bob: ObjectAnimator? = null
  private var reaction: AnimatorSet? = null
  private var reactionDismiss: Runnable? = null
  private var bitmap: Bitmap? = null
  private val checkAccess = object : Runnable {
    override fun run() {
      val locked = getSystemService(KeyguardManager::class.java).isKeyguardLocked
      val awake = getSystemService(PowerManager::class.java).isInteractive
      val notifications = getSystemService(NotificationManager::class.java)
      if (!Settings.canDrawOverlays(this@FloatingDragonService) || locked || !awake || !notifications.areNotificationsEnabled() || notifications.getNotificationChannel(CHANNEL)?.importance == NotificationManager.IMPORTANCE_NONE) {
        stopSelf()
      } else handler.postDelayed(this, 1000)
    }
  }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onCreate() {
    super.onCreate()
    manager = getSystemService(WindowManager::class.java)
    getSystemService(NotificationManager::class.java).createNotificationChannel(
      NotificationChannel(CHANNEL, "Floating dragon", NotificationManager.IMPORTANCE_LOW).apply {
        description = "Visible while your floating companion is running. Includes a Stop action."
        setSound(null, null)
      }
    )
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == STOP || intent == null) {
      stopSelf()
      return START_NOT_STICKY
    }
    try {
      check(Settings.canDrawOverlays(this)) { "Display over other apps is not allowed." }
      check(getSystemService(NotificationManager::class.java).areNotificationsEnabled()) { "Notifications are disabled." }
      check(getSystemService(NotificationManager::class.java).getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE) { "Allow the Floating dragon notification channel in Android settings." }
      check(!getSystemService(KeyguardManager::class.java).isKeyguardLocked) { "Unlock your phone before starting the companion." }
      val name = intent.getStringExtra("name")?.take(30) ?: "Your dragon"
      val stop = PendingIntent.getService(this, 0, Intent(this, FloatingDragonService::class.java).setAction(STOP), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
      val open = PendingIntent.getActivity(this, 1, launchIntent(), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
      val notification = Notification.Builder(this, CHANNEL)
        .setSmallIcon(android.R.drawable.btn_star)
        .setContentTitle("$name is floating nearby")
        .setContentText("Tap your dragon for a little love. Tap here to open couppair.")
        .setContentIntent(open)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setCategory(Notification.CATEGORY_SERVICE)
        .addAction(Notification.Action.Builder(null, "Stop dragon", stop).build())
        .apply { if (Build.VERSION.SDK_INT >= 31) setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE) }
        .build()
      if (Build.VERSION.SDK_INT >= 34) startForeground(NOTIFICATION, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
      else startForeground(NOTIFICATION, notification)
      showBubble(name, intent.getBooleanExtra("reducedMotion", false))
      running = true
      lastError = null
      handler.removeCallbacks(checkAccess)
      handler.postDelayed(checkAccess, 1000)
    } catch (error: Exception) {
      lastError = error.message ?: "The floating dragon could not start."
      Toast.makeText(this, lastError, Toast.LENGTH_LONG).show()
      stopSelf()
    }
    // Never silently restart after a kill, reboot, lock, or permission revocation.
    return START_NOT_STICKY
  }

  private fun launchIntent(): Intent = (packageManager.getLaunchIntentForPackage(packageName)
    ?: Intent(Intent.ACTION_VIEW, android.net.Uri.parse("couppair://floating")))
    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)

  private fun showBubble(name: String, reducedMotion: Boolean) {
    removeBubble()
    val imageFile = File(cacheDir, IMAGE_NAME)
    bitmap = BitmapFactory.decodeFile(imageFile.path) ?: error("The dragon image could not be loaded.")
    val root = FrameLayout(this).apply {
      clipChildren = false
    }
    val heart = TextView(this).apply {
      text = "\u2665"
      textSize = 22f
      gravity = Gravity.CENTER
      setTextColor(Color.rgb(222, 130, 153))
      setShadowLayer(dp(2).toFloat(), 0f, 0f, Color.rgb(255, 242, 231))
      alpha = 0f
      visibility = View.INVISIBLE
      contentDescription = "$name sends you a little love"
      accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
    }
    val image = ImageView(this).apply {
      setImageBitmap(bitmap)
      scaleType = ImageView.ScaleType.FIT_CENTER
      contentDescription = "$name. Drag to move. Tap for a happy hop and a heart."
      setOnClickListener { playCuteReaction(this, heart, root, reducedMotion) }
    }
    root.addView(image, FrameLayout.LayoutParams(dp(96), dp(96), Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL).apply {
      bottomMargin = dp(6)
    })
    root.addView(heart, FrameLayout.LayoutParams(dp(30), dp(30), Gravity.TOP or Gravity.CENTER_HORIZONTAL).apply {
      topMargin = dp(34)
    })
    val close = ImageButton(this).apply {
      contentDescription = "Close floating dragon"
      tooltipText = "Close floating dragon"
      setImageResource(android.R.drawable.ic_menu_close_clear_cancel)
      setColorFilter(Color.rgb(42, 62, 50))
      background = InsetDrawable(GradientDrawable().apply {
        shape = GradientDrawable.OVAL
        setColor(Color.rgb(249, 247, 238))
        setStroke(dp(1), Color.rgb(203, 213, 194))
      }, dp(8))
      setPadding(dp(14), dp(14), dp(14), dp(14))
      setOnClickListener { stopSelf() }
    }
    // The visible close icon is smaller, with its accessible 44dp touch target intact.
    root.addView(close, FrameLayout.LayoutParams(dp(44), dp(44), Gravity.TOP or Gravity.END))
    val params = WindowManager.LayoutParams(
      dp(112), dp(144), WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
      PixelFormat.TRANSLUCENT
    ).apply { gravity = Gravity.TOP or Gravity.START; x = dp(12); y = dp(160); title = "couppair floating dragon" }
    layout = params
    bubble = root
    var startX = 0; var startY = 0; var downX = 0f; var downY = 0f; var moved = false
    val slop = ViewConfiguration.get(this).scaledTouchSlop
    image.setOnTouchListener { view, event ->
      when (event.actionMasked) {
        MotionEvent.ACTION_DOWN -> { startX = params.x; startY = params.y; downX = event.rawX; downY = event.rawY; moved = false; true }
        MotionEvent.ACTION_MOVE -> {
          val dx = event.rawX - downX; val dy = event.rawY - downY
          if (abs(dx) > slop || abs(dy) > slop) moved = true
          if (moved) { params.x = startX + dx.toInt(); params.y = startY + dy.toInt(); clampPosition(); try { manager.updateViewLayout(root, params) } catch (_: IllegalArgumentException) { stopSelf() } }
          true
        }
        MotionEvent.ACTION_UP -> { if (!moved) view.performClick(); true }
        MotionEvent.ACTION_CANCEL -> true
        else -> false
      }
    }
    clampPosition()
    manager.addView(root, params)
    startBob(image, reducedMotion)
  }

  private fun startBob(image: ImageView, reducedMotion: Boolean) {
    bob?.cancel()
    bob = null
    if (!reducedMotion && ValueAnimator.areAnimatorsEnabled()) {
      bob = ObjectAnimator.ofFloat(image, View.TRANSLATION_Y, 0f, -dp(3).toFloat(), 0f).apply {
        duration = 2600; repeatCount = ValueAnimator.INFINITE; start()
      }
    }
  }

  private fun playCuteReaction(image: ImageView, heart: TextView, root: View, reducedMotion: Boolean) {
    // Ignore repeated taps during one short reaction rather than stacking animators.
    if (reaction?.isRunning == true) return
    reactionDismiss?.let { handler.removeCallbacks(it) }
    reactionDismiss = null
    heart.visibility = View.VISIBLE
    if (reducedMotion || !ValueAnimator.areAnimatorsEnabled()) {
      bob?.cancel(); bob = null
      image.translationY = 0f
      heart.translationY = 0f
      heart.scaleX = 1f
      heart.scaleY = 1f
      heart.alpha = 1f
      reactionDismiss = Runnable {
        if (bubble === root) {
          heart.alpha = 0f
          heart.visibility = View.INVISIBLE
        }
        reactionDismiss = null
      }.also { handler.postDelayed(it, 900) }
      return
    }
    bob?.cancel(); bob = null
    heart.alpha = 0f
    val pet = AnimatorSet().apply {
      playTogether(
        ObjectAnimator.ofFloat(image, View.TRANSLATION_Y, 0f, -dp(9).toFloat(), 0f, -dp(3).toFloat(), 0f),
        ObjectAnimator.ofFloat(image, View.ROTATION, 0f, -8f, 7f, -4f, 0f),
        ObjectAnimator.ofFloat(image, View.SCALE_X, 1f, 1.1f, 0.95f, 1.03f, 1f),
        ObjectAnimator.ofFloat(image, View.SCALE_Y, 1f, 0.94f, 1.1f, 0.98f, 1f),
        ObjectAnimator.ofFloat(heart, View.ALPHA, 0f, 1f, 1f, 0f),
        ObjectAnimator.ofFloat(heart, View.TRANSLATION_Y, dp(12).toFloat(), -dp(16).toFloat()),
        ObjectAnimator.ofFloat(heart, View.SCALE_X, 0.7f, 1.2f, 1f),
        ObjectAnimator.ofFloat(heart, View.SCALE_Y, 0.7f, 1.2f, 1f)
      )
      duration = 850
      interpolator = AccelerateDecelerateInterpolator()
      addListener(object : AnimatorListenerAdapter() {
        override fun onAnimationEnd(animation: Animator) {
          if (bubble !== root || reaction !== animation) return
          reaction = null
          image.translationY = 0f
          image.rotation = 0f
          image.scaleX = 1f
          image.scaleY = 1f
          heart.alpha = 0f
          heart.visibility = View.INVISIBLE
          startBob(image, reducedMotion)
        }
      })
    }
    reaction = pet
    pet.start()
  }

  private fun clampPosition() {
    val p = layout ?: return
    val width: Int; val height: Int
    if (Build.VERSION.SDK_INT >= 30) { val bounds = manager.currentWindowMetrics.bounds; width = bounds.width(); height = bounds.height() }
    else { width = resources.displayMetrics.widthPixels; height = resources.displayMetrics.heightPixels }
    p.x = p.x.coerceIn(0, maxOf(0, width - p.width))
    p.y = p.y.coerceIn(dp(24), maxOf(dp(24), height - p.height - dp(48)))
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    clampPosition()
    bubble?.let { try { manager.updateViewLayout(it, layout) } catch (_: IllegalArgumentException) { stopSelf() } }
  }

  private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

  private fun removeBubble() {
    reactionDismiss?.let { handler.removeCallbacks(it) }; reactionDismiss = null
    reaction?.removeAllListeners()
    reaction?.cancel(); reaction = null
    bob?.cancel(); bob = null
    bubble?.let { try { manager.removeView(it) } catch (_: IllegalArgumentException) { } }
    bubble = null
    bitmap?.recycle(); bitmap = null
  }

  override fun onDestroy() {
    running = false
    handler.removeCallbacksAndMessages(null)
    removeBubble()
    File(cacheDir, IMAGE_NAME).delete()
    stopForeground(STOP_FOREGROUND_REMOVE)
    super.onDestroy()
  }
}
