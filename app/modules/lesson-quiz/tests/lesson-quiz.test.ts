import { describe, it, expect, beforeEach } from "vitest";
import { createTestDb, seedBaseData, type TestDb } from "~/test/setup";
import { addLesson, addModule, addQuiz } from "~/test/course-fixtures";
import * as schema from "~/db/schema";
import { QuestionType } from "~/db/schema";
import { createLessonQuiz } from "../index.server";

let db: TestDb;
let studentId: number;
let lessonId: number;
let otherLessonId: number;
let quiz: ReturnType<typeof addQuiz>;
let lessonQuiz: ReturnType<typeof createLessonQuiz>;

function optionWhere(questionIndex: number, correct: boolean) {
  const option = quiz.questions[questionIndex].options.find(
    (o) => o.isCorrect === correct
  );
  if (!option) throw new Error("fixture has no such option");
  return option.id;
}

function correctOption(questionIndex: number) {
  return optionWhere(questionIndex, true);
}

function wrongOption(questionIndex: number) {
  return optionWhere(questionIndex, false);
}

function submit(
  lesson: number,
  quizId: number,
  answers: Record<number, number>
) {
  return lessonQuiz.submit({ studentId, lessonId: lesson, quizId, answers });
}

beforeEach(() => {
  db = createTestDb();
  const base = seedBaseData(db);
  studentId = base.user.id;
  const mod = addModule(db, {
    courseId: base.course.id,
    title: "Basics",
    position: 1,
  });
  lessonId = addLesson(db, {
    moduleId: mod.id,
    title: "Types",
    position: 1,
  }).id;
  otherLessonId = addLesson(db, {
    moduleId: mod.id,
    title: "Generics",
    position: 2,
  }).id;
  quiz = addQuiz(db, {
    lessonId,
    title: "Types quiz",
    questions: [
      {
        text: "Second question",
        position: 2,
        type: QuestionType.TrueFalse,
        options: [{ text: "True", correct: true }, { text: "False" }],
      },
      {
        text: "First question",
        position: 1,
        options: [{ text: "A" }, { text: "B", correct: true }, { text: "C" }],
      },
    ],
  });
  lessonQuiz = createLessonQuiz(db);
});

describe("forLesson", () => {
  it("is null for a lesson with no quiz", () => {
    expect(lessonQuiz.forLesson(otherLessonId, studentId)).toBeNull();
  });

  it("lists the questions in order with their options and no answers", () => {
    const found = lessonQuiz.forLesson(lessonId, studentId);
    expect(found?.quiz).toEqual({
      id: quiz.id,
      title: "Types quiz",
      passingScore: 0.7,
      questions: [
        {
          id: quiz.questions[1].id,
          questionText: "First question",
          questionType: QuestionType.MultipleChoice,
          position: 1,
          options: quiz.questions[1].options.map((o) => ({
            id: o.id,
            optionText: o.optionText,
          })),
        },
        {
          id: quiz.questions[0].id,
          questionText: "Second question",
          questionType: QuestionType.TrueFalse,
          position: 2,
          options: quiz.questions[0].options.map((o) => ({
            id: o.id,
            optionText: o.optionText,
          })),
        },
      ],
    });
    expect(JSON.stringify(found)).not.toContain("isCorrect");
  });

  it("has no best attempt before the Student tries, or for a visitor", () => {
    expect(lessonQuiz.forLesson(lessonId, studentId)?.bestAttempt).toBeNull();
    expect(lessonQuiz.forLesson(lessonId, null)?.bestAttempt).toBeNull();
  });

  it("reports the Student's best attempt, not their latest", () => {
    submit(lessonId, quiz.id, {
      [quiz.questions[0].id]: correctOption(0),
      [quiz.questions[1].id]: correctOption(1),
    });
    submit(lessonId, quiz.id, {});
    expect(lessonQuiz.forLesson(lessonId, studentId)?.bestAttempt).toEqual({
      score: 1,
      passed: true,
    });
    expect(lessonQuiz.forLesson(lessonId, null)?.bestAttempt).toBeNull();
  });
});

describe("submit", () => {
  it("is null for a quiz that belongs to another lesson", () => {
    expect(submit(otherLessonId, quiz.id, {})).toBeNull();
  });

  it("is null for a quiz that does not exist", () => {
    expect(submit(lessonId, 9999, {})).toBeNull();
  });

  it("scores every answer right as a pass with an A", () => {
    const result = submit(lessonId, quiz.id, {
      [quiz.questions[0].id]: correctOption(0),
      [quiz.questions[1].id]: correctOption(1),
    });
    expect(result).toMatchObject({
      score: 1,
      passed: true,
      grade: "A",
      totalCorrect: 2,
      totalQuestions: 2,
    });
  });

  it("reports each question in order, with the right option once answered", () => {
    const result = submit(lessonId, quiz.id, {
      [quiz.questions[1].id]: wrongOption(1),
    });
    expect(result?.questionResults).toEqual([
      {
        questionId: quiz.questions[1].id,
        correct: false,
        selectedOptionId: wrongOption(1),
        correctOptionId: correctOption(1),
      },
      {
        questionId: quiz.questions[0].id,
        correct: false,
        selectedOptionId: null,
        correctOptionId: null,
      },
    ]);
    expect(result).toMatchObject({ score: 0, passed: false, grade: "F" });
  });

  it("marks an answer wrong when its question has no right option", () => {
    const unanswerable = addQuiz(db, {
      lessonId: otherLessonId,
      title: "Broken quiz",
      questions: [
        { text: "No right answer", position: 1, options: [{ text: "Only" }] },
      ],
    });
    const only = unanswerable.questions[0];
    expect(
      submit(otherLessonId, unanswerable.id, { [only.id]: only.options[0].id })
        ?.questionResults
    ).toEqual([
      {
        questionId: only.id,
        correct: false,
        selectedOptionId: only.options[0].id,
        correctOptionId: null,
      },
    ]);
  });

  it("fails at half right", () => {
    const result = submit(lessonId, quiz.id, {
      [quiz.questions[0].id]: correctOption(0),
      [quiz.questions[1].id]: wrongOption(1),
    });
    expect(result).toMatchObject({
      score: 0.5,
      passed: false,
      grade: "F",
      totalCorrect: 1,
    });
  });

  it("records the attempt and each answered question", () => {
    const result = submit(lessonId, quiz.id, {
      [quiz.questions[1].id]: correctOption(1),
    });
    const attempts = db.select().from(schema.quizAttempts).all();
    expect(attempts).toMatchObject([
      { id: result?.attemptId, userId: studentId, quizId: quiz.id, score: 0.5 },
    ]);
    expect(
      db
        .select({
          attemptId: schema.quizAnswers.attemptId,
          questionId: schema.quizAnswers.questionId,
          selectedOptionId: schema.quizAnswers.selectedOptionId,
        })
        .from(schema.quizAnswers)
        .all()
    ).toEqual([
      {
        attemptId: result?.attemptId,
        questionId: quiz.questions[1].id,
        selectedOptionId: correctOption(1),
      },
    ]);
  });

  it("records nothing when an answer cannot be stored", () => {
    expect(() =>
      submit(lessonId, quiz.id, {
        [quiz.questions[1].id]: 9999,
      })
    ).toThrow();
    expect(db.select().from(schema.quizAttempts).all()).toEqual([]);
  });
});

describe("grades", () => {
  function scoreWith(rightAnswers: number, questions: number) {
    const many = addQuiz(db, {
      lessonId: otherLessonId,
      title: "Long quiz",
      questions: Array.from({ length: questions }, (_, i) => ({
        text: `Q${i}`,
        position: i,
        options: [{ text: "right", correct: true }, { text: "wrong" }],
      })),
    });
    const answers: Record<number, number> = {};
    many.questions.forEach((q, i) => {
      answers[q.id] = q.options[i < rightAnswers ? 0 : 1].id;
    });
    return submit(otherLessonId, many.id, answers);
  }

  it.each([
    [9, "A", true],
    [8, "B", true],
    [7, "C", false],
    [6, "D", false],
    [5, "F", false],
  ])("grades %i of 10 as %s", (right, grade, passed) => {
    expect(scoreWith(right, 10)).toMatchObject({ grade, passed });
  });

  it("scores a quiz with no questions as zero", () => {
    expect(scoreWith(0, 0)).toMatchObject({
      score: 0,
      passed: false,
      grade: "F",
      totalQuestions: 0,
    });
  });
});
