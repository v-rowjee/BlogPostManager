import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import RelatedPosts from "@/features/blog/components/RelatedPosts";
import { blogService } from "@/services/blog.service";

vi.mock("@/services/blog.service", () => ({
  blogService: { getRelated: vi.fn() },
}));

const getRelated = vi.mocked(blogService.getRelated);

const renderRelatedPosts = () =>
  render(
    <MemoryRouter>
      <RelatedPosts postId="post-1" />
    </MemoryRouter>,
  );

describe("RelatedPosts", () => {
  beforeEach(() => {
    getRelated.mockReset();
  });

  afterEach(cleanup);

  it("links to each related post", async () => {
    getRelated.mockResolvedValue([
      {
        id: "post-2",
        title: "Designing with care",
        author: "Ada",
        createdAt: "2026-01-15T12:00:00Z",
        readingTimeMinutes: 4,
      },
    ]);

    renderRelatedPosts();

    const link = await screen.findByRole("link", {
      name: /Designing with care/,
    });
    expect(link.getAttribute("href")).toBe("/posts/post-2");
    expect(link.textContent).toContain("4 min read");
    expect(getRelated).toHaveBeenCalledWith("post-1");
  });

  it.each([
    ["there are none", () => getRelated.mockResolvedValue([])],
    ["loading fails", () => getRelated.mockRejectedValue(new Error("Offline"))],
  ])("shows nothing when %s", async (_, arrange) => {
    arrange();

    const { container } = renderRelatedPosts();

    await waitFor(() => expect(getRelated).toHaveBeenCalled());
    await Promise.resolve();
    expect(container.innerHTML).toBe("");
  });
});
