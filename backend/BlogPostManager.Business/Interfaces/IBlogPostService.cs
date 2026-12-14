
using BlogPostManager.Business.DTOs;
using BlogPostManager.Business.Enums;

namespace BlogPostManager.Business.Interfaces;

public interface IBlogPostService
{
    Task<IReadOnlyList<BlogPostDto>> GetAllAsync();

    Task<BlogPostPageDto> GetPageAsync(
        int skip,
        int take,
        string? searchTerm,
        BlogPostSort sort);

    Task<BlogPostDto?> GetByIdAsync(Guid id);

    Task<BlogPostDto> CreateAsync(CreateBlogPostDto dto, string userId);

    Task<BlogPostDto?> UpdateAsync(
        Guid id,
        UpdateBlogPostDto dto,
        string userId);

    Task<bool> DeleteAsync(Guid id, string userId);
}
