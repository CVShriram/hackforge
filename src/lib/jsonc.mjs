/**
 * Minimal JSONC reader. OpenCode configuration is JSONC, so `JSON.parse` alone
 * is not enough. This scanner removes comments without touching string values
 * (important for URLs such as https://opencode.ai/config.json).
 */
export function stripJsonComments(input) {
  let out = "";
  let inString = false;
  let escaped = false;
  let inLine = false;
  let inBlock = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    const next = input[i + 1];

    if (inLine) {
      if (ch === "\n" || ch === "\r") {
        inLine = false;
        out += ch;
      }
      continue;
    }

    if (inBlock) {
      if (ch === "*" && next === "/") {
        inBlock = false;
        i += 1;
      } else if (ch === "\n" || ch === "\r") {
        out += ch;
      }
      continue;
    }

    if (inString) {
      out += ch;
      if (escaped) {
        escaped = false;
      } else if (ch === "\\") {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
      out += ch;
      continue;
    }

    if (ch === "/" && next === "/") {
      inLine = true;
      i += 1;
      continue;
    }

    if (ch === "/" && next === "*") {
      inBlock = true;
      i += 1;
      continue;
    }

    out += ch;
  }

  return out;
}

export function parseJsonc(text, file = "<jsonc>") {
  try {
    return JSON.parse(stripJsonComments(text));
  } catch (error) {
    throw new Error(`Invalid JSONC in ${file}: ${error.message}`);
  }
}
