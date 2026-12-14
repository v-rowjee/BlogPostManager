import {
  ArrowUpRight,
  BookOpen,
  CircleAlert,
  Search,
  SearchX,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AppSidebar from "@/components/layouts/AppSidebar";
import PageHeader from "@/components/layouts/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast-manager";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { BlogFeedSkeleton } from "@/features/blog/components/BlogSkeletons";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

type SortOption = "latest" | "oldest";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "latest", label: "Latest" },
  { value: "oldest", label: "Oldest" },
];

const POSTS_PER_PAGE = 10;
const currentYear = new Date().getFullYear();
const SERIF = "font-['Newsreader',Georgia,serif]";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const formatDate = (date: string) => dateFormatter.format(new Date(date));

const getReadingTime = (content: string) =>
  Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200));

/** Turns Markdown into plain text for the preview. */
const getExcerpt = (markdown: string) =>
  markdown
    .replace(/```[\s\S]*?```/g, " ") // code blocks
    .replace(/^#{1,6}\s.*$/gm, " ") // headings
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ") // images
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // links, keep the text
    .replace(/<\/?[a-z][^>]*>/gi, " ") // HTML tags
    .replace(/^\s*(>|[-*+]\s|\d+\.\s)\s*/gm, "") // quotes and lists
    .replace(/(\*\*|__|~~)(.+?)\1/g, "$2") // bold, strikethrough
    .replace(/(^|\W)[*_]([^*_\n]+)[*_](?=\W|$)/g, "$1$2") // italics
    .replace(/`([^`]*)`/g, "$1") // inline code
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 400);

export default function BlogPage() {
  const posts = useBlogStore((state) => state.posts);
  const loading = useBlogStore((state) => state.loading);
  const loadingMore = useBlogStore((state) => state.loadingMore);
  const hasLoadedPage = useBlogStore((state) => state.hasLoadedPage);
  const totalPosts = useBlogStore((state) => state.totalPosts);
  const hasMorePosts = useBlogStore((state) => state.hasMorePosts);
  const error = useBlogStore((state) => state.error);
  const fetchPostPage = useBlogStore((state) => state.fetchPostPage);

  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("latest");

  const navigate = useNavigate();
  const searchTerm = useDebounce(search, 300).trim();
  const showInitialSkeleton = loading && !hasLoadedPage && posts.length === 0;

  // The featured post only appears on the default view.
  const isDefaultView = !searchTerm && sort === "latest";
  const featured = isDefaultView ? posts[0] : undefined;
  const listPosts = featured ? posts.slice(1) : posts;
  const listHeading = searchTerm
    ? "Search results"
    : isDefaultView
      ? "Earlier posts"
      : "All posts";

  useEffect(() => {
    void fetchPostPage(0, POSTS_PER_PAGE, searchTerm, sort);
  }, [fetchPostPage, searchTerm, sort]);

  useEffect(() => {
    if (!loading && error) {
      toast.add({
        title: "Unable to load stories",
        description: error,
        type: "error",
      });
    }
  }, [error, loading]);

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
        <PageHeader />

        <main className="w-full px-4 pb-10 pt-5 sm:px-8 sm:pt-8 lg:px-12">
          <div className="mx-auto w-full max-w-4xl">
            <h1 className="sr-only">Folio</h1>

            {/* Search and sorting */}
            <div className="flex flex-col gap-2 rounded-xl border border-sky-100 bg-white/80 p-2 shadow-sm sm:flex-row sm:items-center md:flex-col md:items-stretch lg:flex-row lg:items-center">
              <div
                role="search"
                className="flex min-w-0 flex-1 items-center gap-3 rounded-xl border border-sky-100 bg-slate-50 px-3"
              >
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

              <div className="flex shrink-0 items-center gap-2 px-1 sm:pl-2">
                <span className="text-xs font-medium text-slate-500">
                  Sort by
                </span>

                {SORT_OPTIONS.map((option) => (
                  <Button
                    key={option.value}
                    variant={sort === option.value ? "default" : "outline"}
                    size="sm"
                    aria-pressed={sort === option.value}
                    onClick={() => setSort(option.value)}
                    className={
                      sort === option.value
                        ? "bg-sky-800 hover:bg-sky-900"
                        : "border-sky-200 bg-white"
                    }
                  >
                    {option.label}
                  </Button>
                ))}
              </div>
            </div>

            {/* Blog feed */}
            <section
              id="posts"
              className="mt-8 scroll-mt-20"
              aria-busy={loading || loadingMore}
            >
              {showInitialSkeleton && <BlogFeedSkeleton />}

              {!loading && error && posts.length === 0 && (
                <Empty role="alert">
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <CircleAlert />
                    </EmptyMedia>
                    <EmptyTitle>Could not load stories</EmptyTitle>
                    <EmptyDescription>{error}</EmptyDescription>
                  </EmptyHeader>
                  <EmptyContent>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        void fetchPostPage(0, POSTS_PER_PAGE, searchTerm, sort)
                      }
                    >
                      Try again
                    </Button>
                  </EmptyContent>
                </Empty>
              )}

              {hasLoadedPage && !loading && !error && posts.length === 0 && (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      {searchTerm ? <SearchX /> : <BookOpen />}
                    </EmptyMedia>
                    <EmptyTitle>
                      {searchTerm ? "No stories found" : "No stories yet"}
                    </EmptyTitle>
                    <EmptyDescription>
                      {searchTerm
                        ? `Nothing matches "${searchTerm}". Try a different search.`
                        : "New stories will appear here once they are published."}
                    </EmptyDescription>
                  </EmptyHeader>
                  {(searchTerm || isAuthenticated) && (
                    <EmptyContent>
                      {searchTerm ? (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSearch("")}
                        >
                          Clear search
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          className="bg-sky-800 hover:bg-sky-900"
                          onClick={() => navigate("/posts/create")}
                        >
                          Write a story
                        </Button>
                      )}
                    </EmptyContent>
                  )}
                </Empty>
              )}

              {featured && (
                <Link to={`/posts/${featured.id}`} className="group mb-10 block rounded-[20px] outline-none focus-visible:ring-3 focus-visible:ring-sky-600">
                  <Card className="rounded-[20px] border-none bg-sky-200 py-0 text-[#0c2d48] shadow-none transition-colors group-hover:bg-sky-300/80">
                    <CardContent className="p-6 sm:p-8 lg:p-10">
                      <p className="text-sm font-semibold">
                        Latest · {formatDate(featured.createdAt)} ·{" "}
                        {getReadingTime(featured.content)} min read ·{" "}
                        {featured.author}
                      </p>
                      <h2
                        className={`${SERIF} mt-4 break-words !text-[#0c2d48] text-3xl leading-tight sm:text-4xl lg:text-5xl`}
                      >
                        {featured.title}
                      </h2>
                      <p className="mt-4 line-clamp-3 max-w-2xl text-base leading-relaxed sm:text-lg">
                        {getExcerpt(featured.content)}
                      </p>
                      <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold">
                        Read the post
                        <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
                      </span>
                    </CardContent>
                  </Card>
                </Link>
              )}

              {listPosts.length > 0 && (
                <>
                  <div className="flex items-end justify-between gap-4 border-b-2 border-[#0c2d48] pb-3">
                    <h2 className="text-sm font-semibold !text-[#0c2d48]">
                      {listHeading}
                    </h2>
                    <div className="text-xs text-slate-600" role="status">
                      {loading ? (
                        "Updating results..."
                      ) : showInitialSkeleton ? (
                        <Skeleton className="h-3 w-20 bg-sky-200" />
                      ) : (
                        `Showing ${posts.length} of ${totalPosts}`
                      )}
                    </div>
                  </div>

                  <ul>
                    {listPosts.map((post) => (
                      <li key={post.id} className="border-b border-sky-200">
                        <Link
                          to={`/posts/${post.id}`}
                          className="group flex flex-col gap-3 py-6 sm:py-7 lg:flex-row lg:items-baseline lg:justify-between lg:gap-8"
                        >
                          <div className="min-w-0 flex-1">
                            <h3
                              className={`${SERIF} break-words !text-[#0c2d48] text-2xl leading-tight group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4 sm:text-[28px]`}
                            >
                              {post.title}
                            </h3>
                            <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-slate-600">
                              {getExcerpt(post.content)}
                            </p>
                          </div>

                          <div className="shrink-0 text-xs text-slate-600 lg:text-right">
                            <p className="text-sm font-semibold text-sky-700">
                              {formatDate(post.createdAt)}
                            </p>
                            <p className="mt-1">
                              {post.author} · {getReadingTime(post.content)} min
                              read
                            </p>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </>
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

            <footer className="mt-14 flex flex-col gap-3 border-t border-sky-200 py-8 text-xs text-slate-600 sm:flex-row sm:items-center sm:justify-between">
              <p>© {currentYear} Folio. Ideas worth sharing.</p>
              <p>Made for curious minds.</p>
            </footer>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
