package expo.modules.arcamera

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.PointF
import android.graphics.PorterDuff
import android.graphics.PorterDuffXfermode
import android.graphics.RectF
import android.net.Uri
import android.util.Log
import android.widget.FrameLayout
import android.widget.LinearLayout
import androidx.annotation.OptIn
import androidx.camera.core.Camera
import androidx.camera.core.CameraSelector
import androidx.camera.core.ExperimentalGetImage
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.LifecycleOwner
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.face.Face
import com.google.mlkit.vision.face.FaceDetection
import com.google.mlkit.vision.face.FaceDetectorOptions
import com.google.mlkit.vision.face.FaceLandmark
import com.google.mlkit.vision.segmentation.Segmentation
import com.google.mlkit.vision.segmentation.SegmentationMask
import com.google.mlkit.vision.segmentation.selfie.SelfieSegmenterOptions
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.views.ExpoView
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.Executors
import java.util.concurrent.atomic.AtomicBoolean

class ArCameraView(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  companion object {
    @Volatile
    var currentView: ArCameraView? = null
  }

  override val shouldUseAndroidLayout: Boolean = true

  private val container = FrameLayout(context).apply {
    layoutParams = LinearLayout.LayoutParams(
      LinearLayout.LayoutParams.MATCH_PARENT,
      LinearLayout.LayoutParams.MATCH_PARENT
    )
  }

  private val previewView = PreviewView(context).apply {
    implementationMode = PreviewView.ImplementationMode.COMPATIBLE
    scaleType = PreviewView.ScaleType.FILL_CENTER
    layoutParams = FrameLayout.LayoutParams(
      FrameLayout.LayoutParams.MATCH_PARENT,
      FrameLayout.LayoutParams.MATCH_PARENT
    )
  }

  private val overlayView = ArOverlayView(context).apply {
    layoutParams = FrameLayout.LayoutParams(
      FrameLayout.LayoutParams.MATCH_PARENT,
      FrameLayout.LayoutParams.MATCH_PARENT
    )
  }

  private val analysisExecutor = Executors.newSingleThreadExecutor()
  private val processingFrame = AtomicBoolean(false)
  private var cameraProvider: ProcessCameraProvider? = null
  private var boundCamera: Camera? = null

  private val faceDetector = FaceDetection.getClient(
    FaceDetectorOptions.Builder()
      .setPerformanceMode(FaceDetectorOptions.PERFORMANCE_MODE_FAST)
      .setLandmarkMode(FaceDetectorOptions.LANDMARK_MODE_ALL)
      .setClassificationMode(FaceDetectorOptions.CLASSIFICATION_MODE_ALL)
      .enableTracking()
      .build()
  )

  private val segmenter = Segmentation.getClient(
    SelfieSegmenterOptions.Builder()
      .setDetectorMode(SelfieSegmenterOptions.STREAM_MODE)
      .enableRawSizeMask()
      .build()
  )

  var facing: String = "front"
    set(value) {
      if (field != value) {
        field = value
        overlayView.clearOverlayData()
        bindCamera()
      }
    }

  var filterId: String = "none"
    set(value) {
      field = value
      overlayView.filterId = value
      if (!value.startsWith("bg_")) {
        overlayView.updateSegmentedForeground(null)
      }
      if (value == "none" || value.startsWith("bg_")) {
        overlayView.updateFaces(emptyList())
      }
    }

  var colorTone: String = "normal"
    set(value) {
      field = value
      overlayView.colorTone = value
    }

  var hornColor: String = "#F3DFB2"
    set(value) {
      field = value
      try {
        overlayView.hornColor = Color.parseColor(value)
      } catch (_: IllegalArgumentException) {
      }
    }

  var bodyColor: String = "#8FB996"
    set(value) {
      field = value
      try {
        overlayView.bodyColor = Color.parseColor(value)
      } catch (_: IllegalArgumentException) {
      }
    }

  var flashEnabled: Boolean = false
    set(value) {
      field = value
      boundCamera?.cameraControl?.enableTorch(value && facing == "back")
    }

  init {
    container.addView(previewView)
    container.addView(overlayView)
    addView(container)
  }

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    currentView = this
    bindCamera()
  }

  override fun onDetachedFromWindow() {
    if (currentView === this) currentView = null
    cameraProvider?.unbindAll()
    overlayView.clearOverlayData()
    super.onDetachedFromWindow()
  }

  fun bindCamera() {
    if (ContextCompat.checkSelfPermission(context, Manifest.permission.CAMERA) != PackageManager.PERMISSION_GRANTED) {
      return
    }
    val lifecycleOwner = appContext.currentActivity as? LifecycleOwner ?: return
    val future = ProcessCameraProvider.getInstance(context)
    future.addListener({
      try {
        val provider = future.get()
        cameraProvider = provider
        provider.unbindAll()

        val selector = if (facing == "back") {
          CameraSelector.DEFAULT_BACK_CAMERA
        } else {
          CameraSelector.DEFAULT_FRONT_CAMERA
        }

        val preview = Preview.Builder().build().also {
          it.surfaceProvider = previewView.surfaceProvider
        }

        val analysis = ImageAnalysis.Builder()
          .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
          .build()
          .also {
            it.setAnalyzer(analysisExecutor) { proxy ->
              analyzeFrame(proxy)
            }
          }

        boundCamera = provider.bindToLifecycle(lifecycleOwner, selector, preview, analysis)
        boundCamera?.cameraControl?.enableTorch(flashEnabled && facing == "back")
        post { measureAndLayout() }
      } catch (e: Exception) {
        Log.e("ArCamera", "Failed to bind camera", e)
      }
    }, ContextCompat.getMainExecutor(context))
  }

  @OptIn(ExperimentalGetImage::class)
  private fun analyzeFrame(proxy: ImageProxy) {
    val activeFilter = filterId
    if (activeFilter == "none") {
      proxy.close()
      return
    }
    val mediaImage = proxy.image
    if (mediaImage == null || !processingFrame.compareAndSet(false, true)) {
      proxy.close()
      return
    }

    val rotation = proxy.imageInfo.rotationDegrees
    val input = InputImage.fromMediaImage(mediaImage, rotation)
    val uprightW = if (rotation == 90 || rotation == 270) proxy.height else proxy.width
    val uprightH = if (rotation == 90 || rotation == 270) proxy.width else proxy.height
    val isFront = facing != "back"

    if (activeFilter.startsWith("bg_")) {
      val rawBitmap = try {
        proxy.toBitmap()
      } catch (e: Exception) {
        Log.e("ArCamera", "Failed to convert frame to bitmap", e)
        processingFrame.set(false)
        proxy.close()
        return
      }
      val uprightBitmap = transformFrameBitmap(rawBitmap, rotation, isFront)
      if (uprightBitmap !== rawBitmap) {
        rawBitmap.recycle()
      }
      segmenter.process(input)
        .addOnSuccessListener { mask ->
          val masked = applySegmentationMask(uprightBitmap, mask, isFront)
          overlayView.updateSegmentedForeground(masked)
        }
        .addOnCompleteListener {
          uprightBitmap.recycle()
          processingFrame.set(false)
          proxy.close()
        }
    } else {
      faceDetector.process(input)
        .addOnSuccessListener { faces ->
          val mapped = faces.map { mapFace(it, uprightW.toFloat(), uprightH.toFloat(), isFront) }
          overlayView.updateFaces(mapped)
        }
        .addOnCompleteListener {
          processingFrame.set(false)
          proxy.close()
        }
    }
  }

  private fun mapFace(face: Face, imgW: Float, imgH: Float, isFront: Boolean): TrackedFace {
    val box = face.boundingBox
    fun nx(x: Float): Float {
      val n = (x / imgW).coerceIn(0f, 1f)
      return if (isFront) 1f - n else n
    }
    fun ny(y: Float): Float = (y / imgH).coerceIn(0f, 1f)

    val leftRaw = nx(box.left.toFloat())
    val rightRaw = nx(box.right.toFloat())
    val bounds = RectF(
      minOf(leftRaw, rightRaw),
      ny(box.top.toFloat()),
      maxOf(leftRaw, rightRaw),
      ny(box.bottom.toFloat())
    )

    fun lm(type: Int, fallbackX: Float, fallbackY: Float): PointF {
      val p = face.getLandmark(type)?.position
      return if (p != null) PointF(nx(p.x), ny(p.y)) else PointF(fallbackX, fallbackY)
    }

    val fw = bounds.width()
    val fh = bounds.height()
    val leftEye = lm(FaceLandmark.LEFT_EYE, bounds.left + fw * 0.33f, bounds.top + fh * 0.38f)
    val rightEye = lm(FaceLandmark.RIGHT_EYE, bounds.left + fw * 0.67f, bounds.top + fh * 0.38f)
    val nose = lm(FaceLandmark.NOSE_BASE, bounds.centerX(), bounds.top + fh * 0.58f)
    val leftCheek = lm(FaceLandmark.LEFT_CHEEK, bounds.left + fw * 0.25f, bounds.top + fh * 0.64f)
    val rightCheek = lm(FaceLandmark.RIGHT_CHEEK, bounds.left + fw * 0.75f, bounds.top + fh * 0.64f)
    val mouth = lm(FaceLandmark.MOUTH_BOTTOM, bounds.centerX(), bounds.top + fh * 0.78f)

    val roll = if (isFront) face.headEulerAngleZ else -face.headEulerAngleZ
    return TrackedFace(
      id = face.trackingId ?: 0,
      bounds = bounds,
      leftEye = leftEye,
      rightEye = rightEye,
      nose = nose,
      leftCheek = leftCheek,
      rightCheek = rightCheek,
      mouth = mouth,
      rollDeg = roll,
      smiling = face.smilingProbability ?: 0f,
    )
  }

  private fun transformFrameBitmap(src: Bitmap, rotationDeg: Int, mirrorX: Boolean): Bitmap {
    if (rotationDeg == 0 && !mirrorX) return src
    val matrix = Matrix().apply {
      if (rotationDeg != 0) {
        postRotate(rotationDeg.toFloat())
      }
      if (mirrorX) {
        postScale(-1f, 1f)
      }
    }
    return Bitmap.createBitmap(src, 0, 0, src.width, src.height, matrix, true)
  }

  private fun applySegmentationMask(source: Bitmap, mask: SegmentationMask, isFront: Boolean): Bitmap {
    val mw = mask.width
    val mh = mask.height
    val buffer = mask.buffer
    buffer.rewind()

    val colors = IntArray(mw * mh)
    for (i in 0 until mw * mh) {
      val conf = buffer.float
      val t = ((conf - 0.25f) / 0.55f).coerceIn(0f, 1f)
      val smooth = t * t * (3f - 2f * t)
      val aInt = (smooth * 255f).toInt()
      colors[i] = Color.argb(aInt, 255, 255, 255)
    }

    val rawMask = Bitmap.createBitmap(colors, mw, mh, Bitmap.Config.ARGB_8888)
    val maskTransformed = if (isFront) {
      val m = Matrix().apply { postScale(-1f, 1f, mw / 2f, mh / 2f) }
      Bitmap.createBitmap(rawMask, 0, 0, mw, mh, m, true).also { rawMask.recycle() }
    } else {
      rawMask
    }

    val out = Bitmap.createBitmap(source.width, source.height, Bitmap.Config.ARGB_8888)
    val c = Canvas(out)
    c.drawBitmap(source, 0f, 0f, null)
    val maskPaint = Paint(Paint.ANTI_ALIAS_FLAG or Paint.FILTER_BITMAP_FLAG or Paint.DITHER_FLAG).apply {
      xfermode = PorterDuffXfermode(PorterDuff.Mode.DST_IN)
    }
    c.drawBitmap(maskTransformed, null, RectF(0f, 0f, source.width.toFloat(), source.height.toFloat()), maskPaint)
    maskTransformed.recycle()
    return out
  }

  fun capturePhoto(): String {
    val base = previewView.bitmap ?: error("Camera preview is not ready yet.")
    val out = Bitmap.createBitmap(base.width, base.height, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(out)
    overlayView.renderCaptureOnto(canvas, base.width.toFloat(), base.height.toFloat(), base)
    base.recycle()

    val photosDir = File(context.filesDir, "photos").apply { mkdirs() }
    val outFile = File(photosDir, "ar-${System.currentTimeMillis()}.jpg")
    FileOutputStream(outFile).use { stream ->
      out.compress(Bitmap.CompressFormat.JPEG, 92, stream)
    }
    out.recycle()
    return Uri.fromFile(outFile).toString()
  }
}
