/** Builds "?a=1&b=2" and leaves empty values out. */
export function query(params: Record<string, string | number | string[] | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : [value]) if (v !== undefined && v !== null && v !== "") search.append(key, String(v));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}
