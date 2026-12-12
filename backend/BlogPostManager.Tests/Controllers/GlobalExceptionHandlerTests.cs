using System.Text.Json;
using BlogPostManager.API.Middleware;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging;
using Moq;

namespace BlogPostManager.Tests.Controllers;

public class GlobalExceptionHandlerTests
{
    [Fact]
    public async Task TryHandleAsync_ReturnsInternalServerProblemDetailsAndTrue()
    {
        var context = new DefaultHttpContext();
        context.Request.Method = HttpMethods.Post;
        context.Request.Path = "/api/blogposts";
        context.Response.Body = new MemoryStream();
        var handler = new GlobalExceptionHandler(
            Mock.Of<ILogger<GlobalExceptionHandler>>());

        var handled = await handler.TryHandleAsync(
            context,
            new InvalidOperationException("Unexpected failure"),
            CancellationToken.None);

        Assert.True(handled);
        Assert.Equal(StatusCodes.Status500InternalServerError, context.Response.StatusCode);
        Assert.StartsWith("application/json", context.Response.ContentType);

        context.Response.Body.Position = 0;
        using var json = await JsonDocument.ParseAsync(context.Response.Body);
        var root = json.RootElement;
        Assert.Equal(500, root.GetProperty("status").GetInt32());
        Assert.Equal("An unexpected error occurred.", root.GetProperty("title").GetString());
        Assert.Equal("/api/blogposts", root.GetProperty("instance").GetString());
        Assert.Equal(
            "An internal server error occurred. Please try again later.",
            root.GetProperty("detail").GetString());
    }
}
