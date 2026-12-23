import { plainText, type PlainText } from "~/lib/text";

export const MAX_NOTE_LENGTH = 2000;

export type NoteBodyProblem = "empty" | "too-long";

export type NoteBodyCheck =
  | { ok: true; body: PlainText }
  | { ok: false; problem: NoteBodyProblem; error: string };

const ERRORS: Record<NoteBodyProblem, string> = {
  empty: "Write something before saving your note.",
  "too-long": `Your note is over ${MAX_NOTE_LENGTH.toLocaleString("en")} characters, so it was not saved.`,
};

export function normalizeNoteBody(body: string): PlainText {
  return plainText(body.trim());
}

export function noteBodyProblem(normalized: string): NoteBodyProblem | null {
  if (normalized.length === 0) return "empty";
  if (normalized.length > MAX_NOTE_LENGTH) return "too-long";
  return null;
}

export function checkNoteBody(body: string): NoteBodyCheck {
  const normalized = normalizeNoteBody(body);
  const problem = noteBodyProblem(normalized);
  if (problem) return { ok: false, problem, error: ERRORS[problem] };
  return { ok: true, body: normalized };
}
