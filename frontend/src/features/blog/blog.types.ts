export interface BlogPostDto { id: string; title: string; content: string; author: string; userId?: string | null; createdAt: string; updatedAt: string | null }

export interface BlogPostPageDto {
  items: BlogPostDto[];
  totalCount: number;
  hasMore: boolean;
}

export interface RelatedPostDto {
  id: string;
  title: string;
  author: string;
  createdAt: string;
  readingTimeMinutes: number;
}

export interface BlogPostRequest { title: string; content: string }
