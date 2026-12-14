import type {
  ButtonHTMLAttributes,
  HTMLAttributes,
  InputHTMLAttributes,
} from "react";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";

import BlogPage from "@/features/blog/pages/BlogPage";
import { useBlogStore } from "@/stores/blog.store";
import { useAuthStore } from "@/stores/auth.store";

vi.mock("@/components/layouts/AppSidebar", () => ({
  default: () => null,
}));

vi.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    ...props
  }: ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props}>{children}</button>
  ),
}));

vi.mock("@/components/ui/input", () => ({
  Input: (props: InputHTMLAttributes<HTMLInputElement>) => <input {...props} />,
}));

vi.mock("@/components/ui/skeleton", () => ({
  Skeleton: () => null,
}));

vi.mock("@/components/ui/sidebar", () => ({
  SidebarInset: ({ children }: HTMLAttributes<HTMLDivElement>) => (
    <div>{children}</div>
  ),
  SidebarProvider: ({ children }: HTMLAttributes<HTMLDivElement>) => (
    <div>{children}</div>
  ),
  SidebarTrigger: () => <button type="button" />,
}));

vi.mock("@/features/blog/components/BlogSkeletons", () => ({
  BlogFeedSkeleton: () => null,
}));

vi.mock("@tiptap/react", () => ({
  EditorContent: () => null,
  useEditor: () => ({}),
}));

describe("BlogPage", () => {
  const fetchPostPage = vi.fn().mockResolvedValue(undefined);

  beforeEach(() => {
    fetchPostPage.mockClear();
    localStorage.clear();
    useAuthStore.setState({ isAuthenticated: false });
    useBlogStore.setState({
      posts: [
        {
          id: "post-1",
          title: "A story",
          content: "A short story for readers.",
          author: "Test Author",
          userId: "user-1",
          createdAt: "2026-01-15T12:00:00Z",
          updatedAt: null,
        },
      ],
      loading: false,
      loadingMore: false,
      hasLoadedPage: true,
      totalPosts: 1,
      hasMorePosts: false,
      error: null,
      fetchPostPage,
    });
  });

  afterEach(() => {
    cleanup();
  });

  it("shows each post's author in the story feed", () => {
    render(
      <MemoryRouter>
        <BlogPage />
      </MemoryRouter>,
    );

    const story = screen.getByRole("article");
    expect(within(story).getByText("Test Author")).toBeTruthy();
  });

  it("sorts by relevance while searching and by latest otherwise", async () => {
    render(
      <MemoryRouter>
        <BlogPage />
      </MemoryRouter>,
    );
    expect(fetchPostPage).toHaveBeenLastCalledWith(0, 10, "", "latest");
    expect(screen.queryByRole("button", { name: "Relevance" })).toBeNull();

    const searchBox = screen.getByLabelText("Search stories, ideas or authors");
    fireEvent.change(searchBox, { target: { value: "docker" } });
    await waitFor(() =>
      expect(fetchPostPage).toHaveBeenLastCalledWith(
        0,
        10,
        "docker",
        "relevance",
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Oldest" }));
    expect(fetchPostPage).toHaveBeenLastCalledWith(0, 10, "docker", "oldest");

    fireEvent.change(searchBox, { target: { value: "" } });
    await waitFor(() =>
      expect(fetchPostPage).toHaveBeenLastCalledWith(0, 10, "", "latest"),
    );
  });
});
