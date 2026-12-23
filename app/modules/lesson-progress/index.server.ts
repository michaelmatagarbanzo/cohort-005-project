import { db } from "~/db";
import {
  completeLesson,
  visitLesson,
  type Db,
  type VisitedLesson,
} from "./lib/lesson-progress";

export type { LessonVisit, VisitedLesson } from "./lib/lesson-progress";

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
  };
}

export const lessonProgress = createLessonProgress(db);
