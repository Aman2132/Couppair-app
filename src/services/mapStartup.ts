export function describeMapStartupError(error: unknown) {
  const text = error instanceof Error ? error.message : String(error);
  const detail = text.replace(
    /(?:pk|sk)\.[A-Za-z0-9._-]+/g,
    "[redacted token]",
  );
  if (/requiring unknown module|unable to resolve module/i.test(text)) {
    return {
      kind: "metro-restart" as const,
      message:
        "The map needs a fresh app reload. Your saved places still work.",
      hint: "Restart Metro with npm start -- --clear, then reload couppair.",
      detail,
    };
  }
  if (
    /native code not available|RNMBXModule.*(?:not found|could not be found|null)/i.test(
      text,
    )
  ) {
    return {
      kind: "native-update" as const,
      message:
        "This installed app needs an update to display maps. Your saved places still work.",
      hint: "Rebuild and install with npm run android -- --device.",
      detail,
    };
  }
  return {
    kind: "startup" as const,
    message:
      "The map could not start. Try again; your saved places still work.",
    hint: "Check the Mapbox setup and development-server output if this continues.",
    detail,
  };
}
