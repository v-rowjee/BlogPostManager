
using BlogPostManager.Business.DTOs;

namespace BlogPostManager.Business.Interfaces;

public interface IBlogPostService
{
    Task<IReadOnlyList<BlogPostDto>> GetAllAsync();

    Task<BlogPostDto?> GetByIdAsync(Guid id);

    Task<BlogPostDto> CreateAsync(CreateBlogPostDto dto);

    Task<BlogPostDto?> UpdateAsync(Guid id, UpdateBlogPostDto dto);

    Task<bool> DeleteAsync(Guid id);
}
