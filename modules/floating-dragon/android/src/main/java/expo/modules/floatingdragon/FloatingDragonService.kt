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
import android.view.WindowInsets
import android.view.accessibility.AccessibilityNodeInfo
import android.os.Bundle
import android.view.animation.AccelerateDecelerateInterpolator
import android.widget.FrameLayout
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
    val IMAGE_NAMES = listOf(IMAGE_NAME, "floating-dragon-happy.png", "floating-dragon-wink.png", "floating-dragon-surprised.png")
    private const val CHANNEL = "floating-dragon"
    private const val NOTIFICATION = 7421
    private const val STOP = "com.couppair.STOP_FLOATING_DRAGON"
    const val ACTION_REACT = "com.couppair.REACT_FLOATING_DRAGON"
    @Volatile var running = false
    @Volatile var lastError: String? = null
    @Volatile var completedRequestId: Long = 0
  }

  private val handler = Handler(Looper.getMainLooper())
  private lateinit var manager: WindowManager
  private var bubble: View? = null
  private var bubbleImage: ImageView? = null
  private var bubbleHeart: TextView? = null
  private var activeName: String = "Your dragon"
  private var speechBubble: TextView? = null
  private var speechDismiss: Runnable? = null
  private var layout: WindowManager.LayoutParams? = null
  private var bob: ObjectAnimator? = null
  private var reaction: AnimatorSet? = null
  private var reactionDismiss: Runnable? = null
  private var edgeSnap: ValueAnimator? = null
  private var removeTarget: TextView? = null
  private var overRemoveTarget = false
  private var gestureActive = false
  private var reduceMotion = false
  private var dockRight = false
  private val frames = mutableListOf<Bitmap>()
  private var expressionIndex = 0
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
    if (intent.action == ACTION_REACT) {
      if (running && bubble != null && bubbleImage != null && bubbleHeart != null) {
        val message = intent.getStringExtra("message")?.trim()?.take(64).orEmpty()
        val expression = intent.getStringExtra("expression") ?: "happy"
        triggerExternalReaction(message, expression)
      }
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
        .setContentText("Tap your dragon for expressive faces. Tap here to open couppair.")
        .setContentIntent(open)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setCategory(Notification.CATEGORY_SERVICE)
        .addAction(Notification.Action.Builder(null, "Stop dragon", stop).build())
        .apply { if (Build.VERSION.SDK_INT >= 31) setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE) }
        .build()
      if (Build.VERSION.SDK_INT >= 34) startForeground(NOTIFICATION, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
      else startForeground(NOTIFICATION, notification)
      showBubble(name, intent.getBooleanExtra("reducedMotion", false), intent.getIntExtra("frames", 1))
      running = true
      completedRequestId = intent.getLongExtra("requestId", 0)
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

  private fun loadFrame(file: File): Bitmap {
    val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
    BitmapFactory.decodeFile(file.path, bounds)
    check(bounds.outWidth in 1..2048 && bounds.outHeight in 1..2048) { "Invalid dragon expression image." }
    var sample = 1
    while (maxOf(bounds.outWidth, bounds.outHeight) / sample > 512) sample *= 2
    val decoded = BitmapFactory.decodeFile(file.path, BitmapFactory.Options().apply { inSampleSize = sample })
      ?: error("The dragon expression could not be loaded.")
    val scale = minOf(1f, 256f / maxOf(decoded.width, decoded.height))
    if (scale == 1f) return decoded
    return Bitmap.createScaledBitmap(decoded, maxOf(1, (decoded.width * scale).toInt()), maxOf(1, (decoded.height * scale).toInt()), true).also { decoded.recycle() }
  }

  private fun showBubble(name: String, reducedMotion: Boolean, frameCount: Int) {
    removeBubble()
    reduceMotion = reducedMotion
    activeName = name
    check(frameCount == 1 || frameCount == 4) { "Invalid number of dragon expressions." }
    IMAGE_NAMES.take(frameCount).forEach { frames.add(loadFrame(File(cacheDir, it))) }
    expressionIndex = 0
    val root = FrameLayout(this).apply {
      clipChildren = false
    }
    val heart = TextView(this).apply {
      text = "\u2665"
      textSize = 16f
      gravity = Gravity.CENTER
      setTextColor(Color.rgb(222, 130, 153))
      setShadowLayer(dp(2).toFloat(), 0f, 0f, Color.rgb(255, 242, 231))
      alpha = 0f
      visibility = View.INVISIBLE
      contentDescription = "$name sends you a little love"
      accessibilityLiveRegion = View.ACCESSIBILITY_LIVE_REGION_POLITE
    }
    val image = ImageView(this).apply {
      setImageBitmap(frames.first())
      scaleType = ImageView.ScaleType.FIT_CENTER
      contentDescription = "$name. Drag to a side or the bottom remove target. Tap for happy, winking and surprised faces."
      setOnClickListener { playCuteReaction(this, heart, root, name, reducedMotion) }
      accessibilityDelegate = object : View.AccessibilityDelegate() {
        override fun onInitializeAccessibilityNodeInfo(host: View, info: AccessibilityNodeInfo) {
          super.onInitializeAccessibilityNodeInfo(host, info)
          info.addAction(AccessibilityNodeInfo.AccessibilityAction.ACTION_DISMISS)
        }
        override fun performAccessibilityAction(host: View, action: Int, args: Bundle?): Boolean {
          if (action == AccessibilityNodeInfo.ACTION_DISMISS) { stopSelf(); return true }
          return super.performAccessibilityAction(host, action, args)
        }
      }
    }
    bubbleImage = image
    bubbleHeart = heart
    root.addView(image, FrameLayout.LayoutParams(dp(74), dp(74), Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL).apply {
      bottomMargin = dp(2)
    })
    root.addView(heart, FrameLayout.LayoutParams(dp(22), dp(22), Gravity.TOP or Gravity.CENTER_HORIZONTAL).apply {
      topMargin = dp(2)
    })
    val params = WindowManager.LayoutParams(
      dp(78), dp(88), WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
      PixelFormat.TRANSLUCENT
    ).apply {
      // Use physical left/right coordinates even when the phone uses an RTL language.
      gravity = Gravity.TOP or Gravity.LEFT
      x = if (dockRight) availableSize().first - width else 0
      y = dp(160)
      title = "couppair floating dragon"
    }
    layout = params
    bubble = root
    var startX = 0; var startY = 0; var downX = 0f; var downY = 0f; var moved = false
    val slop = ViewConfiguration.get(this).scaledTouchSlop
    val touchHandler = View.OnTouchListener { _, event ->
      when (event.actionMasked) {
        MotionEvent.ACTION_DOWN -> {
          edgeSnap?.cancel(); edgeSnap = null
          hideRemoveTarget()
          hideSpeechBubble()
          gestureActive = true
          startX = params.x; startY = params.y; downX = event.rawX; downY = event.rawY; moved = false
          true
        }
        MotionEvent.ACTION_MOVE -> {
          if (!gestureActive) return@OnTouchListener true
          val dx = event.rawX - downX; val dy = event.rawY - downY
          if (!moved && (abs(dx) > slop || abs(dy) > slop)) {
            moved = true
            showRemoveTarget()
          }
          if (moved) {
            params.x = startX + dx.toInt(); params.y = startY + dy.toInt()
            clampPosition()
            updateBubblePosition()
            highlightRemoveTarget(isOverRemoveTarget(event.rawX, event.rawY))
          }
          true
        }
        MotionEvent.ACTION_UP -> {
          if (!gestureActive) return@OnTouchListener true
          gestureActive = false
          // Only an intentional release in the target dismisses; CANCEL never does.
          val dismiss = moved && isOverRemoveTarget(event.rawX, event.rawY)
          hideRemoveTarget()
          if (dismiss) stopSelf()
          else if (moved) snapToEdge()
          else { image.performClick(); snapToEdge() }
          true
        }
        MotionEvent.ACTION_CANCEL, MotionEvent.ACTION_POINTER_DOWN -> {
          gestureActive = false
          hideRemoveTarget()
          snapToEdge()
          true
        }
        else -> false
      }
    }
    root.setOnTouchListener(touchHandler)
    image.setOnTouchListener(touchHandler)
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

  private fun restoreFaceLater(image: ImageView, heart: TextView, root: View, name: String, delay: Long) {
    reactionDismiss = Runnable {
      if (bubble === root) {
        image.setImageBitmap(frames.firstOrNull())
        image.contentDescription = "$name. Drag to a side or the bottom remove target. Tap for happy, winking and surprised faces."
        heart.alpha = 0f
        heart.visibility = View.INVISIBLE
      }
      reactionDismiss = null
    }.also { handler.postDelayed(it, delay) }
  }

  private fun triggerExternalReaction(message: String, expression: String) {
    val root = bubble ?: return
    val image = bubbleImage ?: return
    val heart = bubbleHeart ?: return
    val targetIndex = when (expression) {
      "wink" -> 2
      "surprised" -> 3
      else -> 1
    }
    playCuteReaction(image, heart, root, activeName, reduceMotion, targetIndex)
    if (message.isNotEmpty()) showSpeechBubble(message)
  }

  private fun showSpeechBubble(message: String) {
    hideSpeechBubble()
    val p = layout ?: return
    val (screenW, _) = availableSize()
    val pill = TextView(this).apply {
      text = message
      textSize = 12f
      setTextColor(Color.rgb(15, 23, 42))
      setPadding(dp(12), dp(7), dp(12), dp(7))
      maxWidth = dp(200)
      importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      background = GradientDrawable().apply {
        shape = GradientDrawable.RECTANGLE
        cornerRadius = dp(18).toFloat()
        setColor(Color.argb(245, 255, 255, 255))
        setStroke(dp(1), Color.argb(40, 255, 77, 109))
      }
      elevation = dp(4).toFloat()
    }
    val params = WindowManager.LayoutParams(
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.WRAP_CONTENT,
      WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
      PixelFormat.TRANSLUCENT
    ).apply {
      gravity = Gravity.TOP or Gravity.LEFT
      x = if (dockRight) maxOf(dp(8), screenW - dp(210) - p.width) else p.x + p.width + dp(4)
      y = maxOf(dp(8), p.y + dp(12))
      title = "couppair floating speech"
    }
    try {
      manager.addView(pill, params)
      speechBubble = pill
      speechDismiss = Runnable { hideSpeechBubble() }.also {
        handler.postDelayed(it, 3500)
      }
    } catch (_: Exception) {
      speechBubble = null
    }
  }

  private fun hideSpeechBubble() {
    speechDismiss?.let { handler.removeCallbacks(it) }
    speechDismiss = null
    speechBubble?.let { try { manager.removeView(it) } catch (_: IllegalArgumentException) { } }
    speechBubble = null
  }

  private fun playCuteReaction(image: ImageView, heart: TextView, root: View, name: String, reducedMotion: Boolean, forcedIndex: Int? = null) {
    // Ignore repeated taps during one short reaction rather than stacking animators.
    if (reaction?.isRunning == true) return
    reactionDismiss?.let { handler.removeCallbacks(it) }
    reactionDismiss = null
    if (frames.size > 1) {
      expressionIndex = forcedIndex?.coerceIn(0, frames.size - 1) ?: (expressionIndex % (frames.size - 1) + 1)
      image.setImageBitmap(frames[expressionIndex])
    }
    val emotion = listOf("happy", "delighted", "winking", "surprised")[expressionIndex]
    heart.text = if (expressionIndex == 3) "\u2726" else "\u2665"
    heart.contentDescription = "$name is $emotion"
    image.contentDescription = "$name is $emotion. Drag to move. Tap for another expression."
    heart.visibility = View.VISIBLE
    if (reducedMotion || !ValueAnimator.areAnimatorsEnabled()) {
      bob?.cancel(); bob = null
      image.translationY = 0f
      heart.translationY = 0f
      heart.scaleX = 1f
      heart.scaleY = 1f
      heart.alpha = 1f
      restoreFaceLater(image, heart, root, name, 1800)
      return
    }
    bob?.cancel(); bob = null
    heart.alpha = 0f
    val pet = AnimatorSet().apply {
      playTogether(
        ObjectAnimator.ofFloat(image, View.TRANSLATION_Y, 0f, -dp(5).toFloat(), 0f, -dp(2).toFloat(), 0f),
        ObjectAnimator.ofFloat(image, View.ROTATION, 0f, -8f, 7f, -4f, 0f),
        ObjectAnimator.ofFloat(image, View.SCALE_X, 1f, 1.1f, 0.95f, 1.03f, 1f),
        ObjectAnimator.ofFloat(image, View.SCALE_Y, 1f, 0.94f, 1.1f, 0.98f, 1f),
        ObjectAnimator.ofFloat(heart, View.ALPHA, 0f, 1f, 1f, 0f),
        ObjectAnimator.ofFloat(heart, View.TRANSLATION_Y, dp(6).toFloat(), -dp(2).toFloat()),
        ObjectAnimator.ofFloat(heart, View.SCALE_X, 0.7f, 1.2f, 1f),
        ObjectAnimator.ofFloat(heart, View.SCALE_Y, 0.7f, 1.2f, 1f)
      )
      duration = 750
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
          restoreFaceLater(image, heart, root, name, 1800)
          startBob(image, reducedMotion)
        }
      })
    }
    reaction = pet
    pet.start()
  }

  private fun availableSize(): Pair<Int, Int> {
    if (Build.VERSION.SDK_INT >= 30) {
      val metrics = manager.currentWindowMetrics
      val insets = metrics.windowInsets.getInsetsIgnoringVisibility(
        WindowInsets.Type.systemBars() or WindowInsets.Type.displayCutout()
      )
      return Pair(
        maxOf(0, metrics.bounds.width() - insets.left - insets.right),
        maxOf(0, metrics.bounds.height() - insets.top - insets.bottom)
      )
    }
    val size = android.graphics.Point()
    @Suppress("DEPRECATION")
    manager.defaultDisplay.getSize(size)
    return Pair(size.x, size.y)
  }

  private fun clampPosition() {
    val p = layout ?: return
    val (width, height) = availableSize()
    p.x = p.x.coerceIn(0, maxOf(0, width - p.width))
    p.y = p.y.coerceIn(0, maxOf(0, height - p.height))
  }

  private fun updateBubblePosition() {
    val root = bubble ?: return
    val params = layout ?: return
    try { manager.updateViewLayout(root, params) }
    catch (_: Exception) { stopSelf() }
  }

  private fun snapToEdge(animate: Boolean = true, keepSide: Boolean = false) {
    edgeSnap?.cancel(); edgeSnap = null
    val params = layout ?: return
    clampPosition()
    val maxX = maxOf(0, availableSize().first - params.width)
    val destination = if (keepSide) { if (dockRight) maxX else 0 }
      else FloatingBubbleGeometry.nearestEdge(params.x, maxX)
    dockRight = destination > 0
    if (!animate || reduceMotion || !ValueAnimator.areAnimatorsEnabled() || params.x == destination) {
      params.x = destination
      updateBubblePosition()
      return
    }
    edgeSnap = ValueAnimator.ofInt(params.x, destination).apply {
      duration = 220
      interpolator = android.view.animation.DecelerateInterpolator()
      addUpdateListener { animator ->
        if (layout === params) {
          params.x = animator.animatedValue as Int
          updateBubblePosition()
        }
      }
      start()
    }
  }

  private fun showRemoveTarget() {
    if (removeTarget != null) return
    val target = TextView(this).apply {
      text = "\u00d7"
      textSize = 38f
      gravity = Gravity.CENTER
      setTextColor(Color.WHITE)
      importantForAccessibility = View.IMPORTANT_FOR_ACCESSIBILITY_NO
      background = removeTargetBackground(false)
    }
    val params = WindowManager.LayoutParams(
      dp(72), dp(72), WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,
      WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
      PixelFormat.TRANSLUCENT
    ).apply {
      gravity = Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL
      y = dp(12)
      title = "couppair remove dragon target"
    }
    try { manager.addView(target, params); removeTarget = target }
    catch (_: Exception) { stopSelf() }
  }

  private fun removeTargetBackground(active: Boolean) = GradientDrawable().apply {
    shape = GradientDrawable.OVAL
    setColor(if (active) Color.rgb(192, 54, 75) else Color.argb(230, 42, 45, 53))
    setStroke(dp(2), if (active) Color.WHITE else Color.argb(180, 255, 255, 255))
  }

  private fun isOverRemoveTarget(rawX: Float, rawY: Float): Boolean {
    val target = removeTarget ?: return false
    if (!target.isLaidOut) return false
    val location = IntArray(2)
    target.getLocationOnScreen(location)
    return FloatingBubbleGeometry.insideRemoveTarget(
      rawX, rawY, location[0] + target.width / 2f, location[1] + target.height / 2f,
      dp(54).toFloat()
    )
  }

  private fun highlightRemoveTarget(active: Boolean) {
    if (overRemoveTarget == active) return
    overRemoveTarget = active
    removeTarget?.apply {
      background = removeTargetBackground(active)
      scaleX = if (active) 1.12f else 1f
      scaleY = scaleX
    }
    bubble?.alpha = if (active) 0.65f else 1f
  }

  private fun hideRemoveTarget() {
    removeTarget?.let { try { manager.removeView(it) } catch (_: IllegalArgumentException) { } }
    removeTarget = null
    overRemoveTarget = false
    bubble?.alpha = 1f
  }

  override fun onConfigurationChanged(newConfig: Configuration) {
    super.onConfigurationChanged(newConfig)
    gestureActive = false
    hideRemoveTarget()
    hideSpeechBubble()
    snapToEdge(animate = false, keepSide = true)
  }

  private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

  private fun removeBubble() {
    gestureActive = false
    edgeSnap?.cancel(); edgeSnap = null
    hideRemoveTarget()
    hideSpeechBubble()
    reactionDismiss?.let { handler.removeCallbacks(it) }; reactionDismiss = null
    reaction?.removeAllListeners()
    reaction?.cancel(); reaction = null
    bob?.cancel(); bob = null
    bubble?.let { try { manager.removeView(it) } catch (_: IllegalArgumentException) { } }
    bubble = null
    bubbleImage = null
    bubbleHeart = null
    layout = null
    frames.forEach { it.recycle() }; frames.clear()
  }

  override fun onDestroy() {
    running = false
    handler.removeCallbacksAndMessages(null)
    removeBubble()
    IMAGE_NAMES.forEach { File(cacheDir, it).delete() }
    stopForeground(STOP_FOREGROUND_REMOVE)
    super.onDestroy()
  }
}
