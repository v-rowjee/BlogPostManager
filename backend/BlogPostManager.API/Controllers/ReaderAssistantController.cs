using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Interfaces;
using BlogPostManager.Business.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace BlogPostManager.API.Controllers;

[ApiController]
[AllowAnonymous]
[EnableRateLimiting("reader-ai")]
[Route("api/reader-assistant")]
public sealed class ReaderAssistantController : ControllerBase
{
    private readonly IReaderAssistantService _readerAssistantService;
    private readonly ILogger<ReaderAssistantController> _logger;

    public ReaderAssistantController(
        IReaderAssistantService readerAssistantService,
        ILogger<ReaderAssistantController> logger)
    {
        _readerAssistantService = readerAssistantService;
        _logger = logger;
    }

    [HttpPost("ask")]
    public async Task<ActionResult<ReaderAssistantResponseDto>> Ask(
        [FromBody] ReaderAssistantQuestionDto request,
        CancellationToken cancellationToken)
    {
        if (request.PostId == Guid.Empty)
            return BadRequest(new { message = "A valid story is required." });

        try
        {
            var response = await _readerAssistantService.AskAsync(
                request,
                cancellationToken);

            return response is null
                ? NotFound(new { message = "Blog post not found." })
                : Ok(response);
        }
        catch (AIServiceException exception)
        {
            _logger.LogWarning(
                "Reader assistant request failed with status {StatusCode}.",
                exception.StatusCode);

            return StatusCode(
                exception.StatusCode,
                new { message = exception.Message });
        }
    }
}
