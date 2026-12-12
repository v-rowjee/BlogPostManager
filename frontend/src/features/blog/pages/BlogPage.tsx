
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Clock3,
  Search,
  UserRound,
} from "lucide-react";
import { Markdown } from "@tiptap/markdown";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AppSidebar from "@/components/layouts/AppSidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { BlogFeedSkeleton } from "@/features/blog/components/BlogSkeletons";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

type SortOption = "latest" | "oldest";

const POSTS_PER_PAGE = 10;
const currentYear = new Date().getFullYear();

interface PostExcerptProps {
  content: string;
}

function PostExcerpt({ content }: PostExcerptProps) {
  const editor = useEditor(
    {
      extensions: [StarterKit, Markdown],
      content,
      contentType: "markdown",
      editable: false,
      immediatelyRender: false,
      editorProps: {
        attributes: {
          class:
            "max-w-none text-sm leading-7 text-slate-500 " +
            "[&_p]:mb-3 [&_p:last-child]:mb-0 " +
            "[&_h1]:mb-3 [&_h1]:mt-4 [&_h1]:text-lg [&_h1]:font-semibold [&_h1]:text-slate-800 " +
            "[&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-slate-800 " +
            "[&_h3]:mb-2 [&_h3]:mt-3 [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-slate-800 " +
            "[&_strong]:font-semibold [&_strong]:text-slate-700 " +
            "[&_em]:italic " +
            "[&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 " +
            "[&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-5 " +
            "[&_li]:mb-1 " +
            "[&_blockquote]:border-l-2 [&_blockquote]:border-sky-200 [&_blockquote]:pl-4 [&_blockquote]:italic " +
            "[&_a]:text-sky-700 [&_a]:underline",
        },
      },
    },
    [content],
  );

  if (!editor) return null;

  return (
    <div className="line-clamp-5 overflow-hidden">
      <EditorContent editor={editor} />
    </div>
  );
}

export default function BlogPage() {
  const posts = useBlogStore((state) => state.posts);
  const loading = useBlogStore((state) => state.loading);
  const loadingMore = useBlogStore((state) => state.loadingMore);
  const hasLoadedPage = useBlogStore((state) => state.hasLoadedPage);
  const totalPosts = useBlogStore((state) => state.totalPosts);
  const hasMorePosts = useBlogStore((state) => state.hasMorePosts);
  const error = useBlogStore((state) => state.error);
  const fetchPostPage = useBlogStore((state) => state.fetchPostPage);

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("latest");

  const navigate = useNavigate();
  const searchTerm = useDebounce(search, 300).trim();
  const showInitialSkeleton =
    loading && !hasLoadedPage && posts.length === 0;

  useEffect(() => {
    void fetchPostPage(0, POSTS_PER_PAGE, searchTerm, sort);
  }, [fetchPostPage, searchTerm, sort]);

  const formatDate = (date: string) =>
    new Intl.DateTimeFormat("en-GB", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(new Date(date));

  const getReadingTime = (content: string) =>
    Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200));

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
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-sky-100 bg-[#edf5fa]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <SidebarTrigger className="text-slate-600 hover:bg-sky-100 md:hidden" />
          </div>

          {isAuthenticated ? (
            <Button
              size="sm"
              className="bg-sky-800 hover:bg-sky-900"
              onClick={() => navigate("/posts/create")}
            >
              <BookOpen className="mr-2 size-4" />
              Write a story
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="border-sky-200 bg-white/70"
              onClick={() => navigate("/login")}
            >
              Log in
            </Button>
          )}
        </header>

        <main className="w-full px-5 pb-10 pt-0 sm:px-8 lg:px-12">
          <div className="mx-auto w-full max-w-3xl">
            {/* Page heading */}
            <section className="mb-12">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">
                THE FOLIO JOURNAL
              </p>

              <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-900 sm:text-5xl">
                Explore stories.
              </h1>

              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500 sm:text-base">
                Discover ideas, perspectives and experiences shared by
                writers in our community.
              </p>

              {/* Search and sorting */}
              <div className="mt-7 flex flex-col gap-2 rounded-xl border border-sky-100 bg-white/80 p-2 shadow-sm sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-sky-100 bg-slate-50 px-3">
                  <Search className="size-4 shrink-0 text-sky-700" />

                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search stories, ideas or authors..."
                    aria-label="Search stories, ideas or authors"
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

                <div className="flex shrink-0 items-center gap-2 sm:pl-2">
                  <span className="text-xs font-medium text-slate-500">
                    Sort by
                  </span>

                  <Button
                    variant={sort === "latest" ? "default" : "outline"}
                    size="sm"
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

            {/* Blog feed */}
            <section
              id="posts"
              className="scroll-mt-20"
              aria-busy={loading || loadingMore}
            >
              <div className="mb-8 flex items-end justify-between">
                <div>
                  <h2 className="text-xl font-semibold tracking-tight text-slate-900">
                    All stories
                  </h2>

                  <div className="mt-1 text-xs text-slate-500">
                    {showInitialSkeleton ? (
                      <Skeleton
                        className="h-3 w-20 bg-sky-200"
                        aria-label="Loading story count"
                      />
                    ) : (
                      <>
                        Showing {posts.length} of {totalPosts}{" "}
                        {totalPosts === 1 ? "story" : "stories"}
                        {loading && !showInitialSkeleton && (
                          <span className="ml-2 text-sky-700" role="status">
                            Updating results...
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </div>

              {showInitialSkeleton && <BlogFeedSkeleton />}

              {!loading && error && posts.length === 0 && (
                <div className="py-8 text-sm text-red-700">{error}</div>
              )}

              {!loading && !error && posts.length === 0 && (
                <div className="py-16 text-center">
                  <Search className="mx-auto mb-4 size-7 text-sky-700" />

                  <h3 className="text-lg font-semibold text-slate-800">
                    No stories found
                  </h3>

                  <p className="mt-2 text-sm text-slate-500">
                    Try a different search term.
                  </p>

                  {search && (
                    <Button
                      variant="link"
                      onClick={() => setSearch("")}
                      className="mt-2 text-sky-800"
                    >
                      Clear search
                    </Button>
                  )}
                </div>
              )}

              {posts.length > 0 && (
                <div>
                  {posts.map((post, index) => (
                    <article key={post.id} className="py-8 first:pt-0">
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                          <UserRound className="size-3.5 text-sky-700" />
                          {post.author}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <CalendarDays className="size-3.5 text-sky-700" />
                          {formatDate(post.createdAt)}
                        </span>

                        <span className="inline-flex items-center gap-1.5">
                          <Clock3 className="size-3.5 text-sky-700" />
                          {getReadingTime(post.content)} min read
                        </span>
                      </div>

                      <Link
                        to={`/posts/${post.id}`}
                        className="mt-4 block w-fit max-w-full"
                      >
                        <h3 className="text-2xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-3xl">
                          {post.title}
                        </h3>
                      </Link>

                      <div className="mt-4 max-w-2xl">
                        <PostExcerpt content={post.content} />
                      </div>

                      <Link
                        to={`/posts/${post.id}`}
                        className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-sky-800"
                      >
                        Continue reading
                        <ArrowUpRight className="size-4" />
                      </Link>

                      {index !== posts.length - 1 && (
                        <div className="mt-8 border-b border-sky-200/70" />
                      )}
                    </article>
                  ))}
                </div>
              )}

              {!loading && error && posts.length > 0 && (
                <div className="py-4 text-sm text-red-700" role="alert">
                  {error}
                </div>
              )}

              {!loading && hasMorePosts && (
                <div className="mt-8 flex justify-center">
                  <Button
                    variant="outline"
                    className="border-sky-200 bg-white"
                    disabled={loadingMore}
                    onClick={() =>
                      void fetchPostPage(
                        posts.length,
                        POSTS_PER_PAGE,
                        searchTerm,
                        sort,
                      )
                    }
                  >
                    {loadingMore ? "Loading..." : "Show more"}
                  </Button>
                </div>
              )}
            </section>

            <footer className="mt-14 flex flex-col gap-3 border-t border-sky-200/70 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
              <p>© {currentYear} Folio. Ideas worth sharing.</p>
              <p>Made for curious minds.</p>
            </footer>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
