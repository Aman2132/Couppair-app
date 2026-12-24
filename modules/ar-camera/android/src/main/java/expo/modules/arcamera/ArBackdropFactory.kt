package expo.modules.arcamera

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.LinearGradient
import android.graphics.Paint
import android.graphics.Path
import android.graphics.RadialGradient
import android.graphics.Shader
import kotlin.math.cos
import kotlin.math.sin
import kotlin.random.Random

object ArBackdropFactory {
  private val cache = mutableMapOf<String, Bitmap>()

  fun getBackdrop(filterId: String, width: Int, height: Int): Bitmap? {
    val w = width.coerceIn(320, 1280)
    val h = height.coerceIn(320, 1600)
    val key = "$filterId:${w}x$h"
    cache[key]?.let { if (!it.isRecycled) return it }

    val bmp = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bmp)
    when (filterId) {
      "bg_twintowers" -> drawTwinTowers(canvas, w.toFloat(), h.toFloat())
      "bg_starlight" -> drawStarlight(canvas, w.toFloat(), h.toFloat())
      "bg_sakura" -> drawSakura(canvas, w.toFloat(), h.toFloat())
      else -> {
        bmp.recycle()
        return null
      }
    }
    if (cache.size > 6) {
      cache.values.forEach { it.recycle() }
      cache.clear()
    }
    cache[key] = bmp
    return bmp
  }

  private fun drawTwinTowers(canvas: Canvas, w: Float, h: Float) {
    val skyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = LinearGradient(
        0f, 0f, 0f, h,
        intArrayOf(
          Color.rgb(9, 13, 38),
          Color.rgb(22, 30, 74),
          Color.rgb(44, 38, 92),
          Color.rgb(18, 22, 42)
        ),
        floatArrayOf(0f, 0.45f, 0.78f, 1f),
        Shader.TileMode.CLAMP
      )
    }
    canvas.drawRect(0f, 0f, w, h, skyPaint)

    // Twinkling stars
    val rng = Random(42)
    val starPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    for (i in 0 until 75) {
      val sx = rng.nextFloat() * w
      val sy = rng.nextFloat() * h * 0.55f
      val sr = 1f + rng.nextFloat() * 2.2f
      starPaint.color = Color.argb(120 + rng.nextInt(135), 255, 250, 230)
      canvas.drawCircle(sx, sy, sr, starPaint)
    }

    // Distant city bokeh & silhouette
    val cityGlow = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = RadialGradient(
        w * 0.5f, h * 0.76f, w * 0.65f,
        Color.argb(110, 251, 191, 36),
        Color.TRANSPARENT,
        Shader.TileMode.CLAMP
      )
    }
    canvas.drawCircle(w * 0.5f, h * 0.76f, w * 0.65f, cityGlow)

    val silPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(14, 18, 38)
    }
    val bWidths = floatArrayOf(0.11f, 0.09f, 0.12f, 0.08f, 0.1f, 0.12f, 0.09f, 0.11f, 0.1f, 0.12f)
    val bHeights = floatArrayOf(0.24f, 0.31f, 0.22f, 0.28f, 0.19f, 0.27f, 0.21f, 0.3f, 0.23f, 0.25f)
    var curX = 0f
    for (i in bWidths.indices) {
      val bw = w * bWidths[i]
      val bh = h * bHeights[i]
      canvas.drawRect(curX, h - bh, curX + bw + 2f, h, silPaint)
      curX += bw * 0.94f
    }

    // Illuminated Twin Towers
    val towerW = w * 0.155f
    val towerGap = w * 0.12f
    val leftCx = w * 0.5f - (towerGap * 0.5f + towerW * 0.5f)
    val rightCx = w * 0.5f + (towerGap * 0.5f + towerW * 0.5f)
    val baseTop = h * 0.23f
    val baseBottom = h * 0.96f

    // Double-decker Skybridge connecting the two towers
    val bridgeY = h * 0.52f
    val bridgePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(190, 228, 255)
      setShadowLayer(12f, 0f, 0f, Color.argb(180, 125, 211, 252))
    }
    canvas.drawRect(leftCx + towerW * 0.38f, bridgeY - h * 0.018f, rightCx - towerW * 0.38f, bridgeY + h * 0.012f, bridgePaint)
    val archPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(148, 197, 248)
      strokeWidth = 4f
      style = Paint.Style.STROKE
    }
    val midX = w * 0.5f
    canvas.drawLine(leftCx + towerW * 0.42f, bridgeY + h * 0.05f, midX, bridgeY + h * 0.01f, archPaint)
    canvas.drawLine(rightCx - towerW * 0.42f, bridgeY + h * 0.05f, midX, bridgeY + h * 0.01f, archPaint)

    for (cx in floatArrayOf(leftCx, rightCx)) {
      drawSingleTower(canvas, cx, baseTop, baseBottom, towerW, h)
    }

    // Warm city bokeh circles near bottom
    val bokehPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    for (i in 0 until 24) {
      val bx = rng.nextFloat() * w
      val by = h * (0.78f + rng.nextFloat() * 0.2f)
      val br = 6f + rng.nextFloat() * 14f
      bokehPaint.color = if (i % 2 == 0) Color.argb(55, 253, 224, 71) else Color.argb(55, 56, 189, 248)
      canvas.drawCircle(bx, by, br, bokehPaint)
    }
  }

  private fun drawSingleTower(canvas: Canvas, cx: Float, top: Float, bottom: Float, w: Float, h: Float) {
    val bodyPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = LinearGradient(
        cx - w * 0.5f, top, cx + w * 0.5f, bottom,
        Color.rgb(214, 236, 255),
        Color.rgb(100, 145, 200),
        Shader.TileMode.CLAMP
      )
    }
    val tier1Top = top + (bottom - top) * 0.35f
    val tier2Top = top + (bottom - top) * 0.16f
    val tier3Top = top + (bottom - top) * 0.05f

    canvas.drawRect(cx - w * 0.5f, tier1Top, cx + w * 0.5f, bottom, bodyPaint)
    canvas.drawRect(cx - w * 0.39f, tier2Top, cx + w * 0.39f, tier1Top + 2f, bodyPaint)
    canvas.drawRect(cx - w * 0.26f, tier3Top, cx + w * 0.26f, tier2Top + 2f, bodyPaint)
    canvas.drawRect(cx - w * 0.13f, top, cx + w * 0.13f, tier3Top + 2f, bodyPaint)

    // Illuminated spire pinnacle
    val spirePaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(240, 249, 255)
      strokeWidth = 5f
      setShadowLayer(14f, 0f, 0f, Color.argb(220, 186, 230, 253))
    }
    canvas.drawLine(cx, top - h * 0.09f, cx, top, spirePaint)
    canvas.drawCircle(cx, top - h * 0.09f, 5f, spirePaint)

    // Lit horizontal window bands
    val winPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.argb(175, 255, 251, 225)
    }
    var wy = tier1Top + 10f
    while (wy < bottom - 12f) {
      canvas.drawRect(cx - w * 0.42f, wy, cx + w * 0.42f, wy + 3.2f, winPaint)
      wy += 10f
    }
    wy = tier2Top + 8f
    while (wy < tier1Top - 6f) {
      canvas.drawRect(cx - w * 0.31f, wy, cx + w * 0.31f, wy + 3f, winPaint)
      wy += 9f
    }
    wy = tier3Top + 6f
    while (wy < tier2Top - 4f) {
      canvas.drawRect(cx - w * 0.19f, wy, cx + w * 0.19f, wy + 2.6f, winPaint)
      wy += 8f
    }
  }

  private fun drawStarlight(canvas: Canvas, w: Float, h: Float) {
    val bg = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = LinearGradient(
        0f, 0f, w, h,
        intArrayOf(
          Color.rgb(12, 10, 42),
          Color.rgb(34, 22, 82),
          Color.rgb(17, 36, 78)
        ),
        null,
        Shader.TileMode.CLAMP
      )
    }
    canvas.drawRect(0f, 0f, w, h, bg)

    val nebula = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = RadialGradient(
        w * 0.3f, h * 0.32f, w * 0.65f,
        Color.argb(115, 192, 132, 252),
        Color.TRANSPARENT,
        Shader.TileMode.CLAMP
      )
    }
    canvas.drawCircle(w * 0.3f, h * 0.32f, w * 0.65f, nebula)

    val nebula2 = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = RadialGradient(
        w * 0.78f, h * 0.65f, w * 0.55f,
        Color.argb(95, 56, 189, 248),
        Color.TRANSPARENT,
        Shader.TileMode.CLAMP
      )
    }
    canvas.drawCircle(w * 0.78f, h * 0.65f, w * 0.55f, nebula2)

    // Crescent moon
    val moonPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      color = Color.rgb(254, 243, 199)
      setShadowLayer(22f, 0f, 0f, Color.argb(160, 253, 224, 71))
    }
    canvas.drawCircle(w * 0.78f, h * 0.18f, w * 0.085f, moonPaint)
    val cutPaint = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.rgb(28, 19, 70) }
    canvas.drawCircle(w * 0.82f, h * 0.165f, w * 0.075f, cutPaint)

    val rng = Random(99)
    val starPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    for (i in 0 until 120) {
      val sx = rng.nextFloat() * w
      val sy = rng.nextFloat() * h
      val sr = 1f + rng.nextFloat() * 2.8f
      starPaint.color = Color.argb(120 + rng.nextInt(135), 255, 255, 245)
      canvas.drawCircle(sx, sy, sr, starPaint)
    }
  }

  private fun drawSakura(canvas: Canvas, w: Float, h: Float) {
    val sky = Paint(Paint.ANTI_ALIAS_FLAG).apply {
      shader = LinearGradient(
        0f, 0f, 0f, h,
        intArrayOf(
          Color.rgb(255, 228, 238),
          Color.rgb(254, 205, 226),
          Color.rgb(233, 213, 255),
          Color.rgb(252, 231, 243)
        ),
        floatArrayOf(0f, 0.42f, 0.75f, 1f),
        Shader.TileMode.CLAMP
      )
    }
    canvas.drawRect(0f, 0f, w, h, sky)

    // Soft distant hills
    val hill1 = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(150, 216, 180, 254) }
    val p1 = Path().apply {
      moveTo(0f, h * 0.78f)
      quadTo(w * 0.35f, h * 0.68f, w, h * 0.77f)
      lineTo(w, h)
      lineTo(0f, h)
      close()
    }
    canvas.drawPath(p1, hill1)

    val hill2 = Paint(Paint.ANTI_ALIAS_FLAG).apply { color = Color.argb(175, 244, 114, 182) }
    val p2 = Path().apply {
      moveTo(0f, h * 0.85f)
      quadTo(w * 0.65f, h * 0.76f, w, h * 0.86f)
      lineTo(w, h)
      lineTo(0f, h)
      close()
    }
    canvas.drawPath(p2, hill2)

    // Drifting sakura blossoms & petals
    val rng = Random(77)
    val petalPaint = Paint(Paint.ANTI_ALIAS_FLAG)
    for (i in 0 until 45) {
      val px = rng.nextFloat() * w
      val py = rng.nextFloat() * h * 0.92f
      val r = 6f + rng.nextFloat() * 11f
      val angle = rng.nextFloat() * 6.28f
      petalPaint.color = if (i % 3 == 0) Color.argb(210, 255, 255, 255) else Color.argb(200, 251, 113, 133)
      canvas.save()
      canvas.translate(px, py)
      canvas.rotate(Math.toDegrees(angle.toDouble()).toFloat())
      val petal = Path().apply {
        moveTo(0f, -r)
        quadTo(r * 0.8f, -r * 0.2f, 0f, r)
        quadTo(-r * 0.8f, -r * 0.2f, 0f, -r)
        close()
      }
      canvas.drawPath(petal, petalPaint)
      canvas.restore()
    }

    // Top-corner blossom clusters
    for (c in 0 until 18) {
      val cx = (c % 6) * w * 0.14f + rng.nextFloat() * 24f
      val cy = (c / 6) * h * 0.06f + rng.nextFloat() * 24f
      petalPaint.color = Color.argb(185, 244, 114, 182)
      for (k in 0 until 5) {
        val a = k * Math.PI * 2.0 / 5.0
        canvas.drawCircle(cx + cos(a).toFloat() * 10f, cy + sin(a).toFloat() * 10f, 8f, petalPaint)
      }
      petalPaint.color = Color.rgb(254, 240, 138)
      canvas.drawCircle(cx, cy, 4f, petalPaint)
    }
  }
}
