const eligibleLegalPaths = [
  "/legal/aviso-legal", "/legal/privacidad", "/legal/cookies", "/legal/terminos",
] as const;

// Approval to display the operator's details does not imply approval for search indexing.
export function approvedLegalPaths(production: boolean, ownerPublished: boolean, approved?: string) {
  if (!production || !ownerPublished || !approved) return [];
  const selected = new Set(approved.split(",").map(path => path.trim()));
  return eligibleLegalPaths.filter(path => selected.has(path));
}
