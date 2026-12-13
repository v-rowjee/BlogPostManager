# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend enabling type-aware lint rules by installing `tsrs` and editing `.oxlintrc.json`:

```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "options": {
    "typeAware": true
  },
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

See the [Oxlint rules documentation](https://oxc.rs/docs/guide/usage/linter/rules) for the full list of rules and categories.

## End-to-end tests

Install the Playwright Chromium browser once with `npx playwright install chromium`, then run `npm run test:e2e`. Playwright starts the Vite development server and stubs the API so the browser tests do not require a running backend.

## AI writing assistant

The backend sends writing requests directly to Groq's OpenAI-compatible API at `https://api.groq.com/openai/v1/`. The default model is `openai/gpt-oss-20b`; change `Groq:Model` in `backend\BlogPostManager.API\appsettings.json` to select another Groq model.

Keep the Groq API key on the backend. For local development, set it with User Secrets from the repository root:

```powershell
dotnet user-secrets set "Groq:ApiKey" "<your-key>" --project backend\BlogPostManager.API\BlogPostManager.API.csproj
```

For Render, add `GROQ_API_KEY` as a secret environment variable on the backend service. The backend also accepts the standard .NET configuration variable `Groq__ApiKey`. Never add the key to frontend environment variables or committed configuration. Run the backend tests with `dotnet test backend\BlogPostManager.sln`; build the frontend from `frontend` with `npm run build`.
