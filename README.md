# Folio (BlogPostManager)

Folio is a full-stack blog publishing application. Readers can discover and search public stories, while registered writers can create and manage their own posts. The application also includes an AI writing assistant and a reader assistant that answers questions about a story, both backed by Groq.

## Project Overview

The repository contains a React single-page application, an ASP.NET Core Web API, and a PostgreSQL database. The API handles authentication, post management, and AI requests; the frontend provides a responsive reading and writing experience.

Implemented features include:

- Public story feed with typo-tolerant full-text search, latest/oldest sorting, pagination, excerpts, and reading-time estimates.
- Public Markdown story pages, with links to related posts.
- Account registration, password and Google sign-in, profile, and refreshable access tokens.
- Authenticated post creation, editing, and deletion, restricted to each post's owner.
- A rich-text/Markdown editor with formatting, undo/redo, and AI suggestions.
- AI writing actions: improve, continue, summarise, suggest titles, and change tone.

## Technology Stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, React Router, Zustand, Tailwind CSS 4, Tiptap |
| Backend | ASP.NET Core Web API on .NET 10, C# |
| Persistence | PostgreSQL 19 with pgvector (Docker Compose), Entity Framework Core 10, Npgsql |
| Authentication | ASP.NET Core Identity, JWT bearer access tokens, rotating refresh tokens |
| AI | Groq OpenAI-compatible chat completions API; default model `openai/gpt-oss-20b`. Gemini embeddings for related posts; default model `gemini-embedding-2` |
| Containers and serving | Docker Compose, Docker, Kubernetes, Nginx |
| Hosting | Vercel frontend, Render backend and PostgreSQL (configured through hosting dashboards) |
| Tests | xUnit, Moq, SQLite in-memory, PostgreSQL (search and related posts tests), Vitest, Testing Library, Playwright |

## Architecture

```mermaid
flowchart LR
    Browser[Browser]
    UI[React + TypeScript SPA]
    Vite[Vite dev server]
    Nginx[Nginx static site and /api proxy]
    API[ASP.NET Core API]
    Controllers[API controllers]
    Business[Business services and DTOs]
    Data[Repositories and EF Core]
    DB[(PostgreSQL)]
    Identity[ASP.NET Core Identity]
    Groq[Groq API]
    Gemini[Gemini API]

    Browser --> UI
    UI -->|Local development| Vite
    Vite -->|/api proxy| API
    UI -->|Deployed VITE_API_URL| API
    UI -->|Docker deployment| Nginx
    Nginx -->|/api| API
    API --> Controllers
    Controllers --> Business
    Business --> Data
    Data --> DB
    API --> Identity
    Identity --> DB
    Business -->|Authenticated AI requests| Groq
    API -->|Post embeddings, in the background| Gemini
```

The API is organized into three projects:

1. **`BlogPostManager.API`** hosts the controllers, JWT authentication, CORS policy, Swagger UI, and global exception handling.
2. **`BlogPostManager.Business`** contains the domain entities, request/response DTOs, validation attributes, service interfaces, and business services.
3. **`BlogPostManager.DataAccess`** implements repositories and the EF Core `AppDbContext`, and contains the database migrations.

The browser sends JSON requests to `/api`. In Docker, Nginx serves the compiled frontend and proxies `/api` to the API container. During local Vite development, the configured proxy targets `http://localhost:8080`; alternatively, set `VITE_API_URL` to the locally running API. The frontend sends JWTs as bearer tokens and retries an authorized request once after refreshing an expired access token. The API uses Identity-backed user records and PostgreSQL for both accounts and posts. AI requests go from the API to Groq; the Groq key is never needed by the browser.

## Features

### Reading and finding stories

- Browse public posts, open a story, and view its author, publication/update dates, and estimated reading time.
- Search story titles, body text, and author first names with PostgreSQL full-text search. Results are sorted by date, like the feed. If nothing matches, the search falls back to titles and author names with similar spelling, using `pg_trgm`.
- Sort the public feed newest-first or oldest-first and load additional results in pages of up to 100 posts (the UI requests 10 at a time).
- View Markdown-formatted content.
- See up to three related posts below a story. Every minute, the API looks for new and edited posts and stores a Gemini embedding of each one's title and content. pgvector then finds the posts closest in meaning. Posts without an embedding are matched on the distinctive words they share instead. The section is hidden if nothing is similar enough.

### Writing and account management

- Register and sign in with an email and password or Google.
- Create, edit, and delete your own stories.
- Manage stories from **My stories**, including search, sorting, and delete confirmation.
- View a profile summary with published-story count, estimated reading time, and recent stories.
- Use the editor's formatting controls, headings, lists, quotes, undo, and redo.
- Request AI-generated edits or title suggestions, review the result, then accept or reject it.

The writing and reader assistants require a Groq API key. Related posts work without a key, but need a Gemini API key to match on meaning rather than words. Other application features need neither.

## Repository Structure

| Path | Responsibility |
| --- | --- |
| `backend/BlogPostManager.API/` | ASP.NET Core host, controllers, middleware, and application configuration |
| `backend/BlogPostManager.Business/` | Entities, DTOs, validation, interfaces, and services |
| `backend/BlogPostManager.DataAccess/` | EF Core context, repositories, and migrations |
| `backend/BlogPostManager.Tests/` | .NET unit and component tests |
| `backend/BlogPostManager.sln` | Backend solution |
| `backend/Dockerfile` | Multi-stage .NET API image; listens on port 10000 by default |
| `frontend/src/features/` | Authentication and blog pages/components |
| `frontend/src/services/` | API, authentication, blog, and AI clients |
| `frontend/src/stores/` | Zustand authentication and blog state |
| `frontend/test/` | Vitest component tests |
| `frontend/e2e/` | Playwright browser workflows |
| `frontend/Dockerfile` | Builds the Vite app and packages it with Nginx |
| `frontend/nginx.conf` | Static-site fallback and Docker API proxy |
| `docker-compose.yml` | Local PostgreSQL, API, and frontend services |
| `k8s/` | Kubernetes manifests and local deployment script |
| `.env.example` | Safe template for Docker Compose settings |
| `frontend/.env.example` | Frontend API URL template |

The Docker setup creates an empty PostgreSQL database and uses the checked-in EF Core migrations. A local database or database backup is not required.

## Prerequisites

- Git.
- Docker Desktop with Docker Compose v2 (for the recommended setup).
- .NET 10 SDK (for applying/creating migrations, running the API locally, or running backend tests).
- Node.js 24 and npm (for running the frontend locally; the frontend Docker build uses Node 24).
- A Groq API key only if you want to use the AI writing assistant.
- A Gemini API key only if you want related posts to match on meaning.

## Environment Variables

Copy the root template to `.env` for Docker Compose. Do not commit `.env` or put backend secrets in frontend/Vercel settings.

| Variable | Required? | Purpose |
| --- | --- | --- |
| `ConnectionStrings__DefaultConnection` | Yes for the API | Npgsql connection string. In Compose, use `Host=db;Port=5432;Database=blogpostmanager;Username=postgres;Password=...`. |
| `POSTGRES_PASSWORD` | Yes for Compose | Password used when the PostgreSQL container initializes. It must match the password in the connection string. |
| `Jwt__SecretKey` | Yes for the API | Secret used to sign and validate access tokens. Keep it private and use a strong key (at least 32 bytes). |
| `Groq__ApiKey` | No | Server-side Groq key. Without it, AI endpoints respond that the assistant is not configured. The API also recognizes `GROQ_API_KEY`. |
| `Gemini__ApiKey` | No | Server-side Gemini key, used to embed posts. Without it, related posts use word matching. Post titles and content are sent to Google, which may use free-tier content to improve its products. |
| `Google__ClientId` | No | Google OAuth web client ID used by the API to verify Google ID tokens. |
| `VITE_GOOGLE_CLIENT_ID` | No | The same public Google OAuth web client ID, embedded in the frontend at build time. |
| `VITE_API_URL` | Frontend only | Public API base URL used by Vite builds, without a trailing slash. The Compose/Nginx setup instead proxies `/api` internally. |

The checked-in `appsettings.json` supplies the JWT issuer (`BlogPostManager`), audience (`BlogPostManager.Client`), access-token lifetime (60 minutes), refresh-token lifetime (30 days), and Groq base URL/model. They can be overridden with standard .NET configuration variables such as `Jwt__Issuer`, `Jwt__Audience`, `Jwt__ExpirationMinutes`, `Jwt__RefreshTokenExpirationDays`, `Groq__BaseUrl`, `Groq__Model`, `Gemini__BaseUrl`, and `Gemini__EmbeddingModel`. Changing the embedding model embeds every post again. The new model must accept the same request format and support 768 dimensions.

To enable Google sign-in, create a Google OAuth client ID for a web application and add the frontend's local and deployed origins as authorized JavaScript origins. Set that client ID as both `Google__ClientId` for the API and `VITE_GOOGLE_CLIENT_ID` for the frontend. The frontend value is public and is embedded during the build; the API independently verifies the ID token and requires a verified email. Docker Compose reads both values from the root `.env`; configure the corresponding API and frontend build environment variables when deploying separately.

Compose sets `ASPNETCORE_ENVIRONMENT=Development` and `ASPNETCORE_HTTP_PORTS=8080` for the API. The API Dockerfile's default is port 10000, which is used by the Render Docker deployment.

## Getting Started with Docker

All commands below are PowerShell commands run from the repository root unless noted otherwise.

### 1. Clone the repository

```powershell
git clone https://github.com/v-rowjee/BlogPostManager.git
Set-Location BlogPostManager
```

### 2. Create and configure `.env`

```powershell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Set a private database password in both `POSTGRES_PASSWORD` and the `Password=` portion of `ConnectionStrings__DefaultConnection`. Replace the JWT placeholder with a strong secret. `Groq__ApiKey` can remain a placeholder or empty if you do not need AI features. Leave `Gemini__ApiKey` empty if you do not have a key. The root `.env` is ignored by Git.

### 3. Start Docker Desktop

Open Docker Desktop from the Windows Start menu and wait until its engine is running. Confirm the Docker CLI can connect:

```powershell
docker info
docker compose version
```

### 4. Start PostgreSQL and apply migrations

With Docker Compose, migrations are **not** applied automatically when the API starts. For a fresh database, start the Compose database first:

```powershell
docker compose up -d db
docker compose ps
```

Install the EF Core CLI version matching the repository's EF Core packages (`10.0.16`) if it is not already installed:

```powershell
dotnet tool install --global dotnet-ef --version 10.0.16
dotnet ef --version
```

The root `.env` connection string is intended for containers (`Host=db`, port `5432`). EF commands run on your Windows host, so load the settings and change only the database host and published port to `localhost:5433`. Run this block in the same PowerShell window as the EF command:

```powershell
$api = (docker compose config --format json | ConvertFrom-Json).services.api.environment

$connectionString = $api.ConnectionStrings__DefaultConnection
$connectionString = $connectionString.Replace('Host=db;', 'Host=localhost;')
$connectionString = $connectionString.Replace('Port=5432;', 'Port=5433;')
$env:ConnectionStrings__DefaultConnection = $connectionString
$env:Jwt__SecretKey = $api.Jwt__SecretKey
$env:Groq__ApiKey = $api.Groq__ApiKey
```

Apply the checked-in migrations to the Docker PostgreSQL database:

```powershell
dotnet ef database update --project backend\BlogPostManager.DataAccess --startup-project backend\BlogPostManager.API
```

Verify that EF created the application tables:

```powershell
docker compose exec db psql -U postgres -d blogpostmanager -c 'SELECT to_regclass(''public."BlogPosts"'') IS NOT NULL AS blogposts_created, to_regclass(''public."AspNetUsers"'') IS NOT NULL AS users_created, to_regclass(''public."__EFMigrationsHistory"'') IS NOT NULL AS migrations_table_created;'
```

Each result should be `t` (`true`). Always verify that the connection string targets the database you intend to change before running migrations. The commands above explicitly target the Docker database published at `localhost:5433`; they do not use a developer's local backup.

To add a migration after changing the data model, keep the same environment variables set in that PowerShell window and run:

```powershell
dotnet ef migrations add MigrationName --project backend\BlogPostManager.DataAccess --startup-project backend\BlogPostManager.API --output-dir Migrations
dotnet ef database update --project backend\BlogPostManager.DataAccess --startup-project backend\BlogPostManager.API
```

Replace `MigrationName` with a descriptive PascalCase name. Review the generated migration, commit it, and apply it to the intended database with `database update`.

If your database volume was created with the `postgres:19-alpine` image this project used before, back it up and rebuild its indexes once, as the pgvector image sorts text differently:

```powershell
docker compose exec db psql -U postgres -d blogpostmanager -c 'REINDEX DATABASE blogpostmanager'
```

### 5. Build and start the application

If you are using the PowerShell window from step 4, clear its variables first. Docker Compose prefers them over `.env`, so the API container would otherwise look for the database at `localhost:5433` and fail to connect:

```powershell
Remove-Item Env:ConnectionStrings__DefaultConnection, Env:Jwt__SecretKey, Env:Groq__ApiKey -ErrorAction SilentlyContinue
```

```powershell
docker compose up --build -d
docker compose ps
```

Wait for the API and frontend containers to start. Browse to:

| Service | Local address |
| --- | --- |
| Frontend | <http://localhost:3000> |
| API | <http://localhost:8080> |
| Swagger UI (Development only) | <http://localhost:8080/swagger> |
| PostgreSQL from the host | `localhost:5433` |

The frontend container's Nginx server proxies `/api` requests to the API container. PostgreSQL is not exposed through the browser.

### 6. Logs and lifecycle commands

```powershell
# Follow all service logs
docker compose logs -f

# Follow one service
docker compose logs -f api
docker compose logs -f frontend
docker compose logs -f db

# Restart running services
docker compose restart

# Stop services but keep containers and data
docker compose stop

# Start stopped services again
docker compose start

# Rebuild images and recreate services after code or Dockerfile changes
docker compose up --build -d

# Remove containers and the Compose network; keep the named database volume
docker compose down
```

PostgreSQL data is stored in the named Docker volume `folio_postgres_data_v19`, so it survives container recreation and `docker compose down`. To remove the containers **and** the database volume:

```powershell
docker compose down -v
```

**Warning:** `docker compose down -v` permanently deletes the persisted PostgreSQL data in that volume. Do not use it unless you intentionally want to erase the local database. A new empty database will need the EF migrations applied again.

## Running on Kubernetes

The `k8s/` folder runs the same three services on a local Kubernetes cluster. It is an alternative to Docker Compose with its own, initially empty, database.

1. Create `.env` as described in [step 2](#2-create-and-configure-env) above.
2. In Docker Desktop, enable Kubernetes in the settings and wait until it is running. `kubectl --context docker-desktop get nodes` should list a node that is `Ready`.
3. Build the images and deploy them:

   ```powershell
   .\k8s\deploy.ps1
   ```

4. Open a connection to the frontend and leave it running, then browse to <http://localhost:3000>:

   ```powershell
   kubectl --context docker-desktop -n folio port-forward service/frontend 3000:80
   ```

   If Docker Compose is already using port 3000, stop it or choose another port, such as `3001:80`. Google sign-in only works on origins authorized for your Google client ID.

Run `deploy.ps1` again after changing code, `.env`, or the manifests. `-SkipBuild` reuses the existing images, and `-Context` selects another cluster, which must be able to find the images.

Unlike with Compose, migrations are applied automatically: an init container runs them before each new API pod starts. If a migration fails, the new API version does not start.

PostgreSQL only reads `POSTGRES_PASSWORD` when it creates the database. Changing it in `.env` later does not change the password of an existing database.

```powershell
# Check the pods, then follow the API or migration logs
kubectl --context docker-desktop -n folio get pods
kubectl --context docker-desktop -n folio logs -f deployment/api
kubectl --context docker-desktop -n folio logs deployment/api -c migrate
```

To remove everything, **including the Kubernetes database**:

```powershell
kubectl --context docker-desktop delete namespace folio
```

The manifests are meant for local use. Before hosting Folio on a public cluster:

- Push the images to a registry and set their names and tags in `k8s/kustomization.yaml`.
- Add an HTTPS ingress that sends `/api` directly to the `api` service and everything else to `frontend`. Sending `/api` through `frontend` would make all readers share one reader assistant rate limit.
- Use a managed database or set up backups.
- Keep the API at one replica. Each replica would count the rate limit separately and embed the same posts.

## Local Development Without Docker

You can run the API and Vite frontend on the host while using only the PostgreSQL service from Docker. This requires Docker Desktop for the database, but not for the application containers.

1. Complete the `.env` setup and migration steps above. Keep the environment-loading block in the same PowerShell session that will run the API.
2. Run the API from the repository root:

   ```powershell
   dotnet run --project backend\BlogPostManager.API\BlogPostManager.API.csproj --launch-profile http
   ```

   The `http` launch profile listens at `http://localhost:5015`. The local API uses `localhost:5433` from the connection string set above.

3. In a separate PowerShell window, configure the frontend to call that API, install dependencies, and start Vite:

   ```powershell
   Set-Location frontend
   if (-not (Test-Path .env)) { Copy-Item .env.example .env }
   notepad .env
   ```

   Set `VITE_API_URL=http://localhost:5015` in `frontend/.env`, then run:

   ```powershell
   npm ci
   npm run dev
   ```

   Open <http://localhost:5173>. `VITE_API_URL` is public frontend configuration, not a secret. The API CORS policy allows this local origin.

## API Documentation

All routes are prefixed with `/api`. Protected routes require `Authorization: Bearer <access-token>`. Request DTOs are validated by ASP.NET Core; invalid model data returns `400 Bad Request`.

| Method | Route | Authentication | Description |
| --- | --- | --- | --- |
| `POST` | `/api/Auth/register` | Public | Register with first name, last name, email, and password; returns access and refresh tokens. |
| `POST` | `/api/Auth/login` | Public | Authenticate with email and password; returns access and refresh tokens. |
| `POST` | `/api/Auth/refresh` | Public | Exchange a valid refresh token and user ID for a new token pair; refresh tokens rotate. |
| `GET` | `/api/Auth/me` | Required | Return the authenticated user's ID and email. |
| `GET` | `/api/BlogPosts` | Public | Return all posts, newest first. |
| `GET` | `/api/BlogPosts/page` | Public | Return a page of posts. Query parameters: `skip` (default `0`), `take` (default `10`, range `1`–`100`), optional `search`, and `sort` (`latest` or `oldest`, default `latest`). Search covers title, content, and author's first name. |
| `GET` | `/api/BlogPosts/{id}` | Public | Return a single post by GUID; returns `404` if it does not exist. |
| `GET` | `/api/BlogPosts/{id}/related` | Public | Return the title, author, date, and reading time of similar posts, closest first. `take` defaults to `3` (range `1`–`10`). The list is empty if nothing is similar or the post does not exist. |
| `POST` | `/api/BlogPosts` | Required | Create a post owned by the authenticated user. |
| `PUT` | `/api/BlogPosts/{id}` | Required | Update a post owned by the authenticated user; unavailable or non-owned posts return `404`. |
| `DELETE` | `/api/BlogPosts/{id}` | Required | Delete a post owned by the authenticated user; success returns `204 No Content`. |
| `POST` | `/api/AI/improve` | Required | Improve writing quality while preserving meaning. |
| `POST` | `/api/AI/continue` | Required | Continue from supplied content. |
| `POST` | `/api/AI/summarise` | Required | Summarise supplied content. |
| `POST` | `/api/AI/suggest-titles` | Required | Suggest titles for supplied content. |
| `POST` | `/api/AI/change-tone` | Required | Rewrite in `professional`, `casual`, `engaging`, or `academic` tone. |
| `POST` | `/api/reader-assistant/ask` | Public | Answer a question about one story, with the cited passages. Limited to 10 requests per minute per IP address; returns `429` beyond that. |

Blog post create/update bodies contain `title` and `content` (title length 3–200; content length 10–10,000). AI requests contain `content` (1–10,000 characters); tone-change requests also contain `tone`. Reader assistant requests contain `postId` and `question` (1–1,000 characters). The development API exposes Swagger UI at `/swagger`.

## Testing

### Backend

The backend tests use xUnit, Moq, and EF Core SQLite; the repository tests create their own SQLite test database.

```powershell
dotnet test backend\BlogPostManager.sln
```

The search and related posts tests need PostgreSQL with pgvector and are skipped unless `FOLIO_TEST_POSTGRES` is set. Each test creates a temporary database, applies the migrations, and drops the database afterwards. To run them against the Compose database server:

```powershell
$env:FOLIO_TEST_POSTGRES = 'Host=localhost;Port=5433;Username=postgres;Password=<your password>'
dotnet test backend\BlogPostManager.sln
```

### Frontend

Run from the repository root:

```powershell
Push-Location frontend
npm ci
npm test
npm run build
npm run lint
Pop-Location
```

Vitest uses jsdom and Testing Library. Playwright end-to-end tests stub the API and start their own Vite server, so they do not require a running backend. Install Chromium once, then run them:

```powershell
Push-Location frontend
npx playwright install chromium
npm run test:e2e
Pop-Location
```

## Deployment

The repository supplies Dockerfiles, the API's CORS allowlist, and `frontend/vercel.json`, which rewrites all paths to `index.html` so React Router handles direct links and shows the app's own 404 page. There is no Render manifest; configure the remaining service settings in the dashboards.

### Vercel frontend

1. Import the repository into Vercel and set the project root to `frontend`.
2. Use the Vite build command `npm run build` and output directory `dist`.
3. Set the production environment variable `VITE_API_URL` to the public Render API base URL, without a trailing slash (for example, `https://your-api-service.onrender.com`).
4. Assign the production domain `https://blog.vedrowjee.com`, which is currently included in the API CORS policy.

`VITE_API_URL` is bundled into the public frontend. Never put the database connection string, JWT signing key, or the Groq and Gemini keys in Vercel.

### Render backend and PostgreSQL

1. Create a Render PostgreSQL database. Use its connection details to provide the API a valid Npgsql connection string through `ConnectionStrings__DefaultConnection`. Use the database's internal hostname for a Render-hosted backend where available.
2. Create a Render web service from the repository using the Dockerfile at `backend/Dockerfile` and the repository root (`.`) as its Docker context. The Dockerfile configures the API to listen on port `10000`.
3. Set these backend environment variables in Render's environment/secrets settings:
   - `ConnectionStrings__DefaultConnection` — the Render PostgreSQL connection string.
   - `Jwt__SecretKey` — a private, strong signing key.
   - `Groq__ApiKey` (or `GROQ_API_KEY`) — optional; required only for AI features.
   - `Gemini__ApiKey` — optional; lets related posts match on meaning.
4. Apply EF Core migrations to the **Render** database, which must support the `vector` (pgvector) and `pg_trgm` extensions, before serving requests against a fresh database. Database migrations do not run automatically at startup. Verify the target host before applying them; do not use the Docker-development connection string for production.
5. The API currently permits browser origins `https://blog.vedrowjee.com`, `http://localhost:5173`, and `http://localhost:3000`. If the production frontend uses a different domain or Vercel preview URLs, add the intended origin to the API CORS policy in `backend/BlogPostManager.API/Program.cs` and redeploy the API. CORS is currently configured in code, not by an environment variable.

Keep production secrets in Render's secret environment settings. Do not commit them or copy them into the frontend configuration.

## Security

- Passwords are managed and hashed by ASP.NET Core Identity. Passwords must be at least eight characters and include an uppercase letter, lowercase letter, digit, and non-alphanumeric character. Identity lockout options are configured for 15 minutes after five failed attempts; however, the current login flow checks passwords directly and does not record failed attempts, so effective lockout is not enforced.
- Access tokens are HMAC-SHA256 signed JWTs with issuer, audience, signature, and lifetime validation. The configured access-token lifetime is 60 minutes.
- Refresh tokens are generated randomly, stored as SHA-256 hashes in Identity's authentication-token store, rotated on use, and expire after 30 days.
- The API requires authentication for AI operations and post mutations. Ownership is checked server-side for post updates and deletion; public post reads are intentional.
- DTO validation enforces required fields, length limits, email format, allowed tone values, and non-whitespace content.
- CORS allows only the configured production and local origins. It does not allow arbitrary origins or credentialed cross-origin cookies.
- The Groq and Gemini keys and database/JWT secrets belong on the backend. Root `.env` files are ignored by Git; use environment secrets in hosted deployments.
- The browser persists the session, including tokens, in local storage. Treat the browser profile as sensitive and sign out on shared devices.
- Unexpected server errors are logged and returned as generic problem details rather than exposing exception details to clients.

## Future Improvements

These are potential enhancements, not existing features:

- Add draft autosave and explicit draft/published states.
- Enforce the configured Identity lockout settings, and add backend rate limiting and operational monitoring for authentication and AI endpoints.
- Automate deployment checks and controlled production migration execution, including a database backup/rollback procedure.
- Consider an HTTP-only secure-cookie session design to reduce exposure of browser-stored tokens to script access.
- Expand feed and authentication integration coverage.
