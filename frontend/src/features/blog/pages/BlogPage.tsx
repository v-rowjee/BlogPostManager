import { ArrowRight, BookOpen, CircleAlert, SearchX } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AppShell from "@/components/layouts/AppShell";
import PageHeader from "@/components/layouts/PageHeader";
import Dateline from "@/components/shared/Dateline";
import SearchField from "@/components/shared/SearchField";
import SortToggle, { type SortOption } from "@/components/shared/SortToggle";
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
import { BlogFeedSkeleton } from "@/features/blog/components/BlogSkeletons";
import { useDebounce } from "@/hooks/useDebounce";
import { formatDate, getExcerpt, getReadingTime } from "@/lib/format";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

const POSTS_PER_PAGE = 10;
const currentYear = new Date().getFullYear();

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
    ? `Results for “${searchTerm}”`
    : isDefaultView
      ? "Earlier stories"
      : "All stories";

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
    <AppShell>
      <PageHeader />

      <main className="w-full px-5 pt-8 pb-12 sm:px-8 lg:px-12 lg:pt-12">
        <div className="mx-auto w-full max-w-3xl">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h1 className="font-serif text-[32px] leading-tight sm:text-4xl">
              Stories
            </h1>

            <div className="flex items-center gap-2">
              <SearchField
                value={search}
                onChange={setSearch}
                placeholder="Search stories"
                label="Search stories, ideas or authors"
                className="flex-1 sm:w-64 sm:flex-none"
              />
              <SortToggle value={sort} onChange={setSort} />
            </div>
          </div>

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
                      ? `Nothing matches “${searchTerm}”. Try other words.`
                      : "Stories appear here once they are published."}
                  </EmptyDescription>
                </EmptyHeader>
                {(searchTerm || isAuthenticated) && (
                  <EmptyContent>
                    {searchTerm ? (
                      <Button variant="outline" size="sm" onClick={() => setSearch("")}>
                        Clear search
                      </Button>
                    ) : (
                      <Button size="sm" onClick={() => navigate("/posts/create")}>
                        Write a story
                      </Button>
                    )}
                  </EmptyContent>
                )}
              </Empty>
            )}

            {featured && (
              <Link
                to={`/posts/${featured.id}`}
                className="group mb-12 block rounded-2xl bg-panel p-6 outline-none transition-colors duration-150 hover:bg-[oklch(0.88_0.07_231)] focus-visible:ring-3 focus-visible:ring-ring sm:p-10"
              >
                <Dateline
                  className="text-accent-foreground"
                  parts={[
                    "Latest",
                    formatDate(featured.createdAt),
                    `${getReadingTime(featured.content)} min read`,
                  ]}
                />
                <h2 className="mt-4 font-serif text-[32px] leading-[1.1] break-words sm:text-[44px]">
                  {featured.title}
                </h2>
                <p className="mt-4 line-clamp-3 max-w-2xl text-[17px] leading-7 text-foreground/80">
                  {getExcerpt(featured.content)}
                </p>
                <div className="mt-8 flex items-center justify-between gap-4 text-sm">
                  <span className="font-medium text-foreground">{featured.author}</span>
                  <span className="inline-flex items-center gap-2 font-medium text-accent-foreground">
                    Read the story
                    <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
                  </span>
                </div>
              </Link>
            )}

            {listPosts.length > 0 && (
              <>
                <div className="flex items-baseline justify-between gap-4 border-b border-foreground pb-3">
                  <h2 className="text-sm font-medium">{listHeading}</h2>
                  <p className="font-mono text-xs text-muted-foreground tabular-nums" role="status">
                    {loading ? "Updating" : `${posts.length} of ${totalPosts}`}
                  </p>
                </div>

                <ul>
                  {listPosts.map((post) => (
                    <li key={post.id} className="border-b border-border">
                      <Link
                        to={`/posts/${post.id}`}
                        className="group block py-6 outline-none focus-visible:bg-muted"
                      >
                        <Dateline
                          parts={[
                            formatDate(post.createdAt),
                            `${getReadingTime(post.content)} min read`,
                          ]}
                        />
                        <h3 className="mt-2 font-serif text-2xl leading-tight break-words decoration-1 underline-offset-4 group-hover:underline">
                          {post.title}
                        </h3>
                        <p className="mt-2 line-clamp-2 text-[15px] leading-6 text-secondary-foreground">
                          {getExcerpt(post.content)}
                        </p>
                        <p className="mt-3 text-[13px] text-foreground">
                          <span>{post.author}</span>
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}

            {!loading && error && posts.length > 0 && (
              <p className="py-4 text-sm text-destructive" role="alert">
                {error}
              </p>
            )}

            {!loading && hasMorePosts && (
              <div className="mt-8 flex justify-center">
                <Button
                  variant="outline"
                  className="h-9 bg-card px-4"
                  disabled={loadingMore}
                  onClick={() =>
                    void fetchPostPage(posts.length, POSTS_PER_PAGE, searchTerm, sort)
                  }
                >
                  {loadingMore ? "Loading" : "Show more stories"}
                </Button>
              </div>
            )}
          </section>

          <footer className="mt-16 border-t border-border pt-6 text-xs text-muted-foreground">
            © {currentYear} Folio
          </footer>
        </div>
      </main>
    </AppShell>
  );
}
