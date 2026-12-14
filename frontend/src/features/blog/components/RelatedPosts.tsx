import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import type { RelatedPostDto } from "@/features/blog/blog.types";
import { blogService } from "@/services/blog.service";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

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
    <section aria-labelledby="related-posts-heading" className="mt-14">
      <h2
        id="related-posts-heading"
        className="border-b-2 border-[#0c2d48] pb-3 text-sm font-semibold !text-[#0c2d48]"
      >
        Related posts
      </h2>

      <ul>
        {posts.map((post) => (
          <li key={post.id} className="border-b border-sky-200">
            <Link to={`/posts/${post.id}`} className="group block py-5">
              <h3 className="break-words font-['Newsreader',Georgia,serif] text-2xl leading-tight !text-[#0c2d48] group-hover:underline group-hover:underline-offset-4">
                {post.title}
              </h3>
              <p className="mt-2 text-xs text-slate-600">
                {post.author} · {dateFormatter.format(new Date(post.createdAt))}{" "}
                · {post.readingTimeMinutes} min read
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
