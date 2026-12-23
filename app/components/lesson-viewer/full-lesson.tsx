import { useCallback, useEffect, useState } from "react";
import { useFetcher } from "react-router";
import { CommentThread } from "~/components/comment-thread";
import { LessonNote } from "~/components/lesson-note";
import { Card, CardContent } from "~/components/ui/card";
import { YouTubePlayer } from "~/components/youtube-player";
import { LessonCompletion } from "./lesson-completion";
import { LessonPager } from "./lesson-pager";
import { LessonShell } from "./lesson-shell";
import { LessonTitleBar } from "./lesson-title-bar";
import { QuizSection } from "./quiz-section";
import type { FullLessonData } from "./types";

const AUTOPLAY_KEY = "cadence-autoplay";

function useAutoplay() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    try {
      setEnabled(localStorage.getItem(AUTOPLAY_KEY) === "true");
    } catch {}
  }, []);

  const toggle = useCallback(() => {
    setEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(AUTOPLAY_KEY, String(next));
      } catch {}
      return next;
    });
  }, []);

  return [enabled, toggle] as const;
}

export function FullLesson({ data }: { data: FullLessonData }) {
  const { course, lesson, enrolled, currentUserId } = data;
  const isStudent = enrolled && currentUserId !== null;

  return (
    <LessonShell
      place={data}
      lesson={lesson}
      lessonProgressMap={data.lessonProgressMap}
    >
      <LessonTitleBar
        lesson={lesson}
        bookmarked={data.bookmarked}
        canBookmark={currentUserId !== null}
      />

      {lesson.videoUrl && (
        <LessonVideo
          lesson={{ ...lesson, videoUrl: lesson.videoUrl }}
          startPosition={data.lastWatchPosition}
          watchProgress={data.watchProgress}
          trackingEnabled={isStudent}
        />
      )}

      {currentUserId !== null && (
        <LessonNote key={lesson.id} note={data.note} />
      )}

      <LessonBody contentHtml={data.contentHtml} hasVideo={!!lesson.videoUrl} />

      {isStudent && <StudentActivities data={data} />}

      <CommentThread
        comments={data.comments}
        currentUserId={currentUserId}
        canModerate={data.canModerate}
        canPost
        instructorName={data.instructorName}
      />

      <LessonPager
        course={course}
        prevLesson={data.prevLesson}
        nextLesson={data.nextLesson}
      />
    </LessonShell>
  );
}

function LessonVideo({
  lesson,
  startPosition,
  watchProgress,
  trackingEnabled,
}: {
  lesson: FullLessonData["lesson"] & { videoUrl: string };
  startPosition: number;
  watchProgress: number;
  trackingEnabled: boolean;
}) {
  const [autoplay, toggleAutoplay] = useAutoplay();
  return (
    <YouTubePlayer
      videoUrl={lesson.videoUrl}
      lessonId={lesson.id}
      title={lesson.title}
      startPosition={startPosition}
      durationMinutes={lesson.durationMinutes}
      watchProgress={watchProgress}
      trackingEnabled={trackingEnabled}
      autoplay={autoplay}
      onToggleAutoplay={toggleAutoplay}
    />
  );
}

function StudentActivities({ data }: { data: FullLessonData }) {
  const { lesson, quiz } = data;
  const quizFetcher = useFetcher({ key: `quiz-${lesson.id}` });
  return (
    <>
      {quiz && (
        <QuizSection
          quiz={quiz}
          bestAttempt={data.bestAttempt}
          quizResult={quizFetcher.data?.quizResult ?? null}
          quizFetcher={quizFetcher}
          isSubmitting={quizFetcher.state !== "idle"}
        />
      )}
      <LessonCompletion
        lessonId={lesson.id}
        courseSlug={data.course.slug}
        lessonStatus={data.lessonStatus}
        nextLesson={data.nextLesson}
      />
    </>
  );
}

function LessonBody({
  contentHtml,
  hasVideo,
}: {
  contentHtml: string | null;
  hasVideo: boolean;
}) {
  if (contentHtml) {
    return (
      <div
        className="prose prose-neutral dark:prose-invert mb-8 max-w-none"
        // oxlint-disable-next-line react/no-danger -- the instructor wrote this Markdown
        dangerouslySetInnerHTML={{ __html: contentHtml }}
      />
    );
  }
  if (hasVideo) return null;
  return (
    <Card className="mb-8">
      <CardContent className="py-12 text-center text-muted-foreground">
        No content has been added to this lesson yet.
      </CardContent>
    </Card>
  );
}
