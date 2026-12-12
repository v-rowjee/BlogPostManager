import { Markdown } from "@tiptap/markdown";
import { useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";

import PostEditorPage from "@/features/blog/components/PostEditorPage";
import { useBlogStore } from "@/stores/blog.store";

const editorExtensions = [StarterKit, Markdown];

interface EditDraft {
  title: string;
  content: string;
}

export default function EditPostPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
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

  useEffect(() => {
    if (id) fetchPostById(id);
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
    if (!post || post.id !== id || loadedPostId === post.id || !editor) return;

    setDraft({ title: post.title, content: post.content });
    editor.commands.setContent(post.content, {
      contentType: "markdown",
      emitUpdate: false,
    });
    setLoadedPostId(post.id);
  }, [post, id, editor, loadedPostId]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError("");

    if (!id) {
      setFormError("This story could not be found.");
      return;
    }

    const content = (editor?.getMarkdown() ?? draft.content).trim();

    if (draft.title.trim().length < 3) {
      setFormError("Your title needs at least 3 characters.");
      return;
    }

    if (content.length < 10) {
      setFormError("Your story needs at least 10 characters.");
      return;
    }

    if (content.length > 10000) {
      setFormError("Your story cannot exceed 10,000 characters.");
      return;
    }

    setSubmitting(true);

    try {
      const updatedPost = await updatePost(id, {
        title: draft.title.trim(),
        content,
      });
      navigate(`/posts/${updatedPost.id}`);
    } catch (err) {
      setFormError(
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
      content={draft.content}
      editor={editor}
      onTitleChange={(title) =>
        setDraft((current) => ({ ...current, title }))
      }
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Save"
      submittingLabel="Saving..."
      statusText="Edit story"
      error={formError}
      loading={loading && !post}
      loadError={error && !post ? error : null}
    />
  );
}
