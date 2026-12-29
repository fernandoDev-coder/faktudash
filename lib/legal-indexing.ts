import { approvedOwner } from "./analytics-config";
import { approvedLegalPaths } from "./indexing";

export function indexableLegalPaths() {
  return approvedLegalPaths(process.env.VERCEL_ENV === "production", !!approvedOwner(), process.env.LEGAL_INDEXABLE_PATHS);
}

export function legalRobots(path: string) {
  return { index: indexableLegalPaths().some(route => route === path), follow: true };
}
