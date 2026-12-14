using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Enums;
using BlogPostManager.DataAccess.Persistence;
using BlogPostManager.DataAccess.Repositories;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace BlogPostManager.Tests.Repositories;

/// <summary>
/// Search relies on PostgreSQL features, so these tests run the real migrations in a
/// temporary database, which is dropped afterwards.
/// </summary>
public class BlogPostSearchTests : IAsyncLifetime
{
    private static readonly DateTimeOffset Now = DateTimeOffset.UtcNow;

    private AppDbContext _context = null!;
    private BlogPostRepository _repository = null!;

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
        _context = new AppDbContext(
            new DbContextOptionsBuilder<AppDbContext>()
                .UseNpgsql(connection.ConnectionString)
                .Options);
        await _context.Database.MigrateAsync();
        _repository = new BlogPostRepository(_context);
    }

    public async Task DisposeAsync()
    {
        if (_context is null)
            return;

        await _context.Database.EnsureDeletedAsync();
        await _context.DisposeAsync();
    }

    [PostgresFact]
    public async Task Relevance_RanksTitleThenAuthorThenContent()
    {
        await AddPostAsync("In content", "All about a falcon.", "Ved", daysOld: 0);
        await AddPostAsync("By author", "Unrelated words.", "Falcon", daysOld: 1);
        await AddPostAsync("The falcon", "Unrelated words.", "Ved", daysOld: 2);

        Assert.Equal(
            ["The falcon", "By author", "In content"],
            await SearchAsync("FALCON"));
    }

    [PostgresFact]
    public async Task DateSorts_OverrideRelevance()
    {
        await AddPostAsync("In content", "All about a falcon.", "Ved", daysOld: 0);
        await AddPostAsync("The falcon", "Unrelated words.", "Ved", daysOld: 2);

        Assert.Equal(
            ["In content", "The falcon"],
            await SearchAsync("falcon", BlogPostSort.Latest));
        Assert.Equal(
            ["The falcon", "In content"],
            await SearchAsync("falcon", BlogPostSort.Oldest));
    }

    [PostgresFact]
    public async Task Search_MatchesWordFormsAndUnfinishedLastWord()
    {
        await AddPostAsync("Running databases", "Unrelated words.", "Ved");

        Assert.Single(await SearchAsync("run database"));
        Assert.Single(await SearchAsync("running datab"));
    }

    [PostgresFact]
    public async Task Search_RequiresEveryWordAcrossTitleAuthorAndContent()
    {
        await AddPostAsync("Docker basics", "Containers and images.", "James");
        await AddPostAsync("Docker networking", "Bridges and hosts.", "Ved");

        Assert.Equal(["Docker basics"], await SearchAsync("james docker containers"));
    }

    [PostgresFact]
    public async Task Search_FindsAuthorWhoseNameIsAStopWord()
    {
        await AddPostAsync("First story", "Unrelated words.", "Will");
        await AddPostAsync("Second story", "Unrelated words.", "Ved");

        Assert.Equal(["First story"], await SearchAsync("will"));
    }

    [PostgresFact]
    public async Task Search_FallsBackToSimilarTitlesAndAuthorsForTypos()
    {
        await AddPostAsync("Getting started with Docker", "Unrelated words.", "Ved");
        await AddPostAsync("Gardening", "Unrelated words.", "Priyanka");

        Assert.Equal(["Getting started with Docker"], await SearchAsync("dockr"));
        Assert.Equal(["Gardening"], await SearchAsync("priynka"));
        Assert.Empty(await SearchAsync("garlic"));
    }

    [PostgresFact]
    public async Task Search_DoesNotAddSimilarPostsWhenThereAreExactMatches()
    {
        await AddPostAsync("Kubernetes", "Unrelated words.", "Ved");
        await AddPostAsync("Kuberntes", "Unrelated words.", "Ved");

        Assert.Equal(["Kubernetes"], await SearchAsync("kubernetes"));
    }

    [PostgresFact]
    public async Task Search_FollowsChangesToPostAndAuthorName()
    {
        var post = await AddPostAsync("Original", "Unrelated words.", "Ved");

        post.Title = "Renamed";
        await _repository.UpdateAsync(post, post.UserId!);
        Assert.Single(await SearchAsync("renamed"));
        Assert.Empty(await SearchAsync("original"));

        var author = await _context.Users.SingleAsync();
        author.FirstName = "Zachary";
        await _context.SaveChangesAsync();
        Assert.Single(await SearchAsync("zachary"));
    }

    [PostgresFact]
    public async Task Search_PagesThroughMatchesAndIncludesAuthor()
    {
        for (var index = 0; index < 11; index++)
            await AddPostAsync($"Falcon {index}", "Unrelated words.", "Ved", index);

        var (posts, totalCount) = await _repository.GetPageAsync(
            10, 10, "falcon", BlogPostSort.Relevance);

        var post = Assert.Single(posts);
        Assert.Equal("Falcon 10", post.Title);
        Assert.Equal("Ved", post.User?.FirstName);
        Assert.Equal(11, totalCount);
    }

    [PostgresFact]
    public async Task Search_AcceptsPunctuationAndQuerySyntax()
    {
        await AddPostAsync("Using node.js and e-mail", "Unrelated words.", "Ved");

        Assert.Single(await SearchAsync("node.js"));
        Assert.Single(await SearchAsync("node e-mail"));
        foreach (var search in new[]
                 {
                     "'", "\\", "a & | !b", "(((", ":*", "<->", "it's 'x", "e-mail x-y",
                     "\"a b\" -c or d", "https://a.b/c?d=e", "%", "🎉", "the"
                 })
        {
            await SearchAsync(search);
        }
    }

    private async Task<IReadOnlyList<string>> SearchAsync(
        string search,
        BlogPostSort sort = BlogPostSort.Relevance)
    {
        var (posts, _) = await _repository.GetPageAsync(0, 10, search, sort);
        return posts.Select(post => post.Title).ToList();
    }

    private async Task<BlogPost> AddPostAsync(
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
        _context.BlogPosts.Add(post);
        await _context.SaveChangesAsync();

        return post;
    }
}
