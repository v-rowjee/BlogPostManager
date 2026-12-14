import {
  CalendarDays,
  Clock3,
  Edit3,
  PenLine,
  Search,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AppSidebar from "@/components/layouts/AppSidebar";
import PageHeader from "@/components/layouts/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast-manager";
import DeleteStoryDialog from "@/features/blog/components/DeleteStoryDialog";
import { MyPostsSkeleton } from "@/features/blog/components/BlogSkeletons";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { isPostOwnedByUser } from "@/features/blog/post-permissions";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

type SortOption = "latest" | "oldest";

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));

const getReadingTime = (content: string) =>
  Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200));

const getExcerpt = (content: string) =>
  content
    .replace(/!\[[^\]]*]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~-]/g, "")
    .replace(/\s+/g, " ")
    .trim();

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
        <PageHeader />

        <main className="w-full px-4 pb-10 pt-6 sm:px-8 sm:pt-8 lg:px-12">
          <div className="mx-auto w-full max-w-4xl">
            <section className="mb-8">
              <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">
                    Your space
                  </p>
                  <h1 className="my-0 mt-2 text-3xl leading-tight font-semibold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
                    My stories
                  </h1>
                  <p className="mt-2 text-sm leading-6 text-slate-600 sm:text-base">
                    Manage the ideas and stories you have shared.
                  </p>
                </div>
                <Button
                  className="h-10 w-full bg-sky-800 px-4 hover:bg-sky-900 sm:w-auto"
                  onClick={() => navigate("/posts/create")}
                >
                  <PenLine className="size-4" />
                  Write a story
                </Button>
              </div>

              <div className="mt-6 flex flex-col gap-2 rounded-xl border border-sky-100 bg-white/80 p-2 shadow-sm sm:flex-row sm:items-center md:flex-col md:items-stretch lg:flex-row lg:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-sky-100 bg-slate-50 px-3">
                  <Search className="size-4 shrink-0 text-sky-700" />
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search my stories..."
                    aria-label="Search my stories"
                    className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
                  />
                  {search && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSearch("")}
                      className="text-slate-500 hover:bg-sky-100"
                    >
                      Clear
                    </Button>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2 px-1 sm:pl-2">
                  <span className="text-xs font-medium text-slate-500">Sort by</span>
                  <Button
                    variant={sort === "latest" ? "default" : "outline"}
                    size="sm"
                    aria-pressed={sort === "latest"}
                    onClick={() => setSort("latest")}
                    className={
                      sort === "latest"
                        ? "bg-sky-800 hover:bg-sky-900"
                        : "border-sky-200 bg-white"
                    }
                  >
                    Latest
                  </Button>
                  <Button
                    variant={sort === "oldest" ? "default" : "outline"}
                    size="sm"
                    aria-pressed={sort === "oldest"}
                    onClick={() => setSort("oldest")}
                    className={
                      sort === "oldest"
                        ? "bg-sky-800 hover:bg-sky-900"
                        : "border-sky-200 bg-white"
                    }
                  >
                    Oldest
                  </Button>
                </div>
              </div>
            </section>

            {loading && <MyPostsSkeleton />}

            {!loading && error && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                {error}
              </div>
            )}

            {!loading && !error && filteredPosts.length === 0 && (
              <div className="rounded-2xl border border-sky-100 bg-white/75 px-6 py-16 text-center">
                <Search className="mx-auto mb-4 size-7 text-sky-700" />
                <h2 className="text-lg font-semibold text-slate-800">
                  {search ? "No stories found" : "You have not written any stories yet"}
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  {search
                    ? "Try a different search term."
                    : "Start your first story and share it with the community."}
                </p>
                {search ? (
                  <Button
                    variant="link"
                    onClick={() => setSearch("")}
                    className="mt-2 text-sky-800"
                  >
                    Clear search
                  </Button>
                ) : (
                  <Button
                    className="mt-5 bg-sky-800 hover:bg-sky-900"
                    onClick={() => navigate("/posts/create")}
                  >
                    <PenLine className="mr-2 size-4" />
                    Write your first story
                  </Button>
                )}
              </div>
            )}

            {!loading && !error && filteredPosts.length > 0 && (
              <section>
                <div className="mb-5 flex items-end justify-between">
                  <h2 className="text-xl font-semibold text-slate-900">
                    {myPosts.length} {myPosts.length === 1 ? "story" : "stories"}
                  </h2>
                </div>

                <div className="overflow-hidden rounded-2xl border border-sky-100 bg-white/75">
                  {filteredPosts.map((post, index) => (
                    <article
                      key={post.id}
                      className={
                        "p-5 sm:p-6 " +
                        (index !== filteredPosts.length - 1
                          ? "border-b border-sky-100"
                          : "")
                      }
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between lg:gap-6">
                        <div className="min-w-0">
                          <Link
                            to={`/posts/${post.id}`}
                            className="text-xl font-semibold tracking-tight break-words text-slate-900 hover:text-sky-800 lg:text-2xl"
                          >
                            {post.title}
                          </Link>

                          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1.5">
                              <CalendarDays className="size-3.5 text-sky-700" />
                              {formatDate(post.createdAt)}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                              <Clock3 className="size-3.5 text-sky-700" />
                              {getReadingTime(post.content)} min read
                            </span>
                            {post.updatedAt && (
                              <span>Updated {formatDate(post.updatedAt)}</span>
                            )}
                          </div>

                          <p className="mt-3 max-w-2xl line-clamp-2 text-sm leading-6 break-words text-slate-600">
                            {getExcerpt(post.content) || "No excerpt available."}
                          </p>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/posts/${post.id}/edit`)}
                            className="border-sky-200 bg-white text-slate-700 hover:bg-sky-50"
                          >
                            <Edit3 className="size-4" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setDeleteDialogPostId(post.id)}
                            disabled={deletingId === post.id}
                            className="border-red-200 bg-white text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="size-4" />
                            {deletingId === post.id ? "Deleting..." : "Delete"}
                          </Button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </div>
        </main>
      </SidebarInset>
      <DeleteStoryDialog
        open={deleteDialogPostId !== null}
        pending={deletingId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteDialogPostId(null);
        }}
        onConfirm={() => void handleDelete()}
      />
    </SidebarProvider>
  );
}
