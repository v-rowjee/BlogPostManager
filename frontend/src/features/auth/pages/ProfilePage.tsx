import { PenLine } from "lucide-react";
import { useEffect, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

import AppShell from "@/components/layouts/AppShell";
import PageHeader from "@/components/layouts/PageHeader";
import Dateline from "@/components/shared/Dateline";
import { Button } from "@/components/ui/button";
import { isPostOwnedByUser } from "@/features/blog/post-permissions";
import { formatDate, getReadingTime } from "@/lib/format";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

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
        .filter((post) => isPostOwnedByUser(post, user?.userId))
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
  const firstStory = myPosts.at(-1);

  const initials =
    `${user?.firstName?.charAt(0) ?? ""}${user?.lastName?.charAt(0) ?? ""}`.toUpperCase() ||
    "U";

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const stats = [
    {
      label: myPosts.length === 1 ? "Story published" : "Stories published",
      value: String(myPosts.length),
    },
    { label: "Minutes of reading", value: String(totalReadingTime) },
    {
      label: "First story",
      value: firstStory ? formatDate(firstStory.createdAt) : "Not yet",
    },
  ];

  return (
    <AppShell>
      <PageHeader />

      <main className="w-full px-5 pt-8 pb-12 sm:px-8 lg:px-12 lg:pt-12">
        <div className="mx-auto w-full max-w-4xl">
          <section className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <span
                aria-hidden="true"
                className="flex size-16 shrink-0 items-center justify-center rounded-full bg-accent font-serif text-2xl text-accent-foreground"
              >
                {initials}
              </span>
              <div className="min-w-0">
                <h1 className="font-serif text-[32px] leading-tight break-words sm:text-4xl">
                  {user?.firstName} {user?.lastName}
                </h1>
                <p className="mt-1 truncate text-sm text-secondary-foreground">
                  {user?.email}
                </p>
              </div>
            </div>

            <Button
              onClick={() => navigate("/posts/create")}
              className="h-9 w-full px-4 sm:w-auto"
            >
              <PenLine className="size-4" />
              Write a story
            </Button>
          </section>

          <dl className="mt-10 grid grid-cols-1 divide-y divide-border rounded-2xl border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {stats.map((stat) => (
              <div key={stat.label} className="px-5 py-4 sm:px-6 sm:py-5">
                <dt className="text-[13px] text-secondary-foreground">{stat.label}</dt>
                <dd className="mt-2 text-[28px] leading-none font-medium tabular-nums">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-12">
            <section aria-labelledby="recent-stories">
              <div className="flex items-baseline justify-between gap-4 border-b border-foreground pb-3">
                <h2 id="recent-stories" className="text-sm font-medium">
                  Recent stories
                </h2>
                <Link
                  to="/my-posts"
                  className="text-[13px] text-link underline-offset-4 hover:underline"
                >
                  View all
                </Link>
              </div>

              {loading ? (
                <p className="py-12 text-center text-sm text-muted-foreground">
                  Loading your stories
                </p>
              ) : myPosts.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-secondary-foreground">
                    You have not published a story yet
                  </p>
                  <Button
                    variant="outline"
                    onClick={() => navigate("/posts/create")}
                    className="mt-4 h-9 bg-card"
                  >
                    Start writing
                  </Button>
                </div>
              ) : (
                <ul>
                  {myPosts.slice(0, 4).map((post) => (
                    <li key={post.id} className="border-b border-border">
                      <Link to={`/posts/${post.id}`} className="group block py-5">
                        <Dateline
                          parts={[
                            formatDate(post.createdAt),
                            `${getReadingTime(post.content)} min read`,
                          ]}
                        />
                        <h3 className="mt-2 font-serif text-[22px] leading-tight break-words decoration-1 underline-offset-4 group-hover:underline">
                          {post.title}
                        </h3>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <aside aria-labelledby="account-details" className="h-fit">
              <h2
                id="account-details"
                className="border-b border-foreground pb-3 text-sm font-medium"
              >
                Account
              </h2>

              <dl className="space-y-4 py-5">
                <div>
                  <dt className="text-xs text-muted-foreground">Name</dt>
                  <dd className="mt-1 text-sm">
                    {user?.firstName} {user?.lastName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Email address</dt>
                  <dd className="mt-1 text-sm break-all">{user?.email}</dd>
                </div>
              </dl>

              <Button
                variant="outline"
                onClick={handleLogout}
                className="h-9 w-full bg-card text-destructive hover:bg-red-50 hover:text-destructive"
              >
                Log out
              </Button>
            </aside>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
