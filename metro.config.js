const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Three r187's CommonJS entry calls Node's process.emitWarning at import time.
// React Native does not provide that API. Resolve every bare Three import,
// including Fiber's internal require('three'), to the same ESM implementation.
// require.resolve only finds the filename; it does not execute that CJS entry.
const threeModule = path.join(
  path.dirname(require.resolve("three")),
  "three.module.js",
);
config.resolver.resolveRequest = (context, moduleName, platform) =>
  context.resolveRequest(
    context,
    moduleName === "three" ? threeModule : moduleName,
    platform,
  );

module.exports = config;
