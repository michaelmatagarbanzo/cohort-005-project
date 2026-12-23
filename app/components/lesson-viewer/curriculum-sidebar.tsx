import { useState } from "react";
import { Link } from "react-router";
import { CheckCircle2, ChevronDown, Circle, PlayCircle } from "lucide-react";
import { LessonProgressStatus } from "~/db/schema";
import { cn } from "~/lib/utils";
import type { CurriculumModule } from "~/modules/lesson-outline";
import type { LessonCourse, LessonProgressMap } from "./types";

export function CurriculumSidebar({
  course,
  curriculum,
  currentLessonId,
  lessonProgressMap,
  enrolled,
}: {
  course: LessonCourse;
  curriculum: CurriculumModule[];
  currentLessonId: number;
  lessonProgressMap: LessonProgressMap;
  enrolled: boolean;
}) {
  const [expandedModules, toggleModule] = useExpandedModules(
    curriculum,
    currentLessonId
  );

  return (
    <aside className="hidden w-72 shrink-0 border-r border-border lg:block">
      <div className="sticky top-0 flex h-screen flex-col overflow-y-auto">
        <div className="border-b border-border p-4">
          <Link
            to={`/courses/${course.slug}`}
            className="text-sm font-semibold hover:text-primary"
          >
            {course.title}
          </Link>
        </div>

        <nav className="flex-1 p-2">
          {curriculum.map((mod) => (
            <SidebarModule
              key={mod.id}
              mod={mod}
              courseSlug={course.slug}
              isExpanded={expandedModules.has(mod.id)}
              onToggle={() => toggleModule(mod.id)}
              currentLessonId={currentLessonId}
              lessonProgressMap={enrolled ? lessonProgressMap : {}}
            />
          ))}
        </nav>
      </div>
    </aside>
  );
}

function useExpandedModules(
  curriculum: CurriculumModule[],
  currentLessonId: number
) {
  const [expanded, setExpanded] = useState<Set<number>>(() => {
    const current = curriculum.find((m) =>
      m.lessons.some((l) => l.id === currentLessonId)
    );
    return new Set(current ? [current.id] : []);
  });

  function toggle(moduleId: number) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(moduleId)) {
        next.delete(moduleId);
      } else {
        next.add(moduleId);
      }
      return next;
    });
  }

  return [expanded, toggle] as const;
}

function SidebarModule({
  mod,
  courseSlug,
  isExpanded,
  onToggle,
  currentLessonId,
  lessonProgressMap,
}: {
  mod: CurriculumModule;
  courseSlug: string;
  isExpanded: boolean;
  onToggle: () => void;
  currentLessonId: number;
  lessonProgressMap: LessonProgressMap;
}) {
  return (
    <div className="mb-1">
      <button
        onClick={onToggle}
        className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-foreground/80 hover:bg-muted"
      >
        <ChevronDown
          className={cn(
            "size-4 shrink-0 transition-transform",
            !isExpanded && "-rotate-90"
          )}
        />
        <span className="flex-1 text-left">{mod.title}</span>
      </button>

      {isExpanded && (
        <ul className="ml-4 space-y-0.5 py-1">
          {mod.lessons.map((l) => (
            <SidebarLesson
              key={l.id}
              lesson={l}
              to={`/courses/${courseSlug}/lessons/${l.id}`}
              isCurrent={l.id === currentLessonId}
              status={lessonProgressMap[l.id]}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function SidebarLesson({
  lesson,
  to,
  isCurrent,
  status,
}: {
  lesson: { id: number; title: string };
  to: string;
  isCurrent: boolean;
  status: LessonProgressStatus | undefined;
}) {
  return (
    <li>
      <Link
        to={to}
        className={cn(
          "flex items-center gap-2 rounded-md px-3 py-1.5 text-sm transition-colors",
          isCurrent
            ? "bg-primary/10 font-medium text-primary"
            : "text-muted-foreground hover:bg-muted hover:text-foreground"
        )}
      >
        <LessonStatusIcon status={status} />
        <span className="truncate">{lesson.title}</span>
      </Link>
    </li>
  );
}

function LessonStatusIcon({
  status,
}: {
  status: LessonProgressStatus | undefined;
}) {
  if (status === LessonProgressStatus.Completed) {
    return <CheckCircle2 className="size-3.5 shrink-0 text-green-500" />;
  }
  if (status === LessonProgressStatus.InProgress) {
    return <PlayCircle className="size-3.5 shrink-0 text-blue-500" />;
  }
  return <Circle className="size-3.5 shrink-0" />;
}
