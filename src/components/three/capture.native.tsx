import { useEffect } from "react";
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
import { useThree } from "./renderer";
import { File } from "expo-file-system";
import {
  captureCompanionFrames,
  type CaptureRequest,
} from "./companionExpressions";
export type { CaptureRequest } from "./companionExpressions";
export function CaptureDragon({ request }: { request?: CaptureRequest }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (!request) return;
    let cancelled = false;
    const dispose = (uri: string) => {
      const file = new File(uri);
      if (file.exists) file.delete();
    };
    const timer = setTimeout(() => {
      void captureCompanionFrames(
        scene,
        async () => {
          gl.render(scene, camera);
          const snapshot = await GLView.takeSnapshotAsync(
            gl.getContext() as ExpoWebGLRenderingContext,
            // Android already corrects framebuffer orientation by default.
            { format: "png", flip: false },
          );
          if (typeof snapshot.uri !== "string")
            throw new Error("No image was returned.");
          return snapshot.uri;
        },
        !!request.emotions,
        () => cancelled,
        dispose,
      )
        .then((uris) => {
          request.complete(uris[0], uris.slice(1));
        })
        .catch(() => {
          if (!cancelled)
            request.fail(
              new Error(
                "The dragon preview could not be captured. Try again after it finishes loading.",
              ),
            );
        })
        .finally(() => {
          if (!cancelled) gl.render(scene, camera);
        });
    }, 100);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [request, gl, scene, camera]);
  return null;
}
