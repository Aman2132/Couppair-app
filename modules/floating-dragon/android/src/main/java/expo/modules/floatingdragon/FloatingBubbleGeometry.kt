package expo.modules.floatingdragon

// Pure geometry shared by the native drag handler and JVM regression tests.
internal object FloatingBubbleGeometry {
  fun nearestEdge(x: Int, maxX: Int): Int {
    val right = maxOf(0, maxX)
    return if (x.coerceIn(0, right) <= right / 2) 0 else right
  }

  fun insideRemoveTarget(x: Float, y: Float, centerX: Float, centerY: Float, radius: Float): Boolean {
    val dx = x - centerX
    val dy = y - centerY
    return radius > 0 && dx * dx + dy * dy <= radius * radius
  }
}
