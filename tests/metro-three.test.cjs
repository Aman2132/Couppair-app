const { test } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const config = require("../metro.config.js");

test("Metro resolves app imports and Fiber requires to one ESM Three entry", () => {
  for (const platform of ["android", "ios", "web"]) {
    const resolved = [];
    const context = {
      resolveRequest: (_context, name, target) => {
        resolved.push([name, target]);
        return { type: "sourceFile", filePath: name };
      },
    };
    const result = config.resolver.resolveRequest(context, "three", platform);
    assert.match(result.filePath, /three[\\/]build[\\/]three\.module\.js$/);
    assert.equal(resolved[0][1], platform);
    assert.equal(
      config.resolver.resolveRequest(context, "react", platform).filePath,
      "react",
    );
    assert.equal(
      config.resolver.resolveRequest(
        context,
        "three/addons/controls/OrbitControls.js",
        platform,
      ).filePath,
      "three/addons/controls/OrbitControls.js",
    );
  }
});

test("resolved Three actually initializes without the Node API that crashed on device", () => {
  const resolved = config.resolver.resolveRequest(
    { resolveRequest: (_, name) => ({ filePath: name }) },
    "three",
    "android",
  );
  const url = pathToFileURL(resolved.filePath).href;
  const script = `process.emitWarning = undefined;
    import(${JSON.stringify(url)}).then(THREE => {
      const geometry = new THREE.SphereGeometry(1, 12, 8);
      const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial());
      if (!mesh.isMesh || geometry.attributes.position.count === 0) process.exit(1);
      geometry.dispose(); mesh.material.dispose();
    }).catch(error => { console.error(error); process.exit(1); });`;
  execFileSync(process.execPath, ["-e", script], { stdio: "pipe" });
});
