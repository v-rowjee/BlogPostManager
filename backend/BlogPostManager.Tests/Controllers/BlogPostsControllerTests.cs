using System.Security.Claims;
using BlogPostManager.API.Controllers;
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Moq;

namespace BlogPostManager.Tests.Controllers;

public class BlogPostsControllerTests
{
    private readonly Mock<IBlogPostService> _service = new();
    private readonly BlogPostsController _controller;

    public BlogPostsControllerTests()
    {
        _controller = new BlogPostsController(
            _service.Object,
            Mock.Of<ILogger<BlogPostsController>>());
    }

    [Fact]
    public async Task GetAll_ReturnsOkWithPosts()
    {
        var posts = new List<BlogPostDto>
        {
            new() { Id = Guid.NewGuid(), Title = "One" },
            new() { Id = Guid.NewGuid(), Title = "Two" }
        };
        _service.Setup(service => service.GetAllAsync())
            .ReturnsAsync(posts);

        var response = await _controller.GetAll();

        var ok = Assert.IsType<OkObjectResult>(response.Result);
        Assert.Same(posts, ok.Value);
    }

    [Fact]
    public async Task GetRelated_ReturnsRelatedPosts()
    {
        var id = Guid.NewGuid();
        var posts = new List<RelatedPostDto> { new() { Title = "Related" } };
        _service.Setup(service => service.GetRelatedAsync(id, 3))
            .ReturnsAsync(posts);

        var response = await _controller.GetRelated(id);

        var ok = Assert.IsType<OkObjectResult>(response.Result);
        Assert.Same(posts, ok.Value);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(11)]
    public async Task GetRelated_WhenTakeIsOutOfRange_ReturnsBadRequest(int take)
    {
        var response = await _controller.GetRelated(Guid.NewGuid(), take);

        Assert.IsType<BadRequestObjectResult>(response.Result);
    }

    [Fact]
    public async Task GetPage_ReturnsRequestedPage()
    {
        var page = new BlogPostPageDto
        {
            Items = [new BlogPostDto { Id = Guid.NewGuid(), Title = "One" }],
            TotalCount = 11,
            HasMore = true
        };
        _service.Setup(service => service.GetPageAsync(10, 10, "topic", true))
            .ReturnsAsync(page);

        var response = await _controller.GetPage(10, 10, "topic", "oldest");

        var ok = Assert.IsType<OkObjectResult>(response.Result);
        Assert.Same(page, ok.Value);
    }

    [Theory]
    [InlineData(-1, 10)]
    [InlineData(0, 0)]
    [InlineData(0, 101)]
    public async Task GetPage_WithInvalidArguments_ReturnsBadRequest(
        int skip,
        int take)
    {
        var response = await _controller.GetPage(skip, take);

        Assert.IsType<BadRequestObjectResult>(response.Result);
        _service.Verify(
            service => service.GetPageAsync(
                It.IsAny<int>(),
                It.IsAny<int>(),
                It.IsAny<string?>(),
                It.IsAny<bool>()),
            Times.Never);
    }

    [Fact]
    public async Task GetPage_WithInvalidSort_ReturnsBadRequest()
    {
        var response = await _controller.GetPage(0, 10, null, "random");

        Assert.IsType<BadRequestObjectResult>(response.Result);
        _service.Verify(
            service => service.GetPageAsync(
                It.IsAny<int>(),
                It.IsAny<int>(),
                It.IsAny<string?>(),
                It.IsAny<bool>()),
            Times.Never);
    }

    [Fact]
    public async Task GetById_WhenPostExists_ReturnsOk()
    {
        var id = Guid.NewGuid();
        var post = new BlogPostDto { Id = id, Title = "Test" };
        _service.Setup(service => service.GetByIdAsync(id))
            .ReturnsAsync(post);

        var response = await _controller.GetById(id);

        var ok = Assert.IsType<OkObjectResult>(response.Result);
        Assert.Same(post, ok.Value);
    }

    [Fact]
    public async Task GetById_WhenPostDoesNotExist_ReturnsNotFound()
    {
        var id = Guid.NewGuid();
        _service.Setup(service => service.GetByIdAsync(id))
            .ReturnsAsync((BlogPostDto?)null);

        var response = await _controller.GetById(id);

        Assert.IsType<NotFoundObjectResult>(response.Result);
    }

    [Fact]
    public async Task Create_WithoutUserClaim_ReturnsUnauthorizedWithoutCallingService()
    {
        SetUser();

        var response = await _controller.Create(new CreateBlogPostDto());

        Assert.IsType<UnauthorizedResult>(response.Result);
        _service.Verify(
            service => service.CreateAsync(It.IsAny<CreateBlogPostDto>(), It.IsAny<string>()),
            Times.Never);
    }

    [Fact]
    public async Task Create_WithUserClaim_ReturnsCreatedAtAction()
    {
        const string userId = "user-1";
        SetUser(userId);
        var dto = new CreateBlogPostDto
        {
            Title = "Test",
            Content = "Test content"
        };
        var post = new BlogPostDto
        {
            Id = Guid.NewGuid(),
            Title = dto.Title,
            UserId = userId
        };
        _service.Setup(service => service.CreateAsync(dto, userId))
            .ReturnsAsync(post);

        var response = await _controller.Create(dto);

        var created = Assert.IsType<CreatedAtActionResult>(response.Result);
        Assert.Equal(nameof(BlogPostsController.GetById), created.ActionName);
        Assert.Equal(post.Id, created.RouteValues!["id"]);
        Assert.Same(post, created.Value);
    }

    [Fact]
    public async Task Update_WithoutUserClaim_ReturnsUnauthorizedWithoutCallingService()
    {
        SetUser();
        var dto = new UpdateBlogPostDto
        {
            Title = "Updated",
            Content = "Updated content"
        };

        var response = await _controller.Update(Guid.NewGuid(), dto);

        Assert.IsType<UnauthorizedResult>(response.Result);
        _service.Verify(
            service => service.UpdateAsync(It.IsAny<Guid>(), It.IsAny<UpdateBlogPostDto>(), It.IsAny<string>()),
            Times.Never);
    }

    [Fact]
    public async Task Update_WhenPostDoesNotBelongToUser_ReturnsNotFound()
    {
        const string userId = "user-1";
        SetUser(userId);
        var id = Guid.NewGuid();
        var dto = new UpdateBlogPostDto
        {
            Title = "Updated",
            Content = "Updated content"
        };
        _service.Setup(service => service.UpdateAsync(id, dto, userId))
            .ReturnsAsync((BlogPostDto?)null);

        var response = await _controller.Update(id, dto);

        Assert.IsType<NotFoundResult>(response.Result);
    }

    [Fact]
    public async Task Update_WithUserClaimAndOwnedPost_ReturnsOk()
    {
        const string userId = "user-1";
        SetUser(userId);
        var id = Guid.NewGuid();
        var dto = new UpdateBlogPostDto { Title = "Updated", Content = "Updated content" };
        var post = new BlogPostDto { Id = id, Title = dto.Title };
        _service.Setup(service => service.UpdateAsync(id, dto, userId))
            .ReturnsAsync(post);

        var response = await _controller.Update(id, dto);

        var ok = Assert.IsType<OkObjectResult>(response.Result);
        Assert.Same(post, ok.Value);
    }

    [Fact]
    public async Task Delete_WithoutUserClaim_ReturnsUnauthorizedWithoutCallingService()
    {
        SetUser();

        var response = await _controller.Delete(Guid.NewGuid());

        Assert.IsType<UnauthorizedResult>(response);
        _service.Verify(
            service => service.DeleteAsync(It.IsAny<Guid>(), It.IsAny<string>()),
            Times.Never);
    }

    [Fact]
    public async Task Delete_WhenPostDeleted_ReturnsNoContent()
    {
        const string userId = "user-1";
        SetUser(userId);
        var id = Guid.NewGuid();
        _service.Setup(service => service.DeleteAsync(id, userId))
            .ReturnsAsync(true);

        var response = await _controller.Delete(id);

        Assert.IsType<NoContentResult>(response);
    }

    [Fact]
    public async Task Delete_WhenPostDoesNotBelongToUser_ReturnsNotFound()
    {
        const string userId = "user-1";
        SetUser(userId);
        var id = Guid.NewGuid();
        _service.Setup(service => service.DeleteAsync(id, userId))
            .ReturnsAsync(false);

        var response = await _controller.Delete(id);

        Assert.IsType<NotFoundResult>(response);
    }

    private void SetUser(string? userId = null)
    {
        var claims = userId is null
            ? Array.Empty<Claim>()
            : new[] { new Claim(ClaimTypes.NameIdentifier, userId) };

        _controller.ControllerContext = new ControllerContext
        {
            HttpContext = new DefaultHttpContext
            {
                User = new ClaimsPrincipal(new ClaimsIdentity(claims, "Test"))
            }
        };
    }
}
