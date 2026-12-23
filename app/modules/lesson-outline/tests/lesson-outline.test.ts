import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import { addLesson, addModule } from "~/test/course-fixtures";
import * as schema from "~/db/schema";
import { markdown } from "~/lib/text";
import { createLessonOutline } from "../index.server";

let db: TestDb;
let base: ReturnType<typeof seedBaseData>;
let outline: ReturnType<typeof createLessonOutline>;
let ids: Record<string, number>;

beforeEach(() => {
  db = createTestDb();
  base = seedBaseData(db);
  const courseId = base.course.id;
  const second = addModule(db, { courseId, title: "Second", position: 2 });
  const first = addModule(db, { courseId, title: "First", position: 1 });
  const b = addLesson(db, { moduleId: first.id, title: "B", position: 2 });
  const a = addLesson(db, {
    moduleId: first.id,
    title: "A",
    position: 1,
    content: markdown("# A"),
  });
  const c = addLesson(db, { moduleId: second.id, title: "C", position: 1 });
  const other = db
    .insert(schema.courses)
    .values({ ...base.course, id: undefined, slug: "other", title: "Other" })
    .returning()
    .get();
  const otherModule = addModule(db, {
    courseId: other.id,
    title: "Elsewhere",
    position: 1,
  });
  const elsewhere = addLesson(db, {
    moduleId: otherModule.id,
    title: "Elsewhere",
    position: 1,
  });
  ids = {
    first: first.id,
    second: second.id,
    a: a.id,
    b: b.id,
    c: c.id,
    elsewhere: elsewhere.id,
  };
  outline = createLessonOutline(db);
});

describe("find", () => {
  it("is null for an unknown course", () => {
    expect(outline.find(9999, ids.a)).toBeNull();
  });

  it("is null for a lesson in another course", () => {
    expect(outline.find(base.course.id, ids.elsewhere)).toBeNull();
  });

  it("names the course, its Instructor, and the lesson's module", () => {
    expect(outline.find(base.course.id, ids.b)).toMatchObject({
      course: {
        id: base.course.id,
        title: "Test Course",
        slug: "test-course",
      },
      instructorName: "Test Instructor",
      module: { id: ids.first, title: "First" },
    });
  });

  it("returns the whole lesson", () => {
    expect(outline.find(base.course.id, ids.a)?.lesson).toMatchObject({
      id: ids.a,
      title: "A",
      moduleId: ids.first,
      content: "# A",
    });
    expect(outline.find(base.course.id, ids.b)?.lesson).toMatchObject({
      id: ids.b,
      title: "B",
    });
  });

  it("is null for a course with no modules", () => {
    const empty = db
      .insert(schema.courses)
      .values({ ...base.course, id: undefined, slug: "empty", title: "Empty" })
      .returning()
      .get();
    expect(outline.find(empty.id, ids.a)).toBeNull();
  });

  it("lists modules and lessons in position order", () => {
    expect(outline.find(base.course.id, ids.a)?.curriculum).toEqual([
      {
        id: ids.first,
        title: "First",
        lessons: [
          { id: ids.a, title: "A" },
          { id: ids.b, title: "B" },
        ],
      },
      { id: ids.second, title: "Second", lessons: [{ id: ids.c, title: "C" }] },
    ]);
  });

  it("links the neighbouring lessons across modules", () => {
    expect(outline.find(base.course.id, ids.b)).toMatchObject({
      prevLesson: {
        id: ids.a,
        title: "A",
        moduleId: ids.first,
        moduleTitle: "First",
      },
      nextLesson: {
        id: ids.c,
        title: "C",
        moduleId: ids.second,
        moduleTitle: "Second",
      },
    });
  });

  it("has no previous lesson at the start or next lesson at the end", () => {
    expect(outline.find(base.course.id, ids.a)?.prevLesson).toBeNull();
    expect(outline.find(base.course.id, ids.c)?.nextLesson).toBeNull();
  });
});
