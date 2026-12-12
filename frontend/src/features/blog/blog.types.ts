export interface BlogPostDto { id: string; title: string; content: string; author: string; userId?: string | null; createdAt: string; updatedAt: string | null }
export interface BlogPostRequest { title: string; content: string }
