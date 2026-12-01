// Keep shared app metadata in app.json; select build architectures like Site Tracker.
module.exports = ({ config }) => ({
  ...config,
  plugins: [
    ...(config.plugins ?? []),
    "@rnmapbox/maps",
    [
      "expo-build-properties",
      {
        android: {
          buildArchs:
            process.env.EAS_BUILD_PROFILE === "production"
              ? undefined
              : ["arm64-v8a", "x86_64"],
        },
      },
    ],
  ],
});
