export function pick(source: any, keys: readonly string[]): Record<string, any> {
  const out: Record<string, any> = {};
  if (!source || typeof source !== "object") return out;
  for (const key of keys) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
}
