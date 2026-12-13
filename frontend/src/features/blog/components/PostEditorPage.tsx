import {
  ArrowLeft,
  Bold,
  Italic,
  List,
  ListOrdered,
  Quote,
  Save,
  Send,
  ChevronDown,
  Check,
  Undo2,
  Redo2,
} from "lucide-react";
import type { Editor } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { useRef, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import AppSidebar from "@/components/layouts/AppSidebar";
import { Button } from "@/components/ui/button";
import { PostEditorSkeleton } from "@/features/blog/components/BlogSkeletons";
import AIAssistant from "@/features/blog/components/AIAssistant";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import ScrollDownButton from "@/features/blog/components/ScrollDownButton";

interface PostEditorPageProps {
  formId: string;
  title: string;
  content: string;
  editor: Editor | null;
  onTitleChange: (title: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  submitting: boolean;
  submitLabel: string;
  submittingLabel: string;
  statusText: string;
  error?: string;
  loading?: boolean;
  loadError?: string | null;
}

export default function PostEditorPage({
  formId,
  title,
  content,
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
  const editorContentRef = useRef<HTMLDivElement>(null);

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
    <SidebarProvider
      style={
        {
          "--sidebar-width": "17rem",
          "--sidebar-width-icon": "4.5rem",
        } as React.CSSProperties
      }
    >
      <AppSidebar />

      <SidebarInset className="min-w-0 bg-[#f3f8fc]">
        <header className="sticky top-0 z-20 flex min-h-16 flex-wrap items-center justify-between gap-x-3 gap-y-2 bg-[#f3f8fc]/90 px-4 py-2 backdrop-blur-xl sm:px-8 md:h-16 md:flex-nowrap md:py-0 md:bg-transparent md:backdrop-blur-none">
          <div className="order-1 flex items-center gap-3 md:order-none">
            <SidebarTrigger className="text-slate-600 hover:bg-sky-100 md:hidden" />
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate(-1)}
              className="text-slate-500 hover:bg-sky-100 hover:text-sky-900"
            >
              <ArrowLeft className="size-4" />
              <span className="hidden sm:inline">Back</span>
            </Button>
            <span className="hidden items-center gap-1.5 text-xs text-slate-400 sm:flex">
              <Save className="size-3.5" />
              {statusText}
            </span>
          </div>

          <div className="order-3 flex w-full min-w-0 items-center gap-2 md:order-none md:w-auto">
            <div className="min-w-0 flex-1 overflow-x-auto overscroll-x-contain rounded-lg md:flex-none md:overflow-visible">
              <div className="flex w-max flex-nowrap items-center gap-0.5 rounded-lg border border-sky-100 bg-white/80 p-1 shadow-sm sm:gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => editor?.chain().focus().undo().run()}
                  disabled={!editor?.can().undo()}
                  className="text-slate-500 hover:bg-sky-50"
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
                  className="text-slate-500 hover:bg-sky-50"
                  aria-label="Redo"
                  title="Redo"
                >
                  <Redo2 />
                </Button>
                <div className="mx-1 inline-block h-5 w-px align-middle bg-sky-100" />

                <div>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="gap-2 px-2 text-slate-600 hover:bg-sky-50"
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
                          className="focus:bg-sky-100 focus:text-sky-900"
                        >
                          {item.label}
                          {currentStyle === item.label && (
                            <Check className="ml-auto size-4" />
                          )}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <div className="mx-1 inline-block h-5 w-px align-middle bg-sky-100" />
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
                    action: () => editor?.chain().focus().toggleBulletList().run(),
                  },
                  {
                    label: "Numbered list",
                    icon: ListOrdered,
                    active: "orderedList",
                    action: () => editor?.chain().focus().toggleOrderedList().run(),
                  },
                  {
                    label: "Quote",
                    icon: Quote,
                    active: "blockquote",
                    action: () => editor?.chain().focus().toggleBlockquote().run(),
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
                        ? "bg-sky-100 text-sky-900"
                        : "text-slate-500 hover:bg-sky-50"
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

          <div className="order-2 ml-auto flex items-center gap-2 md:order-none md:ml-0">
            <Button
              type="button"
              variant="ghost"
              onClick={() => navigate(-1)}
              className="text-slate-500 hover:bg-sky-100"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              form={formId}
              disabled={submitting || loading || Boolean(loadError)}
              className="bg-sky-800 text-white hover:bg-sky-900"
            >
              {submitting ? submittingLabel : submitLabel}
              {!submitting &&
                (submitLabel === "Publish" ? (
                  <Send className="ml-2 size-4" />
                ) : (
                  <Save className="ml-2 size-4" />
                ))}
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl px-6 pb-16 pt-12 sm:px-10 lg:pt-6">
          {loading ? (
            <PostEditorSkeleton />
          ) : loadError ? (
            <div className="rounded-lg border border-red-100 bg-white px-5 py-4 text-sm text-red-700">
              {loadError}
            </div>
          ) : (
            <form id={formId} onSubmit={onSubmit} className="flex flex-col">
            <div className="pb-2">
              <input
                id="story-title"
                value={title}
                onChange={(event) => onTitleChange(event.target.value)}
                placeholder="Untitled"
                maxLength={200}
                required
                aria-label="Story title"
                className="w-full border-0 bg-transparent p-0 text-4xl font-semibold tracking-tight text-slate-900 outline-none placeholder:text-slate-300 focus:ring-0 sm:text-5xl"
              />
            </div>

            <div
              ref={editorContentRef}
              className="order-3 min-h-[500px] text-slate-700"
            >
              <EditorContent editor={editor} />
            </div>

            <ScrollDownButton
              contentRef={editorContentRef}
              hasContent={Boolean(content.trim())}
            />

            {error && (
              <p
                role="alert"
                className="order-4 mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}
            </form>
          )}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
