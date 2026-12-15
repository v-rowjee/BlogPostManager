using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.Business.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace BlogPostManager.API.Controllers;

[ApiController]
[Authorize]
[EnableRateLimiting("ai-writer")]
[Route("api/[controller]")]
public class AIController : ControllerBase
{
    private readonly IAIService _aiService;
    private readonly ILogger<AIController> _logger;

    public AIController(
        IAIService aiService,
        ILogger<AIController> logger)
    {
        _aiService = aiService;
        _logger = logger;
    }

    [HttpPost("improve")]
    public Task<ActionResult<AITextResponseDto>> Improve(
        [FromBody] AIContentRequestDto request,
        CancellationToken cancellationToken) =>
        ExecuteAsync(
            "improve",
            () => _aiService.ImproveAsync(request, cancellationToken));

    [HttpPost("continue")]
    public Task<ActionResult<AITextResponseDto>> Continue(
        [FromBody] AIContentRequestDto request,
        CancellationToken cancellationToken) =>
        ExecuteAsync(
            "continue",
            () => _aiService.ContinueAsync(request, cancellationToken));

    [HttpPost("summarise")]
    public Task<ActionResult<AITextResponseDto>> Summarise(
        [FromBody] AIContentRequestDto request,
        CancellationToken cancellationToken) =>
        ExecuteAsync(
            "summarise",
            () => _aiService.SummariseAsync(request, cancellationToken));

    [HttpPost("suggest-titles")]
    public Task<ActionResult<AITitlesResponseDto>> SuggestTitles(
        [FromBody] AIContentRequestDto request,
        CancellationToken cancellationToken) =>
        ExecuteAsync(
            "suggest titles",
            () => _aiService.SuggestTitlesAsync(request, cancellationToken));

    [HttpPost("change-tone")]
    public Task<ActionResult<AITextResponseDto>> ChangeTone(
        [FromBody] AIChangeToneRequestDto request,
        CancellationToken cancellationToken) =>
        ExecuteAsync(
            "change tone",
            () => _aiService.ChangeToneAsync(request, cancellationToken));

    private async Task<ActionResult<TResponse>> ExecuteAsync<TResponse>(
        string operation,
        Func<Task<TResponse>> action)
    {
        try
        {
            return Ok(await action());
        }
        catch (AIServiceException exception)
        {
            _logger.LogWarning(
                "AI operation {Operation} failed with status {StatusCode}.",
                operation,
                exception.StatusCode);

            return StatusCode(
                exception.StatusCode,
                new { message = exception.Message });
        }
    }
}
