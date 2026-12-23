import { describe, it, expect } from "vitest";
import { describeNoteDraft, MAX_NOTE_LENGTH } from "../index";

describe("describeNoteDraft", () => {
  it("is empty when nothing is saved and nothing is written", () => {
    expect(describeNoteDraft("", null)).toEqual({
      length: 0,
      maxLength: MAX_NOTE_LENGTH,
      limit: "within",
      status: "empty",
      blocker: "empty",
    });
  });

  it("treats whitespace alone as empty, as the server does", () => {
    const draft = describeNoteDraft("   \n ", null);
    expect(draft.status).toBe("empty");
    expect(draft.length).toBe(0);
    expect(draft.blocker).toBe("empty");
  });

  it("is unsaved and saveable once the Student writes something new", () => {
    const draft = describeNoteDraft("Generics are like parameters", null);
    expect(draft.status).toBe("unsaved");
    expect(draft.blocker).toBeNull();
    expect(draft.length).toBe(28);
  });

  it("is saved and unchanged when the box matches the saved Note", () => {
    const draft = describeNoteDraft("Read the handbook", "Read the handbook");
    expect(draft.status).toBe("saved");
    expect(draft.blocker).toBe("unchanged");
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
    expect(draft.blocker).toBeNull();
  });

  it("is unsaved but blocked as empty when the Student clears a saved Note", () => {
    const draft = describeNoteDraft("", "Read the handbook");
    expect(draft.status).toBe("unsaved");
    expect(draft.blocker).toBe("empty");
  });

  it("accepts a Note exactly at the limit", () => {
    const draft = describeNoteDraft("a".repeat(MAX_NOTE_LENGTH), null);
    expect(draft.length).toBe(MAX_NOTE_LENGTH);
    expect(draft.limit).toBe("near");
    expect(draft.blocker).toBeNull();
  });

  it("refuses a Note one character over the limit", () => {
    const draft = describeNoteDraft("a".repeat(MAX_NOTE_LENGTH + 1), null);
    expect(draft.length).toBe(MAX_NOTE_LENGTH + 1);
    expect(draft.limit).toBe("over");
    expect(draft.blocker).toBe("too-long");
  });

  it("warns in the last tenth of the limit, not before", () => {
    const tenth = MAX_NOTE_LENGTH / 10;
    expect(
      describeNoteDraft("a".repeat(MAX_NOTE_LENGTH - tenth - 1), null).limit
    ).toBe("within");
    expect(
      describeNoteDraft("a".repeat(MAX_NOTE_LENGTH - tenth), null).limit
    ).toBe("near");
  });
});
