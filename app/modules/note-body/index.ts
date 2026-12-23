import { describeDraft, type NoteDraft } from "./lib/draft";
import { checkNoteBody as check, type NoteBodyCheck } from "./lib/rule";

export { MAX_NOTE_LENGTH } from "./lib/rule";
export type { NoteBodyCheck, NoteBodyProblem } from "./lib/rule";
export type {
  NoteDraft,
  NoteDraftLimit,
  NoteDraftStatus,
  NoteSaveBlocker,
} from "./lib/draft";

/**
 * Whether a Note body can be saved, and the trimmed body to save. The Note
 * editor, the save-note action and `saveNote` all ask this.
 */
export function checkNoteBody(body: string): NoteBodyCheck {
  return check(body);
}

/**
 * What the Note editor shows about the text in the box: how long it is
 * against the limit, whether it differs from the saved Note, and what, if
 * anything, stops Save.
 */
export function describeNoteDraft(
  draft: string,
  savedBody: string | null
): NoteDraft {
  return describeDraft(draft, savedBody);
}
