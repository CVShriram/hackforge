/**
 * File-scope leases. Two agents may work in parallel only when their declared
 * write scopes do not intersect. Scopes are forward-slash paths relative to the
 * project root. A trailing slash means "everything below this directory".
 */
export function normalizeScope(scope) {
  const raw = String(scope).trim();
  const isDirectory = /[\\/]$/.test(raw) || /\/\*\*$/.test(raw);
  let value = raw.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+/g, "/");
  value = value.replace(/\/$/, "");
  return isDirectory && !value.endsWith("/**") ? `${value}/` : value;
}

export function scopesOverlap(a, b) {
  const left = normalizeScope(a);
  const right = normalizeScope(b);

  if (left === right) return true;

  const leftDir = left.endsWith("/") || left.endsWith("/**");
  const rightDir = right.endsWith("/") || right.endsWith("/**");

  const leftBase = left.replace(/\*\*?$/, "").replace(/\/$/, "");
  const rightBase = right.replace(/\*\*?$/, "").replace(/\/$/, "");

  if (!leftBase || !rightBase) return true;

  if (leftDir && (rightBase === leftBase || rightBase.startsWith(`${leftBase}/`))) {
    return true;
  }
  if (rightDir && (leftBase === rightBase || leftBase.startsWith(`${rightBase}/`))) {
    return true;
  }
  return false;
}

export function scopeSetsOverlap(left, right) {
  for (const a of left) {
    for (const b of right) {
      if (scopesOverlap(a, b)) return { a, b };
    }
  }
  return null;
}
