import type {
  BlogPostDto,
  BlogPostPageDto,
  BlogPostRequest,
} from "@/features/blog/blog.types";
import { apiRequest } from "@/services/api";

export const blogService = {
  getAll: () => apiRequest<BlogPostDto[]>("/BlogPosts"),
  getPage: (skip: number, take: number) =>
    apiRequest<BlogPostPageDto>(`/BlogPosts/page?skip=${skip}&take=${take}`),
  getById: (id: string) =>
    apiRequest<BlogPostDto>(`/BlogPosts/${encodeURIComponent(id)}`),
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
