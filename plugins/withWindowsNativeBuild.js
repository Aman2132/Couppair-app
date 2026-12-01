const {
  withGradleProperties,
  withProjectBuildGradle,
} = require("expo/config-plugins");

module.exports = function withWindowsNativeBuild(config) {
  config = withGradleProperties(config, (config) => {
    const windowsProperties = {
      "expo.android.cmakeObjectPathMax": "259",
      "org.gradle.workers.max": "2",
    };
    config.modResults = config.modResults.filter(
      (entry) => entry.type !== "property" || !(entry.key in windowsProperties),
    );
    // SDK 58 defaults to 1024, but the bundled Windows Ninja only supports 260.
    if (process.platform === "win32") {
      for (const [key, value] of Object.entries(windowsProperties)) {
        config.modResults.push({ type: "property", key, value });
      }
    }
    return config;
  });

  return withProjectBuildGradle(config, (config) => {
    const applyScript =
      "apply from: new File(rootDir.parentFile, 'tools/windows-native.gradle')";
    if (config.modResults.language !== "groovy") {
      throw new Error(
        "Windows native build settings require a Groovy build.gradle.",
      );
    }
    const marker = "// Managed by withWindowsNativeBuild.";
    const contents = config.modResults.contents
      .split(/\r?\n/)
      .filter((line) => line !== marker && line !== applyScript)
      .join("\n")
      .replace(/\n+(?=apply plugin: ["']expo-root-project["'])/, "\n\n");
    const anchor = /^apply plugin: ["']expo-root-project["']/m;
    if (!anchor.test(contents)) {
      throw new Error(
        "Could not locate Expo's root Gradle plugin application.",
      );
    }
    // React's root plugin evaluates :app immediately. Register before it runs.
    config.modResults.contents = contents.replace(
      anchor,
      `${marker}\n${applyScript}\n\n$&`,
    );
    return config;
  });
};
