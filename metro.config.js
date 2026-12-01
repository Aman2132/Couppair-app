const path = require("node:path");
const fs = require("node:fs");
const crypto = require("node:crypto");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Like Site Tracker, avoid watching native build output inside dependencies.
// Keep JS/native module entry points visible; only build/cache folders are blocked.
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const projectFolder = (name) =>
  new RegExp(
    `^(?:${escapeRegExp(path.join(__dirname, name))}|${escapeRegExp(name)})(?:[\\\\/]|$)`,
  );
config.resolver.blockList = [].concat(config.resolver.blockList ?? [], [
  /(?:^|[\\/])android[\\/](?:app[\\/])?(?:build|\.cxx|\.gradle)(?:[\\/]|$)/,
  /(?:^|[\\/])ios[\\/](?:build|Pods)(?:[\\/]|$)/,
  /(?:^|[\\/])\.cxx(?:[\\/]|$)/,
  projectFolder("android"),
  projectFolder("ios"),
  projectFolder("artifacts"),
  projectFolder(path.join(".expo", "dev")),
]);

// Dependency upgrades also invalidate Babel/Metro transforms automatically.
const lockFile = path.join(__dirname, "package-lock.json");
const lockHash = fs.existsSync(lockFile)
  ? crypto
      .createHash("sha1")
      .update(fs.readFileSync(lockFile))
      .digest("hex")
      .slice(0, 12)
  : "no-lockfile";
config.cacheVersion = `deps-${lockHash}`;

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
