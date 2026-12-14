
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Enums;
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

    public async Task<BlogPostPageDto> GetPageAsync(
        int skip,
        int take,
        string? searchTerm,
        BlogPostSort sort)
    {
        var (posts, totalCount) = await _repository.GetPageAsync(
            skip,
            take + 1,
            searchTerm,
            sort);
        var hasMore = posts.Count > take;

        _logger.LogDebug(
            "Retrieved {PostCount} blog posts starting at {Skip}.",
            Math.Min(posts.Count, take),
            skip);

        return new BlogPostPageDto
        {
            Items = posts.Take(take).Select(MapToDto).ToList(),
            TotalCount = totalCount,
            HasMore = hasMore
        };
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

    public async Task<BlogPostDto> CreateAsync(
        CreateBlogPostDto dto,
        string userId)
    {
        var post = new BlogPost
        {
            Id = Guid.NewGuid(),
            Title = dto.Title.Trim(),
            Content = dto.Content.Trim(),
            UserId = userId,
            CreatedAt = DateTimeOffset.UtcNow
        };

        var createdPost = await _repository.CreateAsync(post);

        _logger.LogInformation(
            "Blog post {PostId} created by user {UserId}.",
            createdPost.Id,
            userId);

        return MapToDto(createdPost);
    }

    public async Task<BlogPostDto?> UpdateAsync(
        Guid id,
        UpdateBlogPostDto dto,
        string userId)
    {
        var existingPost = await _repository.GetByIdForUserAsync(
            id,
            userId);

        if (existingPost is null)
        {
            _logger.LogWarning(
                "User {UserId} attempted to update unavailable blog post {PostId}.",
                userId,
                id);

            return null;
        }

        existingPost.Title = dto.Title.Trim();
        existingPost.Content = dto.Content.Trim();
        existingPost.UpdatedAt = DateTimeOffset.UtcNow;

        var updatedPost = await _repository.UpdateAsync(
            existingPost,
            userId);

        if (updatedPost is null)
            return null;

        _logger.LogInformation(
            "Blog post {PostId} updated by user {UserId}.",
            id,
            userId);

        return MapToDto(updatedPost);
    }

    public async Task<bool> DeleteAsync(Guid id, string userId)
    {
        var deleted = await _repository.DeleteAsync(id, userId);

        if (!deleted)
        {
            _logger.LogWarning(
                "User {UserId} attempted to delete unavailable blog post {PostId}.",
                userId,
                id);

            return false;
        }

        _logger.LogInformation(
            "Blog post {PostId} deleted by user {UserId}.",
            id,
            userId);

        return true;
    }

    private static BlogPostDto MapToDto(BlogPost post)
    {
        return new BlogPostDto
        {
            Id = post.Id,
            Title = post.Title,
            Content = post.Content,
            Author = post.User?.FirstName ?? "Unknown",
            UserId = post.UserId,
            CreatedAt = post.CreatedAt,
            UpdatedAt = post.UpdatedAt
        };
    }
}
