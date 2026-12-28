export type DraftEntry = [string, string, number];

// Old drafts were arrays of tuples. Validate each tuple without trusting JSON shape.
export function readDraft(raw: string): DraftEntry[] | null {
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value) || value.length > 2000) return null;
    const seen = new Set<string>();
    return value.filter((entry): entry is DraftEntry => {
      if (!Array.isArray(entry) || entry.length !== 3) return false;
      const [name, text, position] = entry;
      if (typeof name !== "string" || !name || typeof text !== "string"
        || !Number.isSafeInteger(position) || position < 0 || position > 999) return false;
      const key = JSON.stringify([name, position]);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  } catch {
    return null;
  }
}
