import { existsSync, lstatSync, realpathSync, rmSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import { spawnSync } from "node:child_process";

const root = realpathSync(fileURLToPath(new URL("../", import.meta.url)));
const target = resolve(root, ".next");
if (realpathSync(process.cwd()) !== root || dirname(target) !== root || basename(target) !== ".next") {
  throw new Error("Clean build refused: unexpected project or cache directory.");
}
if (existsSync(target) && lstatSync(target).isSymbolicLink()) {
  throw new Error("Clean build refused: cache directory is a symbolic link.");
}
rmSync(target, { recursive: true, force: true });
console.log("Clean build: discarded the project .next directory before loading Next.js.");
const require = createRequire(import.meta.url);
const result = spawnSync(process.execPath, [require.resolve("next/dist/bin/next"), "build"], {
  cwd: root, stdio: "inherit", windowsHide: true,
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
