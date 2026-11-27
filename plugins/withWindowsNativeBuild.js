const { withGradleProperties } = require("expo/config-plugins");

module.exports = function withWindowsNativeBuild(config) {
  return withGradleProperties(config, (config) => {
    const key = "expo.android.cmakeObjectPathMax";
    config.modResults = config.modResults.filter(
      (entry) => entry.type !== "property" || entry.key !== key,
    );
    // SDK 58 defaults to 1024, but the bundled Windows Ninja only supports 260.
    if (process.platform === "win32") {
      config.modResults.push({ type: "property", key, value: "259" });
    }
    return config;
  });
};
