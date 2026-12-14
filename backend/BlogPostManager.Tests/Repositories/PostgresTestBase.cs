using BlogPostManager.Business.Entities;
using BlogPostManager.DataAccess.Persistence;
using BlogPostManager.DataAccess.Repositories;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace BlogPostManager.Tests.Repositories;

/// <summary>
/// Runs the real migrations in a temporary database, which is dropped afterwards, for
/// features that rely on PostgreSQL. Tests must be marked with <see cref="PostgresFactAttribute"/>.
/// </summary>
public abstract class PostgresTestBase : IAsyncLifetime
{
    private static readonly DateTimeOffset Now = DateTimeOffset.UtcNow;

    protected AppDbContext Context { get; private set; } = null!;

    protected BlogPostRepository Repository { get; private set; } = null!;

    public async Task InitializeAsync()
    {
        if (string.IsNullOrWhiteSpace(PostgresFactAttribute.ConnectionString))
            return;

        var connection = new NpgsqlConnectionStringBuilder(
            PostgresFactAttribute.ConnectionString)
        {
            Database = $"folio_test_{Guid.NewGuid():N}",
            Pooling = false
        };
        Context = new AppDbContext(
            new DbContextOptionsBuilder<AppDbContext>()
                .UseNpgsql(connection.ConnectionString)
                .Options);
        await Context.Database.MigrateAsync();
        Repository = new BlogPostRepository(Context);
    }

    public async Task DisposeAsync()
    {
        if (Context is null)
            return;

        await Context.Database.EnsureDeletedAsync();
        await Context.DisposeAsync();
    }

    protected async Task<BlogPost> AddPostAsync(
        string title,
        string content,
        string author,
        int daysOld = 0)
    {
        var id = Guid.NewGuid().ToString();
        var post = new BlogPost
        {
            Id = Guid.NewGuid(),
            Title = title,
            Content = content,
            CreatedAt = Now.AddDays(-daysOld),
            User = new ApplicationUser { Id = id, UserName = id, FirstName = author }
        };
        Context.BlogPosts.Add(post);
        await Context.SaveChangesAsync();

        return post;
    }
}
