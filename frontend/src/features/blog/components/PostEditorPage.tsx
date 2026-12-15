import type { Editor } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import {
  ArrowLeft,
  Bold,
  Check,
  ChevronDown,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Save,
  Send,
  Undo2,
} from "lucide-react";
import { type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import AppShell from "@/components/layouts/AppShell";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarTrigger } from "@/components/ui/sidebar";
import AIAssistant from "@/features/blog/components/AIAssistant";
import { PostEditorSkeleton } from "@/features/blog/components/BlogSkeletons";

interface PostEditorPageProps {
  formId: string;
  title: string;
  editor: Editor | null;
  onTitleChange: (title: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitting: boolean;
  submitLabel: string;
  submittingLabel: string;
  statusText?: string;
  error?: string;
  loading?: boolean;
  loadError?: string | null;
}

export default function PostEditorPage({
  formId,
  title,
  editor,
  onTitleChange,
  onSubmit,
  submitting,
  submitLabel,
  submittingLabel,
  statusText,
  error,
  loading = false,
  loadError,
}: PostEditorPageProps) {
  const navigate = useNavigate();

  const currentStyle = editor?.isActive("heading", { level: 1 })
    ? "Heading 1"
    : editor?.isActive("heading", { level: 2 })
      ? "Heading 2"
      : editor?.isActive("heading", { level: 3 })
        ? "Heading 3"
        : "Paragraph";

  const setTextStyle = (style: string) => {
    if (!editor) return;

    switch (style) {
      case "1":
        editor.chain().focus().toggleHeading({ level: 1 }).run();
        break;
      case "2":
        editor.chain().focus().toggleHeading({ level: 2 }).run();
        break;
      case "3":
        editor.chain().focus().toggleHeading({ level: 3 }).run();
        break;
      default:
        editor.chain().focus().setParagraph().run();
    }
  };

  return (
    <AppShell>
        <div className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border bg-background px-4 py-2.5 sm:px-6 xl:flex-nowrap">
          <div className="order-1 flex items-center gap-2 xl:order-none">
            <SidebarTrigger className="size-9 text-secondary-foreground hover:bg-muted md:hidden" />
            <Button
              variant="ghost"
              onClick={() => navigate(-1)}
              className="h-9 text-secondary-foreground hover:bg-muted hover:text-foreground"
              aria-label="Back"
            >
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Back</span>
            </Button>
            {statusText && (
              <span className="hidden font-mono text-xs whitespace-nowrap text-muted-foreground sm:inline">
                {statusText}
              </span>
            )}
          </div>

          <div className="order-3 flex w-full min-w-0 items-center gap-2 xl:order-none xl:w-auto">
            <div className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain rounded-lg lg:flex-none">
              <div className="flex w-max flex-nowrap items-center gap-0.5 rounded-lg border border-border bg-card p-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => editor?.chain().focus().undo().run()}
                  disabled={!editor?.can().undo()}
                  className="text-secondary-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Undo"
                  title="Undo"
                >
                  <Undo2 />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => editor?.chain().focus().redo().run()}
                  disabled={!editor?.can().redo()}
                  className="text-secondary-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Redo"
                  title="Redo"
                >
                  <Redo2 />
                </Button>
                <div className="mx-1 inline-block h-5 w-px align-middle bg-border" />

                <div>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="gap-2 px-2 text-secondary-foreground hover:bg-muted hover:text-foreground"
                        />
                      }
                    >
                      {currentStyle}
                      <ChevronDown className="size-3.5" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="min-w-40">
                      {[
                        { label: "Paragraph", value: "paragraph" },
                        { label: "Heading 1", value: "1" },
                        { label: "Heading 2", value: "2" },
                        { label: "Heading 3", value: "3" },
                      ].map((item) => (
                        <DropdownMenuItem
                          key={item.value}
                          onClick={() => setTextStyle(item.value)}
                          className="focus:bg-accent focus:text-accent-foreground"
                        >
                          {item.label}
                          {currentStyle === item.label && (
                            <Check className="ml-auto size-4" />
                          )}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <div className="mx-1 inline-block h-5 w-px align-middle bg-border" />
                </div>

                {[
                  {
                    label: "Bold",
                    icon: Bold,
                    active: "bold",
                    action: () => editor?.chain().focus().toggleBold().run(),
                  },
                  {
                    label: "Italic",
                    icon: Italic,
                    active: "italic",
                    action: () => editor?.chain().focus().toggleItalic().run(),
                  },
                  {
                    label: "Bullet list",
                    icon: List,
                    active: "bulletList",
                    action: () =>
                      editor?.chain().focus().toggleBulletList().run(),
                  },
                  {
                    label: "Numbered list",
                    icon: ListOrdered,
                    active: "orderedList",
                    action: () =>
                      editor?.chain().focus().toggleOrderedList().run(),
                  },
                  {
                    label: "Quote",
                    icon: Quote,
                    active: "blockquote",
                    action: () =>
                      editor?.chain().focus().toggleBlockquote().run(),
                  },
                ].map(({ label, icon: Icon, active, action }) => (
                  <Button
                    key={label}
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={action}
                    disabled={!editor}
                    aria-pressed={editor?.isActive(active) ?? false}
                    className={
                      editor?.isActive(active)
                        ? "bg-accent text-accent-foreground hover:bg-accent"
                        : "text-secondary-foreground hover:bg-muted hover:text-foreground"
                    }
                    aria-label={label}
                  >
                    <Icon />
                  </Button>
                ))}
              </div>
            </div>
            <AIAssistant
              editor={editor}
              title={title}
              onTitleChange={onTitleChange}
            />
          </div>

          <div className="order-2 ml-auto flex items-center gap-2 xl:order-none xl:ml-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate(-1)}
              className="h-9 text-secondary-foreground hover:bg-muted hover:text-foreground"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              disabled={submitting || loading || Boolean(loadError)}
              className="h-9 px-4"
            >
              {submitting ? submittingLabel : submitLabel}
              {!submitting &&
                (submitLabel === "Publish" ? (
                  <Send className="size-4" />
                ) : (
                  <Save className="size-4" />
                ))}
            </Button>
          </div>
        </div>

        <main className="mx-auto w-full max-w-2xl px-5 pt-10 pb-24 sm:px-0 sm:pt-16">
          {loading ? (
            <PostEditorSkeleton />
          ) : loadError ? (
            <div className="rounded-xl border border-red-200 bg-card px-5 py-4 text-sm text-destructive">
              {loadError}
            </div>
          ) : (
            <form id={formId} onSubmit={onSubmit} className="flex flex-col">
              <div className="pb-4">
                <textarea
                  id="story-title"
                  rows={1}
                  value={title}
                  onChange={(event) =>
                    onTitleChange(event.target.value.replace(/\s*\n\s*/g, " "))
                  }
                  onKeyDown={(event) => {
                    // Titles wrap but stay one line, so Enter submits as before.
                    if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                  placeholder="Untitled"
                  maxLength={200}
                  required
                  aria-label="Story title"
                  className="field-sizing-content w-full resize-none border-0 bg-transparent p-0 pb-1 supports-[field-sizing:content]:overflow-hidden font-serif text-[34px] leading-[1.1] font-medium text-foreground outline-none placeholder:text-foreground/25 focus:ring-0 sm:text-[48px] sm:leading-[1.06]"
                />
              </div>

              <div className="order-3 min-h-[500px]">
                <EditorContent editor={editor} />
              </div>

              {error && (
                <p
                  role="alert"
                  className="order-4 mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-destructive"
                >
                  {error}
                </p>
              )}
            </form>
          )}
        </main>
    </AppShell>
  );
}
