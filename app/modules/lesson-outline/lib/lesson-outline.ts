import type { BetterSQLite3Database } from "drizzle-orm/better-sqlite3";
import { asc, eq, inArray } from "drizzle-orm";
import * as schema from "~/db/schema";
import { courses, lessons, modules, users } from "~/db/schema";

export type Db = BetterSQLite3Database<typeof schema>;

export type CurriculumModule = {
  id: number;
  title: string;
  lessons: Array<{ id: number; title: string }>;
};

export type NeighbourLesson = {
  id: number;
  title: string;
  moduleId: number;
  moduleTitle: string;
};

function courseWithInstructor(db: Db, courseId: number) {
  return db
    .select({
      id: courses.id,
      title: courses.title,
      slug: courses.slug,
      instructorName: users.name,
    })
    .from(courses)
    .innerJoin(users, eq(courses.instructorId, users.id))
    .where(eq(courses.id, courseId))
    .get();
}

function courseLessons(db: Db, courseId: number) {
  const courseModules = db
    .select()
    .from(modules)
    .where(eq(modules.courseId, courseId))
    .orderBy(asc(modules.position))
    .all();
  const rows =
    courseModules.length === 0
      ? []
      : db
          .select()
          .from(lessons)
          .where(
            inArray(
              lessons.moduleId,
              courseModules.map((m) => m.id)
            )
          )
          .orderBy(asc(lessons.position))
          .all();
  return courseModules.map((mod) => ({
    ...mod,
    lessons: rows.filter((l) => l.moduleId === mod.id),
  }));
}

export function findLessonOutline(db: Db, courseId: number, lessonId: number) {
  const course = courseWithInstructor(db, courseId);
  if (!course) return null;
  const outline = courseLessons(db, courseId);
  const sequence: NeighbourLesson[] = outline.flatMap((mod) =>
    mod.lessons.map((l) => ({
      id: l.id,
      title: l.title,
      moduleId: mod.id,
      moduleTitle: mod.title,
    }))
  );
  const mod = outline.find((m) => m.lessons.some((l) => l.id === lessonId));
  const lesson = mod?.lessons.find((l) => l.id === lessonId);
  if (!mod || !lesson) return null;
  const index = sequence.findIndex((l) => l.id === lessonId);

  const curriculum: CurriculumModule[] = outline.map((m) => ({
    id: m.id,
    title: m.title,
    lessons: m.lessons.map((l) => ({ id: l.id, title: l.title })),
  }));

  return {
    course: { id: course.id, title: course.title, slug: course.slug },
    instructorName: course.instructorName,
    curriculum,
    module: { id: mod.id, title: mod.title },
    lesson,
    prevLesson: sequence[index - 1] ?? null,
    nextLesson: sequence[index + 1] ?? null,
  };
}
