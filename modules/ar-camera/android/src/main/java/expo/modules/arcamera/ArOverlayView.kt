package expo.modules.arcamera

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ColorMatrix
import android.graphics.ColorMatrixColorFilter
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.PointF
import android.graphics.RadialGradient
import android.graphics.RectF
import android.graphics.Shader
import android.os.Looper
import android.view.View
import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.hypot
import kotlin.math.sin

data class TrackedFace(
  val id: Int,
  val bounds: RectF,
  val leftEye: PointF,
  val rightEye: PointF,
  val nose: PointF,
  val leftCheek: PointF,
  val rightCheek: PointF,
  val mouth: PointF,
  val rollDeg: Float,
  val smiling: Float,
)

class ArOverlayView(context: Context) : View(context) {
  var filterId: String = "none"
    set(value) {
      field = value
      invalidate()
    }
  var colorTone: String = "normal"
    set(value) {
      field = value
      invalidate()
    }
  var hornColor: Int = Color.parseColor("#F3DFB2")
    set(value) {
      field = value
      invalidate()
    }
  var bodyColor: Int = Color.parseColor("#8FB996")
    set(value) {
      field = value
      invalidate()
    }

  private val smoothedFaces = mutableMapOf<Int, TrackedFace>()
  private var activeFaces: List<TrackedFace> = emptyList()
  private var foregroundBitmap: Bitmap? = null
  private val paint = Paint(Paint.ANTI_ALIAS_FLAG)
  private val tonePaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG)

  fun updateFaces(rawFaces: List<TrackedFace>) {
    if (rawFaces.isEmpty()) {
      smoothedFaces.clear()
      activeFaces = emptyList()
      postInvalidate()
      return
    }
    val nextIds = rawFaces.map { it.id }.toSet()
    smoothedFaces.keys.retainAll(nextIds)

    val alpha = 0.55f
    activeFaces = rawFaces.map { incoming ->
      val prev = smoothedFaces[incoming.id]
      val blended = if (prev == null) {
        incoming
      } else {
        TrackedFace(
          id = incoming.id,
          bounds = RectF(
            lerp(prev.bounds.left, incoming.bounds.left, alpha),
            lerp(prev.bounds.top, incoming.bounds.top, alpha),
            lerp(prev.bounds.right, incoming.bounds.right, alpha),
            lerp(prev.bounds.bottom, incoming.bounds.bottom, alpha),
          ),
          leftEye = lerpPt(prev.leftEye, incoming.leftEye, alpha),
          rightEye = lerpPt(prev.rightEye, incoming.rightEye, alpha),
          nose = lerpPt(prev.nose, incoming.nose, alpha),
          leftCheek = lerpPt(prev.leftCheek, incoming.leftCheek, alpha),
          rightCheek = lerpPt(prev.rightCheek, incoming.rightCheek, alpha),
          mouth = lerpPt(prev.mouth, incoming.mouth, alpha),
          rollDeg = lerp(prev.rollDeg, incoming.rollDeg, alpha),
          smiling = lerp(prev.smiling, incoming.smiling, alpha),
        )
      }
      smoothedFaces[incoming.id] = blended
      blended
    }
    postInvalidate()
  }

  fun updateSegmentedForeground(bmp: Bitmap?) {
    val applySwap = {
      val old = foregroundBitmap
      foregroundBitmap = bmp
      if (old != null && old !== bmp && !old.isRecycled) {
        old.recycle()
      }
      invalidate()
    }
    if (Looper.myLooper() == Looper.getMainLooper()) {
      applySwap()
    } else {
      post(applySwap)
    }
  }

  fun clearOverlayData() {
    smoothedFaces.clear()
    activeFaces = emptyList()
    updateSegmentedForeground(null)
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    val w = width.toFloat()
    val h = height.toFloat()
    if (w <= 0f || h <= 0f) return

    if (filterId.startsWith("bg_")) {
      val backdrop = ArBackdropFactory.getBackdrop(filterId, width, height)
      if (backdrop != null && !backdrop.isRecycled) {
        canvas.drawBitmap(backdrop, null, RectF(0f, 0f, w, h), tonePaintFor(colorTone))
      }
      val fg = foregroundBitmap
      if (fg != null && !fg.isRecycled) {
        canvas.drawBitmap(fg, null, centerCropDestRect(fg.width, fg.height, w, h), tonePaintFor(colorTone))
      }
      return
    }

    drawColorToneOverlay(canvas, w, h, colorTone)
    renderFacesOnto(canvas, w, h, activeFaces)
  }

  fun renderCaptureOnto(
    canvas: Canvas,
    w: Float,
    h: Float,
    baseBitmap: Bitmap,
  ) {
    val tPaint = tonePaintFor(colorTone)
    if (filterId.startsWith("bg_")) {
      val backdrop = ArBackdropFactory.getBackdrop(filterId, w.toInt(), h.toInt())
      if (backdrop != null && !backdrop.isRecycled) {
        canvas.drawBitmap(backdrop, null, RectF(0f, 0f, w, h), tPaint)
      }
      val fg = foregroundBitmap
      if (fg != null && !fg.isRecycled) {
        canvas.drawBitmap(fg, null, centerCropDestRect(fg.width, fg.height, w, h), tPaint)
      } else {
        canvas.drawBitmap(baseBitmap, null, RectF(0f, 0f, w, h), tPaint)
      }
      return
    }

    canvas.drawBitmap(baseBitmap, null, RectF(0f, 0f, w, h), tPaint)
    renderFacesOnto(canvas, w, h, activeFaces)
  }

  private fun renderFacesOnto(canvas: Canvas, w: Float, h: Float, faces: List<TrackedFace>) {
    if (filterId == "horror") {
      drawHorrorVignette(canvas, w, h)
    }
    for (face in faces) {
      when (filterId) {
        "dragon" -> drawDragonFilter(canvas, w, h, face)
        "dog" -> drawDogFilter(canvas, w, h, face)
        "horror" -> drawHorrorFilter(canvas, w, h, face)
        "hearts" -> drawHeartsFilter(canvas, w, h, face)
        "crown" -> drawCrownFilter(canvas, w, h, face)
        "shades" -> drawShadesFilter(canvas, w, h, face)
      }
    }
  }

  private fun drawDragonFilter(canvas: Canvas, w: Float, h: Float, f: TrackedFace) {
    val fw = (f.bounds.right - f.bounds.left) * w
    val fh = (f.bounds.bottom - f.bounds.top) * h
    val cx = ((f.bounds.left + f.bounds.right) * 0.5f) * w
    val topY = f.bounds.top * h

    canvas.save()
    canvas.rotate(f.rollDeg, cx, (f.bounds.top + f.bounds.bottom) * 0.5f * h)

    // Rosy dragon blush
    val blushPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.argb(135, 244, 114, 182)
    }
    canvas.drawOval(
      RectF(
        f.leftCheek.x * w - fw * 0.12f,
        f.leftCheek.y * h - fh * 0.05f,
        f.leftCheek.x * w + fw * 0.12f,
        f.leftCheek.y * h + fh * 0.05f
      ),
      blushPaint
    )
    canvas.drawOval(
      RectF(
        f.rightCheek.x * w - fw * 0.12f,
        f.rightCheek.y * h - fh * 0.05f,
        f.rightCheek.x * w + fw * 0.12f,
        f.rightCheek.y * h + fh * 0.05f
      ),
      blushPaint
    )

    // Curved 3D-shaded dragon horns
    val hornPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = hornColor
      style = Paint.Style.FILL
      setShadowLayer(8f, 0f, 4f, Color.argb(90, 0, 0, 0))
    }
    val hornStroke = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = bodyColor
      style = Paint.Style.STROKE
      strokeWidth = maxOf(3f, fw * 0.022f)
    }
    for (side in floatArrayOf(-1f, 1f)) {
      val baseX = cx + side * fw * 0.25f
      val baseY = topY + fh * 0.04f
      val path = Path().apply {
        moveTo(baseX - side * fw * 0.08f, baseY)
        quadTo(baseX + side * fw * 0.12f, baseY - fh * 0.28f, baseX + side * fw * 0.22f, baseY - fh * 0.42f)
        quadTo(baseX + side * fw * 0.02f, baseY - fh * 0.18f, baseX + side * fw * 0.08f, baseY)
        close()
      }
      canvas.drawPath(path, hornPaint)
      canvas.drawPath(path, hornStroke)
    }

    // Mini dragon wings behind temples
    val wingPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.argb(215, Color.red(bodyColor), Color.green(bodyColor), Color.blue(bodyColor))
    }
    for (side in floatArrayOf(-1f, 1f)) {
      val wx = cx + side * fw * 0.5f
      val wy = topY + fh * 0.28f
      val wing = Path().apply {
        moveTo(wx, wy)
        quadTo(wx + side * fw * 0.28f, wy - fh * 0.26f, wx + side * fw * 0.34f, wy - fh * 0.02f)
        quadTo(wx + side * fw * 0.2f, wy + fh * 0.12f, wx, wy + fh * 0.1f)
        close()
      }
      canvas.drawPath(wing, wingPaint)
    }
    canvas.restore()
  }

  private fun drawDogFilter(canvas: Canvas, w: Float, h: Float, f: TrackedFace) {
    val fw = (f.bounds.right - f.bounds.left) * w
    val fh = (f.bounds.bottom - f.bounds.top) * h
    val cx = ((f.bounds.left + f.bounds.right) * 0.5f) * w
    val topY = f.bounds.top * h

    canvas.save()
    canvas.rotate(f.rollDeg, cx, (f.bounds.top + f.bounds.bottom) * 0.5f * h)

    // Floppy puppy ears
    val earOuter = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(166, 108, 66)
      setShadowLayer(8f, 0f, 4f, Color.argb(80, 0, 0, 0))
    }
    val earInner = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(245, 198, 170)
    }
    for (side in floatArrayOf(-1f, 1f)) {
      val ex = cx + side * fw * 0.38f
      val ey = topY + fh * 0.04f
      val earPath = Path().apply {
        moveTo(ex - side * fw * 0.08f, ey)
        quadTo(ex + side * fw * 0.26f, ey - fh * 0.16f, ex + side * fw * 0.28f, ey + fh * 0.28f)
        quadTo(ex + side * fw * 0.14f, ey + fh * 0.38f, ex - side * fw * 0.02f, ey + fh * 0.16f)
        close()
      }
      canvas.drawPath(earPath, earOuter)
      canvas.drawOval(
        RectF(ex, ey + fh * 0.05f, ex + side * fw * 0.16f, ey + fh * 0.22f).apply { sort() },
        earInner
      )
    }

    // Glossy puppy nose on nose tip
    val nx = f.nose.x * w
    val ny = f.nose.y * h
    val nosePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(32, 26, 24) }
    val noseW = fw * 0.13f
    val noseH = fh * 0.075f
    canvas.drawOval(RectF(nx - noseW, ny - noseH * 0.7f, nx + noseW, ny + noseH * 0.8f), nosePaint)
    val glint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(190, 255, 255, 255) }
    canvas.drawOval(RectF(nx - noseW * 0.45f, ny - noseH * 0.45f, nx - noseW * 0.05f, ny - noseH * 0.1f), glint)

    // Animated panting pink tongue when smiling
    if (f.smiling > 0.35f) {
      val mx = f.mouth.x * w
      val my = f.mouth.y * h
      val tongueLen = fh * (0.14f + 0.08f * f.smiling)
      val tonguePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(251, 113, 133) }
      val tongueRect = RectF(mx - fw * 0.09f, my - fh * 0.02f, mx + fw * 0.09f, my + tongueLen)
      canvas.drawRoundRect(tongueRect, fw * 0.09f, fw * 0.09f, tonguePaint)
      val crease = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.rgb(225, 29, 72)
        strokeWidth = 3f
      }
      canvas.drawLine(mx, my + fh * 0.02f, mx, my + tongueLen * 0.75f, crease)
    }

    canvas.restore()
  }

  private fun drawHorrorVignette(canvas: Canvas, w: Float, h: Float) {
    val vignette = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = RadialGradient(
        w * 0.5f, h * 0.48f, maxOf(w, h) * 0.65f,
        intArrayOf(Color.TRANSPARENT, Color.argb(135, 10, 0, 12), Color.argb(220, 5, 0, 8)),
        floatArrayOf(0.45f, 0.8f, 1f),
        Shader.TileMode.CLAMP
      )
    }
    canvas.drawRect(0f, 0f, w, h, vignette)
  }

  private fun drawHorrorFilter(canvas: Canvas, w: Float, h: Float, f: TrackedFace) {
    val fw = (f.bounds.right - f.bounds.left) * w
    val fh = (f.bounds.bottom - f.bounds.top) * h
    val cx = ((f.bounds.left + f.bounds.right) * 0.5f) * w

    canvas.save()
    canvas.rotate(f.rollDeg, cx, (f.bounds.top + f.bounds.bottom) * 0.5f * h)

    // Hollow shadowed eyes + glowing crimson pupils
    for (eye in arrayOf(f.leftEye, f.rightEye)) {
      val ex = eye.x * w
      val ey = eye.y * h
      val er = fw * 0.125f
      val shadow = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        shader = RadialGradient(ex, ey, er * 1.4f, Color.argb(225, 12, 5, 16), Color.TRANSPARENT, Shader.TileMode.CLAMP)
      }
      canvas.drawCircle(ex, ey, er * 1.4f, shadow)
      val glow = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color = Color.rgb(239, 68, 68)
        setShadowLayer(14f, 0f, 0f, Color.RED)
      }
      canvas.drawCircle(ex, ey, er * 0.34f, glow)
      val core = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(254, 226, 226) }
      canvas.drawCircle(ex, ey, er * 0.12f, core)
    }

    // Dramatic stitched eerie grin
    val mx = f.mouth.x * w
    val my = f.mouth.y * h
    val grinPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(18, 8, 22)
      style = Paint.Style.STROKE
      strokeWidth = maxOf(4f, fw * 0.025f)
      strokeCap = Paint.Cap.ROUND
    }
    val grin = Path().apply {
      moveTo(mx - fw * 0.24f, my - fh * 0.05f)
      quadTo(mx, my + fh * 0.09f, mx + fw * 0.24f, my - fh * 0.05f)
    }
    canvas.drawPath(grin, grinPaint)

    val stitchPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(220, 38, 38)
      strokeWidth = maxOf(2.5f, fw * 0.014f)
      strokeCap = Paint.Cap.ROUND
    }
    for (i in -3..3) {
      val sx = mx + i * fw * 0.065f
      val sy = my + (1f - (i * i) / 12f) * fh * 0.03f - fh * 0.01f
      canvas.drawLine(sx - 3f, sy - fh * 0.032f, sx + 3f, sy + fh * 0.032f, stitchPaint)
    }

    // Forehead crack
    val crackPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.argb(185, 30, 10, 25)
      style = Paint.Style.STROKE
      strokeWidth = 3.5f
    }
    val topY = f.bounds.top * h
    val crack = Path().apply {
      moveTo(cx - fw * 0.06f, topY + fh * 0.08f)
      lineTo(cx, topY + fh * 0.17f)
      lineTo(cx - fw * 0.04f, topY + fh * 0.24f)
      lineTo(cx + fw * 0.05f, topY + fh * 0.31f)
    }
    canvas.drawPath(crack, crackPaint)
    canvas.restore()
  }

  private fun drawHeartsFilter(canvas: Canvas, w: Float, h: Float, f: TrackedFace) {
    val fw = (f.bounds.right - f.bounds.left) * w
    val fh = (f.bounds.bottom - f.bounds.top) * h
    val cx = ((f.bounds.left + f.bounds.right) * 0.5f) * w
    val topY = f.bounds.top * h

    // Heart cheeks
    drawHeart(canvas, f.leftCheek.x * w, f.leftCheek.y * h, fw * 0.075f, Color.argb(215, 255, 77, 109))
    drawHeart(canvas, f.rightCheek.x * w, f.rightCheek.y * h, fw * 0.075f, Color.argb(215, 255, 77, 109))

    // Floating heart crown halo
    val count = if (f.smiling > 0.55f) 7 else 5
    for (i in 0 until count) {
      val t = i.toFloat() / (count - 1).toFloat() - 0.5f
      val hx = cx + t * fw * 0.95f
      val hy = topY - fh * 0.14f + (t * t) * fh * 0.24f
      val size = fw * (if (f.smiling > 0.55f) 0.085f else 0.065f)
      drawHeart(canvas, hx, hy, size, if (i % 2 == 0) Color.rgb(255, 77, 109) else Color.rgb(244, 114, 182))
    }
  }

  private fun drawCrownFilter(canvas: Canvas, w: Float, h: Float, f: TrackedFace) {
    val fw = (f.bounds.right - f.bounds.left) * w
    val fh = (f.bounds.bottom - f.bounds.top) * h
    val cx = ((f.bounds.left + f.bounds.right) * 0.5f) * w
    val topY = f.bounds.top * h

    canvas.save()
    canvas.rotate(f.rollDeg, cx, (f.bounds.top + f.bounds.bottom) * 0.5f * h)

    val vinePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(52, 211, 153)
      style = Paint.Style.STROKE
      strokeWidth = maxOf(5f, fw * 0.025f)
      strokeCap = Paint.Cap.ROUND
    }
    val vine = Path().apply {
      moveTo(cx - fw * 0.42f, topY + fh * 0.08f)
      quadTo(cx, topY - fh * 0.08f, cx + fw * 0.42f, topY + fh * 0.08f)
    }
    canvas.drawPath(vine, vinePaint)

    val colors = intArrayOf(
      Color.rgb(251, 113, 133),
      Color.rgb(244, 114, 182),
      Color.rgb(253, 224, 71),
      Color.rgb(192, 132, 252),
      Color.rgb(251, 113, 133)
    )
    for (i in 0 until 5) {
      val t = i / 4f - 0.5f
      val fx = cx + t * fw * 0.78f
      val fy = topY - fh * 0.01f + (t * t) * fh * 0.22f
      drawFlower(canvas, fx, fy, fw * 0.08f, colors[i])
    }
    canvas.restore()
  }

  private fun drawShadesFilter(canvas: Canvas, w: Float, h: Float, f: TrackedFace) {
    val lx = f.leftEye.x * w
    val ly = f.leftEye.y * h
    val rx = f.rightEye.x * w
    val ry = f.rightEye.y * h
    val midX = (lx + rx) * 0.5f
    val midY = (ly + ry) * 0.5f
    val eyeDist = hypot((rx - lx).toDouble(), (ry - ly).toDouble()).toFloat()
    val angle = (atan2((ry - ly).toDouble(), (rx - lx).toDouble()) * 180.0 / PI).toFloat()

    canvas.save()
    canvas.rotate(angle, midX, midY)

    val lensW = eyeDist * 0.42f
    val lensH = eyeDist * 0.29f
    val framePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(15, 23, 42)
      style = Paint.Style.FILL
      setShadowLayer(8f, 0f, 4f, Color.argb(110, 0, 0, 0))
    }
    val rimPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(51, 65, 85)
      style = Paint.Style.STROKE
      strokeWidth = maxOf(3f, eyeDist * 0.04f)
    }
    val glintPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.argb(110, 255, 255, 255)
      strokeWidth = maxOf(3f, eyeDist * 0.04f)
      strokeCap = Paint.Cap.ROUND
    }

    for (side in floatArrayOf(-1f, 1f)) {
      val cx = midX + side * eyeDist * 0.5f
      val rect = RectF(cx - lensW, midY - lensH * 0.85f, cx + lensW, midY + lensH)
      canvas.drawRoundRect(rect, lensH * 0.38f, lensH * 0.38f, framePaint)
      canvas.drawRoundRect(rect, lensH * 0.38f, lensH * 0.38f, rimPaint)
      canvas.drawLine(cx - lensW * 0.5f, midY - lensH * 0.35f, cx - lensW * 0.1f, midY + lensH * 0.4f, glintPaint)
    }
    // Bridge
    canvas.drawLine(midX - eyeDist * 0.12f, midY - lensH * 0.45f, midX + eyeDist * 0.12f, midY - lensH * 0.45f, rimPaint)
    canvas.restore()
  }

  private fun drawHeart(canvas: Canvas, cx: Float, cy: Float, r: Float, color: Int) {
    val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
    val path = Path().apply {
      moveTo(cx, cy + r * 0.8f)
      cubicTo(cx - r * 1.4f, cy - r * 0.2f, cx - r * 0.6f, cy - r * 1.15f, cx, cy - r * 0.35f)
      cubicTo(cx + r * 0.6f, cy - r * 1.15f, cx + r * 1.4f, cy - r * 0.2f, cx, cy + r * 0.8f)
      close()
    }
    canvas.drawPath(path, p)
  }

  private fun drawFlower(canvas: Canvas, cx: Float, cy: Float, r: Float, color: Int) {
    val p = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = color }
    for (k in 0 until 5) {
      val a = k * 2.0 * PI / 5.0
      canvas.drawCircle(cx + cos(a).toFloat() * r * 0.65f, cy + sin(a).toFloat() * r * 0.65f, r * 0.52f, p)
    }
    val center = Paint(Paint.ANTI_ALIAS_FLAG).apply { this.color = Color.rgb(254, 240, 138) }
    canvas.drawCircle(cx, cy, r * 0.42f, center)
  }

  private fun drawColorToneOverlay(canvas: Canvas, w: Float, h: Float, tone: String) {
    val tint = when (tone) {
      "warm" -> Color.argb(38, 251, 191, 36)
      "rose" -> Color.argb(42, 244, 114, 182)
      "vintage" -> Color.argb(44, 180, 130, 80)
      "noir" -> Color.argb(68, 15, 23, 42)
      else -> return
    }
    paint.shader = LinearGradient(0f, 0f, 0f, h, tint, Color.TRANSPARENT, Shader.TileMode.CLAMP)
    canvas.drawRect(0f, 0f, w, h, paint)
    paint.shader = null
  }

  private fun tonePaintFor(tone: String): Paint {
    val matrix = ColorMatrix()
    when (tone) {
      "warm" -> matrix.setScale(1.08f, 1.01f, 0.9f, 1f)
      "rose" -> matrix.setScale(1.08f, 0.96f, 1.04f, 1f)
      "vintage" -> {
        matrix.setSaturation(0.75f)
        val sepia = ColorMatrix().apply { setScale(1.08f, 0.98f, 0.82f, 1f) }
        matrix.postConcat(sepia)
      }
      "noir" -> matrix.setSaturation(0f)
      else -> return tonePaint.apply { colorFilter = null }
    }
    return tonePaint.apply { colorFilter = ColorMatrixColorFilter(matrix) }
  }

  private fun centerCropDestRect(bmpW: Int, bmpH: Int, viewW: Float, viewH: Float): RectF {
    if (bmpW <= 0 || bmpH <= 0) return RectF(0f, 0f, viewW, viewH)
    val scale = maxOf(viewW / bmpW.toFloat(), viewH / bmpH.toFloat())
    val drawW = bmpW * scale
    val drawH = bmpH * scale
    val dx = (viewW - drawW) * 0.5f
    val dy = (viewH - drawH) * 0.5f
    return RectF(dx, dy, dx + drawW, dy + drawH)
  }

  private fun lerp(a: Float, b: Float, t: Float): Float = a + (b - a) * t
  private fun lerpPt(a: PointF, b: PointF, t: Float): PointF = PointF(lerp(a.x, b.x, t), lerp(a.y, b.y, t))
}
