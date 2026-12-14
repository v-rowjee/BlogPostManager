
using BlogPostManager.Business.DTOs;

namespace BlogPostManager.Business.Interfaces;

public interface IBlogPostService
{
    Task<IReadOnlyList<BlogPostDto>> GetAllAsync();

    Task<BlogPostPageDto> GetPageAsync(
        int skip,
        int take,
        string? searchTerm,
        bool oldestFirst);

    Task<BlogPostDto?> GetByIdAsync(Guid id);

    Task<IReadOnlyList<RelatedPostDto>> GetRelatedAsync(Guid id, int take);

    Task<BlogPostDto> CreateAsync(CreateBlogPostDto dto, string userId);

    Task<BlogPostDto?> UpdateAsync(
        Guid id,
        UpdateBlogPostDto dto,
        string userId);

    Task<bool> DeleteAsync(Guid id, string userId);
}
