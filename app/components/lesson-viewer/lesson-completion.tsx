import { useEffect } from "react";
import { Link, useFetcher, useNavigate } from "react-router";
import { CheckCircle2, ChevronRight } from "lucide-react";
import { Button } from "~/components/ui/button";
import { LessonProgressStatus } from "~/db/schema";
import type { NeighbourLesson } from "~/modules/lesson-outline";

export function LessonCompletion({
  lessonId,
  courseSlug,
  lessonStatus,
  nextLesson,
}: {
  lessonId: number;
  courseSlug: string;
  lessonStatus: LessonProgressStatus | null;
  nextLesson: NeighbourLesson | null;
}) {
  const fetcher = useFetcher({ key: `mark-complete-${lessonId}` });
  const navigate = useNavigate();
  const isMarking =
    fetcher.state !== "idle" &&
    fetcher.formData?.get("intent") === "mark-complete";
  const justCompleted = fetcher.data?.success;
  const isCompleted =
    lessonStatus === LessonProgressStatus.Completed || justCompleted;
  const nextPath = nextLesson
    ? `/courses/${courseSlug}/lessons/${nextLesson.id}`
    : null;

  useEffect(() => {
    if (justCompleted && nextPath) navigate(nextPath);
  }, [justCompleted, nextPath, navigate]);

  if (isCompleted) {
    return <CompletedBanner nextLesson={nextLesson} nextPath={nextPath} />;
  }

  return (
    <fetcher.Form method="post" className="mb-8">
      <input type="hidden" name="intent" value="mark-complete" />
      <Button disabled={isMarking}>
        <MarkCompleteLabel nextLesson={nextLesson} isMarking={isMarking} />
      </Button>
    </fetcher.Form>
  );
}

function CompletedBanner({
  nextLesson,
  nextPath,
}: {
  nextLesson: NeighbourLesson | null;
  nextPath: string | null;
}) {
  return (
    <div className="mb-8 flex items-center gap-3">
      <div className="flex items-center gap-2 text-green-600">
        <CheckCircle2 className="size-5" />
        <span className="font-medium">Lesson completed</span>
      </div>
      {nextLesson && nextPath && (
        <Link to={nextPath}>
          <Button variant="outline" size="sm">
            Up next: {nextLesson.title}
            <ChevronRight className="ml-1 size-4" />
          </Button>
        </Link>
      )}
    </div>
  );
}

function MarkCompleteLabel({
  nextLesson,
  isMarking,
}: {
  nextLesson: NeighbourLesson | null;
  isMarking: boolean;
}) {
  if (nextLesson) {
    if (isMarking) return "Completing...";
    return (
      <>
        Up next: {nextLesson.title}
        <ChevronRight className="ml-1 size-4" />
      </>
    );
  }
  return (
    <>
      <CheckCircle2 className="mr-2 size-4" />
      {isMarking ? "Marking..." : "Mark as Complete"}
    </>
  );
}
