// Build inventory only. No deployment, network calls or secret output.
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const json = async name => JSON.parse(await readFile(new URL("../.next/" + name, import.meta.url), "utf8"));
const paths = Object.keys(await json("server/app-paths-manifest.json"));
const prerender = await json("prerender-manifest.json");
const actions = await json("server/server-reference-manifest.json");
const routes = Object.keys(prerender.routes);
const checks = {
  staticPages: routes.length,
  dynamicSegments: paths.filter(path => path.includes("[")).length,
  serverActions: Object.keys(actions.node).length + Object.keys(actions.edge).length,
  handlers: paths.filter(path => path.endsWith("/route")).length,
  authenticatedPages: paths.filter(path => path.startsWith("/(private)/")).length,
  printViews: paths.filter(path => path.endsWith("/print/page")).length,
};
const artifact = process.argv[2];
if (artifact) {
  // Only for the fully bundled single ESM file produced by a reviewed adapter.
  const compressedBytes = gzipSync(await readFile(artifact)).length;
  checks.compressedBytes = compressedBytes;
  checks.withinThreeMiB = compressedBytes <= 3 * 1024 ** 2;
  if (!checks.withinThreeMiB) process.exitCode = 1;
}
console.log(JSON.stringify({ ...checks, staticHosting: checks.serverActions || checks.authenticatedPages ? "FAIL" : "NOT VERIFIED",
  workersCompatibility: "NOT VERIFIED", deployment: "NOT APPLICABLE" }));
