import type {
  BlogPostDto,
  BlogPostRequest,
  BlogPostSort,
} from "@/features/blog/blog.types";
import { blogService } from "@/services/blog.service";
import { useAuthStore } from "@/stores/auth.store";
import { create } from "zustand";

interface BlogState {
  posts: BlogPostDto[];
  currentPost: BlogPostDto | null;
  loading: boolean;
  loadingMore: boolean;
  hasLoadedPage: boolean;
  totalPosts: number;
  hasMorePosts: boolean;
  error: string | null;
  fetchPosts: () => Promise<void>;
  fetchPostPage: (
    skip: number,
    take: number,
    search: string,
    sort: BlogPostSort,
  ) => Promise<void>;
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

let latestPageRequest = 0;

export const useBlogStore = create<BlogState>((set) => ({
  posts: [],
  currentPost: null,
  loading: true,
  loadingMore: false,
  hasLoadedPage: false,
  totalPosts: 0,
  hasMorePosts: false,
  error: null,

  fetchPosts: async () => {
    set({ loading: true, loadingMore: false, error: null });
    try {
      const posts = await blogService.getAll();
      set({ posts, totalPosts: posts.length, hasMorePosts: false });
    } catch (error) {
      set({ error: getErrorMessage(error) });
    } finally {
      set({ loading: false });
    }
  },

  fetchPostPage: async (skip, take, search, sort) => {
    const requestId = ++latestPageRequest;
    const isFirstPage = skip === 0;
    set({
      ...(isFirstPage
        ? {
            loading: true,
            loadingMore: false,
          }
        : { loadingMore: true }),
      error: null,
    });
    try {
      const page = await blogService.getPage(skip, take, search, sort);
      if (requestId !== latestPageRequest) return;
      set((state) => ({
        posts: isFirstPage ? page.items : [...state.posts, ...page.items],
        totalPosts: page.totalCount,
        hasMorePosts: page.hasMore,
      }));
    } catch (error) {
      if (requestId === latestPageRequest) {
        set({ error: getErrorMessage(error) });
      }
    } finally {
      if (requestId === latestPageRequest) {
        set({ loading: false, loadingMore: false, hasLoadedPage: true });
      }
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
