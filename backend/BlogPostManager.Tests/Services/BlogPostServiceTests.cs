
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
            new()
            {
                Id = Guid.NewGuid(),
                Title = "First post",
                Content = "First content",
                User = new ApplicationUser { FirstName = "Ved" },
                CreatedAt = DateTimeOffset.UtcNow
            },
            new()
            {
                Id = Guid.NewGuid(),
                Title = "Second post",
                Content = "Second content",
                User = new ApplicationUser { FirstName = "John" },
                CreatedAt = DateTimeOffset.UtcNow
            }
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
    public async Task GetByIdAsync_WhenPostExists_ReturnsPost()
    {
        // Arrange
        var id = Guid.NewGuid();

        var post = new BlogPost
        {
            Id = id,
            Title = "Test post",
            Content = "Test content",
            User = new ApplicationUser { FirstName = "Ved" },
            CreatedAt = DateTimeOffset.UtcNow
        };

        _repositoryMock
            .Setup(repo => repo.GetByIdAsync(id))
            .ReturnsAsync(post);

        // Act
        var result = await _service.GetByIdAsync(id);

        // Assert
        Assert.NotNull(result);
        Assert.Equal(id, result.Id);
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
    public async Task CreateAsync_CreatesBlogPost()
    {
        // Arrange
        var user = new ApplicationUser { FirstName = "Ved" };

        var dto = new CreateBlogPostDto
        {
            Title = "  Test post  ",
            Content = "  This is test content.  "
        };

        _repositoryMock
            .Setup(repo => repo.CreateAsync(It.IsAny<BlogPost>()))
            .ReturnsAsync((BlogPost post) =>
            {
                post.User = user;
                return post;
            });

        // Act
        var result = await _service.CreateAsync(dto);

        // Assert
        Assert.NotEqual(Guid.Empty, result.Id);
        Assert.Equal("Test post", result.Title);
        Assert.Equal("This is test content.", result.Content);
        Assert.Equal("Ved", result.Author);
        Assert.Null(result.UpdatedAt);

        _repositoryMock.Verify(
            repo => repo.CreateAsync(It.IsAny<BlogPost>()),
            Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_WhenPostExists_UpdatesBlogPost()
    {
        // Arrange
        var id = Guid.NewGuid();

        var existingPost = new BlogPost
        {
            Id = id,
            Title = "Old title",
            Content = "Old content",
            User = new ApplicationUser { FirstName = "Ved" },
            CreatedAt = DateTimeOffset.UtcNow
        };

        var dto = new UpdateBlogPostDto
        {
            Title = "New title",
            Content = "New content for the post."
        };

        _repositoryMock
            .Setup(repo => repo.GetByIdAsync(id))
            .ReturnsAsync(existingPost);

        _repositoryMock
            .Setup(repo => repo.UpdateAsync(It.IsAny<BlogPost>()))
            .ReturnsAsync((BlogPost post) => post);

        // Act
        var result = await _service.UpdateAsync(id, dto);

        // Assert
        Assert.NotNull(result);
        Assert.Equal("New title", result.Title);
        Assert.Equal("New content for the post.", result.Content);
        Assert.Equal("Ved", result.Author);
        Assert.NotNull(result.UpdatedAt);

        _repositoryMock.Verify(
            repo => repo.UpdateAsync(It.IsAny<BlogPost>()),
            Times.Once);
    }

    [Fact]
    public async Task UpdateAsync_WhenPostDoesNotExist_ReturnsNull()
    {
        // Arrange
        var id = Guid.NewGuid();

        var dto = new UpdateBlogPostDto
        {
            Title = "New title",
            Content = "New content for the post."
        };

        _repositoryMock
            .Setup(repo => repo.GetByIdAsync(id))
            .ReturnsAsync((BlogPost?)null);

        // Act
        var result = await _service.UpdateAsync(id, dto);

        // Assert
        Assert.Null(result);

        _repositoryMock.Verify(
            repo => repo.UpdateAsync(It.IsAny<BlogPost>()),
            Times.Never);
    }

    [Fact]
    public async Task DeleteAsync_ReturnsRepositoryResult()
    {
        // Arrange
        var id = Guid.NewGuid();

        _repositoryMock
            .Setup(repo => repo.DeleteAsync(id))
            .ReturnsAsync(true);

        // Act
        var result = await _service.DeleteAsync(id);

        // Assert
        Assert.True(result);

        _repositoryMock.Verify(
            repo => repo.DeleteAsync(id),
            Times.Once);
    }
}
