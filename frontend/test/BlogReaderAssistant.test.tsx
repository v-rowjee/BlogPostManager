import type { HTMLAttributes } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter, Route, Routes } from "react-router-dom";

import BlogPostPage from "@/features/blog/pages/BlogPostPage";
import { readerAssistantService } from "@/services/reader-assistant.service";
import { useAuthStore } from "@/stores/auth.store";
import { useBlogStore } from "@/stores/blog.store";

vi.mock("@/services/reader-assistant.service", () => ({
  readerAssistantService: {
    ask: vi.fn(),
  },
}));

vi.mock("@/features/blog/components/RelatedPosts", () => ({
  default: () => null,
}));

vi.mock("@/components/layouts/AppSidebar", () => ({
  default: () => null,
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

vi.mock("@tiptap/react", () => ({
  EditorContent: () => <div data-testid="editor-content" />,
  useEditor: () => ({
    commands: {
      setContent: vi.fn(),
    },
  }),
}));

describe("BlogReaderAssistant on BlogPostPage", () => {
  const fetchPostById = vi.fn().mockResolvedValue(null);

  beforeEach(() => {
    vi.stubGlobal("scrollTo", vi.fn());
    vi.mocked(readerAssistantService.ask).mockReset().mockResolvedValue({
      answer: "The story argues that thoughtful software respects attention.",
      sources: [
        {
          number: 1,
          title: "Designing Calm Interfaces",
          excerpt: "Thoughtful software respects attention.",
          chunkIndex: 0,
        },
      ],
    });
    localStorage.clear();
    useAuthStore.setState({ isAuthenticated: false, user: null });
    useBlogStore.setState({
      currentPost: {
        id: "post-1",
        title: "Designing Calm Interfaces",
        content: "Thoughtful software respects attention.",
        author: "Ada Lovelace",
        userId: "user-1",
        createdAt: "2026-01-15T12:00:00Z",
        updatedAt: null,
      },
      loading: false,
      error: null,
      fetchPostById,
      deletePost: vi.fn(),
    });
  });

  afterEach(() => {
    cleanup();
  });

  function renderBlogPostPage() {
    return render(
      <MemoryRouter initialEntries={["/posts/post-1"]}>
        <Routes>
          <Route path="/posts/:id" element={<BlogPostPage />} />
        </Routes>
      </MemoryRouter>,
    );
  }

  it("opens the AI Assistant side panel when clicking the launcher button", () => {
    renderBlogPostPage();

    const trigger = screen.getByRole("button", { name: "Open AI Assistant" });
    fireEvent.click(trigger);

    expect(screen.getByText("Explore this story together")).toBeTruthy();
    expect(screen.getByText("Summarize the key takeaways")).toBeTruthy();
    expect(
      screen.getByRole("textbox", { name: "Message AI assistant" }),
    ).toBeTruthy();
  });

  it("sends a question to the backend, shows its answer and sources, and clears chat", async () => {
    renderBlogPostPage();

    fireEvent.click(screen.getByRole("button", { name: "Open AI Assistant" }));

    const input = screen.getByRole("textbox", { name: "Message AI assistant" });
    fireEvent.change(input, { target: { value: "What is the core idea?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(screen.getByText("What is the core idea?")).toBeTruthy();
    expect(
      await screen.findByText(
        "The story argues that thoughtful software respects attention.",
      ),
    ).toBeTruthy();
    expect(
      screen.getByText("“Thoughtful software respects attention.”"),
    ).toBeTruthy();
    expect(readerAssistantService.ask).toHaveBeenCalledWith(
      "post-1",
      "What is the core idea?",
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear conversation" }));
    expect(screen.getByText("Explore this story together")).toBeTruthy();
  });

  it("renders Markdown in answers and strips its syntax from sources", async () => {
    vi.mocked(readerAssistantService.ask).mockResolvedValue({
      answer: "The stack:\n\n- **Frontend**: React\n- **Backend**: .NET [1]",
      sources: [
        {
          number: 1,
          title: "Stack",
          excerpt: "- Built with **React and...",
          chunkIndex: 0,
        },
      ],
    });
    renderBlogPostPage();

    fireEvent.click(screen.getByRole("button", { name: "Open AI Assistant" }));
    fireEvent.click(screen.getByText("Summarize the key takeaways"));

    const bold = await screen.findByText("Frontend");
    expect(bold.tagName).toBe("STRONG");
    expect(bold.closest("li")?.textContent).toBe("Frontend: React");

    const log = screen.getByRole("log");
    expect(log.textContent).toContain("Backend: .NET [1]");
    expect(log.textContent).toContain("“Built with React and...”");
    expect(log.textContent).not.toContain("**");
  });
});
