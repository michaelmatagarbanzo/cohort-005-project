import { db } from "~/db";
import {
  completeLesson,
  recordWatchEvent,
  visitLesson,
  type Db,
  type VisitedLesson,
  type WatchEvent,
} from "./lib/lesson-progress";

export type {
  LessonVisit,
  VisitedLesson,
  WatchEvent,
} from "./lib/lesson-progress";

export function createLessonProgress(database: Db) {
  return {
    /**
     * Records that the Student opened the Lesson, and returns their progress
     * through its Course and where to resume its video. With no Student,
     * records nothing and reports no progress.
     */
    visit(studentId: number | null, lesson: VisitedLesson) {
      return visitLesson(database, studentId, lesson);
    },

    /** Marks the Lesson completed for the Student at `now`. */
    markComplete(studentId: number, lessonId: number, now: Date) {
      completeLesson(database, { studentId, lessonId }, now);
    },

    /** Records where the Student is in the Lesson's video at `now`. */
    recordWatch(event: WatchEvent, now: Date) {
      recordWatchEvent(database, event, now);
    },
  };
}

export const lessonProgress = createLessonProgress(db);
