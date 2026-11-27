const { defineConfig } = require("eslint/config");
const expoConfig = require("eslint-config-expo/flat");
module.exports = defineConfig([
  expoConfig,
  // These JSX elements belong to Three.js, not HTML DOM elements.
  {
    files: ["src/components/three/**/*.tsx"],
    rules: { "react/no-unknown-property": "off" },
  },
  { ignores: ["dist/**", "dist-android/**", ".expo/**", "test-results/**"] },
]);
