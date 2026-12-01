import type { Object3D } from "three";

export const COMPANION_EXPRESSIONS = [
  "neutral",
  "happy",
  "wink",
  "surprised",
] as const;
export type CompanionExpression = (typeof COMPANION_EXPRESSIONS)[number];
export const expressionGroupName = (expression: CompanionExpression) =>
  `companion-face-${expression}`;

export interface CaptureRequest {
  id: number;
  emotions?: boolean;
  complete: (uri: string, emotionUris?: string[]) => void;
  fail: (error: Error) => void;
}

// Render the real model's faces while it is in the foreground. The native
// companion switches these small images without a background GL context.
export async function captureCompanionFrames(
  scene: Object3D,
  snapshot: () => Promise<string> | string,
  emotions: boolean,
  cancelled: () => boolean,
  dispose: (uri: string) => void,
) {
  const groups = new Map<string, Object3D>();
  scene.traverse((node) => {
    if (
      COMPANION_EXPRESSIONS.some(
        (face) => node.name === expressionGroupName(face),
      )
    ) {
      groups.set(node.name, node);
    }
  });
  const previous = [...groups.values()].map(
    (node) => [node, node.visible] as const,
  );
  const uris: string[] = [];
  try {
    const faces = emotions ? COMPANION_EXPRESSIONS : [undefined];
    if (emotions && groups.size !== COMPANION_EXPRESSIONS.length) {
      throw new Error("The expression previews are not ready yet.");
    }
    for (const face of faces) {
      if (cancelled()) throw new Error("Capture cancelled.");
      if (face) {
        groups.forEach((node, name) => {
          node.visible = name === expressionGroupName(face);
        });
      }
      uris.push(await snapshot());
    }
    if (cancelled()) throw new Error("Capture cancelled.");
    return uris;
  } catch (error) {
    uris.forEach((uri) => {
      try {
        dispose(uri);
      } catch {
        /* Best-effort cache cleanup. */
      }
    });
    throw error;
  } finally {
    previous.forEach(([node, visible]) => {
      node.visible = visible;
    });
  }
}
