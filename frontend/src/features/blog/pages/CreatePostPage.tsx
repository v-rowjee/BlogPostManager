
import {
  ArrowDown,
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
} from "lucide-react";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import AppSidebar from "@/components/layouts/AppSidebar";
import { Button } from "@/components/ui/button";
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
import { useBlogStore } from "@/stores/blog.store";

const DRAFT_STORAGE_KEY = "folio-create-post-draft";
const editorExtensions = [StarterKit, Markdown];

interface Draft {
  title: string;
  content: string;
}

export default function CreatePostPage() {
  const navigate = useNavigate();
  const createPost = useBlogStore((state) => state.createPost);

  const [draft, setDraft] = useState<Draft>(() => {
    try {
      const savedDraft = localStorage.getItem(DRAFT_STORAGE_KEY);
      return savedDraft
        ? (JSON.parse(savedDraft) as Draft)
        : { title: "", content: "" };
    } catch {
      return { title: "", content: "" };
    }
  });

  const [submitting, setSubmitting] = useState(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [error, setError] = useState("");
  const [hasMoreContentBelow, setHasMoreContentBelow] = useState(false);

  const editor = useEditor({
    extensions: editorExtensions,
    content: draft.content,
    contentType: "markdown",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": "Story content",
        class:
          "min-h-[500px] text-base leading-8 text-slate-700 outline-none placeholder:text-slate-400 [&_h1]:my-6 [&_h1]:text-3xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-slate-900 [&_h2]:my-5 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-slate-900 [&_h3]:my-4 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-slate-900 [&_p]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:border-l-4 [&_blockquote]:border-sky-200 [&_blockquote]:pl-4",
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      const content = currentEditor.getMarkdown();
      setDraft((current) =>
        current.content === content ? current : { ...current, content },
      );
    },
  });

  useEffect(() => {
    if (!draft.title && !draft.content) return;

    const timeout = window.setTimeout(() => {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
      setSavedAt(new Date());
    }, 500);

    return () => window.clearTimeout(timeout);
  }, [draft]);

  useEffect(() => {
    const updateContentHint = () => {
      const lastBlock = editor?.view.dom.lastElementChild;
      setHasMoreContentBelow(
        Boolean(
          draft.content.trim() &&
            lastBlock &&
            lastBlock.getBoundingClientRect().bottom > window.innerHeight,
        ),
      );
    };

    window.addEventListener("scroll", updateContentHint, { passive: true });
    window.addEventListener("resize", updateContentHint);
    updateContentHint();

    return () => {
      window.removeEventListener("scroll", updateContentHint);
      window.removeEventListener("resize", updateContentHint);
    };
  }, [draft.content, editor]);

  const words = draft.content.trim()
    ? draft.content.trim().split(/\s+/).length
    : 0;

  const readingTime = Math.max(1, Math.ceil(words / 200));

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const content = (editor?.getMarkdown() ?? draft.content).trim();

    if (draft.title.trim().length < 3) {
      setError("Your title needs at least 3 characters.");
      return;
    }

    if (content.length < 10) {
      setError("Your story needs at least 10 characters.");
      return;
    }

    if (content.length > 10000) {
      setError("Your story cannot exceed 10,000 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const post = await createPost({
        title: draft.title.trim(),
        content,
      });

      localStorage.removeItem(DRAFT_STORAGE_KEY);
      navigate(`/posts/${post.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while publishing.",
      );
    } finally {
      setSubmitting(false);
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
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between bg-[#f3f8fc]/90 px-4 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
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

            <span className="hidden text-xs text-slate-400 sm:flex sm:items-center sm:gap-1.5">
              <Save className="size-3.5" />
              {savedAt ? "Draft saved" : "Draft"}
            </span>
          </div>

          <div className="flex items-center gap-2">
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
              form="create-post-form"
              disabled={submitting}
              className="bg-sky-800 text-white hover:bg-sky-900"
            >
              {submitting ? "Publishing..." : "Publish"}
              {!submitting && <Send className="ml-2 size-4" />}
            </Button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-4xl px-6 pb-16 pt-12 sm:px-10 lg:pt-16">
          <form id="create-post-form" onSubmit={handleSubmit}>
            <div className="mb-8">
              <p className="mb-4 text-xs font-medium uppercase tracking-[0.18em] text-sky-700">
                NEW STORY
              </p>

              <input
                id="story-title"
                value={draft.title}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    title: event.target.value,
                  }))
                }
                placeholder="Untitled"
                maxLength={200}
                required
                aria-label="Story title"
                className="w-full border-0 bg-transparent p-0 text-4xl font-semibold tracking-tight text-slate-900 outline-none placeholder:text-slate-300 focus:ring-0 sm:text-5xl"
              />

              <p className="mt-3 text-xs text-slate-400">
                {draft.title.length}/200 characters
              </p>
            </div>

            <div className="sticky top-16 z-10 mb-7 flex w-full flex-wrap items-center gap-1 rounded-xl border border-sky-100 bg-white/80 p-2 shadow-sm">
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="gap-2 text-slate-600 hover:bg-sky-50"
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

              <div className="mx-1 h-5 w-px bg-sky-100" />

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => editor?.chain().focus().toggleBold().run()}
                disabled={!editor}
                aria-pressed={editor?.isActive("bold") ?? false}
                className={editor?.isActive("bold") ? "bg-sky-100 text-sky-900" : "text-slate-500 hover:bg-sky-50"}
                aria-label="Bold"
              >
                <Bold />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => editor?.chain().focus().toggleItalic().run()}
                disabled={!editor}
                aria-pressed={editor?.isActive("italic") ?? false}
                className={editor?.isActive("italic") ? "bg-sky-100 text-sky-900" : "text-slate-500 hover:bg-sky-50"}
                aria-label="Italic"
              >
                <Italic />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => editor?.chain().focus().toggleBulletList().run()}
                disabled={!editor}
                aria-pressed={editor?.isActive("bulletList") ?? false}
                className={editor?.isActive("bulletList") ? "bg-sky-100 text-sky-900" : "text-slate-500 hover:bg-sky-50"}
                aria-label="Bullet list"
              >
                <List />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                disabled={!editor}
                aria-pressed={editor?.isActive("orderedList") ?? false}
                className={editor?.isActive("orderedList") ? "bg-sky-100 text-sky-900" : "text-slate-500 hover:bg-sky-50"}
                aria-label="Numbered list"
              >
                <ListOrdered />
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => editor?.chain().focus().toggleBlockquote().run()}
                disabled={!editor}
                aria-pressed={editor?.isActive("blockquote") ?? false}
                className={editor?.isActive("blockquote") ? "bg-sky-100 text-sky-900" : "text-slate-500 hover:bg-sky-50"}
                aria-label="Quote"
              >
                <Quote />
              </Button>

              <span className="ml-auto px-2 text-xs text-slate-400">
                {words} words · {readingTime} min read
              </span>
            </div>

            <EditorContent
              editor={editor}
              className="min-h-[500px] text-slate-700"
            />

            {hasMoreContentBelow && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Scroll down to see more text"
                onClick={() =>
                  window.scrollBy({
                    top: window.innerHeight * 0.75,
                    behavior: "smooth",
                  })
                }
                className="fixed bottom-6 right-6 z-30 size-11 rounded-xl border-sky-200 bg-white/95 text-sky-800 shadow-lg backdrop-blur hover:bg-sky-50"
              >
                <ArrowDown className="size-5" />
              </Button>
            )}

            {error && (
              <p
                role="alert"
                className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </p>
            )}
          </form>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
