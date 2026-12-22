import { describeDraft, type NoteDraft } from "./lib/describe";

export type { NoteDraft, NoteDraftStatus } from "./lib/describe";

/**
 * What the Note editor shows about the text in the box: how long it is
 * against the limit, whether it differs from the saved Note, and whether
 * Save would be accepted.
 */
export function describeNoteDraft(
  draft: string,
  savedBody: string | null
): NoteDraft {
  return describeDraft(draft, savedBody);
}
