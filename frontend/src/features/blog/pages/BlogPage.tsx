import { ArrowUpRight, BookOpen, Clock3, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import AppSidebar from "@/components/layouts/AppSidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

type SortOption = "latest" | "oldest";
const currentYear = new Date().getFullYear();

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
      .filter(
        (post) =>
          !query ||
          post.title.toLowerCase().includes(query) ||
          post.content.toLowerCase().includes(query) ||
          post.author.toLowerCase().includes(query),
      )
      .sort((a, b) => {
        const dateA = new Date(a.createdAt).getTime();
        const dateB = new Date(b.createdAt).getTime();

        return sort === "latest" ? dateB - dateA : dateA - dateB;
      });
  }, [posts, search, sort]);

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
        <header className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-sky-100 bg-[#edf5fa]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <SidebarTrigger className="text-slate-600 hover:bg-sky-100 md:hidden" />
            <div className="hidden h-5 w-px bg-sky-200 sm:block md:hidden" />
            <span className="text-xs text-slate-500 pl-6 sm:text-sm">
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

        <main className="w-full max-w-none px-5 py-5 sm:px-8 lg:px-12">
          <section className="mb-6">
            <p className="text-[0.65rem] font-semibold uppercase tracking-[0.18em] text-sky-700">
              THE FOLIO JOURNAL
            </p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Explore stories
            </h1>
            <p className="mt-1 max-w-2xl text-sm leading-5 text-slate-500">
              Find a fresh perspective from writers in the community.
            </p>

            <div className="mt-4 flex flex-col gap-2 rounded-xl border border-sky-100 bg-white/80 p-2 shadow-sm sm:flex-row sm:items-center">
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
                    className="text-slate-500 hover:bg-sky-100 hover:text-sky-900"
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

          <section id="posts" className="scroll-mt-20">
            <div className="mb-4 flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900">
                  All stories
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {filteredPosts.length}{" "}
                  {filteredPosts.length === 1 ? "story" : "stories"}
                </p>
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

            {!loading && !error && filteredPosts.length > 0 && (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {filteredPosts.map((post, index) => (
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
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <div className="flex size-11 items-center justify-center rounded-full border border-white/60 bg-white/40 text-sky-900">
                        <BookOpen className="size-5" />
                      </div>
                    </div>

                    <div className="flex flex-1 flex-col p-6">
                      <div className="mb-3 flex items-center gap-2 text-xs text-slate-400">
                        <span>{formatDate(post.createdAt)}</span>
                        <span aria-hidden="true">·</span>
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
          </section>

          <footer className="mt-12 flex flex-col gap-3 border-t border-sky-200 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
            <p>© {currentYear} Folio. Ideas worth sharing.</p>
            <p>Made for curious minds.</p>
          </footer>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
