# BlogPostManager

BlogPostManager is a blog-post management application with a React/Vite frontend, an ASP.NET Core API, and PostgreSQL. Docker Compose runs all three services.

## Requirements

- Docker with the Compose plugin
- .NET 10 SDK (for applying database migrations)
- Node.js and npm (only if running the frontend locally)

## Run the full application with Docker Compose

Copy `.env.example` to `.env` in the repository root and replace the placeholder values:

The database password appears in both the connection string and `POSTGRES_PASSWORD`: the API uses the connection string, while PostgreSQL requires its password separately when the container is initialized. `Groq__ApiKey` is optional unless you use the AI writing assistant. Keep real keys out of source control.

For a fresh database, start PostgreSQL and apply the existing Entity Framework migrations before starting the application:

```powershell
docker compose up -d db
```

Install the EF CLI if it is not already available:

```powershell
dotnet tool install --global dotnet-ef --version 10.0.16
```

For migrations run from the host, use the same credentials as in `.env` but change the connection-string host from `db` to `localhost`:

```powershell
$env:ConnectionStrings__DefaultConnection = "Host=localhost;Port=5433;Database=blogpostmanager;Username=postgres;Password=replace-with-a-database-password"
$env:Jwt__SecretKey = "replace-with-a-random-secret-at-least-32-bytes-long"
dotnet ef database update --project backend\BlogPostManager.DataAccess\BlogPostManager.DataAccess.csproj --startup-project backend\BlogPostManager.API\BlogPostManager.API.csproj
```

Build and start the frontend, API, and database:

```powershell
docker compose up --build -d
```

The Compose project is named `folio`. It builds images `folio-api` and `folio-ui`, and uses the PostgreSQL 19 image with containers `folio-db`, `folio-api`, and `folio-ui`. Open the frontend at `http://localhost:3000`. The frontend proxies API requests to the API container, which is also available at `http://localhost:8080`; Swagger is available at `http://localhost:8080/swagger` in the Compose development environment. PostgreSQL is exposed on port `5433`, and its data persists in the `postgres_data` volume.

Stop the services with `docker compose down`. To also remove the persisted database, run `docker compose down -v`.

## Deploy the frontend to Vercel

Set the Vercel project root to `frontend` and configure this build-time environment variable:

```text
VITE_API_URL=https://your-api-host
```

Use the public base URL of your deployed API, without a trailing slash. The API must allow browser requests from your Vercel deployment origin; configure an appropriate CORS policy on the API before using the deployed frontend. Do not put database credentials, JWT signing keys, or the Groq API key in Vercel frontend environment variables.

## Development checks

Run the backend tests from the repository root:

```powershell
dotnet test backend\BlogPostManager.sln
```

Run frontend checks from `frontend`:

```powershell
npm ci
npm run build
npm test
```

For local frontend development, start the API on the address configured by the Vite `/api` proxy, then run `npm run dev` from `frontend`.
