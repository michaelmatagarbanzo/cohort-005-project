import { Link } from "react-router";
import { MapPin, ShieldAlert } from "lucide-react";
import { Button } from "~/components/ui/button";
import { Card, CardContent } from "~/components/ui/card";
import { countryName } from "~/lib/ppp";
import type { DenialReason } from "~/modules/permissions/course-permissions.server";
import { LessonShell } from "./lesson-shell";
import type { LessonCourse, LockedLessonData } from "./types";

export function LockedLesson({ data }: { data: LockedLessonData }) {
  const { course, lesson, lockedReason } = data;
  return (
    <LessonShell place={data} lesson={lesson} lessonProgressMap={{}}>
      <h1 className="mb-6 text-3xl font-bold">{lesson.title}</h1>

      <Card className="mb-8">
        <CardContent className="py-10 text-center">
          {lockedReason.kind === "country-lock" ? (
            <CountryLockNotice course={course} reason={lockedReason} />
          ) : (
            <BuyNotice
              course={course}
              signedOut={lockedReason.kind === "signed-out"}
            />
          )}
        </CardContent>
      </Card>
    </LessonShell>
  );
}

function CountryLockNotice({
  course,
  reason,
}: {
  course: LessonCourse;
  reason: Extract<DenialReason, { kind: "country-lock" }>;
}) {
  return (
    <>
      <ShieldAlert className="mx-auto mb-4 size-12 text-amber-500" />
      <h2 className="mb-3 text-xl font-semibold">Country Lock</h2>
      <p className="mb-4 text-muted-foreground">
        You bought this course at a Purchasing-Power Price in{" "}
        <strong>{countryName(reason.purchaseCountry)}</strong>, but you're
        currently in <strong>{countryName(reason.currentCountry)}</strong>.
      </p>
      <p className="mb-6 text-sm text-muted-foreground">
        A course bought at a Purchasing-Power Price only works from the country
        it was bought in. This helps keep courses affordable for students in
        lower-income regions.
      </p>
      <Link to={`/courses/${course.slug}`}>
        <Button variant="outline">
          <MapPin className="mr-2 size-4" />
          Back to Course
        </Button>
      </Link>
    </>
  );
}

function BuyNotice({
  course,
  signedOut,
}: {
  course: LessonCourse;
  signedOut: boolean;
}) {
  const purchasePath = `/courses/${course.slug}/purchase`;
  return (
    <>
      <h2 className="mb-3 text-xl font-semibold">
        Buy this course to watch this lesson
      </h2>
      <p className="mb-6 text-muted-foreground">
        This lesson is part of <strong>{course.title}</strong>. Enroll to get
        the full lesson, its video and every other lesson in the course.
      </p>
      <Link
        to={
          signedOut
            ? `/signup?redirectTo=${encodeURIComponent(purchasePath)}`
            : purchasePath
        }
      >
        <Button size="lg">Buy the course</Button>
      </Link>
    </>
  );
}
