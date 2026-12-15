import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Dateline from "@/components/shared/Dateline";
import type { RelatedPostDto } from "@/features/blog/blog.types";
import { formatDate } from "@/lib/format";
import { blogService } from "@/services/blog.service";

/** Links to similar posts. Shows nothing if there are none, or if they fail to load. */
export default function RelatedPosts({ postId }: { postId: string }) {
  const [posts, setPosts] = useState<RelatedPostDto[]>([]);

  useEffect(() => {
    let active = true;
    blogService
      .getRelated(postId)
      .then((related) => {
        if (active) setPosts(related);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [postId]);

  if (posts.length === 0) return null;

  return (
    <section aria-labelledby="related-posts-heading" className="mt-16">
      <h2
        id="related-posts-heading"
        className="border-b border-foreground pb-3 text-sm font-medium"
      >
        Related stories
      </h2>

      <ul>
        {posts.map((post) => (
          <li key={post.id} className="border-b border-border">
            <Link
              to={`/posts/${post.id}`}
              className="group block py-5 outline-none focus-visible:bg-muted"
            >
              <Dateline
                parts={[
                  formatDate(post.createdAt),
                  `${post.readingTimeMinutes} min read`,
                ]}
              />
              <h3 className="mt-2 font-serif text-[22px] leading-tight break-words decoration-1 underline-offset-4 group-hover:underline">
                {post.title}
              </h3>
              <p className="mt-2 text-[13px] text-secondary-foreground">
                {post.author}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
