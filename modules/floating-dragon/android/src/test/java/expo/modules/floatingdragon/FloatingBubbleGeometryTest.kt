package expo.modules.floatingdragon

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class FloatingBubbleGeometryTest {
  @Test fun docksAtNearestPhysicalSide() {
    assertEquals(0, FloatingBubbleGeometry.nearestEdge(20, 300))
    assertEquals(0, FloatingBubbleGeometry.nearestEdge(150, 300))
    assertEquals(300, FloatingBubbleGeometry.nearestEdge(151, 300))
    assertEquals(300, FloatingBubbleGeometry.nearestEdge(280, 300))
  }

  @Test fun handlesRotationAndWindowsSmallerThanBubble() {
    assertEquals(0, FloatingBubbleGeometry.nearestEdge(-100, 300))
    assertEquals(140, FloatingBubbleGeometry.nearestEdge(500, 140))
    assertEquals(0, FloatingBubbleGeometry.nearestEdge(100, -20))
  }

  @Test fun removalUsesCircularScreenCoordinatesAndIncludesBoundary() {
    assertTrue(FloatingBubbleGeometry.insideRemoveTarget(200f, 800f, 200f, 800f, 54f))
    assertTrue(FloatingBubbleGeometry.insideRemoveTarget(254f, 800f, 200f, 800f, 54f))
    assertFalse(FloatingBubbleGeometry.insideRemoveTarget(255f, 800f, 200f, 800f, 54f))
    assertFalse(FloatingBubbleGeometry.insideRemoveTarget(250f, 850f, 200f, 800f, 54f))
    assertFalse(FloatingBubbleGeometry.insideRemoveTarget(200f, 80f, 200f, 800f, 54f))
  }
}
