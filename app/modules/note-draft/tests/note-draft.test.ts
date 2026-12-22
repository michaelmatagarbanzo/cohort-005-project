import { describe, it, expect } from "vitest";
import { describeNoteDraft } from "../index";
import { MAX_NOTE_LENGTH } from "~/lib/notes";

describe("describeNoteDraft", () => {
  it("is empty when nothing is saved and nothing is written", () => {
    const draft = describeNoteDraft("", null);
    expect(draft.status).toBe("empty");
    expect(draft.canSave).toBe(false);
    expect(draft.length).toBe(0);
    expect(draft.remaining).toBe(MAX_NOTE_LENGTH);
    expect(draft.maxLength).toBe(MAX_NOTE_LENGTH);
  });

  it("treats whitespace alone as empty, as the server does", () => {
    const draft = describeNoteDraft("   \n ", null);
    expect(draft.status).toBe("empty");
    expect(draft.length).toBe(0);
    expect(draft.canSave).toBe(false);
  });

  it("is unsaved and saveable once the Student writes something new", () => {
    const draft = describeNoteDraft("Generics are like parameters", null);
    expect(draft.status).toBe("unsaved");
    expect(draft.canSave).toBe(true);
    expect(draft.length).toBe(28);
    expect(draft.remaining).toBe(MAX_NOTE_LENGTH - 28);
  });

  it("is saved when the box matches the saved Note", () => {
    const draft = describeNoteDraft("Read the handbook", "Read the handbook");
    expect(draft.status).toBe("saved");
    expect(draft.canSave).toBe(false);
  });

  it("ignores leading and trailing whitespace when comparing to the saved Note", () => {
    const draft = describeNoteDraft(
      "  Read the handbook\n",
      "Read the handbook"
    );
    expect(draft.status).toBe("saved");
    expect(draft.length).toBe(17);
  });

  it("is unsaved when the Student edits the saved Note", () => {
    const draft = describeNoteDraft(
      "Read the handbook twice",
      "Read the handbook"
    );
    expect(draft.status).toBe("unsaved");
    expect(draft.canSave).toBe(true);
  });

  it("is unsaved but not saveable when the Student clears a saved Note", () => {
    const draft = describeNoteDraft("", "Read the handbook");
    expect(draft.status).toBe("unsaved");
    expect(draft.canSave).toBe(false);
  });

  it("accepts a Note exactly at the limit", () => {
    const draft = describeNoteDraft("a".repeat(MAX_NOTE_LENGTH), null);
    expect(draft.remaining).toBe(0);
    expect(draft.isOverLimit).toBe(false);
    expect(draft.canSave).toBe(true);
  });

  it("refuses a Note one character over the limit", () => {
    const draft = describeNoteDraft("a".repeat(MAX_NOTE_LENGTH + 1), null);
    expect(draft.remaining).toBe(-1);
    expect(draft.isOverLimit).toBe(true);
    expect(draft.canSave).toBe(false);
  });

  it("warns in the last tenth of the limit, not before", () => {
    const tenth = MAX_NOTE_LENGTH / 10;
    expect(
      describeNoteDraft("a".repeat(MAX_NOTE_LENGTH - tenth - 1), null)
        .isNearLimit
    ).toBe(false);
    expect(
      describeNoteDraft("a".repeat(MAX_NOTE_LENGTH - tenth), null).isNearLimit
    ).toBe(true);
  });
});
