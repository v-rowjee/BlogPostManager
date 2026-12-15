import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { ArrowLeft, BookOpen, CircleAlert, Edit3, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

import AppShell from "@/components/layouts/AppShell";
import PageHeader from "@/components/layouts/PageHeader";
import Dateline from "@/components/shared/Dateline";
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
import { toast } from "@/components/ui/toast-manager";
import BlogReaderAssistant from "@/features/blog/components/BlogReaderAssistant";
import { BlogPostSkeleton } from "@/features/blog/components/BlogSkeletons";
import DeleteStoryDialog from "@/features/blog/components/DeleteStoryDialog";
import RelatedPosts from "@/features/blog/components/RelatedPosts";
import { isPostOwnedByUser } from "@/features/blog/post-permissions";
import { formatLongDate, getReadingTime } from "@/lib/format";
import { ApiError } from "@/services/api";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

const ARTICLE_CLASSES = [
  "max-w-none break-words text-[17px] leading-[1.75] text-foreground/90 outline-none sm:text-[18px]",
  "[&_h1]:mt-12 [&_h1]:mb-4 [&_h1]:text-[30px]",
  "[&_h2]:mt-12 [&_h2]:mb-4 [&_h2]:text-[26px]",
  "[&_h3]:mt-8 [&_h3]:mb-3 [&_h3]:text-[22px]",
  "[&_:is(h1,h2,h3)]:font-serif [&_:is(h1,h2,h3)]:font-medium [&_:is(h1,h2,h3)]:leading-tight [&_:is(h1,h2,h3)]:text-foreground",
  "[&_p]:mb-5",
  "[&_ul]:mb-5 [&_ul]:list-disc [&_ul]:pl-6",
  "[&_ol]:mb-5 [&_ol]:list-decimal [&_ol]:pl-6",
  "[&_li]:marker:text-muted-foreground",
  "[&_a]:text-link [&_a]:underline [&_a]:decoration-1 [&_a]:underline-offset-4",
  "[&_blockquote]:my-8 [&_blockquote]:border-l-2 [&_blockquote]:border-link [&_blockquote]:pl-5 [&_blockquote]:font-serif [&_blockquote]:text-[20px] [&_blockquote]:leading-[1.6] [&_blockquote]:text-foreground",
  "[&_:not(pre)>code]:inline [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_:not(pre)>code]:font-mono [&_:not(pre)>code]:text-[0.85em]",
  "[&_pre]:my-6 [&_pre]:overflow-x-auto [&_pre]:rounded-xl [&_pre]:bg-foreground [&_pre]:p-5 [&_pre]:font-mono [&_pre]:text-[13px] [&_pre]:leading-6 [&_pre]:text-[#e6edf3]",
  "[&_pre_code]:block [&_pre_code]:w-max [&_pre_code]:min-w-full [&_pre_code]:whitespace-pre [&_pre_code]:bg-transparent [&_pre_code]:p-0 [&_pre_code]:text-inherit",
  "[&_li>p]:mb-2 [&_blockquote>p:last-child]:mb-0",
  "[&_hr]:my-12 [&_hr]:border-border",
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
    <AppShell>
        <PageHeader
          showBrand={false}
          className="md:flex md:px-8"
        >
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="h-9 text-secondary-foreground hover:bg-muted hover:text-foreground"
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
                className="h-9 bg-card px-3"
                aria-label="Edit post"
              >
                <Edit3 className="size-4" />
                <span className="hidden sm:inline">Edit</span>
              </Button>
              <Button
                variant="outline"
                onClick={() => setDeleteDialogOpen(true)}
                disabled={deleting}
                className="h-9 bg-card px-3 text-destructive hover:bg-red-50 hover:text-destructive"
                aria-label={deleting ? "Deleting post" : "Delete post"}
              >
                <Trash2 className="size-4" />
                <span className="hidden sm:inline">
                  {deleting ? "Deleting" : "Delete"}
                </span>
              </Button>
            </div>
          )}
        </PageHeader>

        <div className="flex flex-1 items-start px-5 pb-24 sm:px-8">
          <main className="mx-auto w-full max-w-2xl min-w-0 flex-1 pt-10 pb-6 sm:pt-16">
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
                <header className="mb-10 border-b border-border pb-8">
                  <Dateline
                    parts={[
                      formatLongDate(post.createdAt),
                      `${getReadingTime(post.content)} min read`,
                      post.updatedAt &&
                        formatLongDate(post.updatedAt) !==
                          formatLongDate(post.createdAt) &&
                        `Updated ${formatLongDate(post.updatedAt)}`,
                    ]}
                  />
                  <h1 className="mt-4 font-serif text-[34px] leading-[1.1] break-words sm:text-[48px] sm:leading-[1.06] sm:tracking-[-0.01em]">
                    {post.title}
                  </h1>

                  <div className="mt-6 flex items-center gap-3">
                    <Avatar className="size-9">
                      <AvatarFallback className="bg-accent text-sm font-medium text-accent-foreground">
                        {post.author.charAt(0).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <p className="text-sm font-medium">{post.author}</p>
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

      <DeleteStoryDialog
        open={deleteDialogOpen}
        pending={deleting}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={() => void handleDelete()}
      />
    </AppShell>
  );
}
