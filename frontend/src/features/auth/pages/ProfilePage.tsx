import {
  BookOpen,
  CalendarDays,
  Clock3,
  PenLine,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

import AppSidebar from "@/components/layouts/AppSidebar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

const formatDate = (date: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));

const getReadingTime = (content: string) =>
  Math.max(1, Math.ceil(content.trim().split(/\s+/).length / 200));

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const posts = useBlogStore((state) => state.posts);
  const loading = useBlogStore((state) => state.loading);
  const fetchPosts = useBlogStore((state) => state.fetchPosts);
  const navigate = useNavigate();

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const myPosts = useMemo(
    () =>
      posts
        .filter((post) =>
          post.userId
            ? post.userId === user?.userId
            : post.author.toLowerCase() === user?.firstName.toLowerCase(),
        )
        .sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
    [posts, user],
  );

  const totalReadingTime = myPosts.reduce(
    (total, post) => total + getReadingTime(post.content),
    0,
  );

  const initials =
    `${user?.firstName?.charAt(0) ?? ""}${user?.lastName?.charAt(0) ?? ""}`.toUpperCase() ||
    "U";

  const handleLogout = () => {
    logout();
    navigate("/");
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
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-sky-100 bg-[#edf5fa]/90 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <SidebarTrigger className="text-slate-600 hover:bg-sky-100 md:hidden" />
            <span className="text-sm font-medium text-slate-700">My profile</span>
          </div>
        </header>

        <main className="w-full px-5 pb-12 pt-8 sm:px-8 lg:px-12">
          <div className="mx-auto w-full max-w-4xl">
            <section className="overflow-hidden rounded-3xl border border-sky-100 bg-white/85 shadow-sm">
              <div className="h-24 bg-gradient-to-r from-sky-800 via-sky-700 to-cyan-600 sm:h-32" />
              <div className="px-5 pb-6 sm:px-8 sm:pb-8">
                <div className="relative -mt-10 flex flex-col gap-5 sm:-mt-12 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex min-w-0 flex-col items-start gap-3 sm:flex-row sm:items-end sm:gap-4">
                    <Avatar className="size-20 shrink-0 border-4 border-white bg-sky-100 text-sky-900 sm:size-24">
                      <AvatarFallback className="bg-sky-100 text-3xl font-semibold text-sky-900">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 pb-0 sm:pb-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-sky-700">
                        Writer
                      </p>
                      <h1 className="mb-0 mt-1 text-3xl leading-tight font-semibold tracking-tight text-slate-900 sm:text-4xl">
                        {user?.firstName} {user?.lastName}
                      </h1>
                    </div>
                  </div>

                  <Button
                    onClick={() => navigate("/posts/create")}
                    className="w-full bg-sky-800 text-white hover:bg-sky-900 sm:w-auto"
                  >
                    <PenLine className="mr-2 size-4" />
                    Write a story
                  </Button>
                </div>
              </div>
            </section>

            <section className="mt-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-sky-100 bg-white/80 p-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
                    <BookOpen className="size-4" />
                  </span>
                  <div>
                    <p className="text-2xl font-semibold text-slate-900">{myPosts.length}</p>
                    <p className="text-xs text-slate-500">
                      {myPosts.length === 1 ? "Published story" : "Published stories"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-sky-100 bg-white/80 p-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
                    <Clock3 className="size-4" />
                  </span>
                  <div>
                    <p className="text-2xl font-semibold text-slate-900">{totalReadingTime}</p>
                    <p className="text-xs text-slate-500">Minutes of reading</p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-sky-100 bg-white/80 p-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-sky-100 text-sky-800">
                    <ShieldCheck className="size-4" />
                  </span>
                  <div>
                    <p className="text-2xl font-semibold text-slate-900">Active</p>
                    <p className="text-xs text-slate-500">Account status</p>
                  </div>
                </div>
              </div>
            </section>

            <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
              <section className="overflow-hidden rounded-2xl border border-sky-100 bg-white/80">
                <div className="flex items-center justify-between border-b border-sky-100 px-5 py-4 sm:px-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-700">
                      Your work
                    </p>
                    <h2 className="mt-1 text-xl font-semibold text-slate-900">
                      Recent stories
                    </h2>
                  </div>
                  <Link
                    to="/my-posts"
                    className="text-sm font-medium text-sky-800 hover:text-sky-950"
                  >
                    View all
                  </Link>
                </div>

                {loading ? (
                  <div className="px-6 py-12 text-center text-sm text-slate-500">
                    Loading your stories...
                  </div>
                ) : myPosts.length === 0 ? (
                  <div className="px-6 py-12 text-center">
                    <UserRound className="mx-auto size-7 text-sky-700" />
                    <p className="mt-3 text-sm font-medium text-slate-700">
                      You have not published any stories yet.
                    </p>
                    <Button
                      variant="link"
                      onClick={() => navigate("/posts/create")}
                      className="mt-2 text-sky-800"
                    >
                      Start writing
                    </Button>
                  </div>
                ) : (
                  <div>
                    {myPosts.slice(0, 4).map((post, index) => (
                      <article
                        key={post.id}
                        className={`px-5 py-5 sm:px-6 ${
                          index !== Math.min(myPosts.length, 4) - 1
                            ? "border-b border-sky-100"
                            : ""
                        }`}
                      >
                        <Link
                          to={`/posts/${post.id}`}
                          className="text-lg font-semibold text-slate-900 hover:text-sky-800"
                        >
                          {post.title}
                        </Link>
                        <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarDays className="size-3.5 text-sky-700" />
                            {formatDate(post.createdAt)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="size-3.5 text-sky-700" />
                            {getReadingTime(post.content)} min read
                          </span>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              <aside className="h-fit rounded-2xl border border-sky-100 bg-white/80 p-5 sm:p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-700">
                  Account
                </p>
                <h2 className="mt-2 text-xl font-semibold text-slate-900">
                  Profile details
                </h2>

                <dl className="mt-5 space-y-4">
                  <div>
                    <dt className="text-xs text-slate-400">Full name</dt>
                    <dd className="mt-1 text-sm font-medium text-slate-700">
                      {user?.firstName} {user?.lastName}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">Email address</dt>
                    <dd className="mt-1 break-all text-sm font-medium text-slate-700">
                      {user?.email}
                    </dd>
                  </div>
                </dl>

                <Button
                  variant="outline"
                  onClick={handleLogout}
                  className="mt-6 w-full border-red-200 bg-white text-red-600 hover:bg-red-50"
                >
                  Log out
                </Button>
              </aside>
            </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
