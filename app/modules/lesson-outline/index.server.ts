import { db } from "~/db";
import { findLessonOutline, type Db } from "./lib/lesson-outline";

export function createLessonOutline(database: Db) {
  return {
    /**
     * The Lesson in its Course: the Course's curriculum in order, the
     * Lesson's Module, and the Lessons either side of it. Null when the
     * Lesson is not in the Course.
     */
    find(courseId: number, lessonId: number) {
      return findLessonOutline(database, courseId, lessonId);
    },
  };
}

export const lessonOutline = createLessonOutline(db);
