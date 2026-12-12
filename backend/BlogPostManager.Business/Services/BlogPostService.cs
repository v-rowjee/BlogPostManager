
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Interfaces;
using Microsoft.Extensions.Logging;

namespace BlogPostManager.Business.Services;

public class BlogPostService : IBlogPostService
{
    private readonly IBlogPostRepository _repository;
    private readonly ILogger<BlogPostService> _logger;

    public BlogPostService(
        IBlogPostRepository repository,
        ILogger<BlogPostService> logger)
    {
        _repository = repository;
        _logger = logger;
    }

    public async Task<IReadOnlyList<BlogPostDto>> GetAllAsync()
    {
        var posts = await _repository.GetAllAsync();

        _logger.LogDebug(
            "Retrieved {PostCount} blog posts.",
            posts.Count);

        return posts.Select(MapToDto).ToList();
    }

    public async Task<BlogPostDto?> GetByIdAsync(Guid id)
    {
        var post = await _repository.GetByIdAsync(id);

        if (post is null)
        {
            _logger.LogWarning(
                "Blog post {PostId} was not found.",
                id);

            return null;
        }

        return MapToDto(post);
    }

    public async Task<BlogPostDto> CreateAsync(CreateBlogPostDto dto)
    {
        var post = new BlogPost
        {
            Id = Guid.NewGuid(),
            Title = dto.Title.Trim(),
            Content = dto.Content.Trim(),
            Author = dto.Author.Trim(),
            CreatedAt = DateTimeOffset.UtcNow
        };

        var createdPost = await _repository.CreateAsync(post);

        _logger.LogInformation(
            "Blog post {PostId} created successfully by {Author}.",
            createdPost.Id,
            createdPost.Author);

        return MapToDto(createdPost);
    }

    public async Task<BlogPostDto?> UpdateAsync(
        Guid id,
        UpdateBlogPostDto dto)
    {
        var existingPost = await _repository.GetByIdAsync(id);

        if (existingPost is null)
        {
            _logger.LogWarning(
                "Cannot update blog post {PostId}: post not found.",
                id);

            return null;
        }

        existingPost.Title = dto.Title.Trim();
        existingPost.Content = dto.Content.Trim();
        existingPost.Author = dto.Author.Trim();
        existingPost.UpdatedAt = DateTimeOffset.UtcNow;

        var updatedPost = await _repository.UpdateAsync(existingPost);

        if (updatedPost is null)
        {
            _logger.LogWarning(
                "Blog post {PostId} could not be updated.",
                id);

            return null;
        }

        _logger.LogInformation(
            "Blog post {PostId} updated successfully.",
            id);

        return MapToDto(updatedPost);
    }

    public async Task<bool> DeleteAsync(Guid id)
    {
        var deleted = await _repository.DeleteAsync(id);

        if (!deleted)
        {
            _logger.LogWarning(
                "Cannot delete blog post {PostId}: post not found.",
                id);

            return false;
        }

        _logger.LogInformation(
            "Blog post {PostId} deleted successfully.",
            id);

        return true;
    }

    private static BlogPostDto MapToDto(BlogPost post)
    {
        return new BlogPostDto
        {
            Id = post.Id,
            Title = post.Title,
            Content = post.Content,
            Author = post.Author,
            CreatedAt = post.CreatedAt,
            UpdatedAt = post.UpdatedAt
        };
    }
}
