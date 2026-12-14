
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.Business.Services;
using Microsoft.Extensions.Logging;
using Moq;

namespace BlogPostManager.Tests.Services;

public class BlogPostServiceTests
{
    private readonly Mock<IBlogPostRepository> _repositoryMock;
    private readonly BlogPostService _service;

    public BlogPostServiceTests()
    {
        _repositoryMock = new Mock<IBlogPostRepository>();

        var loggerMock = new Mock<ILogger<BlogPostService>>();

        _service = new BlogPostService(
            _repositoryMock.Object,
            loggerMock.Object);
    }

    [Fact]
    public async Task GetAllAsync_ReturnsAllBlogPosts()
    {
        // Arrange
        var posts = new List<BlogPost>
        {
            CreatePost("First post", "First content", "user-1", "Ved"),
            CreatePost("Second post", "Second content", "user-2", "John")
        };

        _repositoryMock
            .Setup(repo => repo.GetAllAsync())
            .ReturnsAsync(posts);

        // Act
        var result = await _service.GetAllAsync();

        // Assert
        Assert.Equal(2, result.Count);
        Assert.Equal("First post", result[0].Title);
        Assert.Equal("Second post", result[1].Title);
        Assert.Equal("Ved", result[0].Author);
        Assert.Equal("John", result[1].Author);
    }

    [Fact]
    public async Task GetRelatedAsync_MapsPostsWithReadingTime()
    {
        var id = Guid.NewGuid();
        var longContent = string.Join(" \n", Enumerable.Repeat("word", 201));
        _repositoryMock
            .Setup(repo => repo.GetRelatedAsync(id, 3))
            .ReturnsAsync(
            [
                CreatePost("Short", "A few words", "user-1", "Ved"),
                CreatePost("Long", longContent, "user-2", "John")
            ]);

        var result = await _service.GetRelatedAsync(id, 3);

        Assert.Equal(["Short", "Long"], result.Select(post => post.Title));
        Assert.Equal(["Ved", "John"], result.Select(post => post.Author));
        Assert.Equal([1, 2], result.Select(post => post.ReadingTimeMinutes));
    }

    [Fact]
    public async Task GetPageAsync_UsesExtraPostToDetermineWhetherMoreExist()
    {
        var posts = Enumerable.Range(1, 3)
            .Select(index => CreatePost($"Post {index}", "Content", "user-1", "Ved"))
            .ToList();
        _repositoryMock
            .Setup(repo => repo.GetPageAsync(10, 3, "needle", true))
            .ReturnsAsync((posts, 12));

        var result = await _service.GetPageAsync(10, 2, "needle", true);

        Assert.Equal(2, result.Items.Count);
        Assert.Equal(12, result.TotalCount);
        Assert.True(result.HasMore);
    }

    [Fact]
    public async Task GetByIdAsync_WhenPostExists_ReturnsPost()
    {
        // Arrange
        var post = CreatePost(
            "Test post",
            "Test content",
            "user-1",
            "Ved");

        _repositoryMock
            .Setup(repo => repo.GetByIdAsync(post.Id))
            .ReturnsAsync(post);

        // Act
        var result = await _service.GetByIdAsync(post.Id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(post.Id, result.Id);
        Assert.Equal("Test post", result.Title);
        Assert.Equal("Ved", result.Author);
    }

    [Fact]
    public async Task GetByIdAsync_WhenPostDoesNotExist_ReturnsNull()
    {
        // Arrange
        var id = Guid.NewGuid();

        _repositoryMock
            .Setup(repo => repo.GetByIdAsync(id))
            .ReturnsAsync((BlogPost?)null);

        // Act
        var result = await _service.GetByIdAsync(id);

        // Assert
        Assert.Null(result);
    }

    [Fact]
    public async Task CreateAsync_AssignsUserIdAndCreatesPost()
    {
        // Arrange
        const string userId = "user-1";

        var user = new ApplicationUser
        {
            Id = userId,
            FirstName = "Ved",
            LastName = "Rowjee"
        };

        var dto = new CreateBlogPostDto
        {
            Title = "  Test post  ",
            Content = "  This is test content.  "
        };

        BlogPost? capturedPost = null;

        _repositoryMock
            .Setup(repo => repo.CreateAsync(It.IsAny<BlogPost>()))
            .ReturnsAsync((BlogPost post) =>
            {
                capturedPost = post;
                post.User = user;
                return post;
            });

        // Act
        var result = await _service.CreateAsync(dto, userId);

        // Assert
        Assert.NotNull(capturedPost);
        Assert.NotEqual(Guid.Empty, capturedPost.Id);
        Assert.Equal(userId, capturedPost.UserId);

        Assert.Equal("Test post", result.Title);
        Assert.Equal("This is test content.", result.Content);
        Assert.Equal("Ved", result.Author);
        Assert.Null(result.UpdatedAt);

        _repositoryMock.Verify(
            repo => repo.CreateAsync(It.IsAny<BlogPost>()),
            Times.Once);
    }

    [Fact]
    public async Task CreateAsync_WhenUserIsMissing_MapsAuthorAsUnknown()
    {
        // Arrange
        var dto = new CreateBlogPostDto
        {
            Title = "Test post",
            Content = "This is test content."
        };

        _repositoryMock
            .Setup(repo => repo.CreateAsync(It.IsAny<BlogPost>()))
            .ReturnsAsync((BlogPost post) => post);

        // Act
        var result = await _service.CreateAsync(dto, "user-1");

        // Assert
        Assert.Equal("Unknown", result.Author);
    }

    [Fact]
    public async Task UpdateAsync_WhenPostBelongsToUser_UpdatesPost()
    {
        // Arrange
        const string userId = "user-1";

        var post = CreatePost(
            "Old title",
            "Old content",
            userId,
            "Ved");

        var dto = new UpdateBlogPostDto
        {
            Title = "New title",
            Content = "New content for the post."
        };

        _repositoryMock
            .Setup(repo => repo.GetByIdForUserAsync(post.Id, userId))
            .ReturnsAsync(post);

        _repositoryMock
            .Setup(repo => repo.UpdateAsync(
                It.IsAny<BlogPost>(),
                userId))
            .ReturnsAsync((BlogPost updatedPost, string _) => updatedPost);

        // Act
        var result = await _service.UpdateAsync(post.Id, dto, userId);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("New title", result.Title);
        Assert.Equal("New content for the post.", result.Content);
        Assert.Equal("Ved", result.Author);
        Assert.NotNull(result.UpdatedAt);

        _repositoryMock.Verify(
            repo => repo.UpdateAsync(
                It.IsAny<BlogPost>(),
                userId),
            Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_WhenPostDoesNotBelongToUser_ReturnsNull()
    {
        // Arrange
        var id = Guid.NewGuid();
        const string userId = "user-2";

        var dto = new UpdateBlogPostDto
        {
            Title = "New title",
            Content = "New content for the post."
        };

        _repositoryMock
            .Setup(repo => repo.GetByIdForUserAsync(id, userId))
            .ReturnsAsync((BlogPost?)null);

        // Act
        var result = await _service.UpdateAsync(id, dto, userId);

        // Assert
        Assert.Null(result);

        _repositoryMock.Verify(
            repo => repo.UpdateAsync(
                It.IsAny<BlogPost>(),
                It.IsAny<string>()),
            Times.Never);
    }

    [Fact]
    public async Task DeleteAsync_WhenPostBelongsToUser_ReturnsTrue()
    {
        // Arrange
        var id = Guid.NewGuid();
        const string userId = "user-1";

        _repositoryMock
            .Setup(repo => repo.DeleteAsync(id, userId))
            .ReturnsAsync(true);

        // Act
        var result = await _service.DeleteAsync(id, userId);

        // Assert
        Assert.True(result);

        _repositoryMock.Verify(
            repo => repo.DeleteAsync(id, userId),
            Times.Once);
    }

    [Fact]
    public async Task DeleteAsync_WhenPostDoesNotBelongToUser_ReturnsFalse()
    {
        // Arrange
        var id = Guid.NewGuid();
        const string userId = "user-2";

        _repositoryMock
            .Setup(repo => repo.DeleteAsync(id, userId))
            .ReturnsAsync(false);

        // Act
        var result = await _service.DeleteAsync(id, userId);

        // Assert
        Assert.False(result);

        _repositoryMock.Verify(
            repo => repo.DeleteAsync(id, userId),
            Times.Once);
    }

    private static BlogPost CreatePost(
        string title,
        string content,
        string userId,
        string firstName)
    {
        return new BlogPost
        {
            Id = Guid.NewGuid(),
            Title = title,
            Content = content,
            UserId = userId,
            User = new ApplicationUser
            {
                Id = userId,
                FirstName = firstName
            },
            CreatedAt = DateTimeOffset.UtcNow
        };
    }
}
