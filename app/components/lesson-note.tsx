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
  type NoteDraftLimit,
  type NoteDraftStatus,
} from "~/modules/note-body";

export type SavedNote = { body: string; updatedAt: string } | null;

type SaveState = {
  status: NoteDraftStatus;
  isSaving: boolean;
  updatedAt: string | undefined;
};

export function LessonNote({ note }: { note: SavedNote }) {
  const fetcher = useFetcher<{ ok: boolean; error?: string }>();
  const [text, setText] = useState(note?.body ?? "");
  const [submittedText, setSubmittedText] = useState<string | null>(null);
  const titleId = useId();
  const messageId = useId();
  const counterId = useId();
  const draft = describeNoteDraft(text, note?.body ?? null);
  const save: SaveState = {
    status: draft.status,
    isSaving: fetcher.state !== "idle",
    updatedAt: note?.updatedAt,
  };
  const errorForCurrentText =
    text === submittedText ? fetcher.data?.error : undefined;

  return (
    <Card className="mb-8 gap-4">
      <NoteHeader titleId={titleId} save={save} />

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
            aria-invalid={draft.limit === "over" || !!errorForCurrentText}
            aria-describedby={`${messageId} ${counterId}`}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Key ideas, questions to come back to, code to try..."
            className="min-h-40 resize-y bg-muted/30 leading-relaxed"
          />
          <NoteFooter
            messageId={messageId}
            counterId={counterId}
            draft={draft}
            error={errorForCurrentText}
            isSaving={save.isSaving}
          />
        </fetcher.Form>
      </CardContent>
    </Card>
  );
}

function NoteHeader({ titleId, save }: { titleId: string; save: SaveState }) {
  return (
    <CardHeader>
      <CardTitle id={titleId} className="flex items-center gap-2">
        <NotebookPen className="size-4 text-muted-foreground" />
        Your notes
      </CardTitle>
      <CardDescription className="flex items-center gap-1.5">
        <Lock className="size-3" />
        Private to you. Instructors and other students can't see them.
      </CardDescription>
      <CardAction>
        <SaveStatus save={save} />
      </CardAction>
    </CardHeader>
  );
}

const LIMIT_TONE: Record<NoteDraftLimit, string> = {
  within: "text-muted-foreground",
  near: "text-amber-600 dark:text-amber-500",
  over: "text-destructive",
};

function NoteFooter({
  messageId,
  counterId,
  draft,
  error,
  isSaving,
}: {
  messageId: string;
  counterId: string;
  draft: NoteDraft;
  error: string | undefined;
  isSaving: boolean;
}) {
  const message = error ?? blockerMessage(draft);

  return (
    <div className="flex items-center justify-between gap-3">
      <p
        id={messageId}
        aria-live="polite"
        className={cn(
          "text-xs",
          error || draft.limit === "over"
            ? "text-destructive"
            : "text-muted-foreground"
        )}
      >
        {message}
      </p>
      <div className="flex shrink-0 items-center gap-3">
        <span
          id={counterId}
          className={cn("text-xs tabular-nums", LIMIT_TONE[draft.limit])}
        >
          {draft.length.toLocaleString("en")} /{" "}
          {draft.maxLength.toLocaleString("en")}
        </span>
        <Button
          type="submit"
          size="sm"
          disabled={isSaving || draft.blocker !== null}
        >
          {isSaving ? "Saving..." : "Save note"}
        </Button>
      </div>
    </div>
  );
}

function blockerMessage(draft: NoteDraft) {
  if (draft.blocker === "too-long") return "Shorten your note to save it.";
  if (draft.blocker !== "empty") return null;
  if (draft.status === "unsaved") {
    return "A note can't be empty. Your saved note is kept.";
  }
  return "Write something to save a note.";
}

function SaveStatus({ save }: { save: SaveState }) {
  if (save.isSaving || save.status === "empty") return null;
  if (save.status === "unsaved") {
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
      Saved{save.updatedAt && ` ${formatRelativeTime(save.updatedAt)}`}
    </span>
  );
}
