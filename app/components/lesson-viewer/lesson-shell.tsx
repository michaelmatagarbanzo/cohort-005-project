import type { ReactNode } from "react";
import { Link } from "react-router";
import { CurriculumSidebar } from "./curriculum-sidebar";
import type { LessonPlace, LessonProgressMap } from "./types";

export function LessonShell({
  place,
  lesson,
  lessonProgressMap,
  children,
}: {
  place: LessonPlace;
  lesson: { id: number; title: string };
  lessonProgressMap: LessonProgressMap;
  children: ReactNode;
}) {
  const { course, curriculum, module: mod, enrolled } = place;
  return (
    <div className="flex">
      <CurriculumSidebar
        course={course}
        curriculum={curriculum}
        currentLessonId={lesson.id}
        lessonProgressMap={lessonProgressMap}
        enrolled={enrolled}
      />

      <div className="flex-1 p-6 lg:p-8">
        <nav className="mb-6 text-sm text-muted-foreground">
          <Link to="/courses" className="hover:text-foreground">
            Courses
          </Link>
          <span className="mx-2">/</span>
          <Link
            to={`/courses/${course.slug}`}
            className="hover:text-foreground"
          >
            {course.title}
          </Link>
          <span className="mx-2">/</span>
          <Link
            to={`/courses/${course.slug}/${mod.id}`}
            className="hover:text-foreground"
          >
            {mod.title}
          </Link>
          <span className="mx-2">/</span>
          <span className="text-foreground">{lesson.title}</span>
        </nav>

        <div className="mx-auto max-w-4xl">{children}</div>
      </div>
    </div>
  );
}
