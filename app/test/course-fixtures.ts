import * as schema from "~/db/schema";
import { QuestionType } from "~/db/schema";
import type { TestDb } from "~/test/setup";

type LessonFields = Partial<
  Omit<typeof schema.lessons.$inferInsert, "id" | "moduleId">
>;

export function addModule(
  db: TestDb,
  module: { courseId: number; title: string; position: number }
) {
  return db.insert(schema.modules).values(module).returning().get();
}

export function addLesson(
  db: TestDb,
  lesson: LessonFields & { moduleId: number; title: string; position: number }
) {
  return db.insert(schema.lessons).values(lesson).returning().get();
}

export type QuestionFixture = {
  text: string;
  type?: QuestionType;
  position: number;
  options: Array<{ text: string; correct?: boolean }>;
};

export function addQuiz(
  db: TestDb,
  {
    lessonId,
    title,
    questions,
    passingScore = 0.7,
  }: {
    lessonId: number;
    title: string;
    questions: QuestionFixture[];
    passingScore?: number;
  }
) {
  const quiz = db
    .insert(schema.quizzes)
    .values({ lessonId, title, passingScore })
    .returning()
    .get();
  const added = questions.map((question) => {
    const row = db
      .insert(schema.quizQuestions)
      .values({
        quizId: quiz.id,
        questionText: question.text,
        questionType: question.type ?? QuestionType.MultipleChoice,
        position: question.position,
      })
      .returning()
      .get();
    const options = question.options.map((option) =>
      db
        .insert(schema.quizOptions)
        .values({
          questionId: row.id,
          optionText: option.text,
          isCorrect: option.correct ?? false,
        })
        .returning()
        .get()
    );
    return { ...row, options };
  });
  return { ...quiz, questions: added };
}
