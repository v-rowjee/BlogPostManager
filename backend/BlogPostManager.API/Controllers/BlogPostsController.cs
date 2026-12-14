
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace BlogPostManager.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BlogPostsController : ControllerBase
{
    private readonly IBlogPostService _blogPostService;
    private readonly ILogger<BlogPostsController> _logger;

    public BlogPostsController(
        IBlogPostService blogPostService,
        ILogger<BlogPostsController> logger)
    {
        _blogPostService = blogPostService;
        _logger = logger;
    }

    // GET: api/blogposts
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<BlogPostDto>>> GetAll()
    {
        var posts = await _blogPostService.GetAllAsync();

        return Ok(posts);
    }

    // GET: api/blogposts/page?skip=0&take=10
    [HttpGet("page")]
    public async Task<ActionResult<BlogPostPageDto>> GetPage(
        [FromQuery] int skip = 0,
        [FromQuery] int take = 10,
        [FromQuery] string? search = null,
        [FromQuery] string sort = "latest")
    {
        if (skip < 0 || take is < 1 or > 100)
        {
            return BadRequest(new
            {
                message = "Skip must be non-negative and take must be between 1 and 100."
            });
        }

        var oldestFirst = sort.Equals("oldest", StringComparison.OrdinalIgnoreCase);
        if (!oldestFirst && !sort.Equals("latest", StringComparison.OrdinalIgnoreCase))
        {
            return BadRequest(new
            {
                message = "Sort must be either latest or oldest."
            });
        }

        var page = await _blogPostService.GetPageAsync(
            skip,
            take,
            search,
            oldestFirst);

        return Ok(page);
    }

    // GET: api/blogposts/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<BlogPostDto>> GetById(Guid id)
    {
        var post = await _blogPostService.GetByIdAsync(id);

        if (post is null)
            return NotFound(new { message = "Blog post not found." });

        return Ok(post);
    }

    // GET: api/blogposts/{id}/related?take=3
    [HttpGet("{id:guid}/related")]
    public async Task<ActionResult<IReadOnlyList<RelatedPostDto>>> GetRelated(
        Guid id,
        [FromQuery] int take = 3)
    {
        if (take is < 1 or > 10)
            return BadRequest(new { message = "Take must be between 1 and 10." });

        var posts = await _blogPostService.GetRelatedAsync(id, take);

        return Ok(posts);
    }

    // POST: api/blogposts
    [Authorize]
    [HttpPost]
    public async Task<ActionResult<BlogPostDto>> Create(
    [FromBody] CreateBlogPostDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrEmpty(userId))
            return Unauthorized();

        var result = await _blogPostService.CreateAsync(dto, userId);

        return CreatedAtAction(
            nameof(GetById),
            new { id = result.Id },
            result);
    }

    // PUT: api/blogposts/{id}
    [Authorize]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<BlogPostDto>> Update(
    Guid id,
    [FromBody] UpdateBlogPostDto dto)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrEmpty(userId))
            return Unauthorized();

        var result = await _blogPostService.UpdateAsync(
            id,
            dto,
            userId);

        if (result is null)
            return NotFound();

        return Ok(result);
    }

    // DELETE: api/blogposts/{id}
    [Authorize]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (string.IsNullOrEmpty(userId))
            return Unauthorized();

        var deleted = await _blogPostService.DeleteAsync(id, userId);

        if (!deleted)
            return NotFound();

        return NoContent();
    }
}
