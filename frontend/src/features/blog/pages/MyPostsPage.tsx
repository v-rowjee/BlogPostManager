import { Edit3, PenLine, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AppShell from "@/components/layouts/AppShell";
import PageHeader from "@/components/layouts/PageHeader";
import Dateline from "@/components/shared/Dateline";
import SearchField from "@/components/shared/SearchField";
import SortToggle, { type SortOption } from "@/components/shared/SortToggle";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast-manager";
import DeleteStoryDialog from "@/features/blog/components/DeleteStoryDialog";
import { MyPostsSkeleton } from "@/features/blog/components/BlogSkeletons";
import { isPostOwnedByUser } from "@/features/blog/post-permissions";
import { useDebounce } from "@/hooks/useDebounce";
import { formatDate, getExcerpt, getReadingTime } from "@/lib/format";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

export default function MyPostsPage() {
  const posts = useBlogStore((state) => state.posts);
  const loading = useBlogStore((state) => state.loading);
  const error = useBlogStore((state) => state.error);
  const fetchPosts = useBlogStore((state) => state.fetchPosts);
  const deletePost = useBlogStore((state) => state.deletePost);
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [sort, setSort] = useState<SortOption>("latest");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteDialogPostId, setDeleteDialogPostId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    void fetchPosts().then(() => {
      const requestError = useBlogStore.getState().error;
      if (active && requestError) {
        toast.add({
          title: "Unable to load your stories",
          description: requestError,
          type: "error",
        });
      }
    });

    return () => {
      active = false;
    };
  }, [fetchPosts]);

  const myPosts = useMemo(
    () => posts.filter((post) => isPostOwnedByUser(post, user?.userId)),
    [posts, user],
  );

  const filteredPosts = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();

    return [...myPosts]
      .filter(
        (post) =>
          !query ||
          post.title.toLowerCase().includes(query) ||
          post.content.toLowerCase().includes(query),
      )
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();
        return sort === "latest" ? dateB - dateA : dateA - dateB;
      });
  }, [myPosts, debouncedSearch, sort]);

  const handleDelete = async () => {
    if (!deleteDialogPostId) return;
    const id = deleteDialogPostId;
    setDeletingId(id);
    try {
      await deletePost(id);
      setDeleteDialogPostId(null);
      toast.add({
        title: "Story deleted",
        description: "Your story has been removed.",
        type: "success",
      });
    } catch (err) {
      toast.add({
        title: "Unable to delete story",
        description:
          err instanceof Error ? err.message : "Something went wrong.",
        type: "error",
      });
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <AppShell>
      <PageHeader />

      <main className="w-full px-5 pt-8 pb-12 sm:px-8 lg:px-12 lg:pt-12">
        <div className="mx-auto w-full max-w-3xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h1 className="font-serif text-[32px] leading-tight sm:text-4xl">
                My stories
              </h1>
              <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                {myPosts.length} published
              </p>
            </div>
            <Button
              className="h-9 w-full px-4 sm:w-auto"
              onClick={() => navigate("/posts/create")}
            >
              <PenLine className="size-4" />
              Write a story
            </Button>
          </div>

          <div className="mt-8 flex items-center gap-2">
            <SearchField
              value={search}
              onChange={setSearch}
              placeholder="Search my stories"
              label="Search my stories"
              className="flex-1"
            />
            <SortToggle value={sort} onChange={setSort} />
          </div>

          <div className="mt-6">
            {loading && <MyPostsSkeleton />}

            {!loading && error && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-destructive"
              >
                {error}
              </p>
            )}

            {!loading && !error && filteredPosts.length === 0 && (
              <div className="rounded-2xl border border-dashed border-input px-6 py-16 text-center">
                <h2 className="font-serif text-2xl">
                  {search ? "No stories match" : "Nothing published yet"}
                </h2>
                <p className="mx-auto mt-2 max-w-sm text-sm text-secondary-foreground">
                  {search
                    ? "Try other words, or clear the search to see every story."
                    : "Your first story will show up here once you publish it."}
                </p>
                {search ? (
                  <Button variant="outline" className="mt-6 h-9 bg-card" onClick={() => setSearch("")}>
                    Clear search
                  </Button>
                ) : (
                  <Button className="mt-6 h-9 px-4" onClick={() => navigate("/posts/create")}>
                    <PenLine className="size-4" />
                    Write your first story
                  </Button>
                )}
              </div>
            )}

            {!loading && !error && filteredPosts.length > 0 && (
              <ul className="overflow-hidden rounded-2xl border border-border bg-card">
                {filteredPosts.map((post) => (
                  <li
                    key={post.id}
                    className="flex flex-col gap-4 border-b border-border p-5 last:border-b-0 sm:p-6 lg:flex-row lg:items-start lg:justify-between lg:gap-8"
                  >
                    <div className="min-w-0">
                      <Dateline
                        parts={[
                          formatDate(post.createdAt),
                          `${getReadingTime(post.content)} min read`,
                          post.updatedAt && `Edited ${formatDate(post.updatedAt)}`,
                        ]}
                      />
                      <Link
                        to={`/posts/${post.id}`}
                        className="mt-2 block font-serif text-[22px] leading-tight break-words decoration-1 underline-offset-4 hover:underline"
                      >
                        {post.title}
                      </Link>
                      <p className="mt-2 line-clamp-2 max-w-2xl text-sm leading-6 break-words text-secondary-foreground">
                        {getExcerpt(post.content, 240)}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => navigate(`/posts/${post.id}/edit`)}
                        className="bg-card"
                      >
                        <Edit3 className="size-4" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setDeleteDialogPostId(post.id)}
                        disabled={deletingId === post.id}
                        className="bg-card text-destructive hover:bg-red-50 hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                        {deletingId === post.id ? "Deleting" : "Delete"}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>

      <DeleteStoryDialog
        open={deleteDialogPostId !== null}
        pending={deletingId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteDialogPostId(null);
        }}
        onConfirm={() => void handleDelete()}
      />
    </AppShell>
  );
}
