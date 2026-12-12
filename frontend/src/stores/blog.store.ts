import type { BlogPostDto, BlogPostRequest } from "@/features/blog/blog.types";
import { blogService } from "@/services/blog.service";
import { useAuthStore } from "@/stores/auth.store";
import { create } from "zustand";

interface BlogState {
  posts: BlogPostDto[];
  currentPost: BlogPostDto | null;
  loading: boolean;
  error: string | null;
  fetchPosts: () => Promise<void>;
  fetchPostById: (id: string) => Promise<Error | null>;
  createPost: (data: BlogPostRequest) => Promise<BlogPostDto>;
  updatePost: (id: string, data: BlogPostRequest) => Promise<BlogPostDto>;
  deletePost: (id: string) => Promise<void>;
}

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "An unexpected error occurred.";

const getToken = () => {
  const token = useAuthStore.getState().token;
  if (!token) {
    throw new Error("You must be signed in to manage blog posts.");
  }
  return token;
};

export const useBlogStore = create<BlogState>((set) => ({
  posts: [],
  currentPost: null,
  loading: true,
  error: null,

  fetchPosts: async () => {
    set({ loading: true, error: null });
    try {
      const posts = await blogService.getAll();
      set({ posts });
    } catch (error) {
      set({ error: getErrorMessage(error) });
    } finally {
      set({ loading: false });
    }
  },

  fetchPostById: async (id) => {
    set({ loading: true, error: null, currentPost: null });
    try {
      const currentPost = await blogService.getById(id);
      set({ currentPost });
      return null;
    } catch (error) {
      set({ error: getErrorMessage(error) });
      return error instanceof Error ? error : null;
    } finally {
      set({ loading: false });
    }
  },

  createPost: async (data) => {
    set({ loading: true, error: null });
    try {
      const post = await blogService.create(data, getToken());
      set((state) => ({ posts: [post, ...state.posts], currentPost: post }));
      return post;
    } catch (error) {
      set({ error: getErrorMessage(error) });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  updatePost: async (id, data) => {
    set({ loading: true, error: null });
    try {
      const post = await blogService.update(id, data, getToken());
      set((state) => ({
        posts: state.posts.map((existingPost) =>
          existingPost.id === post.id ? post : existingPost,
        ),
        currentPost: post,
      }));
      return post;
    } catch (error) {
      set({ error: getErrorMessage(error) });
      throw error;
    } finally {
      set({ loading: false });
    }
  },

  deletePost: async (id) => {
    set({ loading: true, error: null });
    try {
      await blogService.delete(id, getToken());
      set((state) => ({
        posts: state.posts.filter((post) => post.id !== id),
        currentPost: state.currentPost?.id === id ? null : state.currentPost,
      }));
    } catch (error) {
      set({ error: getErrorMessage(error) });
      throw error;
    } finally {
      set({ loading: false });
    }
  },
}));
