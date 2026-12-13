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

FROM mcr.microsoft.com/dotnet/aspnet:10.0

WORKDIR /app
COPY --from=build /app/publish .

ENV ASPNETCORE_HTTP_PORTS=10000
EXPOSE 10000

ENTRYPOINT ["dotnet", "BlogPostManager.API.dll"]
