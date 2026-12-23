import type { ReactNode } from "react";
import { Link } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "~/lib/utils";
import type { NeighbourLesson } from "~/modules/lesson-outline";
import type { LessonCourse } from "./types";

export function LessonPager({
  course,
  prevLesson,
  nextLesson,
}: {
  course: LessonCourse;
  prevLesson: NeighbourLesson | null;
  nextLesson: NeighbourLesson | null;
}) {
  const lessonPath = (lesson: NeighbourLesson) =>
    `/courses/${course.slug}/lessons/${lesson.id}`;

  return (
    <div className="flex items-center justify-between border-t pt-6">
      {prevLesson ? (
        <PagerLink
          to={lessonPath(prevLesson)}
          label="Previous"
          title={prevLesson.title}
          back
        />
      ) : (
        <div />
      )}
      {nextLesson ? (
        <PagerLink
          to={lessonPath(nextLesson)}
          label="Next"
          title={nextLesson.title}
          alignRight
        />
      ) : (
        <PagerLink
          to={`/courses/${course.slug}`}
          label="Back to"
          title={course.title}
        />
      )}
    </div>
  );
}

function PagerLink({
  to,
  label,
  title,
  back = false,
  alignRight = false,
}: {
  to: string;
  label: string;
  title: ReactNode;
  back?: boolean;
  alignRight?: boolean;
}) {
  return (
    <Link
      to={to}
      className={cn(
        "flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground",
        alignRight && "text-right"
      )}
    >
      {back && <ChevronLeft className="size-4" />}
      <div>
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className="font-medium text-foreground">{title}</div>
      </div>
      {!back && <ChevronRight className="size-4" />}
    </Link>
  );
}
