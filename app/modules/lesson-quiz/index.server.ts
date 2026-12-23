import { db } from "~/db";
import { findLessonQuiz, submitLessonQuiz, type Db } from "./lib/lesson-quiz";
import type { QuizSubmission } from "./lib/types";

export function createLessonQuiz(database: Db) {
  return {
    /**
     * The Lesson's Quiz without its answers, and the Student's best attempt
     * at it. Null when the Lesson has no Quiz.
     */
    forLesson(lessonId: number, studentId: number | null) {
      return findLessonQuiz(database, lessonId, studentId);
    },

    /**
     * Marks the Student's answers, keyed by question id, and records the
     * attempt. Null when the Quiz is not on this Lesson.
     */
    submit(submission: QuizSubmission) {
      return submitLessonQuiz(database, submission);
    },
  };
}

export const lessonQuiz = createLessonQuiz(db);
