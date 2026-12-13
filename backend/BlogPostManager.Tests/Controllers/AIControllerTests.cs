using System.Reflection;
using BlogPostManager.API.Controllers;
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace BlogPostManager.Tests.Controllers;

public class AIControllerTests
{
    [Fact]
    public async Task Improve_ForwardsRequestAndCancellationToken()
    {
        var service = new Mock<IAIService>();
        var controller = new AIController(
            service.Object,
            NullLogger<AIController>.Instance);
        using var cancellationSource = new CancellationTokenSource();
        var request = new AIContentRequestDto { Content = "Story content." };
        var response = new AITextResponseDto { Text = "Improved story." };
        service.Setup(ai => ai.ImproveAsync(request, cancellationSource.Token))
            .ReturnsAsync(response);

        var result = await controller.Improve(request, cancellationSource.Token);

        var ok = Assert.IsType<OkObjectResult>(result.Result);
        Assert.Same(response, ok.Value);
        service.Verify(
            ai => ai.ImproveAsync(request, cancellationSource.Token),
            Times.Once);
    }

    [Fact]
    public void ControllerRequiresAuthentication()
    {
        var authorize = typeof(AIController)
            .GetCustomAttribute<AuthorizeAttribute>();

        Assert.NotNull(authorize);
    }
}
