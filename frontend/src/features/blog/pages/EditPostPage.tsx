import { Markdown } from "@tiptap/markdown";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import NotFoundPage from "@/components/shared/NotFoundPage";
import { toast } from "@/components/ui/toast-manager";
import { BlogPostSkeleton } from "@/features/blog/components/BlogSkeletons";
import PostEditorPage from "@/features/blog/components/PostEditorPage";
import { EDITOR_CLASSES } from "@/features/blog/editor-classes";
import { isPostOwnedByUser } from "@/features/blog/post-permissions";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

const editorExtensions = [StarterKit, Markdown];

interface EditDraft {
  title: string;
  content: string;
}

export default function EditPostPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const post = useBlogStore((state) => state.currentPost);
  const loading = useBlogStore((state) => state.loading);
  const error = useBlogStore((state) => state.error);
  const fetchPostById = useBlogStore((state) => state.fetchPostById);
  const updatePost = useBlogStore((state) => state.updatePost);

  const [draft, setDraft] = useState<EditDraft>({
    title: "",
    content: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [loadedPostId, setLoadedPostId] = useState<string | null>(null);
  const isOwner = isPostOwnedByUser(post, user?.userId);

  const showError = (message: string) => {
    setFormError(message);
    toast.add({
      title: "Unable to update story",
      description: message,
      type: "error",
    });
  };

  useEffect(() => {
    let active = true;
    if (id) {
      void fetchPostById(id).then((fetchError) => {
        if (active && fetchError) {
          toast.add({
            title: "Unable to load story",
            description: fetchError.message,
            type: "error",
          });
        }
      });
    }

    return () => {
      active = false;
    };
  }, [id, fetchPostById]);

  const editor = useEditor({
    extensions: editorExtensions,
    content: "",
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
    if (
      !post ||
      post.id !== id ||
      !isOwner ||
      loadedPostId === post.id ||
      !editor
    ) {
      return;
    }

    setDraft({ title: post.title, content: post.content });
    editor.commands.setContent(post.content, {
      contentType: "markdown",
      emitUpdate: false,
    });
    setLoadedPostId(post.id);
  }, [post, id, editor, loadedPostId, isOwner]);

  if (!id) {
    return <NotFoundPage />;
  }

  if (post?.id === id && !isOwner) {
    return <NotFoundPage />;
  }

  if (!post || post.id !== id) {
    return error && !loading ? (
      <main className="min-h-svh bg-background px-6 py-12">
        <p
          role="alert"
          className="mx-auto max-w-2xl rounded-xl border border-red-200 bg-card px-5 py-4 text-sm text-destructive"
        >
          {error}
        </p>
      </main>
    ) : (
      <main className="min-h-svh bg-background px-6 py-12">
        <div className="mx-auto max-w-2xl">
          <BlogPostSkeleton />
        </div>
      </main>
    );
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (!id) {
      showError("This story could not be found.");
      return;
    }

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
      const updatedPost = await updatePost(id, {
        title: draft.title.trim(),
        content,
      });
      toast.add({
        title: "Story updated",
        description: "Your changes have been saved.",
        type: "info",
      });
      navigate(`/posts/${updatedPost.id}`);
    } catch (err) {
      showError(
        err instanceof Error
          ? err.message
          : "Something went wrong while saving.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PostEditorPage
      formId="edit-post-form"
      title={draft.title}
      editor={editor}
      onTitleChange={(title) =>
        setDraft((current) => ({ ...current, title }))
      }
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Save"
      submittingLabel="Saving"
      statusText="Editing"
      error={formError}
    />
  );
}
