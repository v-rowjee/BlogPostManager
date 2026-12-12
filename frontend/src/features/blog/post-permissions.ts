import type { BlogPostDto } from "@/features/blog/blog.types";

export const isPostOwnedByUser = (
  post: Pick<BlogPostDto, "userId"> | null,
  userId: string | null | undefined,
) => Boolean(post?.userId && userId && post.userId === userId);
