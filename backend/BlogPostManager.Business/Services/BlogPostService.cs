
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Entities;
using BlogPostManager.Business.Interfaces;

namespace BlogPostManager.Business.Services;

public class BlogPostService : IBlogPostService
{
    private readonly IBlogPostRepository _repository;

    public BlogPostService(IBlogPostRepository repository)
    {
        _repository = repository;
    }

    public async Task<IReadOnlyList<BlogPostDto>> GetAllAsync()
    {
        var posts = await _repository.GetAllAsync();

        return posts.Select(MapToDto).ToList();
    }

    public async Task<BlogPostDto?> GetByIdAsync(Guid id)
    {
        var post = await _repository.GetByIdAsync(id);

        return post is null ? null : MapToDto(post);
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

        return MapToDto(createdPost);
    }

    public async Task<BlogPostDto?> UpdateAsync(
        Guid id,
        UpdateBlogPostDto dto)
    {
        var existingPost = await _repository.GetByIdAsync(id);

        if (existingPost is null)
            return null;

        existingPost.Title = dto.Title.Trim();
        existingPost.Content = dto.Content.Trim();
        existingPost.Author = dto.Author.Trim();
        existingPost.UpdatedAt = DateTimeOffset.UtcNow;

        var updatedPost = await _repository.UpdateAsync(existingPost);

        return updatedPost is null ? null : MapToDto(updatedPost);
    }

    public Task<bool> DeleteAsync(Guid id)
    {
        return _repository.DeleteAsync(id);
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
