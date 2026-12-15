# Folio: Blog Post Manager

A full-stack blog app where readers browse and search stories and signed-in writers create, edit and delete their own. Built with **React 19 + TypeScript**, **ASP.NET Core (.NET 10)**, **PostgreSQL 19 (pgvector)**, Docker and Kubernetes.

## Quick Start (Kubernetes)

**You need:** Git, Docker Desktop with Kubernetes turned on (Settings → Kubernetes → Enable), and PowerShell.

**1. Clone the repo**

```powershell
git clone https://github.com/v-rowjee/BlogPostManager.git
cd BlogPostManager
```

**2. Create your `.env` file**

```powershell
Copy-Item .env.example .env
```

Open `.env` and set three values:

| Variable | What to put |
| --- | --- |
| `POSTGRES_PASSWORD` | Any database password |
| `ConnectionStrings__DefaultConnection` | Replace `Password=...` with that same password |
| `Jwt__SecretKey` | Any random string of 32+ characters |

The Groq, Gemini and Google keys are optional. Without them, the AI features are off and everything else works.

**3. Build and deploy**

```powershell
.\k8s\deploy.ps1
```

This builds the images, creates the `folio` namespace, applies the manifests and runs the database migrations. It finishes when all pods are ready.

**4. Open the app**

```powershell
kubectl --context docker-desktop -n folio port-forward service/frontend 3000:80
```

Leave it running and go to <http://localhost:3000>.

**5. Tear down** (this deletes the database too)

```powershell
kubectl --context docker-desktop delete namespace folio
```

## Architecture

### Deployment

```mermaid
flowchart LR
    Browser([Browser]) --> FE["Frontend<br/>Nginx + React"]
    subgraph k8s["Kubernetes (namespace: folio)"]
        FE -- "/api/*" --> API["API<br/>ASP.NET Core"]
        API --> DB[("PostgreSQL<br/>+ pgvector")]
    end
    API --> Ext["Groq · Gemini · Google"]
```

- Nginx serves the React app and forwards `/api/*` to the API, so the browser talks to one origin.
- Credentials come from a Kubernetes Secret generated from `.env`.

### Backend

```mermaid
flowchart LR
    C["Controllers<br/>(API)"] --> S["Services<br/>(Business)"] --> R["Repositories<br/>(DataAccess)"] --> DB[("PostgreSQL")]
```

- Controllers handle validation and auth, services hold the business rules, and repositories use EF Core to talk to PostgreSQL.
- Business defines the repository interfaces and DataAccess implements them, so Business doesn't depend on EF Core.

### AI

```mermaid
flowchart LR
    W([Selected text + action]) --> Groq["Groq LLM"] --> Out([Rewritten text])
```

**Writing assistant:** one LLM call to improve, continue, summarise, suggest titles or change tone.

```mermaid
flowchart LR
    Q([Question]) --> Chunk["Post split into<br/>numbered chunks"] --> Groq["Groq LLM"] --> A([Answer citing 1, 2])
```

**Reader Q&A (RAG):** the post's chunks are the sources, so each answer cites the passage it came from.

```mermaid
flowchart LR
    P([New / edited post]) --> Gemini["Gemini<br/>embedding"] --> V[("pgvector")] --> N([Related posts])
```

**Related posts:** a background worker embeds each post, and pgvector returns the closest ones.
## Core Requirements

| Requirement | How I implemented it |
| --- | --- |
| RESTful API | Resource routes under `/api/BlogPosts`, `/api/Auth`, `/api/AI` and `/api/reader-assistant`. Correct verbs and status codes (`201` + `Location`, `204`, `400`, `401`, `404`, `429`). See [Controllers/](backend/BlogPostManager.API/Controllers/). |
| CRUD | `GET` (all, paged, by id, related), `POST`, `PUT` and `DELETE` in [BlogPostsController.cs](backend/BlogPostManager.API/Controllers/BlogPostsController.cs), [BlogPostService.cs](backend/BlogPostManager.Business/Services/BlogPostService.cs) and [BlogPostRepository.cs](backend/BlogPostManager.DataAccess/Repositories/BlogPostRepository.cs). Only a post's owner can update or delete it, checked on the server. |
| Error handling | [GlobalExceptionHandler.cs](backend/BlogPostManager.API/Middleware/GlobalExceptionHandler.cs) logs the exception and returns a `500` problem+json without internal details. Expected failures return JSON `{ message }`. On the client, `ApiError` in [api.ts](frontend/src/services/api.ts) surfaces the message in forms and toasts. |
| Logging | `ILogger<T>` structured logs: `Information` for create/update/delete, `Warning` for missing or unauthorized posts, `Error` for unhandled exceptions. Levels are set in [appsettings.json](backend/BlogPostManager.API/appsettings.json). |
| Input validation | DataAnnotations on [DTOs/](backend/BlogPostManager.Business/DTOs/), such as title 3–200 and content 10–10,000. A custom [NotWhitespaceAttribute](backend/BlogPostManager.Business/Validators/NotWhitespaceAttribute.cs). `[ApiController]` returns `400` automatically. Query parameters (`take`, `sort`) are range-checked. The create and edit pages also validate on the client. |
| SOLID / best practices | Three projects: API → Business ← DataAccess. Interfaces live in [Business/Interfaces/](backend/BlogPostManager.Business/Interfaces/), and DataAccess implements them (dependency inversion). Everything is wired by constructor DI in [Program.cs](backend/BlogPostManager.API/Program.cs), with DTOs separate from entities. |
| Database | PostgreSQL via EF Core 10 + Npgsql. [AppDbContext](backend/BlogPostManager.DataAccess/Persistence/AppDbContext.cs) extends `IdentityDbContext`. Seven versioned [Migrations/](backend/BlogPostManager.DataAccess/Migrations/) cover full-text search (`tsvector` + `pg_trgm`) and pgvector embeddings. |
| Unit tests | xUnit + Moq in [BlogPostManager.Tests/](backend/BlogPostManager.Tests/), covering controllers, services, the exception handler and repositories (SQLite in-memory). Search and related-post tests use real PostgreSQL and are opt-in. The frontend has Vitest + Testing Library in [test/](frontend/test/) and Playwright in [e2e/](frontend/e2e/). |
| React UI | React 19, TypeScript, Vite, Tailwind 4 and shadcn-style components in [components/ui/](frontend/src/components/ui/). Code is split by feature in [features/](frontend/src/features/). |
| Add / update / delete forms | [CreatePostPage](frontend/src/features/blog/pages/CreatePostPage.tsx) and [EditPostPage](frontend/src/features/blog/pages/EditPostPage.tsx) share the Tiptap Markdown editor in [PostEditorPage](frontend/src/features/blog/components/PostEditorPage.tsx). Deleting needs confirmation in [DeleteStoryDialog](frontend/src/features/blog/components/DeleteStoryDialog.tsx). |
| Responsive list display | The [BlogPage](frontend/src/features/blog/pages/BlogPage.tsx) feed and [MyPostsPage](frontend/src/features/blog/pages/MyPostsPage.tsx) offer search, latest/oldest sort, "load more" pagination and loading skeletons. Layouts adapt at the `sm`/`md`/`lg` breakpoints, and the sidebar becomes a sheet on mobile. |
| React state management | Zustand: [auth.store.ts](frontend/src/stores/auth.store.ts) persists the session, and [blog.store.ts](frontend/src/stores/blog.store.ts) holds posts, paging and loading/error state. A `useDebounce` hook delays search requests until typing pauses. |

## Bonus Features

| Feature | Why | How |
| --- | --- | --- |
| Docker | Same build everywhere | Multi-stage [backend/Dockerfile](backend/Dockerfile) (API + `migrations` target) and [frontend/Dockerfile](frontend/Dockerfile) (Vite build → Nginx). [docker-compose.yml](docker-compose.yml) for local runs. |
| Kubernetes | Production-like deployment | [k8s/](k8s/) Kustomize manifests: Namespace, Deployments, StatefulSet + PVC, Services, Secret. Pods run with non-root, dropped capabilities and seccomp, plus resource limits. One-command [deploy.ps1](k8s/deploy.ps1). |
| Live deployment | Try it without installing anything | Hosted at <https://blog.vedrowjee.com>. The frontend is on Vercel, the API and PostgreSQL are on Render, and the domain is on Cloudflare. The first request can be slow: Render's free plan (1 GB RAM limit) sleeps the API when idle. |
| Automatic migrations | Schema always matches the code | The `migrate` init container runs an EF migrations bundle. If it fails, the new version never starts. |
| Health checks | Let k8s restart or hold traffic | `/health` endpoint, used by the API's startup, readiness and liveness probes. `pg_isready` probe on the database. |
| React Router | Deep links and guarded pages | [AppRoutes.tsx](frontend/src/routes/AppRoutes.tsx) with [ProtectedRoute](frontend/src/components/shared/ProtectedRoute.tsx), which redirects to `/login`, plus a 404 page. |
| Authentication | Owner-only edits | ASP.NET Identity (strong password policy), JWT bearer tokens, and rotating refresh tokens stored as SHA-256 hashes. The client refreshes the token once on a `401`. Google sign-in is optional. |
| Search + pagination | Usable with many posts | PostgreSQL full-text search over title, content and author. Falls back to `pg_trgm` fuzzy matching. `skip`/`take` paging. |
| AI writing assistant | Help writers | `/api/AI/*`: improve, continue, summarise, suggest titles and change tone (Groq). Needs sign-in. |
| Reader assistant | Answer questions about a story | `/api/reader-assistant/ask` answers with cited passages and is rate limited to 10/min per IP. |
| Rate limiting | Slow down abuse and protect paid AI calls | ASP.NET Core rate limiter in [Program.cs](backend/BlogPostManager.API/Program.cs). Every endpoint allows 100 requests/min per IP. Register, login, Google sign-in and refresh allow 10/min per IP. The AI writing assistant allows 20/min per user. Over the limit, the API returns `429` with a `Retry-After` header. If Groq hits its quota, the API also returns `429` with its own message. The frontend shows a "Limit reached" toast for both. |
| Related posts | Discovery | [PostEmbeddingWorker](backend/BlogPostManager.API/BackgroundServices/PostEmbeddingWorker.cs) stores Gemini embeddings, and pgvector finds the nearest posts. Without a key, it falls back to word overlap. |

## Design Decisions

- **PostgreSQL for everything.** Full-text search, trigram fuzzy match and vector similarity live in one database. No separate search or vector service to run.
- **Same-origin `/api` via Nginx.** The frontend image needs no API URL baked in, and CORS is not involved inside the cluster. A CORS allowlist in `Program.cs` still covers the dev servers.
- **API pinned to 1 replica.** The rate limiter and embedding worker keep their state in memory, so extra replicas would double-count and duplicate work. The frontend runs 2 replicas.
- **Migrations as a separate image.** A Dockerfile target builds an EF bundle, so the runtime API image ships no SDK or EF tools.
- **AI keys are optional.** Without Groq, the AI endpoints return a clear "not configured" error. Without Gemini, related posts use word matching. Core CRUD works with no keys at all.
- **Tokens in localStorage.** This keeps the SPA simple and needs no CSRF protection. The trade-off is exposure to XSS, reduced by short-lived (60 min) access tokens and refresh-token rotation.

## Future Work

**AI**

- **Daily AI quota per user.** AI calls are only limited per minute, so a few heavy users could use up the shared Groq daily limit. Store a daily count per user in PostgreSQL, show "X of N left today", and keep a global cap below Groq's limit.
- **Streaming AI responses.** The AI assistant waits for the full Groq completion before showing anything. Streaming tokens to the editor as they arrive would make long actions like "continue" feel much faster.

**Usability**

- **Image uploads.** Posts are text only. Store cover and inline images in object storage (S3 or Azure Blob Storage) and keep only their URLs in the database.
- **Scaling the API.** The API runs as 1 replica because the rate limiter and embedding worker keep state in memory. Moving that state to Redis or PostgreSQL would allow more replicas, so the app stays responsive under heavier traffic.

**Security**

- **User roles.** Every account has the same permissions. Add an admin role through ASP.NET Identity so admins can moderate or remove any post and manage users.
- **Stronger session security.** Move the refresh token from localStorage to an httpOnly, SameSite cookie so injected scripts can't read it, and add email verification and password reset.

## Running Tests

```powershell
dotnet test backend/BlogPostManager.sln                    # set FOLIO_TEST_POSTGRES to a connection string to include PostgreSQL tests
cd frontend; npm ci; npm test; npm run test:e2e            # Vitest, then Playwright (run `npx playwright install chromium` once)
```

## Project Structure

```text
.
├── backend/
│   ├── BlogPostManager.API/          # Controllers, middleware, background worker, Program.cs
│   ├── BlogPostManager.Business/     # Entities, DTOs, validators, interfaces, services
│   ├── BlogPostManager.DataAccess/   # AppDbContext, repositories, migrations
│   ├── BlogPostManager.Tests/        # xUnit tests
│   └── Dockerfile
├── frontend/
│   ├── src/                          # features/, components/, stores/, services/, routes/
│   ├── test/  e2e/                   # Vitest and Playwright
│   ├── Dockerfile  nginx.conf
├── k8s/                              # Kustomize manifests + deploy.ps1
├── docker-compose.yml
└── .env.example
```
