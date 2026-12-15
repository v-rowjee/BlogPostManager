import { Markdown } from "@tiptap/markdown";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

import { toast } from "@/components/ui/toast-manager";
import PostEditorPage from "@/features/blog/components/PostEditorPage";
import { EDITOR_CLASSES } from "@/features/blog/editor-classes";
import PublishSuccessDialog from "@/features/blog/components/PublishSuccessDialog";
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
  const [error, setError] = useState("");
  const [publishedPostId, setPublishedPostId] = useState<string | null>(null);

  const showError = (message: string) => {
    setError(message);
    toast.add({
      title: "Unable to publish story",
      description: message,
      type: "error",
    });
  };

  const editor = useEditor({
    extensions: editorExtensions,
    content: draft.content,
    contentType: "markdown",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        "aria-label": "Story content",
        class:
          EDITOR_CLASSES,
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
    if (publishedPostId || (!draft.title && !draft.content)) return;

    const timeout = window.setTimeout(() => {
      localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
    }, 500);

    return () => window.clearTimeout(timeout);
  }, [draft, publishedPostId]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const content = (editor?.getMarkdown() ?? draft.content).trim();

    if (draft.title.trim().length < 3) {
      showError("Your title needs at least 3 characters.");
      return;
    }

    if (content.length < 10) {
      showError("Your story needs at least 10 characters.");
      return;
    }

    if (content.length > 10000) {
      showError("Your story cannot exceed 10,000 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const post = await createPost({
        title: draft.title.trim(),
        content,
      });

      localStorage.removeItem(DRAFT_STORAGE_KEY);
      setPublishedPostId(post.id);
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : "Something went wrong while publishing.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <PostEditorPage
        formId="create-post-form"
        title={draft.title}
        editor={editor}
        onTitleChange={(title) =>
          setDraft((current) => ({ ...current, title }))
        }
        onSubmit={handleSubmit}
        submitting={submitting}
        submitLabel="Publish"
        submittingLabel="Publishing"
        error={error}
      />
      <PublishSuccessDialog
        open={submitting || Boolean(publishedPostId)}
        publishing={submitting}
        onViewStory={() => {
          if (publishedPostId) {
            navigate(`/posts/${publishedPostId}`, { replace: true });
          }
        }}
        onGoHome={() => navigate("/", { replace: true })}
      />
    </>
  );
}
