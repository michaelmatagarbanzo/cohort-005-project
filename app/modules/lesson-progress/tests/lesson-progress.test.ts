import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import { addLesson, addModule } from "~/test/course-fixtures";
import * as schema from "~/db/schema";
import { LessonProgressStatus, UserRole } from "~/db/schema";
import { createLessonProgress, type VisitedLesson } from "../index.server";

const NOW = new Date("2026-03-01T10:00:00.000Z");

let db: TestDb;
let base: ReturnType<typeof seedBaseData>;
let studentId: number;
let courseId: number;
let video: VisitedLesson;
let reading: VisitedLesson;
let otherCourseLessonId: number;
let progress: ReturnType<typeof createLessonProgress>;

function watched(lessonId: number, positionSeconds: number, at: string) {
  progress.recordWatch(
    { studentId, lessonId, eventType: "progress", positionSeconds },
    new Date(at)
  );
}

function rows() {
  return db
    .select({
      lessonId: schema.lessonProgress.lessonId,
      status: schema.lessonProgress.status,
      completedAt: schema.lessonProgress.completedAt,
    })
    .from(schema.lessonProgress)
    .all();
}

beforeEach(() => {
  db = createTestDb();
  base = seedBaseData(db);
  studentId = base.user.id;
  courseId = base.course.id;
  const mod = addModule(db, { courseId, title: "Basics", position: 1 });
  const v = addLesson(db, {
    moduleId: mod.id,
    title: "Video",
    position: 1,
    videoUrl: "https://youtu.be/x",
    durationMinutes: 10,
  });
  video = {
    id: v.id,
    courseId,
    videoUrl: "https://youtu.be/x",
    durationMinutes: 10,
  };
  reading = {
    id: addLesson(db, { moduleId: mod.id, title: "Reading", position: 2 }).id,
    courseId,
    videoUrl: null,
    durationMinutes: null,
  };
  const otherCourse = db
    .insert(schema.courses)
    .values({ ...base.course, id: undefined, slug: "other", title: "Other" })
    .returning()
    .get();
  const otherModule = addModule(db, {
    courseId: otherCourse.id,
    title: "Elsewhere",
    position: 1,
  });
  otherCourseLessonId = addLesson(db, {
    moduleId: otherModule.id,
    title: "Elsewhere",
    position: 1,
  }).id;
  progress = createLessonProgress(db);
});

describe("visit", () => {
  it("records nothing and reports nothing for no Student", () => {
    expect(progress.visit(null, video)).toEqual({
      lessonStatus: null,
      lessonProgressMap: {},
      lastWatchPosition: 0,
      watchProgress: 0,
    });
    expect(rows()).toEqual([]);
  });

  it("marks a first visit in progress", () => {
    expect(progress.visit(studentId, reading)).toEqual({
      lessonStatus: LessonProgressStatus.InProgress,
      lessonProgressMap: { [reading.id]: LessonProgressStatus.InProgress },
      lastWatchPosition: 0,
      watchProgress: 0,
    });
    expect(rows()).toEqual([
      {
        lessonId: reading.id,
        status: LessonProgressStatus.InProgress,
        completedAt: null,
      },
    ]);
  });

  it("does not add a second row on a second visit", () => {
    progress.visit(studentId, reading);
    progress.visit(studentId, reading);
    expect(rows()).toHaveLength(1);
  });

  it("keeps a completed lesson completed", () => {
    progress.markComplete(studentId, reading.id, NOW);
    expect(progress.visit(studentId, reading).lessonStatus).toBe(
      LessonProgressStatus.Completed
    );
  });

  it("maps every lesson in the course the Student has started, and no other", () => {
    progress.markComplete(studentId, video.id, NOW);
    progress.markComplete(studentId, otherCourseLessonId, NOW);
    expect(progress.visit(studentId, reading).lessonProgressMap).toEqual({
      [video.id]: LessonProgressStatus.Completed,
      [reading.id]: LessonProgressStatus.InProgress,
    });
  });

  it("resumes the video from the latest position, and reports the furthest", () => {
    watched(video.id, 240, "2026-03-01T09:00:00.000Z");
    watched(video.id, 120, "2026-03-01T09:30:00.000Z");
    expect(progress.visit(studentId, video)).toMatchObject({
      lastWatchPosition: 120,
      watchProgress: 40,
    });
  });

  it("starts a video nobody has watched at zero", () => {
    expect(progress.visit(studentId, video)).toMatchObject({
      lastWatchPosition: 0,
      watchProgress: 0,
    });
  });

  it("counts only this Student's events on this lesson", () => {
    const other = db
      .insert(schema.users)
      .values({
        name: "Other",
        email: "other@example.com",
        role: UserRole.Student,
      })
      .returning()
      .get();
    progress.recordWatch(
      {
        studentId: other.id,
        lessonId: video.id,
        eventType: "progress",
        positionSeconds: 300,
      },
      new Date("2026-03-01T09:00:00.000Z")
    );
    watched(reading.id, 400, "2026-03-01T09:10:00.000Z");
    watched(video.id, 60, "2026-03-01T09:00:00.000Z");
    expect(progress.visit(studentId, video)).toMatchObject({
      lastWatchPosition: 60,
      watchProgress: 10,
    });
  });

  it("caps watch progress at 100", () => {
    watched(video.id, 900, "2026-03-01T09:00:00.000Z");
    expect(progress.visit(studentId, video).watchProgress).toBe(100);
  });

  it("reports no watch progress for a video with no duration", () => {
    watched(video.id, 60, "2026-03-01T09:00:00.000Z");
    expect(
      progress.visit(studentId, { ...video, durationMinutes: 0 })
    ).toMatchObject({ lastWatchPosition: 60, watchProgress: 0 });
  });

  it("ignores watch events on a lesson with no video", () => {
    watched(reading.id, 60, "2026-03-01T09:00:00.000Z");
    expect(progress.visit(studentId, reading)).toMatchObject({
      lastWatchPosition: 0,
      watchProgress: 0,
    });
  });
});

describe("recordWatch", () => {
  it("stores the event at the given time", () => {
    watched(video.id, 42, "2026-03-01T09:00:00.000Z");
    expect(
      db
        .select({
          userId: schema.videoWatchEvents.userId,
          lessonId: schema.videoWatchEvents.lessonId,
          eventType: schema.videoWatchEvents.eventType,
          positionSeconds: schema.videoWatchEvents.positionSeconds,
          createdAt: schema.videoWatchEvents.createdAt,
        })
        .from(schema.videoWatchEvents)
        .all()
    ).toEqual([
      {
        userId: studentId,
        lessonId: video.id,
        eventType: "progress",
        positionSeconds: 42,
        createdAt: "2026-03-01T09:00:00.000Z",
      },
    ]);
  });
});

describe("markComplete", () => {
  it("completes an unvisited lesson at the given time", () => {
    progress.markComplete(studentId, reading.id, NOW);
    expect(rows()).toEqual([
      {
        lessonId: reading.id,
        status: LessonProgressStatus.Completed,
        completedAt: NOW.toISOString(),
      },
    ]);
  });

  it("completes a lesson in progress without adding a row", () => {
    progress.visit(studentId, reading);
    progress.markComplete(studentId, reading.id, NOW);
    expect(rows()).toEqual([
      {
        lessonId: reading.id,
        status: LessonProgressStatus.Completed,
        completedAt: NOW.toISOString(),
      },
    ]);
  });
});
