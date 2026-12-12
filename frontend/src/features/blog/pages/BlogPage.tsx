import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Clock3,
  Search,
  Sparkles,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

import AppSidebar from "@/components/layouts/AppSidebar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useNavigate } from "react-router-dom";

type SortOption = "latest" | "oldest";

export default function BlogPage() {
  const posts = useBlogStore((state) => state.posts);
  const loading = useBlogStore((state) => state.loading);
  const error = useBlogStore((state) => state.error);
  const fetchPosts = useBlogStore((state) => state.fetchPosts);

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortOption>("latest");

  const navigate = useNavigate();

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const filteredPosts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return [...posts]
      .filter((post) => {
        if (!query) return true;

        return (
          post.title.toLowerCase().includes(query) ||
          post.content.toLowerCase().includes(query) ||
          post.author.toLowerCase().includes(query)
        );
      })
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();

        return sort === "latest" ? dateB - dateA : dateA - dateB;
      });
  }, [posts, search, sort]);

  const featuredPost = filteredPosts[0];
  const remainingPosts = filteredPosts.slice(1);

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
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-sky-100 bg-[#edf5fa]/90 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <SidebarTrigger className="text-slate-600 hover:bg-sky-100" />
            <div className="hidden h-5 w-px bg-sky-200 sm:block" />
            <span className="text-sm text-slate-500">
              {isAuthenticated
                ? `Welcome back, ${user?.firstName ?? ""}`
                : "Your daily dose of inspiration"}
            </span>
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
              className="border-sky-200 bg-white/60"
              onClick={() => navigate("/login")}
            >
              Log in
            </Button>
          )}
        </header>

        <main className="w-full max-w-none px-5 py-8 sm:px-8 lg:px-12">
          {/* Hero */}
          <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[#102f49] via-[#164766] to-[#26769b] px-6 py-12 text-center text-white sm:px-10 sm:py-16 lg:px-14">
            <div className="pointer-events-none absolute -right-24 -top-32 size-96 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -right-10 -top-20 size-72 rounded-full border border-white/10" />
            <div className="pointer-events-none absolute -bottom-40 left-1/3 size-80 rounded-full bg-sky-300/10 blur-3xl" />

            <div className="relative z-10 mx-auto max-w-3xl">
              <Badge className="mb-6 border border-sky-200/20 bg-sky-200/10 text-sky-200 hover:bg-sky-200/10">
                <Sparkles className="mr-1 size-3" />
                IDEAS WORTH SHARING
              </Badge>

              <h1 className="text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">
                {isAuthenticated ? (
                  <>
                    Welcome back.
                    <br />
                    What's on your mind?
                  </>
                ) : (
                  <>
                    Find your next
                    <br />
                    <span className="text-sky-300">interesting read.</span>
                  </>
                )}
              </h1>

              <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-sky-100/75 sm:text-lg">
                Explore perspectives, discover new ideas and read stories from
                people who have something to say.
              </p>

              {isAuthenticated && (
                <Button
                  className="mt-7 bg-sky-300 text-slate-950 hover:bg-sky-200"
                  onClick={() => navigate("/posts/create")}
                >
                  Start writing <ArrowUpRight className="ml-2 size-4" />
                </Button>
              )}
            </div>

            <div className="relative z-10 mx-auto mt-10 max-w-2xl">
              <div className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-2 shadow-xl backdrop-blur-md">
                <Search className="ml-3 size-5 shrink-0 text-sky-200" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search stories, ideas or authors..."
                  className="h-11 border-0 bg-transparent text-white shadow-none placeholder:text-sky-100/60 focus-visible:ring-0"
                />
                {search && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setSearch("")}
                    className="text-sky-100 hover:bg-white/10 hover:text-white"
                  >
                    Clear
                  </Button>
                )}
              </div>
              <p className="mt-3 text-xs text-sky-100/60">
                Search by article title, content or author.
              </p>
            </div>
          </section>

          {/* Posts section */}
          <section id="posts" className="scroll-mt-24 py-12">
            <div className="mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-sky-700">
                  THE FOLIO JOURNAL
                </p>
                <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
                  Discover stories
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Ideas, experiences and perspectives from the community.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">Sort by</span>
                <Button
                  variant={sort === "latest" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSort("latest")}
                  className={
                    sort === "latest"
                      ? "bg-sky-800 hover:bg-sky-900"
                      : "border-sky-200 bg-white/60"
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
                      : "border-sky-200 bg-white/60"
                  }
                >
                  Oldest
                </Button>
              </div>
            </div>

            {loading && (
              <div className="py-20 text-center text-sm text-slate-500">
                Loading stories...
              </div>
            )}

            {!loading && error && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
                {error}
              </div>
            )}

            {!loading && !error && filteredPosts.length === 0 && (
              <div className="rounded-2xl border border-sky-100 bg-white/60 px-6 py-16 text-center">
                <Search className="mx-auto mb-4 size-8 text-sky-700" />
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

            {!loading && !error && featuredPost && (
              <>
                {/* Featured story */}
                <Link
                  to={`/posts/${featuredPost.id}`}
                  className="group mb-8 grid overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg lg:grid-cols-[1.15fr_1fr]"
                >
                  <div className="relative flex min-h-[250px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#b8dff1] via-[#d9edf7] to-[#a7d1e7] p-7 sm:min-h-[320px] sm:p-10">
                    <div className="absolute -right-16 -top-20 size-72 rounded-full border border-white/60" />
                    <div className="absolute -right-4 -top-8 size-48 rounded-full border border-white/60" />
                    <div className="absolute -bottom-20 -left-10 size-56 rounded-full bg-white/30 blur-2xl" />

                    <Badge className="relative z-10 w-fit bg-white/70 text-sky-900 hover:bg-white/70">
                      <Sparkles className="mr-1 size-3" />
                      FEATURED STORY
                    </Badge>

                    <div className="relative z-10">
                      <p className="text-sm font-medium text-sky-900/70">
                        FOLIO EDITOR'S PICK
                      </p>
                      <p className="mt-2 max-w-sm text-3xl font-semibold leading-tight tracking-tight text-[#102f49] sm:text-4xl">
                        Ideas have the power to change perspectives.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col justify-center p-7 sm:p-10">
                    <div className="mb-5 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-sky-700">
                      <span>Featured article</span>
                      <ArrowUpRight className="size-3" />
                    </div>

                    <h3 className="text-2xl font-semibold leading-tight tracking-tight text-slate-900 transition-colors group-hover:text-sky-800 sm:text-3xl">
                      {featuredPost.title}
                    </h3>

                    <p className="mt-4 line-clamp-4 text-sm leading-7 text-slate-500">
                      {featuredPost.content}
                    </p>

                    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {featuredPost.author}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          {formatDate(featuredPost.createdAt)}
                        </p>
                      </div>

                      <span className="inline-flex items-center gap-2 text-sm font-semibold text-sky-800">
                        Read story <ArrowRight className="size-4" />
                      </span>
                    </div>
                  </div>
                </Link>

                {/* Remaining stories */}
                <div className="mb-5 flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-slate-900">
                    More to explore
                  </h3>
                  <span className="text-xs text-slate-500">
                    {filteredPosts.length} stories
                  </span>
                </div>

                {remainingPosts.length === 0 ? (
                  <p className="rounded-xl border border-sky-100 bg-white/60 p-8 text-center text-sm text-slate-500">
                    No other stories to show yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {remainingPosts.map((post, index) => (
                      <Link
                        key={post.id}
                        to={`/posts/${post.id}`}
                        className="group flex min-h-[290px] flex-col overflow-hidden rounded-2xl border border-sky-100 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-lg"
                      >
                        <div
                          className={`relative flex h-32 items-center justify-between overflow-hidden p-6 ${
                            index % 3 === 0
                              ? "bg-gradient-to-br from-sky-100 to-blue-200"
                              : index % 3 === 1
                                ? "bg-gradient-to-br from-cyan-100 to-sky-200"
                                : "bg-gradient-to-br from-blue-100 to-indigo-100"
                          }`}
                        >
                          <span className="text-5xl font-semibold tracking-tighter text-sky-900/15">
                            {String(index + 2).padStart(2, "0")}
                          </span>
                          <div className="flex size-11 items-center justify-center rounded-full border border-white/60 bg-white/40 text-sky-900">
                            <BookOpen className="size-5" />
                          </div>
                        </div>

                        <div className="flex flex-1 flex-col p-6">
                          <div className="mb-3 flex items-center gap-2 text-xs text-slate-400">
                            <span>{formatDate(post.createdAt)}</span>
                            <span>·</span>
                            <span className="inline-flex items-center gap-1">
                              <Clock3 className="size-3" />
                              {getReadingTime(post.content)} min read
                            </span>
                          </div>

                          <h3 className="line-clamp-2 text-lg font-semibold leading-snug text-slate-900 transition-colors group-hover:text-sky-800">
                            {post.title}
                          </h3>

                          <p className="mt-3 line-clamp-3 text-sm leading-6 text-slate-500">
                            {post.content}
                          </p>

                          <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-5">
                            <span className="text-xs font-medium text-slate-600">
                              {post.author}
                            </span>
                            <ArrowUpRight className="size-4 text-slate-400 transition-transform group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-sky-700" />
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>

          {/* Footer */}
          <footer className="flex flex-col gap-3 border-t border-sky-200 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© {new Date().getFullYear()} Folio. Ideas worth sharing.</p>
            <p>Made for curious minds.</p>
          </footer>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
