import type { QuestionType } from "~/db/schema";

export type LessonQuiz = {
  id: number;
  title: string;
  passingScore: number;
  questions: Array<{
    id: number;
    questionText: string;
    questionType: QuestionType;
    position: number;
    options: Array<{ id: number; optionText: string }>;
  }>;
};

export type BestAttempt = { score: number; passed: boolean };

export type QuestionResult = {
  questionId: number;
  correct: boolean;
  selectedOptionId: number | null;
  correctOptionId: number | null;
};

export type QuizResult = {
  attemptId: number;
  score: number;
  passed: boolean;
  grade: string;
  totalCorrect: number;
  totalQuestions: number;
  questionResults: QuestionResult[];
};

export type SelectedAnswers = Record<number, number>;

export type QuizSubmission = {
  studentId: number;
  lessonId: number;
  quizId: number;
  answers: SelectedAnswers;
};
