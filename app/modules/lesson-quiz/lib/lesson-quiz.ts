import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import * as schema from "~/db/schema";
import {
  quizAnswers,
  quizAttempts,
  quizOptions,
  quizQuestions,
  quizzes,
} from "~/db/schema";
import type {
  BestAttempt,
  LessonQuiz,
  QuestionResult,
  QuizResult,
  QuizSubmission,
  SelectedAnswers,
} from "./types";

export type Db = BetterSQLite3Database<typeof schema>;

const PASS_ABOVE = 0.7;

const GRADE_FLOORS: Array<[number, string]> = [
  [0.9, "A"],
  [0.8, "B"],
  [0.7, "C"],
  [0.6, "D"],
];

function gradeFor(score: number) {
  return GRADE_FLOORS.find(([floor]) => score >= floor)?.[1] ?? "F";
}

function questionsOf(db: Db, quizId: number) {
  return db
    .select()
    .from(quizQuestions)
    .where(eq(quizQuestions.quizId, quizId))
    .orderBy(quizQuestions.position)
    .all();
}

function optionsOf(db: Db, questionIds: number[]) {
  if (questionIds.length === 0) return [];
  return db
    .select()
    .from(quizOptions)
    .where(inArray(quizOptions.questionId, questionIds))
    .orderBy(asc(quizOptions.id))
    .all();
}

export function findLessonQuiz(
  db: Db,
  lessonId: number,
  studentId: number | null
): { quiz: LessonQuiz; bestAttempt: BestAttempt | null } | null {
  const quiz = db
    .select()
    .from(quizzes)
    .where(eq(quizzes.lessonId, lessonId))
    .get();
  if (!quiz) return null;

  const questions = questionsOf(db, quiz.id);
  const options = optionsOf(
    db,
    questions.map((q) => q.id)
  );

  return {
    quiz: {
      id: quiz.id,
      title: quiz.title,
      passingScore: quiz.passingScore,
      questions: questions.map((q) => ({
        id: q.id,
        questionText: q.questionText,
        questionType: q.questionType,
        position: q.position,
        options: options
          .filter((o) => o.questionId === q.id)
          .map((o) => ({ id: o.id, optionText: o.optionText })),
      })),
    },
    bestAttempt:
      studentId === null ? null : bestAttempt(db, studentId, quiz.id),
  };
}

function bestAttempt(
  db: Db,
  studentId: number,
  quizId: number
): BestAttempt | null {
  const best = db
    .select({ score: quizAttempts.score, passed: quizAttempts.passed })
    .from(quizAttempts)
    .where(
      and(eq(quizAttempts.userId, studentId), eq(quizAttempts.quizId, quizId))
    )
    .orderBy(desc(quizAttempts.score))
    .limit(1)
    .get();
  return best ?? null;
}

function markAnswers(
  db: Db,
  quizId: number,
  answers: SelectedAnswers
): QuestionResult[] {
  const questions = questionsOf(db, quizId);
  const correctOptions = optionsOf(
    db,
    questions.map((q) => q.id)
  ).filter((o) => o.isCorrect);

  return questions.map((q) => {
    const selected = answers[q.id];
    if (!selected) {
      return {
        questionId: q.id,
        correct: false,
        selectedOptionId: null,
        correctOptionId: null,
      };
    }
    const correctOptionId =
      correctOptions.find((o) => o.questionId === q.id)?.id ?? null;
    return {
      questionId: q.id,
      correct: selected === correctOptionId,
      selectedOptionId: selected,
      correctOptionId,
    };
  });
}

export function submitLessonQuiz(
  db: Db,
  { studentId, lessonId, quizId, answers }: QuizSubmission
): QuizResult | null {
  const quiz = db.select().from(quizzes).where(eq(quizzes.id, quizId)).get();
  if (!quiz || quiz.lessonId !== lessonId) return null;

  const questionResults = markAnswers(db, quizId, answers);
  const totalCorrect = questionResults.filter((r) => r.correct).length;
  const totalQuestions = questionResults.length;
  const score = totalQuestions > 0 ? totalCorrect / totalQuestions : 0;
  const passed = score > PASS_ABOVE;

  const attemptId = db.transaction((tx) => {
    const attempt = tx
      .insert(quizAttempts)
      .values({ userId: studentId, quizId, score, passed })
      .returning({ id: quizAttempts.id })
      .get();
    const answered = questionResults.flatMap((r) =>
      r.selectedOptionId === null
        ? []
        : [
            {
              attemptId: attempt.id,
              questionId: r.questionId,
              selectedOptionId: r.selectedOptionId,
            },
          ]
    );
    if (answered.length > 0) tx.insert(quizAnswers).values(answered).run();
    return attempt.id;
  });

  return {
    attemptId,
    score,
    passed,
    grade: gradeFor(score),
    totalCorrect,
    totalQuestions,
    questionResults,
  };
}
