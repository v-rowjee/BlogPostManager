
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.DataAccess.Persistence;
using BlogPostManager.DataAccess.Repositories;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace BlogPostManager.Tests.Repositories;

public class BlogPostRepositoryTests : IDisposable
{
    private readonly SqliteConnection _connection;
    private readonly AppDbContext _context;
    private readonly BlogPostRepository _repository;

    public BlogPostRepositoryTests()
    {
        _connection = new SqliteConnection("Data Source=:memory:");
        _connection.Open();

        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseSqlite(_connection)
            .Options;

        _context = new SqliteTestAppDbContext(options);
        _context.Database.EnsureCreated();

        _repository = new BlogPostRepository(_context);
    }

    [Fact]
    public async Task GetByIdAsync_WhenPostExists_ReturnsPostWithUser()
    {
        // Arrange
        var user = await CreateUserAsync("Ved");
        var post = CreatePost(user, "Test post");

        _context.BlogPosts.Add(post);
        await _context.SaveChangesAsync();

        // Act
        var result = await _repository.GetByIdAsync(post.Id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(post.Id, result.Id);
        Assert.Equal("Test post", result.Title);
        Assert.Equal(user.Id, result.UserId);
        Assert.Equal("Ved", result.User?.FirstName);
    }

    [Fact]
    public async Task GetPageAsync_ReturnsPostsInNewestFirstOrder()
    {
        var user = await CreateUserAsync("Ved");
        var olderPost = CreatePost(user, "Older");
        olderPost.CreatedAt = DateTimeOffset.UtcNow.AddDays(-1);
        var newerPost = CreatePost(user, "Newer");
        newerPost.CreatedAt = DateTimeOffset.UtcNow;
        _context.BlogPosts.AddRange(olderPost, newerPost);
        await _context.SaveChangesAsync();

        var result = await _repository.GetPageAsync(0, 1, null, false);

        var post = Assert.Single(result.Posts);
        Assert.Equal(newerPost.Id, post.Id);
        Assert.Equal(2, result.TotalCount);
    }

    [Fact]
    public async Task GetPageAsync_SearchFindsEleventhMatchAcrossTitleAndContent()
    {
        var user = await CreateUserAsync("Ved");
        var now = DateTimeOffset.UtcNow;
        var matchingPosts = Enumerable.Range(1, 10)
            .Select(index =>
            {
                var post = CreatePost(user, $"Needle title {index}");
                post.CreatedAt = now.AddMinutes(11 - index);
                return post;
            })
            .ToList();
        var eleventhMatch = CreatePost(user, "Unrelated title");
        eleventhMatch.Content = "The search needle is in the content.";
        eleventhMatch.CreatedAt = now;
        var unrelatedPost = CreatePost(user, "Unrelated");
        unrelatedPost.Content = "Nothing to find here.";
        unrelatedPost.CreatedAt = now.AddMinutes(-1);

        _context.BlogPosts.AddRange([.. matchingPosts, eleventhMatch, unrelatedPost]);
        await _context.SaveChangesAsync();

        var result = await _repository.GetPageAsync(10, 1, "NEEDLE", false);

        var post = Assert.Single(result.Posts);
        Assert.Equal(eleventhMatch.Id, post.Id);
        Assert.Equal(11, result.TotalCount);
    }

    [Fact]
    public async Task GetPageAsync_SearchFindsAuthorName()
    {
        var matchingAuthor = await CreateUserAsync("Needle");
        var otherAuthor = await CreateUserAsync("Other");
        var matchingPost = CreatePost(matchingAuthor, "Unrelated title");
        matchingPost.Content = "Unrelated content.";
        var unrelatedPost = CreatePost(otherAuthor, "Unrelated title");
        unrelatedPost.Content = "Unrelated content.";
        _context.BlogPosts.AddRange(matchingPost, unrelatedPost);
        await _context.SaveChangesAsync();

        var result = await _repository.GetPageAsync(0, 10, "needle", false);

        var post = Assert.Single(result.Posts);
        Assert.Equal(matchingPost.Id, post.Id);
        Assert.Equal(1, result.TotalCount);
    }

    [Fact]
    public async Task GetByIdAsync_WhenPostDoesNotExist_ReturnsNull()
    {
        // Arrange
        var id = Guid.NewGuid();

        // Act
        var result = await _repository.GetByIdAsync(id);

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task GetByIdForUserAsync_WhenUserOwnsPost_ReturnsPost()
    {
        // Arrange
        var user = await CreateUserAsync("Ved");
        var post = CreatePost(user, "Test post");

        _context.BlogPosts.Add(post);
        await _context.SaveChangesAsync();

        // Act
        var result = await _repository.GetByIdForUserAsync(
            post.Id,
            user.Id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(post.Id, result.Id);
    }

    [Fact]
    public async Task GetByIdForUserAsync_WhenUserDoesNotOwnPost_ReturnsNull()
    {
        // Arrange
        var owner = await CreateUserAsync("Ved");
        var anotherUser = await CreateUserAsync("John");

        var post = CreatePost(owner, "Ved's post");

        _context.BlogPosts.Add(post);
        await _context.SaveChangesAsync();

        // Act
        var result = await _repository.GetByIdForUserAsync(
            post.Id,
            anotherUser.Id);

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task CreateAsync_SavesPostWithUserRelationship()
    {
        // Arrange
        var user = await CreateUserAsync("Ved");
        var post = CreatePost(user, "New post");

        // Act
        var result = await _repository.CreateAsync(post);

        // Assert
        Assert.NotEqual(Guid.Empty, result.Id);
        Assert.Equal(user.Id, result.UserId);
        Assert.Equal("Ved", result.User?.FirstName);

        Assert.Equal(1, await _context.BlogPosts.CountAsync());
    }

    [Fact]
    public async Task UpdateAsync_WhenUserOwnsPost_UpdatesPost()
    {
        // Arrange
        var user = await CreateUserAsync("Ved");
        var post = CreatePost(user, "Old title");

        _context.BlogPosts.Add(post);
        await _context.SaveChangesAsync();

        var updatedPost = new BlogPost
        {
            Id = post.Id,
            Title = "New title",
            Content = "Updated content",
            UserId = user.Id,
            UpdatedAt = DateTimeOffset.UtcNow
        };

        // Act
        var result = await _repository.UpdateAsync(
            updatedPost,
            user.Id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("New title", result.Title);
        Assert.Equal("Updated content", result.Content);
        Assert.Equal(user.Id, result.UserId);
    }

    [Fact]
    public async Task UpdateAsync_WhenUserDoesNotOwnPost_ReturnsNull()
    {
        // Arrange
        var owner = await CreateUserAsync("Ved");
        var anotherUser = await CreateUserAsync("John");

        var post = CreatePost(owner, "Original title");

        _context.BlogPosts.Add(post);
        await _context.SaveChangesAsync();

        var updatedPost = new BlogPost
        {
            Id = post.Id,
            Title = "Hacked title",
            Content = "Hacked content"
        };

        // Act
        var result = await _repository.UpdateAsync(
            updatedPost,
            anotherUser.Id);

        // Assert
        Assert.Null(result);

        var unchangedPost = await _context.BlogPosts
            .FirstAsync(p => p.Id == post.Id);

        Assert.Equal("Original title", unchangedPost.Title);
    }

    [Fact]
    public async Task DeleteAsync_WhenUserOwnsPost_ReturnsTrue()
    {
        // Arrange
        var user = await CreateUserAsync("Ved");
        var post = CreatePost(user, "Test post");

        _context.BlogPosts.Add(post);
        await _context.SaveChangesAsync();

        // Act
        var result = await _repository.DeleteAsync(post.Id, user.Id);

        // Assert
        Assert.True(result);
        Assert.False(await _context.BlogPosts.AnyAsync());
    }

    [Fact]
    public async Task DeleteAsync_WhenUserDoesNotOwnPost_ReturnsFalse()
    {
        // Arrange
        var owner = await CreateUserAsync("Ved");
        var anotherUser = await CreateUserAsync("John");

        var post = CreatePost(owner, "Ved's post");

        _context.BlogPosts.Add(post);
        await _context.SaveChangesAsync();

        // Act
        var result = await _repository.DeleteAsync(
            post.Id,
            anotherUser.Id);

        // Assert
        Assert.False(result);
        Assert.True(await _context.BlogPosts.AnyAsync());
    }

    [Fact]
    public async Task DeleteAsync_WhenPostDoesNotExist_ReturnsFalse()
    {
        // Arrange
        var user = await CreateUserAsync("Ved");

        // Act
        var result = await _repository.DeleteAsync(
            Guid.NewGuid(),
            user.Id);

        // Assert
        Assert.False(result);
    }

    private async Task<ApplicationUser> CreateUserAsync(string firstName)
    {
        var user = new ApplicationUser
        {
            Id = Guid.NewGuid().ToString(),
            UserName = $"{firstName.ToLower()}@test.com",
            NormalizedUserName = $"{firstName.ToUpper()}@TEST.COM",
            Email = $"{firstName.ToLower()}@test.com",
            NormalizedEmail = $"{firstName.ToUpper()}@TEST.COM",
            FirstName = firstName,
            LastName = "Test"
        };

        _context.Users.Add(user);
        await _context.SaveChangesAsync();

        return user;
    }

    private static BlogPost CreatePost(
        ApplicationUser user,
        string title)
    {
        return new BlogPost
        {
            Id = Guid.NewGuid(),
            Title = title,
            Content = "This is test content for the blog post.",
            UserId = user.Id,
            CreatedAt = DateTimeOffset.UtcNow
        };
    }

    public void Dispose()
    {
        _context.Dispose();
        _connection.Dispose();
    }

    private sealed class SqliteTestAppDbContext(
        DbContextOptions<AppDbContext> options) : AppDbContext(options)
    {
        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);
            modelBuilder.Entity<BlogPost>()
                .Property(post => post.CreatedAt)
                .HasConversion<long>(
                    createdAt => createdAt.UtcTicks,
                    ticks => new DateTimeOffset(ticks, TimeSpan.Zero));
        }
    }
}
