import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  ArrowLeft,
  Clock3,
  Edit3,
  Trash2,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import AppSidebar from "@/components/layouts/AppSidebar";
import { Button } from "@/components/ui/button";
import { BlogPostSkeleton } from "@/features/blog/components/BlogSkeletons";
import ScrollDownButton from "@/features/blog/components/ScrollDownButton";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

export default function BlogPostPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const post = useBlogStore((state) => state.currentPost);
  const loading = useBlogStore((state) => state.loading);
  const error = useBlogStore((state) => state.error);
  const fetchPostById = useBlogStore((state) => state.fetchPostById);
  const deletePost = useBlogStore((state) => state.deletePost);
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const [deleting, setDeleting] = useState(false);
  const articleRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (id) fetchPostById(id);
  }, [id, fetchPostById]);

  const editor = useEditor({
    extensions: [StarterKit, Markdown],
    content: post?.content ?? "",
    contentType: "markdown",
    editable: false,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "prose prose-slate max-w-none text-[17px] leading-8 text-slate-700 outline-none [&_h1]:mb-5 [&_h1]:mt-10 [&_h1]:text-3xl [&_h1]:font-semibold [&_h1]:tracking-tight [&_h1]:text-slate-900 [&_h2]:mb-4 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-slate-900 [&_h3]:mb-3 [&_h3]:mt-6 [&_h3]:text-xl [&_h3]:font-semibold [&_h3]:text-slate-900 [&_p]:mb-5 [&_ul]:mb-5 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-5 [&_ol]:list-decimal [&_ol]:pl-6 [&_blockquote]:my-6 [&_blockquote]:border-l-4 [&_blockquote]:border-sky-300 [&_blockquote]:pl-5 [&_blockquote]:italic [&_blockquote]:text-slate-600",
      },
    },
  });

  useEffect(() => {
    if (post && editor) {
      editor.commands.setContent(post.content, {
        contentType: "markdown",
        emitUpdate: false,
      });
    }
  }, [post, editor]);

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(new Date(date));

  const getReadingTime = (content: string) =>
    Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200));

  const isOwner =
    isAuthenticated &&
    Boolean(
      post?.userId
        ? post.userId === user?.userId
        : post?.author.toLowerCase() === user?.firstName.toLowerCase(),
    );

  const handleDelete = async () => {
    if (!post || !window.confirm("Delete this story? This cannot be undone.")) {
      return;
    }

    setDeleting(true);
    try {
      await deletePost(post.id);
      navigate("/");
    } finally {
      setDeleting(false);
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

      <SidebarInset className="min-w-0 bg-[#edf5fa]">
        <header className="sticky top-0 z-20 flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-sky-100 bg-[#edf5fa]/90 px-4 py-2 backdrop-blur-xl sm:px-6">
          <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto sm:flex-1">
            <div className="flex shrink-0 items-center gap-3">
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
            </div>
            {post && (
              <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 sm:flex-nowrap">
                <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-sky-800 text-xs font-semibold text-white">
                  {post.author.charAt(0).toUpperCase()}
                </div>
                <span className="font-semibold text-slate-800">
                  {post.author}
                </span>
                <span>{formatDate(post.createdAt)}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="size-3" />
                  {getReadingTime(post.content)} min read
                </span>
                {post.updatedAt && (
                  <span>· Updated {formatDate(post.updatedAt)}</span>
                )}
              </div>
            )}
          </div>

          {isOwner && post && (
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`/posts/${post.id}/edit`)}
                className="border-sky-200 bg-white text-slate-700 hover:bg-sky-50"
                aria-label="Edit post"
              >
                <Edit3 className="size-4 sm:mr-2" />
                <span className="hidden sm:inline">Edit</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleDelete}
                disabled={deleting}
                className="border-red-200 bg-white text-red-600 hover:bg-red-50"
                aria-label={deleting ? "Deleting post" : "Delete post"}
              >
                <Trash2 className="size-4 sm:mr-2" />
                <span className="hidden sm:inline">
                  {deleting ? "Deleting..." : "Delete"}
                </span>
              </Button>
            </div>
          )}
        </header>

        <main className="mx-auto w-full max-w-3xl px-5 pb-12 pt-6 sm:px-8 lg:px-10 lg:pt-8">
          {loading && (
            <BlogPostSkeleton />
          )}

          {!loading && error && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
              <p className="text-sm text-red-700">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/")}
                className="mt-4 border-red-200 bg-white"
              >
                Back to stories
              </Button>
            </div>
          )}

          {!loading && !error && !post && (
            <div className="rounded-2xl border border-sky-100 bg-white/70 px-6 py-20 text-center">
              <h1 className="text-2xl font-semibold text-slate-900">
                Story not found
              </h1>
              <Button
                variant="outline"
                onClick={() => navigate("/")}
                className="mt-5 border-sky-200"
              >
                Explore stories
              </Button>
            </div>
          )}

          {!loading && !error && post && (
            <article ref={articleRef}>
              <div className="border-b border-sky-100">
                <h1 className="text-3xl font-semibold leading-[1.08] tracking-tight text-slate-950 sm:text-4xl">
                  {post.title}
                </h1>
              </div>

              {editor ? (
                <EditorContent editor={editor} />
              ) : (
                <div className="mt-8">
                  <BlogPostSkeleton showTitle={false} />
                </div>
              )}
            </article>
          )}
          <ScrollDownButton
            contentRef={articleRef}
            hasContent={
              Boolean(post?.content.trim()) && Boolean(editor) && !loading && !error
            }
          />
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
