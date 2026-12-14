import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { ArrowLeft, BookOpen, CircleAlert, Edit3, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import AppSidebar from "@/components/layouts/AppSidebar";
import PageHeader from "@/components/layouts/PageHeader";
import NotFoundPage from "@/components/shared/NotFoundPage";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { toast } from "@/components/ui/toast-manager";
import BlogReaderAssistant from "@/features/blog/components/BlogReaderAssistant";
import { BlogPostSkeleton } from "@/features/blog/components/BlogSkeletons";
import DeleteStoryDialog from "@/features/blog/components/DeleteStoryDialog";
import RelatedPosts from "@/features/blog/components/RelatedPosts";
import { isPostOwnedByUser } from "@/features/blog/post-permissions";
import { ApiError } from "@/services/api";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

const SERIF = "font-['Newsreader',Georgia,serif]";

// The "!" stops global heading colours turning these white.
const ARTICLE_CLASSES = [
  "max-w-none break-words text-[17px] leading-[1.8] sm:text-[18px] sm:leading-8 text-slate-700 outline-none",
  "[&_h1]:mb-4 [&_h1]:mt-10 [&_h1]:text-3xl",
  "[&_h2]:mb-4 [&_h2]:mt-10 [&_h2]:text-[28px]",
  "[&_h3]:mb-3 [&_h3]:mt-8 [&_h3]:text-2xl",
  "[&_:is(h1,h2,h3)]:font-['Newsreader',Georgia,serif] [&_:is(h1,h2,h3)]:font-medium",
  "[&_:is(h1,h2,h3)]:leading-tight [&_:is(h1,h2,h3)]:!text-[#0c2d48]",
  "[&_p]:mb-5",
  "[&_ul]:mb-5 [&_ul]:list-disc [&_ul]:pl-6",
  "[&_ol]:mb-5 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_a]:text-sky-700 [&_a]:underline [&_a]:underline-offset-4",
  "[&_blockquote]:my-8 [&_blockquote]:border-l-4 [&_blockquote]:border-sky-300 [&_blockquote]:pl-5 [&_blockquote]:italic",
  "[&_:not(pre)>code]:inline [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-sky-100 [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:text-[0.9em]",
  "[&_pre]:my-6 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-[#0c2d48] [&_pre]:p-4 sm:[&_pre]:p-5 [&_pre]:text-sm [&_pre]:leading-6 [&_pre]:text-sky-50",
  "[&_pre_code]:block [&_pre_code]:w-max [&_pre_code]:min-w-full [&_pre_code]:whitespace-pre [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit",
  "[&_li>p]:mb-2 [&_blockquote>p:last-child]:mb-0",
  "[&_hr]:my-10 [&_hr]:border-sky-200",
].join(" ");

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
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [assistantOpenPostId, setAssistantOpenPostId] = useState<string | null>(
    null,
  );
  const [notFoundPostId, setNotFoundPostId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (id) {
      void fetchPostById(id).then((fetchError) => {
        if (active) {
          setNotFoundPostId(
            fetchError instanceof ApiError && fetchError.status === 404
              ? id
              : null,
          );
          if (
            fetchError &&
            !(fetchError instanceof ApiError && fetchError.status === 404)
          ) {
            toast.add({
              title: "Unable to load story",
              description: fetchError.message,
              type: "error",
            });
          }
        }
      });
    }

    return () => {
      active = false;
    };
  }, [id, fetchPostById]);

  // Related posts are at the bottom, so opening one would otherwise start there.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const postNotFound = Boolean(id && notFoundPostId === id);

  const editor = useEditor({
    extensions: [StarterKit, Markdown],
    content: post?.content ?? "",
    contentType: "markdown",
    editable: false,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: ARTICLE_CLASSES,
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

  const isOwner = isAuthenticated && isPostOwnedByUser(post, user?.userId);
  const assistantOpen = Boolean(post && assistantOpenPostId === post.id);

  const handleDelete = async () => {
    if (!post) return;

    setDeleting(true);
    try {
      await deletePost(post.id);
      toast.add({
        title: "Story deleted",
        description: "Your story has been removed.",
        type: "success",
      });
      navigate("/");
    } catch (err) {
      toast.add({
        title: "Unable to delete story",
        description:
          err instanceof Error ? err.message : "Something went wrong.",
        type: "error",
      });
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

      <SidebarInset className="min-w-0 bg-sky-50 text-[#0c2d48]">
        <PageHeader
          showBrand={false}
          className="border-sky-200/70 bg-sky-50/90 md:flex md:px-6"
        >
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="h-9 text-slate-600 hover:bg-sky-100 hover:text-sky-900"
            aria-label="Back"
          >
            <ArrowLeft className="size-4" />
            <span className="hidden sm:inline">Back</span>
          </Button>

          {isOwner && post && (
            <div className="ml-auto flex shrink-0 items-center gap-2">
              <Button
                variant="outline"
                onClick={() => navigate(`/posts/${post.id}/edit`)}
                className="h-9 border-sky-200 bg-white text-slate-700 hover:bg-sky-100"
                aria-label="Edit post"
              >
                <Edit3 className="size-4" />
                <span className="hidden sm:inline">Edit</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => setDeleteDialogOpen(true)}
                disabled={deleting}
                className="h-9 border-red-200 bg-white text-red-600 hover:bg-red-50 hover:text-red-700"
                aria-label={deleting ? "Deleting post" : "Delete post"}
              >
                <Trash2 className="size-4" />
                <span className="hidden sm:inline">
                  {deleting ? "Deleting..." : "Delete"}
                </span>
              </Button>
            </div>
          )}
        </PageHeader>

        <div className="flex flex-1 items-start px-4 pb-20 sm:px-6">
          <main className="mx-auto min-w-0 w-full max-w-3xl flex-1 pb-6 pt-8 transition-[max-width] duration-300 ease-out sm:px-4 sm:pt-10">
            {loading && <BlogPostSkeleton />}

            {!loading && postNotFound && <NotFoundPage embedded />}

            {!loading && !postNotFound && error && (
              <Empty role="alert">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <CircleAlert />
                  </EmptyMedia>
                  <EmptyTitle>Could not load this story</EmptyTitle>
                  <EmptyDescription>{error}</EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/")}
                  >
                    Back to stories
                  </Button>
                </EmptyContent>
              </Empty>
            )}

            {!loading && !postNotFound && !error && !post && (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <BookOpen />
                  </EmptyMedia>
                  <EmptyTitle>Story not found</EmptyTitle>
                  <EmptyDescription>
                    It may have been moved or deleted.
                  </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/")}
                  >
                    Explore stories
                  </Button>
                </EmptyContent>
              </Empty>
            )}

            {!loading && !postNotFound && !error && post && (
              <article>
                <header className="mb-8 border-b-2 border-[#0c2d48] pb-6 sm:mb-10 sm:pb-8">
                  <h1
                    className={`${SERIF} break-words my-0 text-[32px] leading-[1.15] tracking-tight !text-[#0c2d48] sm:text-4xl lg:text-[52px] lg:leading-[1.1]`}
                  >
                    {post.title}
                  </h1>

                  <div className="mt-6 flex items-center gap-3">
                    <Avatar className="size-10">
                      <AvatarFallback className="bg-sky-200 font-semibold text-[#0c2d48]">
                        {post.author.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="text-sm">
                      <p className="font-semibold">{post.author}</p>
                      <p className="text-slate-600">
                        {formatDate(post.createdAt)} ·{" "}
                        {getReadingTime(post.content)} min read
                        {post.updatedAt &&
                          formatDate(post.updatedAt) !==
                            formatDate(post.createdAt) &&
                          ` · Updated ${formatDate(post.updatedAt)}`}
                      </p>
                    </div>
                  </div>
                </header>

                {editor ? (
                  <EditorContent editor={editor} />
                ) : (
                  <BlogPostSkeleton showTitle={false} />
                )}

                <RelatedPosts key={post.id} postId={post.id} />
              </article>
            )}
          </main>

          {post && (
            <BlogReaderAssistant
              key={post.id}
              open={assistantOpen}
              onOpenChange={(open) =>
                setAssistantOpenPostId(open ? post.id : null)
              }
              postId={post.id}
              postTitle={post.title}
              postAuthor={post.author}
            />
          )}
        </div>
      </SidebarInset>

      <DeleteStoryDialog
        open={deleteDialogOpen}
        pending={deleting}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={() => void handleDelete()}
      />
    </SidebarProvider>
  );
}
