package expo.modules.arcamera

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

class ArCameraModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("ArCamera")

    AsyncFunction("capturePhotoAsync").SuspendBody { ->
      withContext(Dispatchers.Main) {
        val view = ArCameraView.currentView ?: error("Camera view is not active.")
        mapOf("uri" to view.capturePhoto())
      }
    }

    View(ArCameraView::class) {
      Prop("facing") { view: ArCameraView, value: String ->
        view.facing = value
      }
      Prop("filterId") { view: ArCameraView, value: String ->
        view.filterId = value
      }
      Prop("colorTone") { view: ArCameraView, value: String ->
        view.colorTone = value
      }
      Prop("hornColor") { view: ArCameraView, value: String ->
        view.hornColor = value
      }
      Prop("bodyColor") { view: ArCameraView, value: String ->
        view.bodyColor = value
      }
      Prop("flashEnabled") { view: ArCameraView, value: Boolean ->
        view.flashEnabled = value
      }
    }
  }
}
