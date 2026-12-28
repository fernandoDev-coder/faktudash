export function csvCell(value: string | number) {
  const text = String(value ?? "");
  // Keep the existing text-prefix convention, including control/Unicode prefixes.
  // CSV consumers vary; saving and reopening a file can change spreadsheet handling.
  const formula = /^[\t\r\n]/.test(text) || /^\s*[=+\-@＝＋－＠]/u.test(text);
  const safe = formula ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}
