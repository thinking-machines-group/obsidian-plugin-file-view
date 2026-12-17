import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const targetVersion = process.env.npm_package_version;

if (!targetVersion) {
  console.error("npm_package_version is not set; run via `npm version`.");
  process.exit(1);
}

const manifestPath = path.join(ROOT, "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
const { minAppVersion } = manifest;
manifest.version = targetVersion;
fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + "\n");

const versionsPath = path.join(ROOT, "versions.json");
const versions = JSON.parse(fs.readFileSync(versionsPath, "utf8"));
versions[targetVersion] = minAppVersion;
fs.writeFileSync(versionsPath, JSON.stringify(versions, null, 2) + "\n");
