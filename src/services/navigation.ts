import { router, type Href } from "expo-router";
// Editor routes sit above the existing tab navigator. Pop them to preserve
// that navigator and its state instead of pushing another copy of the tabs.
export function closeEditor(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
