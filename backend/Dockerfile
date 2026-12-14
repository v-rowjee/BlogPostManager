FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build

WORKDIR /src

COPY ["backend/BlogPostManager.API/BlogPostManager.API.csproj", "backend/BlogPostManager.API/"]
COPY ["backend/BlogPostManager.Business/BlogPostManager.Business.csproj", "backend/BlogPostManager.Business/"]
COPY ["backend/BlogPostManager.DataAccess/BlogPostManager.DataAccess.csproj", "backend/BlogPostManager.DataAccess/"]
RUN dotnet restore "backend/BlogPostManager.API/BlogPostManager.API.csproj"

COPY . .
WORKDIR /src/backend/BlogPostManager.API
RUN dotnet publish "BlogPostManager.API.csproj" \
    --configuration Release \
    --output /app/publish \
    --no-restore \
    /p:UseAppHost=false

# Used by Kubernetes to apply migrations: docker build --target migrations
FROM build AS migrations-build

RUN dotnet tool install dotnet-ef --tool-path /tools --version 10.0.16
# EF starts the API to find the DbContext, and the API requires a signing key.
RUN Jwt__SecretKey=only-used-while-building-the-bundle \
    /tools/dotnet-ef migrations bundle \
    --project ../BlogPostManager.DataAccess \
    --configuration Release \
    --output /app/migrate

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS migrations

WORKDIR /app
COPY --from=migrations-build /app/migrate .

ENTRYPOINT ["./migrate"]

# Keep the API last, so that it is what a build without --target produces.
FROM mcr.microsoft.com/dotnet/aspnet:10.0

WORKDIR /app
COPY --from=build /app/publish .

ENV ASPNETCORE_HTTP_PORTS=10000
EXPOSE 10000

ENTRYPOINT ["dotnet", "BlogPostManager.API.dll"]
