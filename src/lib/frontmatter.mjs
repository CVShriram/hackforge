/**
 * Small YAML frontmatter reader for Markdown agents, commands and skills.
 * It intentionally supports the flat subset used by HACKFORGE metadata:
 * scalars, booleans, numbers, quoted strings and scalar lists.
 * Permissions live in opencode.jsonc, not in Markdown frontmatter.
 */
export function parseFrontmatter(text, file = "<markdown>") {
  if (!text.startsWith("---")) {
    return { data: {}, body: text, file };
  }

  const end = text.indexOf("\n---", 3);
  if (end === -1) {
    throw new Error(`Unterminated frontmatter in ${file}`);
  }

  const raw = text.slice(3, end).replace(/^\r?\n/, "");
  const body = text.slice(end + 4).replace(/^\r?\n/, "");
  const data = {};
  let pendingKey = null;

  for (const originalLine of raw.split(/\r?\n/)) {
    const line = originalLine.replace(/\s+$/, "");
    if (!line.trim() || line.trim().startsWith("#")) continue;

    const listMatch = line.match(/^\s+-\s+(.*)$/);
    if (listMatch) {
      if (!pendingKey) {
        throw new Error(`List value without a key in ${file}: ${line}`);
      }
      if (!Array.isArray(data[pendingKey])) data[pendingKey] = [];
      data[pendingKey].push(coerce(listMatch[1]));
      continue;
    }

    const match = line.match(/^([A-Za-z0-9_./-]+):\s*(.*)$/);
    if (!match) {
      throw new Error(`Unsupported frontmatter line in ${file}: ${line}`);
    }

    const [, key, rawValue] = match;
    if (rawValue === "") {
      data[key] = [];
      pendingKey = key;
    } else {
      data[key] = coerce(rawValue);
      pendingKey = null;
    }
  }

  return { data, body, file };
}

function coerce(value) {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1);
  }
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (/^-?\d+$/.test(trimmed)) return Number(trimmed);
  return trimmed;
}
