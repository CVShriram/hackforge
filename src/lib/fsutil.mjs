import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

export async function ensureDir(dir) {
  await mkdir(dir, { recursive: true });
  return dir;
}

export async function readText(file) {
  return readFile(file, "utf8");
}

export async function readJson(file) {
  return JSON.parse(await readFile(file, "utf8"));
}

/** Write JSON atomically so a crashed run never leaves a truncated state file. */
export async function writeJsonAtomic(file, value) {
  await ensureDir(path.dirname(file));
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await writeFile(tmp, `${JSON.stringify(value, null, 2)}\n`, "utf8");
  await rename(tmp, file);
}

export async function writeText(file, value) {
  await ensureDir(path.dirname(file));
  await writeFile(file, value, "utf8");
}

export function exists(file) {
  return existsSync(file);
}

export function slugify(value) {
  return String(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "project";
}

export function timestamp() {
  return new Date().toISOString();
}

export function rel(root, file) {
  return path.relative(root, file).split(path.sep).join("/");
}
