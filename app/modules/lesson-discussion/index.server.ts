import { db } from "~/db";
import {
  lessonHasComment,
  lessonThread,
  type Db,
} from "./lib/lesson-discussion";

export function createLessonDiscussion(database: Db) {
  return {
    /**
     * The Lesson's questions, oldest first, each with its replies, every
     * body rendered to safe HTML.
     */
    thread(lessonId: number) {
      return lessonThread(database, lessonId);
    },

    /** Whether the comment exists and was posted on this Lesson. */
    hasComment(lessonId: number, commentId: number) {
      return lessonHasComment(database, lessonId, commentId);
    },
  };
}

export const lessonDiscussion = createLessonDiscussion(db);
