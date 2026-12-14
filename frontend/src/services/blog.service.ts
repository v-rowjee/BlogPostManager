import type {
  BlogPostDto,
  BlogPostPageDto,
  BlogPostRequest,
  RelatedPostDto,
} from "@/features/blog/blog.types";
import { apiRequest } from "@/services/api";

export const blogService = {
  getAll: () => apiRequest<BlogPostDto[]>("/BlogPosts"),
  getPage: (skip: number, take: number, search: string, sort: "latest" | "oldest") => {
    const params = new URLSearchParams({
      skip: String(skip),
      take: String(take),
      search,
      sort,
    });
    return apiRequest<BlogPostPageDto>(`/BlogPosts/page?${params}`);
  },
  getById: (id: string) =>
    apiRequest<BlogPostDto>(`/BlogPosts/${encodeURIComponent(id)}`),
  getRelated: (id: string) =>
    apiRequest<RelatedPostDto[]>(
      `/BlogPosts/${encodeURIComponent(id)}/related`,
    ),
  create: (data: BlogPostRequest, token: string) =>
    apiRequest<BlogPostDto>("/BlogPosts", {
      method: "POST",
      body: JSON.stringify(data),
      token,
    }),
  update: (id: string, data: BlogPostRequest, token: string) =>
    apiRequest<BlogPostDto>(`/BlogPosts/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(data),
      token,
    }),
  delete: (id: string, token: string) =>
    apiRequest<void>(`/BlogPosts/${encodeURIComponent(id)}`, {
      method: "DELETE",
      token,
    }),
};
