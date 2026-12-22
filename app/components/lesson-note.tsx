import { useState } from "react";
import { useFetcher } from "react-router";
import { Check, Lock, NotebookPen } from "lucide-react";
import { Button } from "~/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { Textarea } from "~/components/ui/textarea";
import { cn, formatRelativeTime } from "~/lib/utils";
import {
  describeNoteDraft,
  type NoteDraft,
  type NoteDraftStatus,
} from "~/modules/note-draft";

export type SavedNote = { body: string; updatedAt: string } | null;

/** The Student's private Note on a Lesson, saved through the `save-note` intent. */
export function LessonNote({ note }: { note: SavedNote }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [text, setText] = useState(note?.body ?? "");
  const draft = describeNoteDraft(text, note?.body ?? null);
  const isSaving = fetcher.state !== "idle";
  const error = fetcher.data?.error;

  return (
    <Card className="mb-8 gap-4">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <NotebookPen className="size-4 text-muted-foreground" />
          Your notes
        </CardTitle>
        <CardDescription className="flex items-center gap-1.5">
          <Lock className="size-3" />
          Private to you. Instructors and other students can't see them.
        </CardDescription>
        <CardAction>
          <SaveStatus
            status={draft.status}
            isSaving={isSaving}
            updatedAt={note?.updatedAt}
          />
        </CardAction>
      </CardHeader>

      <CardContent>
        <fetcher.Form method="post" className="space-y-3">
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            aria-label="Your notes"
            aria-invalid={draft.isOverLimit || !!error}
            aria-describedby="lesson-note-feedback"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Key ideas, questions to come back to, code to try..."
            className="min-h-40 resize-y bg-muted/30 leading-relaxed"
          />
          <NoteFooter draft={draft} error={error} isSaving={isSaving} />
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteFooter({
  draft,
  error,
  isSaving,
}: {
  draft: NoteDraft;
  error: string | undefined;
  isSaving: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p
        id="lesson-note-feedback"
        aria-live="polite"
        className={cn(
          "text-xs tabular-nums text-muted-foreground",
          draft.isNearLimit && "text-amber-600 dark:text-amber-500",
          (draft.isOverLimit || error) && "text-destructive"
        )}
      >
        {error ??
          `${draft.length.toLocaleString("en")} / ${draft.maxLength.toLocaleString("en")}`}
      </p>
      <Button type="submit" size="sm" disabled={isSaving || !draft.canSave}>
        {isSaving ? "Saving..." : "Save note"}
      </Button>
    </div>
  );
}

function SaveStatus({
  status,
  isSaving,
  updatedAt,
}: {
  status: NoteDraftStatus;
  isSaving: boolean;
  updatedAt: string | undefined;
}) {
  if (isSaving || status === "empty") return null;
  if (status === "unsaved") {
    return (
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <span className="size-1.5 rounded-full bg-amber-500" />
        Unsaved changes
      </span>
    );
  }
  return (
    <span
      suppressHydrationWarning
      className="flex items-center gap-1 text-xs text-muted-foreground"
    >
      <Check className="size-3 text-green-600" />
      Saved{updatedAt && ` ${formatRelativeTime(updatedAt)}`}
    </span>
  );
}
