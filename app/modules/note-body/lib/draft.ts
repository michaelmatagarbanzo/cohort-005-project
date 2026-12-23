import { MAX_NOTE_LENGTH, noteBodyProblem, normalizeNoteBody } from "./rule";

export type NoteDraftStatus = "empty" | "unsaved" | "saved";

export type NoteDraft = {
  length: number;
  maxLength: number;
  isOverLimit: boolean;
  isNearLimit: boolean;
  status: NoteDraftStatus;
  canSave: boolean;
};

const NEAR_LIMIT_FRACTION = 0.1;

export function describeDraft(
  draft: string,
  savedBody: string | null
): NoteDraft {
  const text = normalizeNoteBody(draft);
  const saved = savedBody ?? "";
  const remaining = MAX_NOTE_LENGTH - text.length;
  const problem = noteBodyProblem(text);
  const isDirty = text !== saved;

  let status: NoteDraftStatus = "saved";
  if (isDirty) status = "unsaved";
  else if (saved.length === 0) status = "empty";

  return {
    length: text.length,
    maxLength: MAX_NOTE_LENGTH,
    isOverLimit: problem === "too-long",
    isNearLimit: remaining <= MAX_NOTE_LENGTH * NEAR_LIMIT_FRACTION,
    status,
    canSave: isDirty && problem === null,
  };
}
