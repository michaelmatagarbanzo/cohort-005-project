import { MAX_NOTE_LENGTH } from "~/lib/notes";

export type NoteDraftStatus = "empty" | "unsaved" | "saved";

export type NoteDraft = {
  length: number;
  maxLength: number;
  remaining: number;
  isOverLimit: boolean;
  isNearLimit: boolean;
  status: NoteDraftStatus;
  canSave: boolean;
};

// The counter turns to a warning in the last tenth, before the Student hits
// the wall rather than after.
const NEAR_LIMIT_FRACTION = 0.1;

export function describe(draft: string, savedBody: string | null): NoteDraft {
  // The server trims before it checks the length and saves, so the counter
  // and the unsaved check measure the same text the server will.
  const text = draft.trim();
  const saved = savedBody ?? "";
  const remaining = MAX_NOTE_LENGTH - text.length;
  const isOverLimit = remaining < 0;
  const isDirty = text !== saved;

  let status: NoteDraftStatus = "saved";
  if (isDirty) status = "unsaved";
  else if (saved.length === 0) status = "empty";

  return {
    length: text.length,
    maxLength: MAX_NOTE_LENGTH,
    remaining,
    isOverLimit,
    isNearLimit: remaining <= MAX_NOTE_LENGTH * NEAR_LIMIT_FRACTION,
    status,
    canSave: isDirty && text.length > 0 && !isOverLimit,
  };
}
