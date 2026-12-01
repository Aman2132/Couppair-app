import { useEffect } from "react";
import { useThree } from "./renderer";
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
    const timer = setTimeout(() => {
      void captureCompanionFrames(
        scene,
        () => {
          gl.render(scene, camera);
          return gl.domElement.toDataURL("image/png");
        },
        !!request.emotions,
        () => cancelled,
        () => {},
      )
        .then((uris) => request.complete(uris[0], uris.slice(1)))
        .catch(() => {
          if (!cancelled)
            request.fail(
              new Error("The dragon preview could not be captured."),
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
