import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import { addLesson, addModule } from "~/test/course-fixtures";
import * as schema from "~/db/schema";
import { UserRole } from "~/db/schema";
import { createComment, deleteComment } from "~/lib/comments.server";
import { fakeNotifications } from "~/lib/notifications.fake.server";
import { createLessonDiscussion } from "../index.server";

let db: TestDb;
let base: ReturnType<typeof seedBaseData>;
let lessonId: number;
let otherLessonId: number;
let discussion: ReturnType<typeof createLessonDiscussion>;
let minute = 0;

async function post(authorId: number, body: string, parentId?: number) {
  minute += 1;
  const result = await createComment(
    db,
    authorId,
    lessonId,
    parentId ?? null,
    body,
    new Date(Date.UTC(2026, 0, 1, 0, minute)),
    fakeNotifications()
  );
  if (!result.ok) throw new Error(result.error);
  return result.comment.id;
}

async function remove(commentId: number) {
  const result = await deleteComment(
    db,
    commentId,
    base.instructor.id,
    true,
    new Date(Date.UTC(2026, 0, 2)),
    fakeNotifications()
  );
  if (!result.ok) throw new Error(result.error);
}

beforeEach(() => {
  db = createTestDb();
  base = seedBaseData(db);
  const mod = addModule(db, {
    courseId: base.course.id,
    title: "Basics",
    position: 1,
  });
  lessonId = addLesson(db, {
    moduleId: mod.id,
    title: "Types",
    position: 1,
  }).id;
  otherLessonId = addLesson(db, {
    moduleId: mod.id,
    title: "Generics",
    position: 2,
  }).id;
  discussion = createLessonDiscussion(db);
  minute = 0;
});

describe("thread", () => {
  it("is empty for a lesson nobody has asked about", async () => {
    expect(await discussion.thread(lessonId)).toEqual([]);
  });

  it("nests replies under their question, oldest first", async () => {
    const first = await post(base.user.id, "First question");
    const second = await post(base.user.id, "Second question");
    const reply = await post(base.instructor.id, "An answer", first);

    const thread = await discussion.thread(lessonId);

    expect(thread.map((c) => c.id)).toEqual([first, second]);
    expect(thread[0].replies.map((c) => c.id)).toEqual([reply]);
    expect(thread[1].replies).toEqual([]);
  });

  it("renders each body to HTML and keeps the Markdown for editing", async () => {
    await post(base.user.id, "Is `any` ever **fine**?");
    const [comment] = await discussion.thread(lessonId);
    expect(comment.body).toBe("Is `any` ever **fine**?");
    expect(comment.bodyHtml).toContain("<strong>fine</strong>");
  });

  it("escapes HTML a Student writes instead of passing it through", async () => {
    await post(base.user.id, "<script>alert(1)</script> hello");
    const [comment] = await discussion.thread(lessonId);
    expect(comment.bodyHtml).not.toContain("<script>");
    expect(comment.bodyHtml).toContain("&lt;script&gt;");
  });

  it("marks the course's Instructor and a Platform Admin", async () => {
    const admin = db
      .insert(schema.users)
      .values({
        name: "Ada Admin",
        email: "ada@example.com",
        role: UserRole.Admin,
      })
      .returning()
      .get();
    await post(base.user.id, "From a Student");
    await post(base.instructor.id, "From the Instructor");
    await post(admin.id, "From an Admin");

    const authors = (await discussion.thread(lessonId)).map((c) => c.author);

    expect(authors).toEqual([
      {
        id: base.user.id,
        name: base.user.name,
        avatarUrl: null,
        isInstructor: false,
        isPlatformAdmin: false,
      },
      {
        id: base.instructor.id,
        name: base.instructor.name,
        avatarUrl: null,
        isInstructor: true,
        isPlatformAdmin: false,
      },
      {
        id: admin.id,
        name: "Ada Admin",
        avatarUrl: null,
        isInstructor: false,
        isPlatformAdmin: true,
      },
    ]);
  });

  it("keeps a deleted question with replies, but blanks it", async () => {
    const question = await post(base.user.id, "Deleted later");
    await post(base.instructor.id, "Still useful", question);
    await remove(question);

    const [comment] = await discussion.thread(lessonId);

    expect(comment).toMatchObject({
      id: question,
      deleted: true,
      body: "",
      bodyHtml: "",
      editedAt: null,
    });
    expect(comment.replies).toHaveLength(1);
  });

  it("drops a deleted question with no replies left, and deleted replies", async () => {
    const question = await post(base.user.id, "Deleted later");
    const reply = await post(base.instructor.id, "Also deleted", question);
    await remove(reply);
    await remove(question);

    expect(await discussion.thread(lessonId)).toEqual([]);
  });

  it("is empty for a lesson that does not exist", async () => {
    expect(await discussion.thread(9999)).toEqual([]);
  });

  it("hides a deleted reply under a live question", async () => {
    const question = await post(base.user.id, "Still here");
    const reply = await post(base.instructor.id, "Deleted", question);
    await remove(reply);

    const [comment] = await discussion.thread(lessonId);

    expect(comment).toMatchObject({ id: question, deleted: false });
    expect(comment.replies).toEqual([]);
  });

  it("shows only this lesson's comments", async () => {
    await post(base.user.id, "On this lesson");
    expect(await discussion.thread(otherLessonId)).toEqual([]);
  });
});

describe("hasComment", () => {
  it("finds a comment on this lesson only", async () => {
    const id = await post(base.user.id, "Here");
    expect(discussion.hasComment(lessonId, id)).toBe(true);
    expect(discussion.hasComment(otherLessonId, id)).toBe(false);
    expect(discussion.hasComment(lessonId, 9999)).toBe(false);
  });
});
