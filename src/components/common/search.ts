/**
 * Builds a `validateSearch` function for a route whose URL state is a set of optional
 * string params (filters, tabs, search text, page).
 */
export function stringSearch<K extends string>(keys: readonly K[]) {
  return (search: Record<string, unknown>): { [P in K]?: string | undefined } => {
    const result: { [P in K]?: string | undefined } = {};
    for (const key of keys) {
      const value = search[key];
      if (typeof value === "string" && value.length > 0) result[key] = value;
      else if (typeof value === "number") result[key] = String(value);
    }
    return result;
  };
}

export function pageFrom(value: string | undefined): number {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : 1;
}
