#!/usr/bin/env node
/**
 * Install HACKFORGE agents, skills, commands and permissions into a project or
 * the global OpenCode config. Backs up conflicts and writes a manifest so the
 * changes can be reversed.
 *
 * Usage:
 *   node scripts/install.mjs --scope global [--set-default] [--dry-run] [--force]
 *   node scripts/install.mjs --scope project --target C:\path\to\project
 *   node scripts/install.mjs --uninstall --scope global [--restore-config]
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import os from "node:os";
import { parseJsonc } from "../src/lib/jsonc.mjs";
import { writeText } from "../src/lib/fsutil.mjs";

const SOURCE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STAMP = new Date().toISOString().replace(/[:.]/g, "-");

const argv = process.argv.slice(2);
const flags = {};
for (let i = 0; i < argv.length; i += 1) {
  const token = argv[i];
  if (!token.startsWith("--")) continue;
  const key = token.slice(2);
  if (argv[i + 1] && !argv[i + 1].startsWith("--")) {
    flags[key] = argv[i + 1];
    i += 1;
  } else {
    flags[key] = true;
  }
}

const scope = flags.scope === "project" ? "project" : "global";
const dryRun = Boolean(flags["dry-run"]);
const force = Boolean(flags.force);
const setDefault = Boolean(flags["set-default"]);
const restoreConfig = Boolean(flags["restore-config"]);
const targetRoot = scope === "global"
  ? path.join(process.env.XDG_CONFIG_HOME || path.join(os.homedir(), ".config"), "opencode")
  : path.resolve(flags.target && flags.target !== true ? flags.target : process.cwd());

const manifestFile = path.join(targetRoot, ".hackforge-install.json");

if (flags.uninstall) {
  await uninstall();
} else {
  await install();
}

async function install() {
  console.log(`\nHACKFORGE install — ${scope}`);
  console.log(`Source: ${SOURCE}`);
  console.log(`Target: ${targetRoot}${dryRun ? " (dry run)" : ""}\n`);

  const sourceConfig = parseJsonc(await readFile(path.join(SOURCE, "opencode.jsonc"), "utf8"), "opencode.jsonc");
  const configFile = path.join(targetRoot, "opencode.jsonc");
  const existing = existsSync(configFile)
    ? parseJsonc(await readFile(configFile, "utf8"), configFile)
    : {};

  const previous = existsSync(manifestFile)
    ? JSON.parse(await readFile(manifestFile, "utf8"))
    : { installed: [], configBackup: null, createdAt: null };

  const installed = [...new Set(previous.installed || [])];
  const backupDir = path.join(targetRoot, "backups", `hackforge-${STAMP}`);
  let configBackup = previous.configBackup;

  const copyFile = async (source, destination) => {
    const rel = path.relative(targetRoot, destination).split(path.sep).join("/");
    if (existsSync(destination) && !force) {
      const info = await stat(destination);
      if (info.isDirectory()) {
        // Existing skill/copy directory: leave it alone unless --force is set.
        console.log(`  skip (exists, use --force to replace): ${rel}`);
        return;
      }
      const text = await readFile(destination, "utf8");
      if (text.includes("HACKFORGE") || path.basename(destination) === "SKILL.md") {
        console.log(`  skip (exists, use --force to replace): ${rel}`);
        return;
      }
    }
    if (!dryRun) {
      if (existsSync(destination)) {
        const backup = path.join(backupDir, rel);
        await mkdir(path.dirname(backup), { recursive: true });
        await cp(destination, backup, { recursive: true });
      }
      await mkdir(path.dirname(destination), { recursive: true });
      await cp(source, destination, { recursive: true });
    }
    installed.push(rel);
    console.log(`  ${dryRun ? "would install" : "installed"}: ${rel}`);
  };

  const agentsSource = path.join(SOURCE, ".opencode", "agents");
  for (const file of await readdir(agentsSource)) {
    if (file.endsWith(".md")) {
      await copyFile(path.join(agentsSource, file), path.join(targetRoot, "agents", file));
    }
  }

  const skillsSource = path.join(SOURCE, ".opencode", "skills");
  for (const entry of await readdir(skillsSource, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      await copyFile(path.join(skillsSource, entry.name), path.join(targetRoot, "skills", entry.name));
    }
  }

  const commandsSource = path.join(SOURCE, ".opencode", "commands");
  for (const file of await readdir(commandsSource)) {
    if (file.endsWith(".md")) {
      await copyFile(path.join(commandsSource, file), path.join(targetRoot, "commands", file));
    }
  }

  // Merge agents and safety permissions without dropping existing settings.
  const merged = {
    $schema: existing.$schema || "https://opencode.ai/config.json",
    ...existing,
    agents: { ...(existing.agents || {}) },
    permissions: [...(existing.permissions || [])],
  };
  if (setDefault) merged.default_agent = "hackforge";

  for (const [id, entry] of Object.entries(sourceConfig.agents || {})) {
    merged.agents[id] = entry;
  }
  for (const rule of sourceConfig.permissions || []) {
    const key = JSON.stringify(rule);
    if (!merged.permissions.some((existingRule) => JSON.stringify(existingRule) === key)) {
      merged.permissions.push(rule);
    }
  }

  const before = existsSync(configFile) ? await readFile(configFile, "utf8") : null;
  if (before !== `${JSON.stringify(merged, null, 2)}\n`) {
    if (!dryRun) {
      if (existsSync(configFile)) {
        configBackup = path.join(backupDir, "opencode.jsonc");
        await mkdir(path.dirname(configBackup), { recursive: true });
        await writeFile(configBackup, before, "utf8");
      }
      await writeText(configFile, `${JSON.stringify(merged, null, 2)}\n`);
    }
    console.log(`  ${dryRun ? "would merge" : "merged"}: opencode.jsonc${setDefault ? " (default_agent=hackforge)" : ""}`);
  } else {
    console.log("  config already up to date");
  }

  // CLI shim for the current machine; harmless if the repo moves (rerun install).
  const binDir = path.join(os.homedir(), ".local", "bin");
  const shimCmd = path.join(binDir, "hackforge.cmd");
  const binPath = path.join(SOURCE, "bin", "hackforge.mjs").replace(/\\/g, "/");
  if (!dryRun) {
    await mkdir(binDir, { recursive: true });
    await writeFile(shimCmd, `@echo off\r\nnode "${binPath}" %*\r\n`, "utf8");
  }
  console.log(`  ${dryRun ? "would install" : "installed"}: ${shimCmd}`);

  if (!dryRun) {
    await writeText(manifestFile, `${JSON.stringify({
      installed: [...new Set(installed)],
      configBackup,
      createdAt: previous.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      scope,
    }, null, 2)}\n`);
  }

  console.log(`\nInstalled ${new Set(installed).size} entries.`);
  console.log(`Restart is not required; OpenCode reloads config automatically.`);
  console.log(`\nTry it in any project:`);
  console.log(`  /hackforge Build a campus lost-and-found app with photo matching`);
  console.log(`\nThe CLI is at ${shimCmd}.`);
  const pathEntries = (process.env.PATH || "").split(path.delimiter);
  if (!pathEntries.includes(binDir)) {
    console.log(`\nAdd it to PATH for this user (PowerShell):`);
    console.log(`  [Environment]::SetEnvironmentVariable("Path", [Environment]::GetEnvironmentVariable("Path","User") + ";${binDir}", "User")`);
    console.log(`  # then open a new terminal`);
  }
  if (scope === "global" && !setDefault) {
    console.log(`\nDefault agent was left unchanged. Use /hackforge or select the "hackforge" agent in the TUI.`);
  }
  if (existsSync(backupDir)) console.log(`\nBackups: ${backupDir}`);
}

async function uninstall() {
  if (!existsSync(manifestFile)) {
    console.error(`No HACKFORGE install manifest at ${manifestFile}. Nothing to uninstall.`);
    process.exitCode = 1;
    return;
  }
  const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
  console.log(`\nUninstalling HACKFORGE from ${targetRoot}${dryRun ? " (dry run)" : ""}\n`);
  for (const rel of manifest.installed || []) {
    const file = path.join(targetRoot, rel);
    if (!existsSync(file)) continue;
    if (!dryRun) await rm(file, { recursive: true, force: true });
    console.log(`  ${dryRun ? "would remove" : "removed"}: ${rel}`);
  }
  if (restoreConfig && manifest.configBackup && existsSync(manifest.configBackup)) {
    if (!dryRun) await cp(manifest.configBackup, path.join(targetRoot, "opencode.jsonc"));
    console.log(`  ${dryRun ? "would restore" : "restored"}: opencode.jsonc`);
  } else {
    console.log("  config left as-is (use --restore-config to restore the pre-install backup)");
  }
  if (!dryRun) {
    const shim = path.join(os.homedir(), ".local", "bin", "hackforge.cmd");
    if (existsSync(shim)) await rm(shim, { force: true });
    await rm(manifestFile, { force: true });
  }
  console.log("\nUninstall complete.\n");
}
