import type { LessonProgressStatus } from "~/db/schema";
import type { SavedNote } from "~/components/lesson-note";
import type { RenderedComment } from "~/modules/lesson-discussion";
import type {
  CurriculumModule,
  NeighbourLesson,
} from "~/modules/lesson-outline";
import type { BestAttempt, LessonQuiz } from "~/modules/lesson-quiz";
import type { DenialReason } from "~/modules/permissions/course-permissions.server";

export type LessonCourse = { id: number; title: string; slug: string };

export type LessonProgressMap = Record<number, LessonProgressStatus>;

export type LessonPlace = {
  course: LessonCourse;
  curriculum: CurriculumModule[];
  module: { id: number; title: string };
  enrolled: boolean;
};

export type LockedLessonData = LessonPlace & {
  lesson: { id: number; title: string };
  lockedReason: DenialReason;
};

export type FullLessonData = LessonPlace & {
  lesson: {
    id: number;
    title: string;
    videoUrl: string | null;
    githubRepoUrl: string | null;
    durationMinutes: number | null;
  };
  contentHtml: string | null;
  lessonStatus: LessonProgressStatus | null;
  lessonProgressMap: LessonProgressMap;
  lastWatchPosition: number;
  watchProgress: number;
  currentUserId: number | null;
  prevLesson: NeighbourLesson | null;
  nextLesson: NeighbourLesson | null;
  quiz: LessonQuiz | null;
  bestAttempt: BestAttempt | null;
  comments: RenderedComment[];
  canModerate: boolean;
  instructorName: string;
  bookmarked: boolean;
  note: SavedNote;
};
