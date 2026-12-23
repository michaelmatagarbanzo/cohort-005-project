import { describe, it, expect } from "vitest";
import { checkNoteBody, MAX_NOTE_LENGTH } from "../index";

describe("checkNoteBody", () => {
  it("accepts a body and trims it", () => {
    expect(checkNoteBody("  Generics are parameters\n")).toEqual({
      ok: true,
      body: "Generics are parameters",
    });
  });

  it("refuses an empty body", () => {
    expect(checkNoteBody("")).toEqual({
      ok: false,
      problem: "empty",
      error: "Write something before saving your note.",
    });
  });

  it("refuses a body that is only whitespace", () => {
    expect(checkNoteBody("  \n\t ")).toMatchObject({
      ok: false,
      problem: "empty",
    });
  });

  it("accepts a body exactly at the limit", () => {
    expect(checkNoteBody("a".repeat(MAX_NOTE_LENGTH))).toMatchObject({
      ok: true,
    });
  });

  it("measures the limit after trimming", () => {
    expect(checkNoteBody(` ${"a".repeat(MAX_NOTE_LENGTH)} `)).toMatchObject({
      ok: true,
    });
  });

  it("refuses a body one character over the limit", () => {
    expect(checkNoteBody("a".repeat(MAX_NOTE_LENGTH + 1))).toEqual({
      ok: false,
      problem: "too-long",
      error: "Your note is over 2,000 characters, so it was not saved.",
    });
  });

  it("caps a Note at 2000 characters", () => {
    expect(MAX_NOTE_LENGTH).toBe(2000);
  });
});
