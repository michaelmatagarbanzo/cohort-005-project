import {
  MAX_NOTE_LENGTH,
  noteBodyProblem,
  normalizeNoteBody,
  type NoteBodyProblem,
} from "./rule";

export type NoteDraftStatus = "empty" | "unsaved" | "saved";

export type NoteDraftLimit = "within" | "near" | "over";

export type NoteSaveBlocker = NoteBodyProblem | "unchanged";

export type NoteDraft = {
  length: number;
  maxLength: number;
  limit: NoteDraftLimit;
  status: NoteDraftStatus;
  blocker: NoteSaveBlocker | null;
};

const NEAR_LIMIT_FRACTION = 0.1;

function limitFor(length: number): NoteDraftLimit {
  if (length > MAX_NOTE_LENGTH) return "over";
  if (length >= MAX_NOTE_LENGTH * (1 - NEAR_LIMIT_FRACTION)) return "near";
  return "within";
}

export function describeDraft(
  draft: string,
  savedBody: string | null
): NoteDraft {
  const text = normalizeNoteBody(draft);
  const saved = savedBody ?? "";
  const isDirty = text !== saved;

  let status: NoteDraftStatus = "saved";
  if (isDirty) status = "unsaved";
  else if (saved.length === 0) status = "empty";

  const problem = noteBodyProblem(text);
  let blocker: NoteSaveBlocker | null = problem;
  if (!problem && !isDirty) blocker = "unchanged";

  return {
    length: text.length,
    maxLength: MAX_NOTE_LENGTH,
    limit: limitFor(text.length),
    status,
    blocker,
  };
}
