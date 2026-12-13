import { expect, test, type Page } from "@playwright/test";

const postId = "d9814d8c-fb33-4a14-9e3f-76f50d7f6051";
const userId = "test-user-1";

interface Post {
  id: string;
  title: string;
  content: string;
  author: string;
  userId: string | null;
  createdAt: string;
  updatedAt: string | null;
}

const makePost = (overrides: Partial<Post> = {}): Post => ({
  id: postId,
  title: "Existing story",
  content: "An existing story with enough content.",
  author: "Test Author",
  userId,
  createdAt: "2026-01-15T12:00:00Z",
  updatedAt: null,
  ...overrides,
});

async function setUpApi(
  page: Page,
  initialPosts: Post[] = [],
  publishGate?: Promise<void>,
) {
  let posts = initialPosts;

  await page.route("**/api/auth/login", (route) =>
    route.fulfill({
      json: {
        userId,
        firstName: "Test",
        lastName: "Author",
        email: "author@example.com",
        token: "test-access-token",
        refreshToken: "test-refresh-token",
        expiresAt: "2030-01-01T00:00:00Z",
        refreshTokenExpiresAt: "2030-02-01T00:00:00Z",
      },
    }),
  );

  await page.route("**/api/BlogPosts**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;

    if (request.method() === "GET" && path === "/api/BlogPosts") {
      return route.fulfill({ json: posts });
    }

    if (request.method() === "POST" && path === "/api/BlogPosts") {
      expect(request.headers().authorization).toBe("Bearer test-access-token");
      const body = request.postDataJSON() as Pick<Post, "title" | "content">;
      await publishGate;
      const created = makePost(body);
      posts = [created, ...posts];
      return route.fulfill({ status: 201, json: created });
    }

    if (path === `/api/BlogPosts/${postId}` && request.method() === "GET") {
      const post = posts.find((item) => item.id === postId);
      return post
        ? route.fulfill({ json: post })
        : route.fulfill({ status: 404, json: { title: "Not Found" } });
    }

    if (path === `/api/BlogPosts/${postId}` && request.method() === "PUT") {
      expect(request.headers().authorization).toBe("Bearer test-access-token");
      const body = request.postDataJSON() as Pick<Post, "title" | "content">;
      const updated = makePost({ ...body, updatedAt: "2026-01-16T12:00:00Z" });
      posts = posts.map((post) => (post.id === postId ? updated : post));
      return route.fulfill({ json: updated });
    }

    if (path === `/api/BlogPosts/${postId}` && request.method() === "DELETE") {
      expect(request.headers().authorization).toBe("Bearer test-access-token");
      posts = posts.filter((post) => post.id !== postId);
      return route.fulfill({ status: 204 });
    }

    return route.fulfill({ status: 404, json: { title: "Not Found" } });
  });
}

async function logIn(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email address").fill("author@example.com");
  await page.getByRole("textbox", { name: "Password" }).fill("TestPassword1!");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL(/\/$/);
}

test("redirects signed-out visitors from protected pages to login", async ({ page }) => {
  await page.goto(`/posts/${postId}/edit`);

  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Log in to your account" }),
  ).toBeVisible();
});

test("redirects the old explore path to home", async ({ page }) => {
  await page.route("**/api/BlogPosts**", (route) =>
    route.fulfill({ json: [] }),
  );
  await page.goto("/explore");

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Explore" })).toHaveCount(0);
  await expect(
    page.getByRole("heading", { name: "Explore stories." }),
  ).toBeVisible();
});

test("shows a not found page with a button back to home", async ({ page }) => {
  await page.route("**/api/BlogPosts**", (route) =>
    route.fulfill({ json: [] }),
  );
  await page.goto("/this-page-does-not-exist");

  await expect(
    page.getByRole("heading", { name: "Page not found." }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Home" })).toBeVisible();
  await expect(page.getByText("Request failed", { exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "Explore stories" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { name: "Explore stories." }),
  ).toBeVisible();
});

test("shows a friendly not found page when a story does not exist", async ({ page }) => {
  await page.route("**/api/BlogPosts/**", (route) =>
    route.fulfill({ status: 404, json: { title: "Not Found" } }),
  );
  await page.goto("/posts/missing-story");

  await expect(
    page.getByRole("heading", { name: "Page not found." }),
  ).toBeVisible();
  await expect(page.getByText("Request failed", { exact: false })).toHaveCount(0);
  await page.getByRole("button", { name: "Explore stories" }).click();

  await expect(page).toHaveURL(/\/$/);
});

test("keeps the publishing dialog open until success, then shows confetti", async ({
  page,
}) => {
  let finishPublish!: () => void;
  const publishGate = new Promise<void>((resolve) => {
    finishPublish = resolve;
  });
  await setUpApi(page, [], publishGate);
  await logIn(page);
  await page.goto("/posts/create");

  await page.getByRole("textbox", { name: "Story title" }).fill("A first story");
  await page.getByLabel("Story content").fill("This is the first story, with enough words.");
  await page.getByRole("button", { name: "Publish" }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("Publishing your work of art");
  await expect(dialog).toContainText("Please wait while we publish your story.");
  await expect(dialog.locator("svg.animate-spin")).toBeVisible();
  await expect(dialog.locator('[aria-hidden="true"] span')).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeVisible();
  await page.locator('[data-slot="dialog-overlay"]').click({ position: { x: 10, y: 10 } });
  await expect(dialog).toBeVisible();

  finishPublish();
  await expect(dialog.getByRole("heading", { name: "Congrats!" })).toBeVisible();
  await expect(dialog.locator('[aria-hidden="true"] span')).toHaveCount(70);
  await expect(dialog.getByRole("button", { name: "View story" })).toBeVisible();
  await dialog.getByRole("button", { name: "View story" }).click();

  await expect(page).toHaveURL(new RegExp(`/posts/${postId}$`));
  await expect(page.getByRole("heading", { name: "A first story" })).toBeVisible();
  await expect(page.getByText("This is the first story, with enough words.")).toBeVisible();
});

test("undoes and redoes changes in the story editor", async ({ page }) => {
  await setUpApi(page);
  await logIn(page);
  await page.goto("/posts/create");

  const editor = page.getByLabel("Story content");
  const undoButton = page.getByRole("button", { name: "Undo" });
  const redoButton = page.getByRole("button", { name: "Redo" });

  await expect(undoButton).toBeDisabled();
  await expect(redoButton).toBeDisabled();
  await editor.fill("Starting draft text.");
  await page.waitForTimeout(600);
  await editor.pressSequentially(" More text.");
  await expect(editor).toContainText("Starting draft text. More text.");

  await undoButton.click();
  await expect(editor).toContainText("Starting draft text.");
  await expect(editor).not.toContainText("More text.");
  await expect(redoButton).toBeEnabled();

  await redoButton.click();
  await expect(editor).toContainText("Starting draft text. More text.");
});

test("previews selected AI writing before applying it to the story", async ({ page }) => {
  await setUpApi(page);
  let aiRequests = 0;
  await page.route("**/api/AI/improve", async (route) => {
    const request = route.request();
    expect(request.headers().authorization).toBe("Bearer test-access-token");
    expect(request.postDataJSON()).toEqual({ content: "rough" });
    aiRequests += 1;
    return route.fulfill({ json: { text: "clear" } });
  });

  await logIn(page);
  await page.goto("/posts/create");
  await page.getByLabel("Story content").fill("A rough sentence needs work.");

  const editor = page.getByLabel("Story content");
  const selectWord = () =>
    editor.evaluate((element) => {
      const textNode = element.querySelector("p")?.firstChild;
      if (!textNode) throw new Error("Editor paragraph was not rendered.");
      const range = document.createRange();
      range.setStart(textNode, 2);
      range.setEnd(textNode, 7);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
    });

  await selectWord();
  await page.getByRole("button", { name: "AI writing assistant" }).click();
  await page.getByRole("menuitem", { name: "Improve writing" }).click();
  await expect(page.getByRole("dialog")).toContainText("clear");
  await expect(editor).toContainText("A rough sentence needs work.");
  await page.getByRole("button", { name: "Reject" }).click();
  await expect(editor).toContainText("A rough sentence needs work.");

  await selectWord();
  await page.getByRole("button", { name: "AI writing assistant" }).click();
  await page.getByRole("menuitem", { name: "Improve writing" }).click();
  await expect(page.getByRole("dialog")).toContainText("clear");
  await page.getByRole("button", { name: "Accept" }).click();

  await expect(editor).toContainText("A clear sentence needs work.");
  expect(aiRequests).toBe(2);
});

test("edits and deletes an owned story", async ({ page }) => {
  await setUpApi(page, [makePost()]);
  await logIn(page);
  await page.goto(`/posts/${postId}`);

  await expect(page.getByRole("heading", { name: "Existing story" })).toBeVisible();
  await page.getByRole("button", { name: "Edit post" }).click();
  await expect(page.getByRole("textbox", { name: "Story title" })).toHaveValue(
    "Existing story",
  );
  await page.getByRole("textbox", { name: "Story title" }).fill("Updated story");
  await page.getByLabel("Story content").fill("Updated story content is long enough.");
  await page.getByRole("button", { name: "Save", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Updated story" })).toBeVisible();
  await page.getByRole("button", { name: "Delete post" }).click();
  await expect(
    page.getByRole("heading", { name: "Delete this blog?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Delete blog" }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByText("Updated story")).toHaveCount(0);
});

test("confirms story deletion from My stories in a modal", async ({ page }) => {
  await setUpApi(page, [makePost()]);
  await logIn(page);
  await page.goto("/my-posts");

  await expect(page.getByRole("link", { name: "Existing story" })).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();

  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Existing story" })).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Delete this blog?" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Delete blog" }).click();

  await expect(
    page.getByRole("heading", { name: "You have not written any stories yet" }),
  ).toBeVisible();
});

test("blocks direct edit access and management controls for another user's post", async ({
  page,
}) => {
  await setUpApi(page, [makePost({ userId: "another-user", author: "Test" })]);
  await logIn(page);
  await page.goto(`/posts/${postId}/edit`);

  await expect(
    page.getByRole("heading", { name: "Page not found." }),
  ).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Story title" })).toHaveCount(0);

  await page.goto(`/posts/${postId}`);
  await expect(page.getByRole("heading", { name: "Existing story" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit post" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete post" })).toHaveCount(0);

  await page.goto("/my-posts");
  await expect(
    page.getByRole("heading", { name: "You have not written any stories yet" }),
  ).toBeVisible();

  await page.goto("/profile");
  await expect(
    page.getByText("You have not published any stories yet."),
  ).toBeVisible();
});

test("does not infer ownership from an author's name when the owner id is missing", async ({
  page,
}) => {
  await setUpApi(page, [makePost({ userId: null, author: "Test" })]);
  await logIn(page);
  await page.goto(`/posts/${postId}`);

  await expect(page.getByRole("heading", { name: "Existing story" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit post" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Delete post" })).toHaveCount(0);

  await page.goto("/my-posts");
  await expect(
    page.getByRole("heading", { name: "You have not written any stories yet" }),
  ).toBeVisible();

  await page.goto("/profile");
  await expect(
    page.getByText("You have not published any stories yet."),
  ).toBeVisible();
});
