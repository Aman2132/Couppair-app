import { useEffect } from "react";
import { GLView, type ExpoWebGLRenderingContext } from "expo-gl";
import { useThree } from "./renderer";
import { File } from "expo-file-system";
export interface CaptureRequest {
  id: number;
  complete: (uri: string) => void;
  fail: (error: Error) => void;
}
export function CaptureDragon({ request }: { request?: CaptureRequest }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (!request) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      void Promise.resolve()
        .then(() => {
          gl.render(scene, camera);
          return GLView.takeSnapshotAsync(
            gl.getContext() as ExpoWebGLRenderingContext,
            // Android's snapshot encoder already corrects the GL framebuffer
            // orientation by default. Flipping again makes the bubble inverted.
            { format: "png", flip: false },
          );
        })
        .then((snapshot) => {
          if (cancelled) {
            if (typeof snapshot.uri === "string") {
              const file = new File(snapshot.uri);
              if (file.exists) file.delete();
            }
            return;
          }
          if (typeof snapshot.uri !== "string")
            throw new Error("No image was returned.");
          request.complete(snapshot.uri);
        })
        .catch(() => {
          if (!cancelled)
            request.fail(
              new Error(
                "The dragon preview could not be captured. Try again after it finishes loading.",
              ),
            );
        });
    }, 100);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [request, gl, scene, camera]);
  return null;
}
