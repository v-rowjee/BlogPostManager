import {
  Check,
  ChevronDown,
  LoaderCircle,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { aiService, type AITone } from "@/services/ai.service";

type AIAction =
  | "improve"
  | "continue"
  | "summarise"
  | "suggest-titles"
  | "change-tone";

interface EditorSnapshot {
  content: string;
  document: string;
  from: number;
  to: number;
  hasSelection: boolean;
  title: string;
}

interface AIAssistantProps {
  editor: Editor | null;
  title: string;
  onTitleChange: (title: string) => void;
}

const actionLabels: Record<AIAction, string> = {
  improve: "Improve writing",
  continue: "Continue writing",
  summarise: "Summarise",
  "suggest-titles": "Suggest titles",
  "change-tone": "Change tone",
};

const tones: { label: string; value: AITone }[] = [
  { label: "Professional", value: "professional" },
  { label: "Casual", value: "casual" },
  { label: "Engaging", value: "engaging" },
  { label: "Academic", value: "academic" },
];

export default function AIAssistant({
  editor,
  title,
  onTitleChange,
}: AIAssistantProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [action, setAction] = useState<AIAction | null>(null);
  const [tone, setTone] = useState<AITone>("professional");
  const [result, setResult] = useState<string | null>(null);
  const [titles, setTitles] = useState<string[]>([]);
  const [selectedTitle, setSelectedTitle] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const snapshotRef = useRef<EditorSnapshot | null>(null);
  const requestInFlightRef = useRef(false);

  const getSnapshot = (): EditorSnapshot | null => {
    if (!editor) return null;

    const selection = editor.state.selection;
    const hasSelection = !selection.empty;
    const selectedContent = hasSelection
      ? editor.markdown?.serialize({
          type: "doc",
          content: editor.state.doc.slice(selection.from, selection.to).content.toJSON(),
        })
      : editor.getMarkdown();
    const content = selectedContent?.trim() ?? "";

    if (!content) {
      setError("Add some story content before using the AI assistant.");
      setDialogOpen(true);
      setAction(null);
      return null;
    }

    return {
      content,
      document: JSON.stringify(editor.state.doc.toJSON()),
      from: selection.from,
      to: selection.to,
      hasSelection,
      title,
    };
  };

  const runAction = async (requestedAction: AIAction) => {
    if (requestInFlightRef.current) return;

    const snapshot = getSnapshot();
    if (!snapshot) return;

    requestInFlightRef.current = true;
    snapshotRef.current = snapshot;
    setAction(requestedAction);
    setResult(null);
    setTitles([]);
    setSelectedTitle("");
    setError("");
    setIsLoading(true);
    setDialogOpen(true);

    try {
      if (requestedAction === "suggest-titles") {
        const response = await aiService.suggestTitles(snapshot.content);
        setTitles(response.titles);
        setSelectedTitle(response.titles[0] ?? "");
      } else {
        const response = requestedAction === "improve"
          ? await aiService.improve(snapshot.content)
          : requestedAction === "continue"
            ? await aiService.continue(snapshot.content)
            : requestedAction === "summarise"
              ? await aiService.summarise(snapshot.content)
              : await aiService.changeTone(snapshot.content, tone);
        setResult(response.text);
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "The AI request failed. Please try again.",
      );
    } finally {
      requestInFlightRef.current = false;
      setIsLoading(false);
    }
  };

  const openToneDialog = () => {
    setAction("change-tone");
    setResult(null);
    setTitles([]);
    setError("");
    setDialogOpen(true);
  };

  const acceptResult = () => {
    if (!editor || !action || !snapshotRef.current) return;

    const snapshot = snapshotRef.current;
    if (JSON.stringify(editor.state.doc.toJSON()) !== snapshot.document) {
      setError("Your story changed while the AI response was being generated. Run the action again to avoid replacing your edits.");
      return;
    }

    if (action === "suggest-titles") {
      if (title !== snapshot.title) {
        setError("Your title changed while suggestions were being generated. Run the action again to avoid replacing your edit.");
        return;
      }
      if (!selectedTitle) return;
      onTitleChange(selectedTitle);
      setDialogOpen(false);
      return;
    }

    if (!result) return;

    let from = snapshot.from;
    let to = snapshot.to;
    let replacement = result;

    if (!snapshot.hasSelection && action !== "continue") {
      from = 0;
      to = editor.state.doc.content.size;
    } else if (action === "continue" && snapshot.hasSelection) {
      replacement = `${snapshot.content}\n\n${result.trim()}`;
    } else if (action === "continue") {
      to = from;
      replacement = `\n\n${result.trim()}`;
    }

    const applied = editor
      .chain()
      .focus()
      .insertContentAt({ from, to }, replacement, { contentType: "markdown" })
      .run();

    if (!applied) {
      setError("The generated content could not be applied. Your story has not been changed.");
      return;
    }

    setDialogOpen(false);
  };

  const rejectResult = () => {
    setDialogOpen(false);
    setResult(null);
    setTitles([]);
    setError("");
    snapshotRef.current = null;
  };

  return (
    <>
      <div className="shrink-0 rounded-lg border border-border bg-card p-1">
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!editor || isLoading}
                aria-label="AI writing assistant"
                className="gap-1.5 px-2.5 text-accent-foreground hover:bg-accent hover:text-accent-foreground"
              />
            }
          >
            Assist
            <ChevronDown className="size-3.5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            {(["improve", "continue", "summarise", "suggest-titles"] as const).map(
              (item) => (
                <DropdownMenuItem
                  key={item}
                  disabled={isLoading}
                  onClick={() => void runAction(item)}
                  className="focus:bg-accent focus:text-accent-foreground"
                >
                  {actionLabels[item]}
                </DropdownMenuItem>
              ),
            )}
            <DropdownMenuItem
              disabled={isLoading}
              onClick={openToneDialog}
              className="focus:bg-accent focus:text-accent-foreground"
            >
              Change tone
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          if (isLoading && !open) return;
          if (open) setDialogOpen(true);
          else rejectResult();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {action ? actionLabels[action] : "Writing assistant"}
            </DialogTitle>
            <DialogDescription>
              Nothing changes in your story until you accept
            </DialogDescription>
          </DialogHeader>

          {action === "change-tone" && result === null && !isLoading && !error && (
            <div className="grid gap-2 text-sm font-medium text-foreground">
              <span>Writing tone</span>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="outline"
                      className="h-9 w-full justify-between bg-card font-normal"
                    />
                  }
                >
                  {tones.find((option) => option.value === tone)?.label}
                  <ChevronDown className="size-4 text-muted-foreground" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-full min-w-48">
                  {tones.map((option) => (
                    <DropdownMenuItem
                      key={option.value}
                      onClick={() => setTone(option.value)}
                      className="focus:bg-accent focus:text-accent-foreground"
                    >
                      {option.label}
                      {tone === option.value && (
                        <Check className="ml-auto size-4" />
                      )}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}

          {isLoading && (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground" role="status">
              <LoaderCircle className="size-4 animate-spin text-link motion-reduce:animate-none" />
              Writing a suggestion
            </div>
          )}

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}

          {result !== null && (
            <div className="max-h-80 overflow-y-auto rounded-lg border border-border bg-background p-4 font-serif text-[16px] leading-7 text-foreground">
              <div className="whitespace-pre-wrap">{result}</div>
            </div>
          )}

          {titles.length > 0 && (
            <div className="grid max-h-80 gap-2 overflow-y-auto">
              {titles.map((suggestedTitle) => (
                <button
                  key={suggestedTitle}
                  type="button"
                  aria-pressed={selectedTitle === suggestedTitle}
                  onClick={() => setSelectedTitle(suggestedTitle)}
                  className={
                    selectedTitle === suggestedTitle
                      ? "rounded-lg border border-ring bg-accent px-3 py-2 text-left font-serif text-[16px] text-accent-foreground"
                      : "rounded-lg border border-border bg-card px-3 py-2 text-left font-serif text-[16px] text-foreground transition-colors hover:bg-muted"
                  }
                >
                  {suggestedTitle}
                </button>
              ))}
            </div>
          )}

          <DialogFooter>
            {action === "change-tone" && result === null && !isLoading && !error ? (
              <>
                <Button type="button" variant="outline" onClick={rejectResult}>
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={() => void runAction("change-tone")}
                >
                  Generate rewrite
                </Button>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  onClick={rejectResult}
                  disabled={isLoading}
                >
                  Reject
                </Button>
                <Button
                  type="button"
                  onClick={acceptResult}
                  disabled={
                    isLoading ||
                    (action === "suggest-titles" ? titles.length === 0 : result === null)
                  }
                >
                  Accept
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
