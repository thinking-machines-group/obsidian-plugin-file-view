import fs from "node:fs";
import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ARTIFACTS = ["main.js", "manifest.json", "styles.css"];

function readEnvLocal(repoRoot) {
  const envPath = path.join(repoRoot, ".env.local");
  if (!fs.existsSync(envPath)) return {};
  const result = {};
  for (const rawLine of fs.readFileSync(envPath, "utf8").split("\n")) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    let val = line.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    result[key] = val;
  }
  return result;
}

export function resolveVaultPath(argv = process.argv.slice(2)) {
  const flagIndex = argv.indexOf("--vault");
  if (flagIndex !== -1 && argv[flagIndex + 1]) {
    return path.resolve(argv[flagIndex + 1]);
  }
  if (process.env.OBSIDIAN_VAULT) {
    return path.resolve(process.env.OBSIDIAN_VAULT);
  }
  const localEnv = readEnvLocal(ROOT);
  if (localEnv.OBSIDIAN_VAULT) {
    return path.resolve(localEnv.OBSIDIAN_VAULT);
  }
  return null;
}

export function deployToVault(vaultPath, { quiet = false } = {}) {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(ROOT, "manifest.json"), "utf8")
  );
  const pluginDir = path.join(vaultPath, ".obsidian", "plugins", manifest.id);
  fs.mkdirSync(pluginDir, { recursive: true });

  for (const file of ARTIFACTS) {
    const src = path.join(ROOT, file);
    if (!fs.existsSync(src)) {
      if (file === "styles.css") continue;
      throw new Error(`Missing build artifact: ${src}. Run "npm run build" first.`);
    }
    fs.copyFileSync(src, path.join(pluginDir, file));
  }

  if (!quiet) {
    console.log(`Deployed ${manifest.id}@${manifest.version} -> ${pluginDir}`);
  }
  return pluginDir;
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const vault = resolveVaultPath();
  if (!vault) {
    console.error(
      "No target vault configured. Pass --vault /path/to/vault, set OBSIDIAN_VAULT, or create .env.local."
    );
    process.exit(1);
  }
  deployToVault(vault);
}
