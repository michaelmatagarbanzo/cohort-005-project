import { useId, useState } from "react";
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
  // The server's error is about the text that was submitted; once the Student
  // edits it, the error no longer describes what is in the box.
  const [submittedText, setSubmittedText] = useState<string | null>(null);
  const titleId = useId();
  const feedbackId = useId();
  const draft = describeNoteDraft(text, note?.body ?? null);
  const isSaving = fetcher.state !== "idle";
  const error = text === submittedText ? fetcher.data?.error : undefined;

  return (
    <Card className="mb-8 gap-4">
      <NoteHeader
        titleId={titleId}
        status={draft.status}
        isSaving={isSaving}
        updatedAt={note?.updatedAt}
      />

      <CardContent>
        <fetcher.Form
          method="post"
          className="space-y-3"
          onSubmit={() => setSubmittedText(text)}
        >
          <input type="hidden" name="intent" value="save-note" />
          <Textarea
            name="body"
            aria-labelledby={titleId}
            aria-invalid={draft.isOverLimit || !!error}
            aria-describedby={feedbackId}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Key ideas, questions to come back to, code to try..."
            className="min-h-40 resize-y bg-muted/30 leading-relaxed"
          />
          <NoteFooter
            id={feedbackId}
            draft={draft}
            error={error}
            isSaving={isSaving}
          />
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteHeader({
  titleId,
  status,
  isSaving,
  updatedAt,
}: {
  titleId: string;
  status: NoteDraftStatus;
  isSaving: boolean;
  updatedAt: string | undefined;
}) {
  return (
    <CardHeader>
      <CardTitle>
        <h2 id={titleId} className="flex items-center gap-2">
          <NotebookPen className="size-4 text-muted-foreground" />
          Your notes
        </h2>
      </CardTitle>
      <CardDescription className="flex items-center gap-1.5">
        <Lock className="size-3" />
        Private to you. Instructors and other students can't see them.
      </CardDescription>
      <CardAction>
        <SaveStatus status={status} isSaving={isSaving} updatedAt={updatedAt} />
      </CardAction>
    </CardHeader>
  );
}

function NoteFooter({
  id,
  draft,
  error,
  isSaving,
}: {
  id: string;
  draft: NoteDraft;
  error: string | undefined;
  isSaving: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <p
        id={id}
        aria-live="polite"
        className={cn(
          "text-xs tabular-nums text-muted-foreground",
          draft.isNearLimit && "text-amber-600 dark:text-amber-500",
          (draft.isOverLimit || error) && "text-destructive"
        )}
      >
        {error ?? feedbackText(draft)}
      </p>
      <Button type="submit" size="sm" disabled={isSaving || !draft.canSave}>
        {isSaving ? "Saving..." : "Save note"}
      </Button>
    </div>
  );
}

function feedbackText(draft: NoteDraft) {
  // There is no way to delete a Note, so a cleared box can't be saved; say so
  // rather than leave a disabled button next to "Unsaved changes".
  if (draft.length === 0 && draft.status === "unsaved") {
    return "A note can't be empty. Your saved note is kept.";
  }
  return `${draft.length.toLocaleString("en")} / ${draft.maxLength.toLocaleString("en")}`;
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
