import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { and, asc, eq } from "drizzle-orm";
import * as schema from "~/db/schema";
import {
  comments,
  courses,
  lessons,
  modules,
  users,
  UserRole,
} from "~/db/schema";
import { renderComment } from "~/lib/comment-markdown.server";
import { markdown, type Markdown } from "~/lib/text";
import type { CommentAuthor, RenderedComment } from "./types";

export type Db = BetterSQLite3Database<typeof schema>;

type ThreadComment = Omit<RenderedComment, "body" | "bodyHtml" | "replies"> & {
  body: Markdown;
  replies: ThreadComment[];
};

function instructorOf(db: Db, lessonId: number) {
  return db
    .select({ instructorId: courses.instructorId })
    .from(lessons)
    .innerJoin(modules, eq(lessons.moduleId, modules.id))
    .innerJoin(courses, eq(modules.courseId, courses.id))
    .where(eq(lessons.id, lessonId))
    .get()?.instructorId;
}

function commentRows(db: Db, lessonId: number) {
  return db
    .select({
      id: comments.id,
      body: comments.body,
      parentId: comments.parentId,
      createdAt: comments.createdAt,
      editedAt: comments.editedAt,
      deletedAt: comments.deletedAt,
      authorId: users.id,
      authorName: users.name,
      authorAvatarUrl: users.avatarUrl,
      authorRole: users.role,
    })
    .from(comments)
    .innerJoin(users, eq(comments.userId, users.id))
    .where(eq(comments.lessonId, lessonId))
    .orderBy(asc(comments.createdAt), asc(comments.id))
    .all();
}

type CommentRow = ReturnType<typeof commentRows>[number];

function toThreadComment(row: CommentRow, instructorId: number): ThreadComment {
  const deleted = row.deletedAt !== null;
  const author: CommentAuthor = {
    id: row.authorId,
    name: row.authorName,
    avatarUrl: row.authorAvatarUrl,
    isInstructor: row.authorId === instructorId,
    isPlatformAdmin: row.authorRole === UserRole.Admin,
  };
  return {
    id: row.id,
    body: deleted ? markdown("") : row.body,
    createdAt: row.createdAt,
    editedAt: deleted ? null : row.editedAt,
    deleted,
    author,
    replies: [],
  };
}

function buildThread(db: Db, lessonId: number): ThreadComment[] {
  const instructorId = instructorOf(db, lessonId);
  if (instructorId === undefined) return [];
  const rows = commentRows(db, lessonId);

  const questions = rows
    .filter((row) => row.parentId === null)
    .map((row) => toThreadComment(row, instructorId));
  const byId = new Map(questions.map((q) => [q.id, q]));

  for (const row of rows) {
    if (row.parentId === null || row.deletedAt !== null) continue;
    byId.get(row.parentId)?.replies.push(toThreadComment(row, instructorId));
  }

  return questions.filter((q) => !q.deleted || q.replies.length > 0);
}

function render(nodes: ThreadComment[]): Promise<RenderedComment[]> {
  return Promise.all(
    nodes.map(async (node) => ({
      ...node,
      bodyHtml: node.deleted ? "" : await renderComment(node.body),
      replies: await render(node.replies),
    }))
  );
}

export function lessonThread(
  db: Db,
  lessonId: number
): Promise<RenderedComment[]> {
  return render(buildThread(db, lessonId));
}

export function lessonHasComment(
  db: Db,
  lessonId: number,
  commentId: number
): boolean {
  const found = db
    .select({ id: comments.id })
    .from(comments)
    .where(and(eq(comments.id, commentId), eq(comments.lessonId, lessonId)))
    .get();
  return found !== undefined;
}
