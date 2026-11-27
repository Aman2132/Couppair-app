import { useEffect } from "react";
import { useThree } from "./renderer";
export interface CaptureRequest {
  id: number;
  complete: (uri: string) => void;
  fail: (error: Error) => void;
}
export function CaptureDragon({ request }: { request?: CaptureRequest }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (!request) return;
    const timer = setTimeout(() => {
      try {
        gl.render(scene, camera);
        request.complete(gl.domElement.toDataURL("image/png"));
      } catch {
        request.fail(new Error("The dragon preview could not be captured."));
      }
    }, 100);
    return () => clearTimeout(timer);
  }, [request, gl, scene, camera]);
  return null;
}
