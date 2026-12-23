import { data } from "react-router";
import { z } from "zod";
import type { Route } from "./+types/api.video-tracking";
import { coursePermissions } from "~/modules/permissions/course-permissions.server";
import { parseJsonBody } from "~/lib/validation";
import { lessonProgress } from "~/modules/lesson-progress/index.server";

const videoTrackingSchema = z.object({
  lessonId: z.number(),
  eventType: z.string(),
  positionSeconds: z.number(),
});

export async function action({ request }: Route.ActionArgs) {
  const parsed = await parseJsonBody(request, videoTrackingSchema);

  if (!parsed.success) {
    throw data("Invalid parameters", { status: 400 });
  }

  const { lessonId, eventType, positionSeconds } = parsed.data;

  const { person } = await coursePermissions.requireCapability(
    request,
    "take",
    { lessonId }
  );

  lessonProgress.recordWatch(
    { studentId: person.id, lessonId, eventType, positionSeconds },
    new Date()
  );

  return { success: true };
}
