
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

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

    // GET: api/blogposts/{id}
    [HttpGet("{id:guid}")]
    public async Task<ActionResult<BlogPostDto>> GetById(Guid id)
    {
        var post = await _blogPostService.GetByIdAsync(id);

        if (post is null)
            return NotFound(new { message = "Blog post not found." });

        return Ok(post);
    }

    // POST: api/blogposts
    [Authorize]
    [HttpPost]
    public async Task<ActionResult<BlogPostDto>> Create(
        [FromBody] CreateBlogPostDto dto)
    {
        var post = await _blogPostService.CreateAsync(dto);

        _logger.LogInformation(
            "Blog post {PostId} created successfully.", post.Id);

        return CreatedAtAction(
            nameof(GetById),
            new { id = post.Id },
            post);
    }

    // PUT: api/blogposts/{id}
    [Authorize]
    [HttpPut("{id:guid}")]
    public async Task<ActionResult<BlogPostDto>> Update(
        Guid id,
        [FromBody] UpdateBlogPostDto dto)
    {
        var post = await _blogPostService.UpdateAsync(id, dto);

        if (post is null)
            return NotFound(new { message = "Blog post not found." });

        _logger.LogInformation(
            "Blog post {PostId} updated successfully.", id);

        return Ok(post);
    }

    // DELETE: api/blogposts/{id}
    [Authorize]
    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var deleted = await _blogPostService.DeleteAsync(id);

        if (!deleted)
            return NotFound(new { message = "Blog post not found." });

        _logger.LogInformation(
            "Blog post {PostId} deleted successfully.", id);

        return NoContent();
    }
}
