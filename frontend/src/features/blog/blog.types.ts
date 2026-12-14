export interface BlogPostDto { id: string; title: string; content: string; author: string; userId?: string | null; createdAt: string; updatedAt: string | null }

export type BlogPostSort = "latest" | "oldest" | "relevance";

export interface BlogPostPageDto {
  items: BlogPostDto[];
  totalCount: number;
  hasMore: boolean;
}

export interface BlogPostRequest { title: string; content: string }
