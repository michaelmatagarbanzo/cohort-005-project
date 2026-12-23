import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { and, desc, eq, max } from "drizzle-orm";
import * as schema from "~/db/schema";
import {
  LessonProgressStatus,
  lessonProgress,
  lessons,
  modules,
  videoWatchEvents,
} from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

export type VisitedLesson = {
  id: number;
  courseId: number;
  videoUrl: string | null;
  durationMinutes: number | null;
};

export type LessonVisit = {
  lessonStatus: LessonProgressStatus | null;
  lessonProgressMap: Record<number, LessonProgressStatus>;
  lastWatchPosition: number;
  watchProgress: number;
};

const NO_VISIT: LessonVisit = {
  lessonStatus: null,
  lessonProgressMap: {},
  lastWatchPosition: 0,
  watchProgress: 0,
};

function progressRow(db: Db, studentId: number, lessonId: number) {
  return db
    .select()
    .from(lessonProgress)
    .where(
      and(
        eq(lessonProgress.userId, studentId),
        eq(lessonProgress.lessonId, lessonId)
      )
    )
    .get();
}

function markInProgress(db: Db, studentId: number, lessonId: number) {
  const existing = progressRow(db, studentId, lessonId);
  if (existing?.status === LessonProgressStatus.Completed) return existing;
  if (existing) {
    return db
      .update(lessonProgress)
      .set({ status: LessonProgressStatus.InProgress })
      .where(eq(lessonProgress.id, existing.id))
      .returning()
      .get();
  }
  return db
    .insert(lessonProgress)
    .values({
      userId: studentId,
      lessonId,
      status: LessonProgressStatus.InProgress,
    })
    .returning()
    .get();
}

function courseProgressMap(db: Db, studentId: number, courseId: number) {
  const records = db
    .select({
      lessonId: lessonProgress.lessonId,
      status: lessonProgress.status,
    })
    .from(lessonProgress)
    .innerJoin(lessons, eq(lessons.id, lessonProgress.lessonId))
    .innerJoin(modules, eq(modules.id, lessons.moduleId))
    .where(
      and(eq(lessonProgress.userId, studentId), eq(modules.courseId, courseId))
    )
    .all();
  return Object.fromEntries(records.map((r) => [r.lessonId, r.status]));
}

function watchEventsOf(studentId: number, lessonId: number) {
  return and(
    eq(videoWatchEvents.userId, studentId),
    eq(videoWatchEvents.lessonId, lessonId)
  );
}

function watchState(db: Db, studentId: number, lesson: VisitedLesson) {
  const latest = db
    .select({ position: videoWatchEvents.positionSeconds })
    .from(videoWatchEvents)
    .where(watchEventsOf(studentId, lesson.id))
    .orderBy(desc(videoWatchEvents.createdAt))
    .limit(1)
    .get();
  const durationSeconds = (lesson.durationMinutes ?? 0) * 60;
  let watchProgress = 0;
  if (durationSeconds > 0) {
    const furthest = db
      .select({ position: max(videoWatchEvents.positionSeconds) })
      .from(videoWatchEvents)
      .where(watchEventsOf(studentId, lesson.id))
      .get();
    const percent = ((furthest?.position ?? 0) / durationSeconds) * 100;
    watchProgress = Math.min(Math.round(percent), 100);
  }
  return { lastWatchPosition: latest?.position ?? 0, watchProgress };
}

export function visitLesson(
  db: Db,
  studentId: number | null,
  lesson: VisitedLesson
): LessonVisit {
  if (studentId === null) return NO_VISIT;
  const row = markInProgress(db, studentId, lesson.id);
  return {
    lessonStatus: row.status,
    lessonProgressMap: courseProgressMap(db, studentId, lesson.courseId),
    ...(lesson.videoUrl
      ? watchState(db, studentId, lesson)
      : { lastWatchPosition: 0, watchProgress: 0 }),
  };
}

export function completeLesson(
  db: Db,
  { studentId, lessonId }: { studentId: number; lessonId: number },
  now: Date
) {
  const completed = {
    status: LessonProgressStatus.Completed,
    completedAt: now.toISOString(),
  };
  const existing = progressRow(db, studentId, lessonId);
  if (existing) {
    db.update(lessonProgress)
      .set(completed)
      .where(eq(lessonProgress.id, existing.id))
      .run();
    return;
  }
  db.insert(lessonProgress)
    .values({ userId: studentId, lessonId, ...completed })
    .run();
}

export type WatchEvent = {
  studentId: number;
  lessonId: number;
  eventType: string;
  positionSeconds: number;
};

export function recordWatchEvent(db: Db, event: WatchEvent, now: Date) {
  db.insert(videoWatchEvents)
    .values({
      userId: event.studentId,
      lessonId: event.lessonId,
      eventType: event.eventType,
      positionSeconds: event.positionSeconds,
      createdAt: now.toISOString(),
    })
    .run();
}
